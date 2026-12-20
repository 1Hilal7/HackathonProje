import {
  Activity, ArrowRight, CircleCheck, CircleX, Gauge, Landmark, Leaf, TriangleAlert, Wallet,
} from "lucide-react";
import { impactNote } from "./DecisionTools";
import { CashflowChart } from "./CashflowChart";
import { decisionLabels, formatMillions, formatMoney, formatNumber } from "./decisionPresentation";
import { ProductionAllocation } from "./ProductionAllocation";
import { StressControls } from "./StressControls";
import type { WorkspaceView } from "./WorkspaceShell";
import type { DecisionReport, OrderRequirement, PlanComparisonResult, StressScenarioInput, WorkshopPartner } from "@/types/domain";

interface DecisionCockpitProps {
  order: OrderRequirement;
  lead: WorkshopPartner;
  partner: WorkshopPartner | null;
  input: StressScenarioInput;
  report: DecisionReport;
  presets: readonly { id: string; label: string }[];
  activePreset: string;
  onPreset: (id: string) => void;
  onChange: (input: StressScenarioInput) => void;
  view: WorkspaceView;
  onNavigate: (view: WorkspaceView) => void;
}

function FinanceComparison({ report }: { report: DecisionReport }) {
  const rows: { label: string; value: (plan: PlanComparisonResult) => number; percent?: boolean }[] = [
    { label: "Gelir", value: p => p.revenueTry },
    { label: "Malzeme", value: p => p.materialCostTry },
    { label: "Ana işleme", value: p => p.baseProcessingCostTry },
    { label: "Tepe nakit ihtiyacı", value: p => p.peakCashNeedWithAdvanceTry },
    { label: "Doğrudan gider", value: (plan) => plan.totalDirectCostTry },
    { label: "Ek vardiya / fason işleme", value: (plan) => plan.incrementalProcessingCostTry },
    { label: "Koordinasyon ve lojistik", value: (plan) => plan.coordinationCostTry },
    { label: "Finansman öncesi katkı", value: (plan) => plan.contributionBeforeFinanceTry },
    { label: "Finansman öncesi marj", value: (plan) => plan.contributionMarginPercent, percent: true },
    { label: "Finansman maliyeti", value: (plan) => plan.financingCostTry },
    { label: "Teslimat cezası", value: (plan) => plan.penaltyCostTry },
    ...(report.sharedPlan.fxShockCostTry === 0 ? [] : [
      { label: "Kur şoku", value: (plan: PlanComparisonResult) => plan.fxShockCostTry },
    ]),
  ];

  return (
    <section className="panel">
      <div className="panel-heading">
        <div><h2><Landmark size={18} /> Finansal karşılaştırma</h2><p>Uygun olmayan planlar yalnızca maliyet varsayımıdır. Genel gider ve vergi hariç.</p></div>
      </div>
      <div className="table-scroll">
        <table className="finance-table">
          <thead><tr><th scope="col">Kalem</th><th scope="col">Tek başına</th><th scope="col">Ortak üretim</th></tr></thead>
          <tbody>
            <tr><th scope="row">Kapasite ve kalite</th>{[report.soloPlan, report.sharedPlan].map(p =>
              <td key={p.mode}>{p.feasibleCapacity ? "Uygun" : "Uygun değil"}</td>)}</tr>
            {rows.map(({ label, value, percent }) => (
              <tr key={label}><th scope="row">{label}</th>{[report.soloPlan, report.sharedPlan].map((plan) => (
                <td key={plan.mode}>{percent ? `%${formatNumber(value(plan))}` : formatMoney(value(plan))}</td>
              ))}</tr>
            ))}
          </tbody>
          <tfoot><tr><th scope="row">Net katkı</th>{[report.soloPlan, report.sharedPlan].map((plan) => (
            <td key={plan.mode} className={plan.netContributionAfterFinanceAndShockTry > 0 ? "text-success" : "text-risk"}>
              {formatMoney(plan.netContributionAfterFinanceAndShockTry)}
            </td>
          ))}</tr></tfoot>
        </table>
      </div>
    </section>
  );
}

export function DecisionCockpit({
  view, order, lead, partner, input, report, presets, activePreset, onPreset, onChange, onNavigate,
}: DecisionCockpitProps) {
  const plan = report.plan;
  const mode = plan === report.soloPlan ? "Tek başına" : "Ortak üretim";
  const net = plan.netContributionAfterFinanceAndShockTry;
  const limitUse = Math.round((plan.peakCashNeedWithAdvanceTry / lead.cashLimitTry) * 100);
  const beforeFinanceDelta = plan.contributionBeforeFinanceTry - report.soloPlan.contributionBeforeFinanceTry;
  const margin = lead.cashLimitTry - plan.peakCashNeedWithAdvanceTry;
  const metrics = report.sustainabilityMetrics;
  const DecisionIcon = { ACCEPT: CircleCheck, NEGOTIATE_ADVANCE: TriangleAlert, REJECT: CircleX }[report.status];
  const tone = { ACCEPT: report.operationallyReady ? "success" : "warning", NEGOTIATE_ADVANCE: "warning", REJECT: "risk" }[report.status];
  const decisionDetail = report.status === "ACCEPT" && !report.operationallyReady
    ? report.pending.join(" · ") : report.headline;

  return (
    <>
      {view !== "impact" && <>
      {view === "finance" && <>
      <p className="panel-footnote">Müşteri başta ne kadar öderse nakit ihtiyacınız nasıl değişir? İlk iki seçenekte malzeme fiyatı ve ödeme günü sabit kalır. Son seçenekte malzeme %10 pahalanır ve tahsilat 30 gün gecikir. Diğer ayarlarınız korunur.</p>
      <section className="scenario-bar" aria-label="Hazır senaryolar">
        <span className="scenario-label"><Gauge size={17} /> Senaryo</span>
        <div className="scenario-options">
          {presets.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={id === activePreset} onClick={() => onPreset(id)}>{label}</button>
          ))}
        </div>
        {activePreset === "custom" && <span className="scenario-custom">Özel ayarlar</span>}
      </section></>}

      <section className={`decision-strip tone-${tone}`} aria-label="Karar sonucu">
        <div className="decision-icon"><DecisionIcon size={23} /></div>
        <div className="decision-copy" aria-live="polite" aria-atomic="true">
          <div className="decision-tag">{mode} · Varsayımsal hesap</div>
          <h2>{report.status === "ACCEPT" && !report.operationallyReady ? "Ekonomik olarak uygun · Teyit bekliyor" : decisionLabels[report.status]}</h2>
          <p>{decisionDetail}</p>
        </div>
        {report.unverifiedCriticalCount > 0 && (
          <button type="button" className="review-link" onClick={() => onNavigate("clauses")}>
            <TriangleAlert size={16} /> {report.unverifiedCriticalCount} kritik madde onay bekliyor <ArrowRight size={15} />
          </button>
        )}
      </section>

      <dl className="metrics-panel">
        <div>
          <dt><Activity size={16} /> Net katkı</dt>
          <dd className={net > 0 ? "text-success" : "text-risk"}>{net > 0 ? "+" : ""}{formatMoney(net)}</dd>
          <dd className="metric-caption">Finansman, ceza ve şoklar sonrası</dd>
        </div>
        <div>
          <dt><Wallet size={16} /> Tepe nakit ihtiyacı</dt>
          <dd className={plan.exceedsCashLimit ? "text-risk" : ""}>{formatMillions(plan.peakCashNeedWithAdvanceTry)}</dd>
          <dd className="metric-caption">
            <span className="limit-caption"><span>{formatMillions(lead.cashLimitTry)} limit</span><span>%{formatNumber(limitUse)}</span></span>
            <span className="limit-track" aria-hidden="true"><span className={plan.exceedsCashLimit ? "limit-risk" : limitUse > 85 ? "limit-warning" : ""} style={{ width: `${Math.min(100, limitUse)}%` }} /></span>
          </dd>
        </div>
        <div>
          <dt><Landmark size={16} /> Asgari avans</dt>
          <dd>%{formatNumber(plan.minimumRequiredAdvancePercent)}</dd>
          <dd className="metric-caption">{formatMoney(plan.minimumRequiredAdvanceTry)} · Eksik {formatMoney(Math.max(0, plan.minimumRequiredAdvanceTry - plan.advanceAmountTry))}</dd>
        </div>
        <div>
          <dt><Gauge size={16} /> Limit farkı</dt>
          <dd className={margin < 0 ? "text-risk" : ""}>{formatMoney(Math.abs(margin))}</dd>
          <dd className="metric-caption">{margin < 0 ? "Nakit limiti aşımı" : "Kalan nakit limiti"}</dd>
        </div>
      </dl>

      <div className="analysis-grid">
        <section className="panel chart-panel" aria-labelledby="cash-heading">
          <div className="panel-heading">
            <div><h2 id="cash-heading"><Activity size={18} /> Nakit akışı</h2><p>{mode} · Kümülatif bakiye (mn ₺)</p></div>
            <div className="chart-legend">
              <span><i className={plan.exceedsCashLimit ? "series-risk" : ""} /> Bakiye</span>
              <span><i className="legend-limit" /> Nakit limiti</span>
            </div>
          </div>
          <CashflowChart timeline={plan.timeline} limitTry={lead.cashLimitTry} exceedsLimit={plan.exceedsCashLimit} />
          <div className="chart-foot">
            <span>Başlangıç avansı <strong>{formatMoney(plan.advanceAmountTry)}</strong></span>
            <span>Finansman maliyeti <strong>{formatMoney(plan.financingCostTry)}</strong></span>
            <span>Bakiye tahsilatı <strong>{plan.timeline.at(-1)?.day}. gün</strong></span>
          </div>
        </section>
        <StressControls input={input} minAdvancePercent={plan.minimumRequiredAdvancePercent}
          materialCostIncrease={plan.materialCostTry - order.materialCostTotalTry}
          deliveryPenalty={plan.penaltyCostTry} onChange={onChange} />
      </div>

      </>}
      {view !== "finance" && <div className="analysis-grid secondary-grid">
        <ProductionAllocation order={order} lead={lead} partner={partner} subcontractorUnits={input.subcontractorUnits}
          plan={report.sharedPlan} onWorkshops={() => onNavigate("workshops")} />
        {!order.custom && partner?.id === "firm-b" && !partner.localProfile ? <section className="panel">
          <div className="panel-heading"><div><h2><Leaf size={18} /> Sürdürülebilirlik</h2><p>Planlanan kullanım ve örnek lojistik verileri</p></div></div>
          <dl className="sustainability-grid">
            <div><dt>Planlanan atıl saat</dt><dd>{plan === report.sharedPlan && plan.feasibleCapacity ? input.subcontractorUnits * order.hoursPerUnit : 0} sa · %{formatNumber(metrics.capacityUtilizationPercent)}</dd></div>
            <div><dt>Malzeme verimi</dt><dd>%{formatNumber(metrics.materialYieldPercent)}</dd></div>
            <div><dt>Taşıma farkı</dt><dd className={metrics.tonKmDeltaPercent > 0 ? "text-warning" : ""}>{metrics.tonKmDeltaPercent > 0 ? "+" : ""}%{formatNumber(metrics.tonKmDeltaPercent)}</dd><small>{formatNumber(metrics.baseTonKm)} → {formatNumber(metrics.sharedTonKm)} ton-km</small></div>
          </dl>
          <p className="panel-footnote">{metrics.honestNote}</p>
        </section> : <section className="panel actions"><h2>Ölçüm bekleniyor</h2>
          <p>{impactNote(order,partner,report)}</p><p>Planlanan atıl kapasite kullanımı %{formatNumber(metrics.capacityUtilizationPercent)}</p></section>}
      </div>}
      {view === "impact" && <section className="panel actions"><h2>Planın ekonomik etkisi</h2>
        <p>{mode} · Koordinasyon ve lojistik {formatMoney(plan.coordinationCostTry)} · Net katkı {formatMoney(net)}</p>
        <p>{report.headline} Enerji ve emisyon için gerçekleşen ölçüm gerekir.</p></section>}

      {view !== "impact" && <div className="analysis-grid secondary-grid">
        <FinanceComparison report={report} />
        <section className="panel">
          <div className="panel-heading"><div><h2><DecisionIcon size={18} /> Karar gerekçeleri</h2><p>Mevcut senaryonun sonucu</p></div></div>
          <ul className="reason-list">
            {report.reasons.map((reason, index) => <li key={index}>{reason}</li>)}
            {input.subcontractorUnits > 0 && <li>Ortak planın finansman öncesi katkı farkı {formatMoney(beforeFinanceDelta)}.</li>}
          </ul>
          {report.negotiationSuggestions.map((suggestion) => <p key={suggestion} className="decision-suggestion">{suggestion}</p>)}
          <p className="panel-footnote">{report.soloPlan.capacityReason}</p>
        </section>
      </div>}
    </>
  );
}

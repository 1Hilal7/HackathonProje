import { DecisionExplanation } from "./DecisionExplanation";
import type { DecisionReport, OrderRequirement, WorkshopPartner } from "@/types/domain";
import type { WorkspaceView } from "./WorkspaceShell";
import { decisionLabels, formatMoney, formatNumber } from "./decisionPresentation";

export function Actions({ report, order, navigate }: {
  report: DecisionReport; order: OrderRequirement; navigate: (view: WorkspaceView) => void;
}) {
  const plan = report.plan;
  const tasks: [WorkspaceView, string][] = [];
  if (!plan.feasibleCapacity) {
    if (order.subcontractingAllowed !== true) tasks.push(["clauses", "Alıcıyla dış üretim iznini netleştirin ve siparişi güncelleyin"]);
    tasks.push(["workshops", plan.capacityReason + " Üretim payını ve atölye teyitlerini kontrol edin."]);
  }
  if (plan.exceedsCashLimit) tasks.push(["finance", formatMoney(plan.minimumRequiredAdvanceTry - plan.advanceAmountTry) + " ek avans görüşün"]);
  if (plan.netContributionAfterFinanceAndShockTry <= 0) tasks.push(["finance", "Zararı gidermek için maliyet ve tahsilat koşullarını gözden geçirin"]);
  report.pending.forEach(label => tasks.push(["clauses", label + " · İncele"]));
  return <div className="analysis-grid items-start"><DecisionExplanation report={report} /><section className="panel actions">
    <h2>İmza öncesi işlemler</h2>
    {tasks.map(([view, text], index) => <button key={index} onClick={() => navigate(view)}>{text}<span>→</span></button>)}
    {!tasks.length && <p>Motorun izlediği koşullar sağlandı. Karar kaydını inceleyebilirsiniz.</p>}
  </section></div>;
}

export function Comparison({ baseline, current }: { baseline: DecisionReport; current: DecisionReport }) {
  const decision = (r: DecisionReport) => r.status === "ACCEPT" && !r.operationallyReady ? "Teyit bekliyor" : decisionLabels[r.status];
  const rows = [
    ["Net katkı", "netContributionAfterFinanceAndShockTry"], ["Tepe nakit", "peakCashNeedWithAdvanceTry"],
    ["Asgari avans", "minimumRequiredAdvanceTry"], ["Finansman", "financingCostTry"],
  ] as const;
  return <section className="panel"><div className="panel-heading"><h2>Başlangıca göre değişim</h2></div>
    <div className="table-scroll"><table className="finance-table">
      <thead><tr><th>Gösterge</th><th>Başlangıç</th><th>Güncel</th><th>Fark</th></tr></thead>
      <tbody>{rows.map(([label,key]) => {
        const diff = current.plan[key] - baseline.plan[key];
        return <tr key={key}><th>{label}</th><td>{formatMoney(baseline.plan[key])}</td><td>{formatMoney(current.plan[key])}</td><td>{diff > 0 ? "+" : ""}{formatMoney(diff)}</td></tr>;
      })}
      <tr><th>Kapasite ve kalite</th>{[baseline,current].map((r,i) => <td key={i}>{r.plan.feasibleCapacity ? "Uygun" : "Engel var"}</td>)}<td /></tr>
      <tr><th>Karar</th><td>{decision(baseline)}</td><td>{decision(current)}</td><td>{decision(current) === decision(baseline) ? "Aynı" : "Değişti"}</td></tr>
      </tbody></table></div></section>;
}

export function impactNote(order: OrderRequirement, partner: WorkshopPartner | null, report: DecisionReport) {
  if (order.custom || partner?.id !== "firm-b" || partner.localProfile)
    return "Bu plan için malzeme ve rota ölçümü gerekiyor.";
  const m = report.sustainabilityMetrics;
  return `Örnek rotalar · Tekli ${m.baseTonKm} ton-km, ortak ${m.sharedTonKm} ton-km. Taşıma farkı %${formatNumber(m.tonKmDeltaPercent)}. Planlanan malzeme verimi %${formatNumber(m.materialYieldPercent)}. Atıl kapasite kullanımı %${formatNumber(m.capacityUtilizationPercent)}.`;
}

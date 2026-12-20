"use client";

import { demoTime, evaluateOrderDecision, validHours } from "@/lib/decisionEngine";
import type { StressScenarioInput } from "@/types/domain";
import { CircleCheck, Clock3, Factory, MapPin, TriangleAlert } from "lucide-react";
import { formatMoney, formatNumber } from "./decisionPresentation";
import { ProductionAllocation } from "./ProductionAllocation";
import { RangeControl } from "./StressControls";
import type { DecisionReport, OrderRequirement, WorkshopPartner } from "@/types/domain";

interface WorkshopSelectorProps {
  onEdit: (partner: WorkshopPartner) => void;
  input: StressScenarioInput;
  order: OrderRequirement;
  lead: WorkshopPartner;
  candidates: WorkshopPartner[];
  selectedPartner: WorkshopPartner | null;
  subcontractorUnits: number;
  report: DecisionReport;
  onSelectPartner: (id: string) => void;
  onChangeUnits: (units: number) => void;
}

export function WorkshopSelector({
  onEdit, input, order, lead, candidates, selectedPartner, subcontractorUnits, report, onSelectPartner, onChangeUnits,
}: WorkshopSelectorProps) {
  const maxUnits = order.quantity;

  return (
    <>
      <div className="analysis-grid secondary-grid">
        <ProductionAllocation order={order} lead={lead} partner={selectedPartner}
          subcontractorUnits={subcontractorUnits} plan={report.sharedPlan} />
        <section className="panel">
          <div className="panel-heading">
            <div><h2><Clock3 size={18} /> Kapasite değerlendirmesi</h2><p>{report.soloPlan.capacityReason}</p></div>
          </div>
          {selectedPartner && (
            <RangeControl label="Fasona ayrılan miktar" valueText={`${formatNumber(subcontractorUnits)} adet`}
              value={subcontractorUnits} min={0} max={maxUnits} step={1}
              hint={`Sipariş üst sınırı ${formatNumber(maxUnits)} adet`} onChange={onChangeUnits} />
          )}
          <p className="panel-footnote">Demo dosyasında örnek teyitler 20.12.2026 saat 10.00 itibarıyla değerlendirilir. Yerel profil ve siparişlerde güncel saat kullanılır.</p>
        </section>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div><h2><Factory size={18} /> Üretim ortakları</h2><p>Numune durumu, teyitli saatler ve işleme bedeli</p></div>
        </div>
        <div className="workshop-grid">
          {[lead, ...candidates].map((workshop) => {
            const isLead = workshop.id === lead.id;
            const hours = validHours(workshop, order.custom ? Date.now() : demoTime);
            const units = Math.floor(hours / order.hoursPerUnit);
            const plan = isLead ? report.soloPlan : evaluateOrderDecision(order, lead, workshop, {
              ...input, selectedPartnerId: workshop.id,
            }).sharedPlan;
            const selected = workshop.id === selectedPartner?.id;
            const firmName = workshop.alias.split(" — ")[0];
            const status = isLead ? "Ana üretici" : workshop.sampleApproved ? "Numune onaylı" : "Numune onaysız";
            const Icon = workshop.sampleApproved ? CircleCheck : TriangleAlert;
            return (
              <article key={workshop.id} className={`workshop-card ${selected ? "workshop-selected" : ""}`}>
                <div className="workshop-card-title"><h3>{firmName}</h3>
                  <span className={workshop.sampleApproved ? "text-success" : "text-risk"}><Icon size={15} />{status}</span>
                </div>
                <p className="workshop-location"><MapPin size={14} /> {workshop.region}</p>
                <p>{workshop.machineSpec}</p>
                <dl className="workshop-facts">
                  <div><dt>Geçerli kapasite</dt><dd>{formatNumber(hours)} saat · {units} adet</dd></div>
                  <div><dt>Gerekli saat</dt><dd>{formatNumber((isLead ? order.quantity : subcontractorUnits) * order.hoursPerUnit)}</dd></div>
                  <div><dt>Koordinasyon ve lojistik</dt><dd>{formatMoney(workshop.coordinationLogisticsCostTry)}</dd></div>
                  <div><dt>Plan gideri</dt><dd>{formatMoney(plan.totalDirectCostTry)}</dd></div>
                  {isLead ? <>
                    <div><dt>Nakit limiti</dt><dd>{formatMoney(workshop.cashLimitTry)}</dd></div>
                    <div><dt>Normal / ek vardiya</dt><dd>{formatMoney(workshop.internalProcessingCostTry)} / {formatMoney(workshop.extraShiftProcessingCostTry ?? workshop.unitProcessingCostTry * 1.625)}</dd></div>
                  </> : <div><dt>İşleme bedeli</dt><dd>{formatMoney(workshop.unitProcessingCostTry)} / adet</dd></div>}
                </dl>
                <p>{workshop.sampleNote} · Rev. {workshop.sampleRevision || "teyitsiz"}</p>
                <strong className={plan.feasibleCapacity ? "text-success" : "text-risk"}>{plan.capacityReason}</strong>
                <p><strong>Teslim geçmişi</strong> · {workshop.onTimeDeliveryRate}</p>
                <p><strong>Teyit geçerliliği</strong> · {workshop.capacityValidUntil}</p>
                {order.channel === "public_tender" && workshop.publicProfile && (
                  <p className="workshop-public">
                    TOBB raporu {workshop.publicProfile.capacityReportValid ? "geçerli" : "süresi dolmuş"} · Deneyim {formatMoney(workshop.publicProfile.workExperienceTry)}
                  </p>
                )}
                {!isLead && <button className="text-button" onClick={() => onEdit(workshop)}>Profili düzenle</button>}
                {!isLead && (
                  <button type="button" className="secondary-button" aria-pressed={selected}
                    onClick={() => onSelectPartner(workshop.id)}>
                    {selected ? `${firmName} seçili` : `${firmName} ile değerlendir`}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}

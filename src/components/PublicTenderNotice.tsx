"use client";

import { Scale } from "lucide-react";
import { formatMoney, formatNumber } from "./decisionPresentation";
import type { OrderRequirement, WorkshopPartner } from "@/types/domain";

interface PublicTenderNoticeProps {
  order: OrderRequirement;
  lead: WorkshopPartner;
  partner: WorkshopPartner | null;
}

export function PublicTenderNotice({
  order,
  lead,
  partner,
}: PublicTenderNoticeProps) {
  if (!order.publicRules) return null;

  const tempGuarantee = Math.round(
    order.totalRevenueTry * order.publicRules.temporaryGuaranteeRate
  );
  const perfGuarantee = Math.round(
    order.totalRevenueTry * order.publicRules.performanceGuaranteeRate
  );
  const sampleSixMonthFee = Math.round(perfGuarantee * 0.03 * 0.5);

  const leadExp = lead.publicProfile?.workExperienceTry ?? 0;
  const partnerExp = partner?.publicProfile?.workExperienceTry ?? 0;
  const combinedExp = leadExp + partnerExp;
  const minPilotExp = order.publicRules.minExperienceTry * 0.2;
  const pilotRuleOk =
    leadExp >= minPilotExp &&
    leadExp > partnerExp &&
    combinedExp >= order.publicRules.minExperienceTry;

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2><Scale size={18} /> Kamu alımı ön kontrolü</h2>
          <p>Temsili dosya · 4734 ve MAİUY için senaryo kontrolleri</p>
        </div>
      </div>
      <div className="tender-grid">
        <div>
          <h3>Alternatif kapasite belgesi · MAİUY 27/1-ç</h3>
          <p>Örnek dosyada iş deneyimine alternatif belge yolu {order.publicRules.hasCapacityAlternative27_1c ? "var" : "yok"}.</p>
          <p>Ana üreticinin kapasite raporu <strong>{lead.publicProfile?.capacityReportValid ? "geçerli" : "eksik"}</strong>.</p>
        </div>
        <div>
          <h3>Pilot ve iş deneyimi · MAİUY 37/4</h3>
          <p>Toplam {formatMoney(combinedExp)} · Eşik {formatMoney(order.publicRules.minExperienceTry)}</p>
          <p><strong className={pilotRuleOk ? "text-success" : "text-risk"}>
            {pilotRuleOk ? "Örnek deneyim koşulu sağlanıyor" : "Örnek deneyim koşulu yetersiz"}
          </strong></p>
        </div>
        <div>
          <h3>Teminat · 4734 m. 33 ve 43</h3>
          <p>Geçici (%{formatNumber(order.publicRules.temporaryGuaranteeRate * 100)}) {formatMoney(tempGuarantee)}</p>
          <p>Kesin (%{formatNumber(order.publicRules.performanceGuaranteeRate * 100)}) {formatMoney(perfGuarantee)}</p>
          <p>6 ay için örnek komisyon {formatMoney(sampleSixMonthFee)}</p>
        </div>
      </div>
    </section>
  );
}

"use client";

import { impactNote } from "./DecisionTools";
import { useEffect, useRef, useState } from "react";
import { decisionLabels, formatMoney, formatNumber } from "./decisionPresentation";
import { Check, Copy, FileText, Printer, X } from "lucide-react";
import type {
  DecisionReport,
  OrderRequirement,
  StressScenarioInput,
  WorkshopPartner,
} from "@/types/domain";

interface HandoverSummaryModalProps {
  onSave: (text: string) => void;
  open: boolean;
  onClose: () => void;
  order: OrderRequirement;
  lead: WorkshopPartner;
  partner: WorkshopPartner | null;
  input: StressScenarioInput;
  report: DecisionReport;
}

export function HandoverSummaryModal({
  onSave, open,
  onClose,
  order,
  lead,
  partner,
  input,
  report,
}: HandoverSummaryModalProps) {
  const [copyStatus, setCopyStatus] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const copyRevision = useRef(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  const partnerUnits = report.plan === report.sharedPlan && partner ? Math.min(order.quantity, input.subcontractorUnits) : 0;
  const leadUnits = order.quantity - partnerUnits;
  const openClauses = order.extractedClauses.filter((c) => !c.verifiedByHuman);

  const summaryText = `İŞ BÖLÜMÜ, KABUL VE AÇIK KONULAR TUTANAĞI (BAĞLAYICI OLMAYAN TASLAK)
Varsayımsal hesap · Talep Kodu: ${order.code}
Uyarı: Bu çıktı noter onaylı sözleşme veya finansal taahhüt yerine geçmez.

${order.title} · ${order.custom ? "Yerel sipariş" : "Sentetik demo"}
Teslim ${order.deliveryDays} gün · Vade ${order.paymentAfterAcceptanceDays} gün · Rev. ${order.revision ?? "bilinmiyor"}
Faiz %${input.annualInterestRatePercent} · Malzeme artışı %${input.materialCostShockPercent} · Tahsilat gecikmesi ${input.collectionDelayDays} gün
Teslim gecikmesi ${input.deliveryDelayDays} gün · Kur etkisi ${formatMoney(report.plan.fxShockCostTry)}
Finansman ${formatMoney(report.plan.financingCostTry)} · Doğrudan gider ${formatMoney(report.plan.totalDirectCostTry)}
${report.reasons.join("\n")}
${impactNote(order,partner,report)}
${report.pending.join(" · ")}

1. KARAR DURUMU: ${report.headline}
- Sipariş Toplamı: ${order.totalRevenueTry.toLocaleString("tr-TR")} TL (${order.quantity} adet)
- İş Bölümü: ${lead.alias} (${leadUnits} adet) + ${
    partnerUnits && partner ? `${partner.alias} (${partnerUnits} adet)` : "Alt atölye seçilmedi"
  }

2. KABUL VE KALİTE KAPISI:
- Standart: ${order.toleranceSpec}
- Numune Durumu: ${
    partnerUnits && partner
      ? partner.sampleApproved
        ? `ONAYLI (${partner.sampleNote})`
        : "ONAYSIZ — SERİ ÜRETİME GEÇİLEMEZ"
      : "Tekil üretim"
  }

3. FİNANSAL ÖN KOŞULLAR VE STRES SONUCU:
- Seçilen Başlangıç Avansı: %${input.advancePercent} (${report.plan.advanceAmountTry.toLocaleString("tr-TR")} TL)
- Asgari Gereken Avans (Limit: ${lead.cashLimitTry.toLocaleString("tr-TR")} TL): ${report.plan.minimumRequiredAdvanceTry.toLocaleString("tr-TR")} TL (%${report.plan.minimumRequiredAdvancePercent})
- Tepe Nakit Açığı: ${report.plan.peakCashNeedWithAdvanceTry.toLocaleString("tr-TR")} TL
- Finansman ve Şoklar Sonrası Net Katkı: ${report.plan.netContributionAfterFinanceAndShockTry.toLocaleString("tr-TR")} TL

4. İNSAN ONAYI BEKLEYEN AÇIK KONULAR (${openClauses.length} adet):
${
  openClauses.length > 0
    ? openClauses.map((c) => `- [ ] ${c.label}: ${c.negotiationQuestion ?? c.value}`).join("\n")
    : "- Tüm kritik maddeler operatör tarafından onaylandı."
}`;

  function closeDialog() {
    copyRevision.current++;
    setCopyStatus("");
    onClose();
  }

  async function handleCopy() {
    const revision = ++copyRevision.current;
    try {
      await navigator.clipboard.writeText(summaryText);
      if (revision === copyRevision.current) setCopyStatus("Tutanak kopyalandı.");
    } catch {
      if (revision === copyRevision.current) setCopyStatus("Kopyalama başarısız. Tutanak metnini seçip kopyalayın.");
    }
  }

  return (
    <dialog ref={dialogRef} className="summary-dialog" aria-labelledby="summary-title"
      onCancel={(event) => { event.preventDefault(); closeDialog(); }}>
      <div className="panel-heading">
        <div>
          <h2 id="summary-title"><FileText size={18} /> İş bölümü tutanağı</h2>
          <p>Varsayımsal hesap · Sorumlulukların ve açık konuların kaydı</p>
        </div>
        <button type="button" aria-label="Tutanağı kapat" className="icon-button" onClick={closeDialog}><X size={18} /></button>
      </div>
      <dl className="summary-metrics">
        <div><dt>Karar</dt><dd>{report.status === "ACCEPT" && !report.operationallyReady ? "Teyit bekliyor" : decisionLabels[report.status]}</dd></div>
        <div><dt>Asgari avans</dt><dd>{formatMoney(report.plan.minimumRequiredAdvanceTry)} (%{formatNumber(report.plan.minimumRequiredAdvancePercent)})</dd></div>
        <div><dt>Açık konular</dt><dd>{openClauses.length} madde onay bekliyor</dd></div>
      </dl>
      <pre className="summary-text">{summaryText}</pre>
      <p className="panel-footnote" role="status">{copyStatus}</p>
      <div className="summary-actions">
        <button className="secondary-button" onClick={() => { onSave(summaryText); setCopyStatus("Karar geçmişine eklendi."); }}>Kararı kaydet</button>
        <button type="button" className="secondary-button" onClick={() => window.print()}><Printer size={16} /> Yazdır / PDF</button>
        <button type="button" className="primary-button" onClick={handleCopy}>
          {copyStatus === "Tutanak kopyalandı." ? <Check size={16} /> : <Copy size={16} />} Tutanağı kopyala
        </button>
      </div>
    </dialog>
  );
}

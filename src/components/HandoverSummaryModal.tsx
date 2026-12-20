"use client";

import { useState } from "react";
import { Check, Copy, FileText, Printer, X } from "lucide-react";
import type {
  DecisionReport,
  OrderRequirement,
  StressScenarioInput,
  WorkshopPartner,
} from "@/types/domain";

interface HandoverSummaryModalProps {
  open: boolean;
  onClose: () => void;
  order: OrderRequirement;
  lead: WorkshopPartner;
  partner: WorkshopPartner | null;
  input: StressScenarioInput;
  report: DecisionReport;
}

export function HandoverSummaryModal({
  open,
  onClose,
  order,
  lead,
  partner,
  input,
  report,
}: HandoverSummaryModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const leadUnits = partner ? order.quantity - input.subcontractorUnits : order.quantity;
  const openClauses = order.extractedClauses.filter((c) => !c.verifiedByHuman);

  const summaryText = `İŞ BÖLÜMÜ, KABUL VE AÇIK KONULAR TUTANAĞI (BAĞLAYICI OLMAYAN TASLAK)
Tarih: 20.12.2026 | Talep Kodu: ${order.code}
Uyarı: Bu çıktı noter onaylı sözleşme veya finansal taahhüt yerine geçmez.

1. KARAR DURUMU: ${report.headline}
- Sipariş Toplamı: ${order.totalRevenueTry.toLocaleString("tr-TR")} TL (${order.quantity} adet)
- İş Bölümü: ${lead.alias} (${leadUnits} adet) + ${
    partner ? `${partner.alias} (${input.subcontractorUnits} adet)` : "Alt atölye seçilmedi"
  }

2. KABUL VE KALİTE KAPISI:
- Standart: ${order.toleranceSpec}
- Numune Durumu: ${
    partner
      ? partner.sampleApproved
        ? `ONAYLI (${partner.sampleNote})`
        : "ONAYSIZ — SERİ ÜRETİME GEÇİLEMEZ"
      : "Tekil üretim"
  }

3. FİNANSAL ÖN KOŞULLAR VE STRES SONUCU:
- Seçilen Başlangıç Avansı: %${input.advancePercent} (${report.sharedPlan.advanceAmountTry.toLocaleString("tr-TR")} TL)
- Asgari Gereken Avans (Limit: ${lead.cashLimitTry.toLocaleString("tr-TR")} TL): ${report.sharedPlan.minimumRequiredAdvanceTry.toLocaleString("tr-TR")} TL (%${report.sharedPlan.minimumRequiredAdvancePercent})
- Tepe Nakit Açığı: ${report.sharedPlan.peakCashNeedWithAdvanceTry.toLocaleString("tr-TR")} TL
- Finansman ve Şoklar Sonrası Net Katkı: ${report.sharedPlan.netContributionAfterFinanceAndShockTry.toLocaleString("tr-TR")} TL

4. İNSAN ONAYI BEKLEYEN AÇIK KONULAR (${openClauses.length} adet):
${
  openClauses.length > 0
    ? openClauses.map((c) => `- [ ] ${c.label}: ${c.negotiationQuestion ?? c.value}`).join("\n")
    : "- Tüm kritik maddeler operatör tarafından onaylandı."
}`;

  async function handleCopy() {
    await navigator.clipboard.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-obsidian-850">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                İş Bölümü & Açık Konular Tutanağı
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bağlayıcı sözleşme değildir · Sorumlu, numune kabulü ve avans şartlarını kayıt altına alır.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-obsidian-900">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Karar</p>
            <p className="mt-0.5 text-xs font-bold text-slate-900 dark:text-white">
              {report.status === "ACCEPT"
                ? "KOŞULLU KABUL"
                : report.status === "NEGOTIATE_ADVANCE"
                  ? "AVANS İSTE"
                  : "REDDET / DUR"}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-obsidian-900">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Asgari Avans</p>
            <p className="mt-0.5 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
              {(report.sharedPlan.minimumRequiredAdvanceTry / 1_000_000).toFixed(2)}M ₺ (%
              {report.sharedPlan.minimumRequiredAdvancePercent})
            </p>
          </div>
          <div className="col-span-2 rounded-xl bg-slate-50 p-3 sm:col-span-1 dark:bg-obsidian-900">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Açık Madde</p>
            <p className="mt-0.5 font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
              {openClauses.length} onay bekliyor
            </p>
          </div>
        </div>

        <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:border-white/[0.08] dark:bg-obsidian-950 dark:text-slate-300">
          {summaryText}
        </pre>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
          >
            <Printer className="h-4 w-4" />
            Yazdır / PDF
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Kopyalandı" : "Tutanağı Kopyala"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}

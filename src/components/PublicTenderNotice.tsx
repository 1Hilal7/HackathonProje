"use client";

import { Scale } from "lucide-react";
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
    <div className="rounded-2xl border border-indigo-500/30 bg-indigo-50/70 p-5 shadow-sm dark:bg-indigo-950/30">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
          <Scale className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-indigo-950 dark:text-indigo-200">
            4734 & MAİUY (09.05.2026) Kamu Mevzuat Kontrolü
          </h3>
          <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/70">
            İş ortaklığı zorunlu kuralları, alternatif belge yolu ve teminat yükü
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-indigo-200/70 bg-white/90 p-3.5 dark:border-indigo-400/20 dark:bg-obsidian-900/70">
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            MAİUY 27/1-ç Alternatifi
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Özel imalatta iş deneyimi yerine geçerli{" "}
            <strong>TOBB Kapasite Raporu</strong> yeterli olabilir. Ana firma belgesi:{" "}
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {lead.publicProfile?.capacityReportValid ? "Geçerli" : "Eksik"}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200/70 bg-white/90 p-3.5 dark:border-indigo-400/20 dark:bg-obsidian-900/70">
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            MAİUY 37/4 Pilot Şartı
          </p>
          <p className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-300">
            Eşik: {(order.publicRules.minExperienceTry / 1_000_000).toFixed(1)}M ₺ · Toplam:{" "}
            {(combinedExp / 1_000_000).toFixed(1)}M ₺
          </p>
          <p
            className={`mt-1 text-xs font-bold ${
              pilotRuleOk
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {pilotRuleOk ? "Pilot hisse & deneyim uyumlu" : "Pilot/deneyim koşulu yetersiz"}
          </p>
        </div>

        <div className="rounded-xl border border-indigo-200/70 bg-white/90 p-3.5 dark:border-indigo-400/20 dark:bg-obsidian-900/70">
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            Teminat (4734 m.33 & 43)
          </p>
          <p className="mt-1 font-mono text-xs text-slate-700 dark:text-slate-200">
            Geçici (%3): {tempGuarantee.toLocaleString("tr-TR")} ₺
            <br />
            Kesin (%6): {perfGuarantee.toLocaleString("tr-TR")} ₺
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            6 ay %3 örnek komisyon: {sampleSixMonthFee.toLocaleString("tr-TR")} ₺
          </p>
        </div>
      </div>
    </div>
  );
}

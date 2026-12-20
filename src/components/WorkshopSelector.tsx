"use client";

import { CheckCircle2, Clock, Factory, MapPin, ShieldCheck, ShieldX } from "lucide-react";
import type { WorkshopPartner } from "@/types/domain";

interface WorkshopSelectorProps {
  lead: WorkshopPartner;
  candidates: WorkshopPartner[];
  selectedPartnerId: string | null;
  totalRequiredHours: number;
  subcontractorUnits: number;
  onSelectPartner: (id: string) => void;
  isPublicTender: boolean;
}

export function WorkshopSelector({
  lead,
  candidates,
  selectedPartnerId,
  totalRequiredHours,
  subcontractorUnits,
  onSelectPartner,
  isPublicTender,
}: WorkshopSelectorProps) {
  const selectedPartner = candidates.find((c) => c.id === selectedPartnerId) ?? null;
  const leadAllocated = Math.max(0, totalRequiredHours - subcontractorUnits);
  const leadPct = Math.min(100, (leadAllocated / totalRequiredHours) * 100);
  const subPct = Math.min(100 - leadPct, (subcontractorUnits / totalRequiredHours) * 100);

  return (
    <div className="space-y-6">
      {/* Görsel Kapasite Dağılım Çubuğu */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-obsidian-850 dark:shadow-card-dark">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Toplam Tezgâh Saati Dağılımı ({totalRequiredHours.toLocaleString("tr-TR")} saat)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kapasite teyidi yıllık rapora değil, üretim sorumlusunun 24 saatlik vardiya teyidine dayanır.
            </p>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
              Firma A: {leadAllocated}s
            </span>
            <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  selectedPartner?.sampleApproved ? "bg-emerald-500" : "bg-red-500"
                }`}
              />
              Seçilen Fason: {subcontractorUnits}s
            </span>
          </div>
        </div>

        <div className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-obsidian-950">
          <div
            className="bg-sky-500 transition-all duration-300"
            style={{ width: `${leadPct}%` }}
          />
          <div
            className={`transition-all duration-300 ${
              selectedPartner?.sampleApproved ? "bg-emerald-500" : "bg-red-500"
            }`}
            style={{ width: `${subPct}%` }}
          />
        </div>
      </div>

      {/* 3 Firma Kartı */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Firma A: Ana Üretici */}
        <div className="rounded-2xl border border-sky-500/30 bg-white p-5 shadow-sm dark:bg-obsidian-850 dark:shadow-card-dark">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:text-sky-300">
              <Factory className="h-3.5 w-3.5" />
              Ana Üretici (Sözleşme Sahibi)
            </span>
          </div>
          <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
            {lead.alias}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            <MapPin className="h-3.5 w-3.5" />
            {lead.region} · {lead.machineSpec}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-obsidian-900/70">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Teyitli Saat</p>
              <p className="mt-0.5 font-mono text-base font-bold text-slate-900 dark:text-white">
                {lead.confirmedAvailableHours} s
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-obsidian-900/70">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Nakit Limiti</p>
              <p className="mt-0.5 font-mono text-base font-bold text-sky-600 dark:text-sky-400">
                {(lead.cashLimitTry / 1_000_000).toFixed(1)}M ₺
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-obsidian-900/70">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Normal / Ek Vardiya</p>
              <p className="mt-0.5 font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                4.000 / 6.500 ₺
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-obsidian-900/70">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Teslim Geçmişi</p>
              <p className="mt-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                18/19 lot
              </p>
            </div>
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            {lead.capacityValidUntil}
          </p>
        </div>

        {/* Fason Adayları (B & C) */}
        {candidates.map((partner) => {
          const isSelected = selectedPartnerId === partner.id;
          const approved = partner.sampleApproved;

          return (
            <button
              key={partner.id}
              type="button"
              onClick={() => onSelectPartner(partner.id)}
              className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition ${
                isSelected
                  ? approved
                    ? "border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500/60 dark:bg-emerald-500/[0.06] dark:shadow-glow-emerald"
                    : "border-red-500 bg-red-50/40 ring-1 ring-red-500/60 dark:bg-red-500/[0.06] dark:shadow-glow-red"
                  : "border-slate-200/90 bg-white hover:border-slate-300 dark:border-white/[0.08] dark:bg-obsidian-850 dark:hover:border-white/20"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  {approved ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Numune Onaylı
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-1 text-[11px] font-bold text-red-700 dark:text-red-300">
                      <ShieldX className="h-3.5 w-3.5" />
                      Onaysız — Elenir
                    </span>
                  )}

                  <span
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                      isSelected
                        ? approved
                          ? "bg-emerald-600 text-white"
                          : "bg-red-600 text-white"
                        : "bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400"
                    }`}
                  >
                    {isSelected ? "Seçili" : "Seç"}
                  </span>
                </div>

                <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                  {partner.alias}
                </h3>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5" />
                  {partner.region} · {partner.machineSpec}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-obsidian-900/70">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">Teyitli Saat</p>
                    <p className="mt-0.5 font-mono text-base font-bold text-slate-900 dark:text-white">
                      {partner.confirmedAvailableHours} s
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-obsidian-900/70">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">İşleme Bedeli</p>
                    <p className="mt-0.5 font-mono text-base font-bold text-slate-900 dark:text-white">
                      {partner.unitProcessingCostTry.toLocaleString("tr-TR")} ₺
                    </p>
                  </div>
                </div>

                <div
                  className={`mt-3 rounded-xl p-2.5 text-xs ${
                    approved
                      ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                      : "bg-red-500/10 text-red-800 dark:text-red-300"
                  }`}
                >
                  <span className="flex items-start gap-1.5">
                    {approved ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <ShieldX className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{partner.sampleNote}</span>
                  </span>
                </div>

                {isPublicTender && partner.publicProfile && (
                  <p className="mt-2.5 rounded-lg border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-1.5 font-mono text-[11px] text-indigo-700 dark:text-indigo-300">
                    TOBB Raporu:{" "}
                    {partner.publicProfile.capacityReportValid ? "Geçerli" : "Süresi Dolmuş"} · Deneyim:{" "}
                    {(partner.publicProfile.workExperienceTry / 1_000_000).toFixed(1)}M ₺
                  </p>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
                <span>{partner.onTimeDeliveryRate}</span>
                <span className="font-mono">{partner.capacityValidUntil.split("(")[0].trim()}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

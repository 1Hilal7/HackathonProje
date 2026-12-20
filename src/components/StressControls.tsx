"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";
import type { StressScenarioInput } from "@/types/domain";

interface StressControlsProps {
  input: StressScenarioInput;
  maxSubcontractorUnits: number;
  minAdvancePercent: number;
  onChange: (next: StressScenarioInput) => void;
}

interface SliderRowProps {
  label: string;
  valueText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  accentHex: string;
  badgeClass: string;
  hintLeft?: string;
  hintRight?: string;
  onChange: (val: number) => void;
}

function SliderRow({
  label,
  valueText,
  value,
  min,
  max,
  step,
  accentHex,
  badgeClass,
  hintLeft,
  hintRight,
  onChange,
}: SliderRowProps) {
  const pct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {label}
        </span>
        <span
          className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${badgeClass}`}
        >
          {valueText}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="executive-slider"
        style={{
          color: accentHex,
          background: `linear-gradient(to right, ${accentHex} 0%, ${accentHex} ${pct}%, rgba(148,163,184,0.22) ${pct}%, rgba(148,163,184,0.22) 100%)`,
        }}
      />
      {(hintLeft || hintRight) && (
        <div className="flex justify-between font-mono text-[10px] text-slate-400 dark:text-slate-500">
          <span>{hintLeft}</span>
          <span>{hintRight}</span>
        </div>
      )}
    </div>
  );
}

export function StressControls({
  input,
  maxSubcontractorUnits,
  minAdvancePercent,
  onChange,
}: StressControlsProps) {
  const update = <K extends keyof StressScenarioInput>(
    key: K,
    value: StressScenarioInput[K]
  ) => {
    onChange({ ...input, [key]: value });
  };

  const hasShock =
    input.materialCostShockPercent > 0 ||
    input.collectionDelayDays > 0 ||
    input.deliveryDelayDays > 0;

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-obsidian-850 dark:shadow-card-dark">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Canlı Senaryo & Stres Testi
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Parametreleri oynatarak karar değişimini anlık görün
            </p>
          </div>
        </div>

        {hasShock && (
          <button
            type="button"
            onClick={() =>
              onChange({
                ...input,
                materialCostShockPercent: 0,
                collectionDelayDays: 0,
                deliveryDelayDays: 0,
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
          >
            <RotateCcw className="h-3 w-3" />
            Şoku Sıfırla
          </button>
        )}
      </div>

      {/* Grup 1: Nakit & Üretim Kaldıracı */}
      <div className="space-y-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-white/[0.05] dark:bg-obsidian-900/60">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
          Nakit & Kapasite Kaldıracı
        </p>

        <SliderRow
          label="Başlangıç Avansı"
          valueText={`%${input.advancePercent}`}
          value={input.advancePercent}
          min={0}
          max={40}
          step={1}
          accentHex={input.advancePercent >= minAdvancePercent ? "#10b981" : "#f59e0b"}
          badgeClass={
            input.advancePercent >= minAdvancePercent
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
          }
          hintLeft="%0 (Avanssız)"
          hintRight={`Min. Eşik: %${minAdvancePercent}`}
          onChange={(v) => update("advancePercent", v)}
        />

        <SliderRow
          label="Fasona Aktarılan Adet"
          valueText={`${input.subcontractorUnits} adet`}
          value={input.subcontractorUnits}
          min={0}
          max={maxSubcontractorUnits}
          step={50}
          accentHex="#38bdf8"
          badgeClass="bg-sky-500/15 text-sky-700 dark:text-sky-300"
          hintLeft="0 (Tümü A)"
          hintRight={`Maks: ${maxSubcontractorUnits}`}
          onChange={(v) => update("subcontractorUnits", v)}
        />
      </div>

      {/* Grup 2: Risk Şokları */}
      <div className="mt-3.5 space-y-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-white/[0.05] dark:bg-obsidian-900/60">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
          Piyasa & Operasyon Şokları
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SliderRow
            label="Malzeme Artışı"
            valueText={`+%${input.materialCostShockPercent}`}
            value={input.materialCostShockPercent}
            min={0}
            max={25}
            step={5}
            accentHex="#f59e0b"
            badgeClass="bg-amber-500/15 text-amber-700 dark:text-amber-300"
            onChange={(v) => update("materialCostShockPercent", v)}
          />

          <SliderRow
            label="Tahsilat Gecikmesi"
            valueText={`+${input.collectionDelayDays} gün`}
            value={input.collectionDelayDays}
            min={0}
            max={60}
            step={10}
            accentHex="#f97316"
            badgeClass="bg-orange-500/15 text-orange-700 dark:text-orange-300"
            onChange={(v) => update("collectionDelayDays", v)}
          />

          <SliderRow
            label="Teslimat Cezası"
            valueText={`${input.deliveryDelayDays} gün`}
            value={input.deliveryDelayDays}
            min={0}
            max={20}
            step={5}
            accentHex="#ef4444"
            badgeClass="bg-red-500/15 text-red-700 dark:text-red-300"
            onChange={(v) => update("deliveryDelayDays", v)}
          />

          <SliderRow
            label="Yıllık Faiz Oranı"
            valueText={`%${input.annualInterestRatePercent}`}
            value={input.annualInterestRatePercent}
            min={24}
            max={60}
            step={6}
            accentHex="#94a3b8"
            badgeClass="bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-200"
            onChange={(v) => update("annualInterestRatePercent", v)}
          />
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Factory,
  FileSearch,
  LayoutDashboard,
  Leaf,
  Moon,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Sun,
  TrendingUp,
} from "lucide-react";
import { CashflowChart } from "@/components/CashflowChart";
import { ClauseVerifier } from "@/components/ClauseVerifier";
import { HandoverSummaryModal } from "@/components/HandoverSummaryModal";
import { PublicTenderNotice } from "@/components/PublicTenderNotice";
import { StressControls } from "@/components/StressControls";
import { WorkshopSelector } from "@/components/WorkshopSelector";
import { SAMPLE_ORDERS, SAMPLE_WORKSHOPS } from "@/data/sampleScenarios";
import { evaluateOrderDecision } from "@/lib/decisionEngine";
import type { ExtractedClause, OrderRequirement, StressScenarioInput } from "@/types/domain";

type ActiveTab = "cockpit" | "clauses" | "workshops";
type PresetId = "no_advance" | "normal_25" | "shock_reject" | "unapproved_c" | "custom";

function formatM(val: number): string {
  return `${(val / 1_000_000).toFixed(2)}M ₺`;
}

function formatTry(val: number): string {
  return `${val.toLocaleString("tr-TR")} ₺`;
}

function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <rect width="28" height="28" rx="8" fill="#10B981" fillOpacity="0.14" />
      <rect
        x="0.5"
        y="0.5"
        width="27"
        height="27"
        rx="7.5"
        stroke="#10B981"
        strokeOpacity="0.35"
      />
      <path
        d="M8.5 14L12.5 10L16.5 14L12.5 18L8.5 14Z"
        stroke="#34D399"
        strokeWidth="1.8"
      />
      <path
        d="M13.5 14L17.5 10L21.5 14L17.5 18L13.5 14Z"
        stroke="#38BDF8"
        strokeWidth="1.8"
      />
    </svg>
  );
}

export default function HomePage() {
  const [darkMode, setDarkMode] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>("cockpit");
  const [orders, setOrders] = useState<OrderRequirement[]>(SAMPLE_ORDERS);
  const [activeOrderId, setActiveOrderId] = useState<string>(SAMPLE_ORDERS[0].id);
  const [activePreset, setActivePreset] = useState<PresetId>("normal_25");
  const [showHandoverModal, setShowHandoverModal] = useState(false);

  const lead = SAMPLE_WORKSHOPS[0];
  const candidates = SAMPLE_WORKSHOPS.slice(1);

  const [stressInput, setStressInput] = useState<StressScenarioInput>({
    advancePercent: 25,
    subcontractorUnits: 400,
    annualInterestRatePercent: 48,
    materialCostShockPercent: 0,
    collectionDelayDays: 0,
    deliveryDelayDays: 0,
    fxOpenExposureEur: 0,
    fxShockTryPerEur: 0,
    selectedPartnerId: "firm-b",
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === activeOrderId) ?? orders[0],
    [orders, activeOrderId]
  );

  const selectedPartner = useMemo(
    () => candidates.find((c) => c.id === stressInput.selectedPartnerId) ?? null,
    [candidates, stressInput.selectedPartnerId]
  );

  const report = useMemo(
    () => evaluateOrderDecision(activeOrder, lead, selectedPartner, stressInput),
    [activeOrder, lead, selectedPartner, stressInput]
  );

  function handleToggleClauseVerify(clauseId: string) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id !== activeOrder.id
          ? o
          : {
              ...o,
              extractedClauses: o.extractedClauses.map((c) =>
                c.id === clauseId ? { ...c, verifiedByHuman: !c.verifiedByHuman } : c
              ),
            }
      )
    );
  }

  function handleReplaceClauses(newClauses: ExtractedClause[]) {
    setOrders((prev) =>
      prev.map((o) =>
        o.id !== activeOrder.id ? o : { ...o, extractedClauses: newClauses }
      )
    );
  }

  function handleStressChange(next: StressScenarioInput) {
    setActivePreset("custom");
    setStressInput(next);
  }

  function applyPreset(preset: Exclude<PresetId, "custom">) {
    setActivePreset(preset);
    if (preset === "no_advance") {
      setStressInput({
        advancePercent: 0,
        subcontractorUnits: 400,
        annualInterestRatePercent: 48,
        materialCostShockPercent: 0,
        collectionDelayDays: 0,
        deliveryDelayDays: 0,
        fxOpenExposureEur: 0,
        fxShockTryPerEur: 0,
        selectedPartnerId: "firm-b",
      });
    } else if (preset === "normal_25") {
      setStressInput({
        advancePercent: 25,
        subcontractorUnits: 400,
        annualInterestRatePercent: 48,
        materialCostShockPercent: 0,
        collectionDelayDays: 0,
        deliveryDelayDays: 0,
        fxOpenExposureEur: 0,
        fxShockTryPerEur: 0,
        selectedPartnerId: "firm-b",
      });
    } else if (preset === "shock_reject") {
      setStressInput({
        advancePercent: 25,
        subcontractorUnits: 400,
        annualInterestRatePercent: 48,
        materialCostShockPercent: 10,
        collectionDelayDays: 30,
        deliveryDelayDays: 0,
        fxOpenExposureEur: 0,
        fxShockTryPerEur: 0,
        selectedPartnerId: "firm-b",
      });
    } else if (preset === "unapproved_c") {
      setStressInput({
        advancePercent: 25,
        subcontractorUnits: 400,
        annualInterestRatePercent: 48,
        materialCostShockPercent: 0,
        collectionDelayDays: 0,
        deliveryDelayDays: 0,
        fxOpenExposureEur: 0,
        fxShockTryPerEur: 0,
        selectedPartnerId: "firm-c",
      });
    }
  }

  const limitUsagePct = Math.min(
    130,
    Math.round((report.sharedPlan.peakCashNeedWithAdvanceTry / lead.cashLimitTry) * 100)
  );
  const contributionDelta =
    report.sharedPlan.contributionBeforeFinanceTry -
    report.soloPlan.contributionBeforeFinanceTry;

  const statusConfig =
    report.status === "ACCEPT"
      ? {
          shell:
            "border-emerald-500/35 bg-gradient-to-br from-emerald-500/[0.11] via-white to-white dark:from-emerald-500/[0.12] dark:via-obsidian-850 dark:to-obsidian-850 dark:shadow-glow-emerald",
          dot: "bg-emerald-500",
          badge: "bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/30 dark:text-emerald-300",
          label: "KOŞULLU KABUL",
          icon: <CheckCircle2 className="h-5 w-5 text-emerald-500" />,
        }
      : report.status === "NEGOTIATE_ADVANCE"
        ? {
            shell:
              "border-amber-500/40 bg-gradient-to-br from-amber-500/[0.11] via-white to-white dark:from-amber-500/[0.12] dark:via-obsidian-850 dark:to-obsidian-850 dark:shadow-glow-amber",
            dot: "bg-amber-500",
            badge: "bg-amber-500/15 text-amber-800 ring-1 ring-amber-500/35 dark:text-amber-300",
            label: "AVANS İSTE",
            icon: <AlertTriangle className="h-5 w-5 text-amber-500" />,
          }
        : {
            shell:
              "border-red-500/40 bg-gradient-to-br from-red-500/[0.11] via-white to-white dark:from-red-500/[0.12] dark:via-obsidian-850 dark:to-obsidian-850 dark:shadow-glow-red",
            dot: "bg-red-500",
            badge: "bg-red-500/15 text-red-700 ring-1 ring-red-500/35 dark:text-red-300",
            label: "REDDET · DUR",
            icon: <AlertOctagon className="h-5 w-5 text-red-500" />,
          };

  const presets: Array<{ id: Exclude<PresetId, "custom">; num: string; label: string }> = [
    { id: "no_advance", num: "01", label: "Avans Yok (%0)" },
    { id: "normal_25", num: "02", label: "%25 Avans (Kabul)" },
    { id: "shock_reject", num: "03", label: "Maliyet & Vade Şoku" },
    { id: "unapproved_c", num: "04", label: "Onaysız Firma C" },
  ];

  return (
    <div className="bg-grid-pattern flex min-h-screen">
      {/* Sol Executive Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200/80 bg-white/80 p-4 backdrop-blur-xl lg:flex dark:border-white/[0.07] dark:bg-obsidian-900/90">
        <div className="space-y-6">
          {/* Marka */}
          <div className="flex items-center gap-2.5 px-1">
            <BrandMark />
            <div>
              <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                KOBİ-Konsorsiyum
              </p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Ortak Üretim Karar Motoru
              </p>
            </div>
          </div>

          {/* Ana Menü */}
          <div className="space-y-1">
            <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Çalışma Alanı
            </p>
            <button
              type="button"
              onClick={() => setActiveTab("cockpit")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                activeTab === "cockpit"
                  ? "bg-slate-900 text-white shadow-sm dark:bg-white/[0.09] dark:text-white"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-200"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutDashboard className="h-4 w-4 text-emerald-500" />
                Karar Kokpiti
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("clauses")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                activeTab === "clauses"
                  ? "bg-slate-900 text-white shadow-sm dark:bg-white/[0.09] dark:text-white"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-200"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <FileSearch className="h-4 w-4 text-sky-500" />
                Şartname & Kanıtlar
              </span>
              {report.unverifiedCriticalCount > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                  {report.unverifiedCriticalCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("workshops")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                activeTab === "workshops"
                  ? "bg-slate-900 text-white shadow-sm dark:bg-white/[0.09] dark:text-white"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-200"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Factory className="h-4 w-4 text-indigo-400" />
                Atölye Ağı & Kapasite
              </span>
              <span className="font-mono text-[10px] text-slate-400">3</span>
            </button>
          </div>

          {/* Sipariş Dosyası Seçici */}
          <div className="space-y-1.5">
            <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Aktif Talep Dosyası
            </p>
            {orders.map((order) => {
              const isActive = order.id === activeOrder.id;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => setActiveOrderId(order.id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    isActive
                      ? "border-emerald-500/40 bg-emerald-500/[0.08] dark:border-emerald-500/35 dark:bg-emerald-500/[0.08]"
                      : "border-slate-200/70 bg-white/50 hover:border-slate-300 dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/15"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      {order.channel === "private_rfq" ? "ÖZEL RFQ" : "KAMU 4734"}
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      12.0M ₺
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {order.title}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sidebar Alt Bilgi */}
        <div className="space-y-3 border-t border-slate-200/80 pt-4 dark:border-white/[0.07]">
          <button
            type="button"
            onClick={() => setShowHandoverModal(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
          >
            <ClipboardList className="h-4 w-4" />
            İş Bölümü Tutanağı
          </button>
          <div className="rounded-xl border border-slate-200/70 bg-slate-50/80 p-2.5 text-[11px] leading-snug text-slate-500 dark:border-white/[0.06] dark:bg-obsidian-950/60 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Temsili Sentetik Demo
            </span>
            <br />
            Fon tutma, kredi notu veya canlı kurum API iddiası yoktur.
          </div>
        </div>
      </aside>

      {/* Sağ Ana Çalışma Alanı */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Üst Komut Çubuğu */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl dark:border-white/[0.07] dark:bg-obsidian-900/85">
          <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="lg:hidden">
                <BrandMark />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200">
                    {activeOrder.code.split(" ")[0]}
                  </span>
                  <h1 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                    {activeOrder.title}
                  </h1>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {activeOrder.buyerMaskedName} ·{" "}
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                    {activeOrder.quantity} adet · {formatM(activeOrder.totalRevenueTry)} ·{" "}
                    {activeOrder.deliveryDays}g teslim
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                title={darkMode ? "Açık Tema" : "Koyu Tema"}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-white/10 dark:bg-obsidian-800 dark:text-slate-300 dark:hover:bg-obsidian-750"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setShowHandoverModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-100 lg:hidden dark:border-white/10 dark:bg-obsidian-800 dark:text-white"
              >
                <ClipboardList className="h-4 w-4 text-emerald-500" />
                Tutanak
              </button>
            </div>
          </div>

          {/* Mobil Sekme Barı */}
          <div className="flex gap-1 overflow-x-auto border-t border-slate-200/70 px-4 py-2 lg:hidden dark:border-white/[0.06]">
            {(
              [
                { id: "cockpit", label: "Karar Kokpiti" },
                { id: "clauses", label: "Şartname & Kanıtlar" },
                { id: "workshops", label: "Atölye Ağı" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  activeTab === t.id
                    ? "bg-emerald-600 text-white"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </header>

        {/* Ana İçerik */}
        <main className="mx-auto w-full max-w-[1380px] flex-1 space-y-5 p-4 sm:p-6">
          {/* 4 Adımlık Sahne Demo Şeridi */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white/90 p-2 shadow-sm dark:border-white/[0.07] dark:bg-obsidian-850/90">
            <div className="flex items-center gap-2 pl-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                180 sn Sunum Akışı
              </span>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-1.5 sm:flex sm:flex-none sm:flex-wrap">
              {presets.map((p) => {
                const isSelected = activePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p.id)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      isSelected
                        ? "bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-950"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06]"
                    }`}
                  >
                    <span
                      className={`font-mono text-[10px] font-bold ${
                        isSelected
                          ? "text-emerald-400 dark:text-emerald-700"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {p.num}
                    </span>
                    <span>{p.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 1: KARAR KOKPİTİ */}
          {activeTab === "cockpit" && (
            <div className="space-y-5">
              {/* Hero Karar Banner + 3 Büyük KPI */}
              <section
                className={`rounded-2xl border p-5 transition-all duration-300 sm:p-6 ${statusConfig.shell}`}
              >
                <div className="grid grid-cols-1 items-center gap-6 xl:grid-cols-12">
                  {/* Sol: Karar Özeti */}
                  <div className="space-y-3 xl:col-span-6">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-extrabold tracking-wide ${statusConfig.badge}`}
                      >
                        <span
                          className={`h-2 w-2 animate-pulse rounded-full ${statusConfig.dot}`}
                        />
                        {statusConfig.label}
                      </span>
                      {report.unverifiedCriticalCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("clauses")}
                          className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-500/25 dark:text-amber-300"
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          {report.unverifiedCriticalCount} kritik madde onay bekliyor
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                      {report.headline}
                    </h2>

                    <div className="space-y-1.5">
                      {report.reasons.slice(0, 2).map((reason, i) => (
                        <p
                          key={i}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300"
                        >
                          <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{reason}</span>
                        </p>
                      ))}
                      {report.negotiationSuggestions[0] && (
                        <p className="flex items-start gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                          <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                          <span>{report.negotiationSuggestions[0]}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Sağ: 3 Dev Finansal KPI Kartı */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 xl:col-span-6">
                    {/* KPI 1: Net Katkı */}
                    <div className="rounded-xl border border-slate-200/80 bg-white/90 p-4 dark:border-white/[0.08] dark:bg-obsidian-900/80">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Net Katkı (Faiz Sonrası)
                      </p>
                      <p
                        className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                          report.sharedPlan.netContributionAfterFinanceAndShockTry > 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-red-600 dark:text-red-400"
                        }`}
                      >
                        {report.sharedPlan.netContributionAfterFinanceAndShockTry > 0 ? "+" : ""}
                        {(
                          report.sharedPlan.netContributionAfterFinanceAndShockTry / 1000
                        ).toLocaleString("tr-TR")}
                        K ₺
                      </p>
                      <p className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        Tekli plana göre{" "}
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {contributionDelta >= 0 ? "+" : ""}
                          {(contributionDelta / 1000).toLocaleString("tr-TR")}K ₺
                        </span>
                      </p>
                    </div>

                    {/* KPI 2: Tepe Nakit Açığı & Limit Çubuğu */}
                    <div className="rounded-xl border border-slate-200/80 bg-white/90 p-4 dark:border-white/[0.08] dark:bg-obsidian-900/80">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Tepe Nakit / Limit
                      </p>
                      <p
                        className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                          report.sharedPlan.exceedsCashLimit
                            ? "text-red-600 dark:text-red-400"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {(report.sharedPlan.peakCashNeedWithAdvanceTry / 1_000_000).toFixed(2)}M ₺
                      </p>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            report.sharedPlan.exceedsCashLimit
                              ? "bg-red-500"
                              : limitUsagePct > 85
                                ? "bg-amber-500"
                                : "bg-emerald-500"
                          }`}
                          style={{ width: `${Math.min(100, limitUsagePct)}%` }}
                        />
                      </div>
                      <p className="mt-1 flex justify-between font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        <span>Limit: 8.0M ₺</span>
                        <span
                          className={
                            report.sharedPlan.exceedsCashLimit ? "font-bold text-red-500" : ""
                          }
                        >
                          %{limitUsagePct}
                        </span>
                      </p>
                    </div>

                    {/* KPI 3: Asgari Avans Eşiği */}
                    <div className="rounded-xl border border-slate-200/80 bg-white/90 p-4 dark:border-white/[0.08] dark:bg-obsidian-900/80">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Asgari Avans Eşiği
                      </p>
                      <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                        %{report.sharedPlan.minimumRequiredAdvancePercent}
                      </p>
                      <p className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        En az{" "}
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {formatM(report.sharedPlan.minimumRequiredAdvanceTry)}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Ana Bento Grid (Sol 7: Grafik + Kıyaslama, Sağ 5: Atölye Seçici + Stres Kontrol + Sürdürülebilirlik) */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Sol 7 Sütun */}
                <div className="space-y-5 lg:col-span-7">
                  {/* Nakit Akışı Grafiği */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-obsidian-850 dark:shadow-card-dark">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          Gün Bazlı Kümülatif Nakit Bakiyesi
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Kırmızı kesikli çizgi {(lead.cashLimitTry / 1_000_000).toFixed(1)}M ₺ nakit limitini temsil eder
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-obsidian-900 dark:text-slate-200">
                          Avans: {formatM(report.sharedPlan.advanceAmountTry)}
                        </span>
                        <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-amber-700 dark:border-white/10 dark:bg-obsidian-900 dark:text-amber-300">
                          Faiz: -{formatTry(report.sharedPlan.financingCostTry)}
                        </span>
                      </div>
                    </div>

                    <CashflowChart
                      timeline={report.sharedPlan.timeline}
                      limitTry={lead.cashLimitTry}
                      exceedsLimit={report.sharedPlan.exceedsCashLimit}
                    />
                  </div>

                  {/* Kıyaslama Bento Kartı: Tek Başına vs Ortak Üretim */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-obsidian-850 dark:shadow-card-dark">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                          <TrendingUp className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            Maliyet & Katkı Kıyaslaması
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Sabit genel gider ve vergi hariç doğrudan sipariş ekonomisi
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      {/* Tek Başına */}
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.06] dark:bg-obsidian-900/60">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            Tek Başına (Ek Vardiya)
                          </span>
                          <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-400">
                            %{report.soloPlan.contributionMarginPercent} marj
                          </span>
                        </div>

                        <div className="mt-3 space-y-2 text-xs">
                          <div className="flex justify-between text-slate-500 dark:text-slate-400">
                            <span>Doğrudan Gider</span>
                            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                              {formatM(report.soloPlan.totalDirectCostTry)}
                            </span>
                          </div>
                          <div className="flex justify-between text-slate-500 dark:text-slate-400">
                            <span>Ek Vardiya Maliyeti</span>
                            <span className="font-mono font-semibold text-red-600 dark:text-red-400">
                              {formatM(report.soloPlan.incrementalProcessingCostTry)}
                            </span>
                          </div>
                          <div className="flex justify-between text-slate-500 dark:text-slate-400">
                            <span>Finansman Öncesi Katkı</span>
                            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                              {formatTry(report.soloPlan.contributionBeforeFinanceTry)}
                            </span>
                          </div>
                          <div className="flex justify-between text-slate-500 dark:text-slate-400">
                            <span>Faiz + Ceza</span>
                            <span className="font-mono text-amber-600 dark:text-amber-400">
                              -
                              {formatTry(
                                report.soloPlan.financingCostTry +
                                  report.soloPlan.penaltyCostTry
                              )}
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-slate-200 pt-2 font-bold dark:border-white/10">
                            <span className="text-slate-700 dark:text-slate-200">Net Sonuç</span>
                            <span
                              className={`font-mono ${
                                report.soloPlan.netContributionAfterFinanceAndShockTry > 0
                                  ? "text-slate-900 dark:text-white"
                                  : "text-red-500"
                              }`}
                            >
                              {formatTry(
                                report.soloPlan.netContributionAfterFinanceAndShockTry
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Ortak Üretim */}
                      <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/[0.05] p-4 dark:border-emerald-500/30 dark:bg-emerald-500/[0.06]">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                            Ortak Üretim (A + {selectedPartner?.alias.split("—")[0].trim() ?? "—"})
                          </span>
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                            %{report.sharedPlan.contributionMarginPercent} marj
                          </span>
                        </div>

                        <div className="mt-3 space-y-2 text-xs">
                          <div className="flex justify-between text-slate-600 dark:text-slate-300">
                            <span>Doğrudan Gider</span>
                            <span className="font-mono font-semibold text-slate-900 dark:text-white">
                              {formatM(report.sharedPlan.totalDirectCostTry)}
                            </span>
                          </div>
                          <div className="flex justify-between text-slate-600 dark:text-slate-300">
                            <span>Fason İşleme Bedeli</span>
                            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                              {formatM(report.sharedPlan.incrementalProcessingCostTry)}
                            </span>
                          </div>
                          <div className="flex justify-between text-slate-600 dark:text-slate-300">
                            <span>Finansman Öncesi Katkı</span>
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {formatTry(report.sharedPlan.contributionBeforeFinanceTry)}
                            </span>
                          </div>
                          <div className="flex justify-between text-slate-600 dark:text-slate-300">
                            <span>Faiz + Ceza</span>
                            <span className="font-mono text-amber-600 dark:text-amber-400">
                              -
                              {formatTry(
                                report.sharedPlan.financingCostTry +
                                  report.sharedPlan.penaltyCostTry
                              )}
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-emerald-500/20 pt-2 font-bold">
                            <span className="text-slate-900 dark:text-white">Net Sonuç</span>
                            <span
                              className={`font-mono ${
                                report.sharedPlan.netContributionAfterFinanceAndShockTry > 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-red-500"
                              }`}
                            >
                              {formatTry(
                                report.sharedPlan.netContributionAfterFinanceAndShockTry
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sağ 5 Sütun */}
                <div className="space-y-5 lg:col-span-5">
                  {/* Hızlı Fason Atölye Seçici */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-obsidian-850 dark:shadow-card-dark">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Seçili Fason Atölye
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("workshops")}
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        Tüm detaylar
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {candidates.map((c) => {
                        const selected = stressInput.selectedPartnerId === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              handleStressChange({ ...stressInput, selectedPartnerId: c.id })
                            }
                            className={`rounded-xl border p-3 text-left transition ${
                              selected
                                ? c.sampleApproved
                                  ? "border-emerald-500 bg-emerald-500/10"
                                  : "border-red-500 bg-red-500/10"
                                : "border-slate-200/80 bg-slate-50/70 hover:border-slate-300 dark:border-white/[0.07] dark:bg-obsidian-900/60"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-900 dark:text-white">
                                {c.alias.split("—")[0].trim()}
                              </span>
                              {c.sampleApproved ? (
                                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                              ) : (
                                <ShieldX className="h-4 w-4 text-red-500" />
                              )}
                            </div>
                            <p className="mt-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                              {c.confirmedAvailableHours}s ·{" "}
                              {c.unitProcessingCostTry.toLocaleString("tr-TR")} ₺
                            </p>
                            <p
                              className={`mt-0.5 text-[10px] font-semibold ${
                                c.sampleApproved
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-red-600 dark:text-red-400"
                              }`}
                            >
                              {c.sampleApproved ? "Numune Onaylı" : "Numune Yok (Elenir)"}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Stres Kontrolleri */}
                  <StressControls
                    input={stressInput}
                    maxSubcontractorUnits={Math.min(
                      activeOrder.quantity,
                      selectedPartner?.confirmedAvailableHours ?? 400
                    )}
                    minAdvancePercent={report.sharedPlan.minimumRequiredAdvancePercent}
                    onChange={handleStressChange}
                  />

                  {/* Sürdürülebilirlik & Lojistik Şeridi */}
                  <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-obsidian-850 dark:shadow-card-dark">
                    <div className="mb-3 flex items-center gap-2">
                      <Leaf className="h-4 w-4 text-emerald-500" />
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        Dürüst Verimlilik & Lojistik Göstergesi
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-obsidian-900/70">
                        <p className="text-[10px] text-slate-500">Kapasite</p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-white">
                          %{report.sustainabilityMetrics.capacityUtilizationPercent}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-obsidian-900/70">
                        <p className="text-[10px] text-slate-500">Malzeme Verimi</p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 dark:text-white">
                          %{report.sustainabilityMetrics.materialYieldPercent}
                        </p>
                      </div>
                      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5">
                        <p className="text-[10px] text-amber-800 dark:text-amber-300">
                          Ara Sevkiyat
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-bold text-amber-900 dark:text-amber-200">
                          +{report.sustainabilityMetrics.tonKmDeltaPercent}%
                        </p>
                        <p className="font-mono text-[9px] text-amber-700 dark:text-amber-300/80">
                          {report.sustainabilityMetrics.baseTonKm}→
                          {report.sustainabilityMetrics.sharedTonKm} t·km
                        </p>
                      </div>
                    </div>
                    <p className="mt-2.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                      {report.sustainabilityMetrics.honestNote}
                    </p>
                  </div>
                </div>
              </div>

              {activeOrder.channel === "public_tender" && (
                <PublicTenderNotice
                  order={activeOrder}
                  lead={lead}
                  partner={selectedPartner}
                />
              )}
            </div>
          )}

          {/* TAB 2: ŞARTNAME & KANITLAR */}
          {activeTab === "clauses" && (
            <ClauseVerifier
              rawDocumentText={activeOrder.rawDocumentText}
              clauses={activeOrder.extractedClauses}
              onToggleVerify={handleToggleClauseVerify}
              onReplaceClauses={handleReplaceClauses}
            />
          )}

          {/* TAB 3: ATÖLYE AĞI & KAPASİTE */}
          {activeTab === "workshops" && (
            <div className="space-y-6">
              <WorkshopSelector
                lead={lead}
                candidates={candidates}
                selectedPartnerId={stressInput.selectedPartnerId}
                totalRequiredHours={activeOrder.quantity * activeOrder.hoursPerUnit}
                subcontractorUnits={stressInput.subcontractorUnits}
                onSelectPartner={(id) =>
                  handleStressChange({ ...stressInput, selectedPartnerId: id })
                }
                isPublicTender={activeOrder.channel === "public_tender"}
              />
              {activeOrder.channel === "public_tender" && (
                <PublicTenderNotice
                  order={activeOrder}
                  lead={lead}
                  partner={selectedPartner}
                />
              )}
            </div>
          )}
        </main>
      </div>

      <HandoverSummaryModal
        open={showHandoverModal}
        onClose={() => setShowHandoverModal(false)}
        order={activeOrder}
        lead={lead}
        partner={selectedPartner}
        input={stressInput}
        report={report}
      />
    </div>
  );
}

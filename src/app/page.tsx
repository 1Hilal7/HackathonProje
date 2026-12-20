"use client";

import { OrderEditor, type Scan } from "@/components/OrderEditor";
import { fields, type Field, type Draft } from "@/lib/rfq";
import { useEffect, useState } from "react";
import { CalendarDays, Clock3, Package, Wallet } from "lucide-react";
import { ClauseVerifier } from "@/components/ClauseVerifier";
import { DecisionCockpit } from "@/components/DecisionCockpit";
import { formatMillions, formatNumber } from "@/components/decisionPresentation";
import { HandoverSummaryModal } from "@/components/HandoverSummaryModal";
import { PublicTenderNotice } from "@/components/PublicTenderNotice";
import { WorkshopSelector } from "@/components/WorkshopSelector";
import { Actions, Comparison } from "@/components/DecisionTools";
import { PartnerEditor } from "@/components/PartnerEditor";
import { views, WorkspaceShell, type WorkspaceView } from "@/components/WorkspaceShell";
import { SAMPLE_ORDERS, SAMPLE_WORKSHOPS } from "@/data/sampleScenarios";
import { evaluateOrderDecision } from "@/lib/decisionEngine";
import type { WorkshopPartner, ExtractedClause, StressScenarioInput } from "@/types/domain";

const [lead, ...samples] = SAMPLE_WORKSHOPS;

const standardInput: StressScenarioInput = {
  advancePercent: 25,
  subcontractorUnits: 400,
  annualInterestRatePercent: 48,
  materialCostShockPercent: 0,
  collectionDelayDays: 0,
  deliveryDelayDays: 0,
  fxOpenExposureEur: 0,
  fxShockTryPerEur: 0,
  selectedPartnerId: "firm-b",
};

const presets = [
  { id: "no_advance", label: "Peşin ödeme yok", input: { ...standardInput, advancePercent: 0 } },
  { id: "normal_25", label: "%25 avans", input: standardInput },
  { id: "shock_reject", label: "%25 avans · Malzeme +%10 · Ödeme 30 gün geç", input: { ...standardInput, materialCostShockPercent: 10, collectionDelayDays: 30 } },

] as const;

const storageKey = "kobi.workspace.v1";
interface Scenario {
  input: StressScenarioInput;
  preset: string;
  baseline?: StressScenarioInput;
}
interface RecordEntry { orderId: string; date: string; text: string }

export default function HomePage() {
  const [view, setView] = useState<WorkspaceView>("tender");
  const [orders, setOrders] = useState(SAMPLE_ORDERS);
  const [scan, setScan] = useState<Scan | null>(null);
  const [activeOrderId, setActiveOrderId] = useState(SAMPLE_ORDERS[0].id);
  const [showSummary, setShowSummary] = useState(false);
  const [candidates, setCandidates] = useState(samples);
  const [editing, setEditing] = useState<WorkshopPartner | "new" | null>(null);
  const [scenarios, setScenarios] = useState<Record<string, Scenario>>({});
  const [history, setHistory] = useState<RecordEntry[]>([]);
  const [, refreshTime] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => refreshTime(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const [ready, setReady] = useState(false);
  const [warning, setWarning] = useState("");
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw);
        if (!saved.orders?.length || !saved.candidates?.length || !saved.scenarios || !Array.isArray(saved.history)) throw Error();
        setOrders(saved.orders);
        setCandidates(saved.candidates);
        setScenarios(saved.scenarios);
        setActiveOrderId(saved.activeOrderId);
        setHistory(saved.history);
      }
      setReady(true);
    } catch {
      setWarning("Yerel kayıt okunamadı. Değişiklikler yalnızca bu oturumda geçerli.");
    }
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ orders, candidates, scenarios, activeOrderId, history }));
      setWarning("");
    } catch {
      setWarning("Tarayıcı kaydı başarısız. Son değişiklikler yalnızca bu oturumda geçerli.");
    }
  }, [ready, orders, candidates, scenarios, activeOrderId, history]);

  const order = orders.find(item => item.id === activeOrderId) ?? orders[0];
  const scenario = scenarios[order.id] ?? { input: standardInput, preset: "normal_25" };
  const { input, preset: activePreset } = scenario;
  const partner = candidates.find(item => item.id === input.selectedPartnerId) ?? null;
  const report = evaluateOrderDecision(order, lead, partner, input);
  const baseline = scenario.baseline ?? { ...standardInput, subcontractorUnits: order.custom
    ? Math.max(0, order.quantity - Math.floor(lead.confirmedAvailableHours / order.hoursPerUnit)) : 400 };
  const baseReport = evaluateOrderDecision(order, lead, candidates.find(w => w.id === baseline.selectedPartnerId) ?? null, baseline);
  const comparisons = candidates.map(workshop => ({
    workshop, plan: evaluateOrderDecision(order, lead, workshop, { ...input, selectedPartnerId: workshop.id }).sharedPlan,
  }));
  const ranked = comparisons.filter(item => item.plan.feasibleCapacity && item.plan.netContributionAfterFinanceAndShockTry > 0)
    .sort((a,b) => Number(a.plan.exceedsCashLimit) - Number(b.plan.exceedsCashLimit) ||
      b.plan.netContributionAfterFinanceAndShockTry - a.plan.netContributionAfterFinanceAndShockTry);
  const best = ranked[0];

  function navigate(next: WorkspaceView) {
    setEditing(null);
    setView(next);
    document.getElementById("main-content")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function toggleClause(clauseId: string) {
    setOrders((current) => current.map((item) => item.id === order.id ? {
      ...item,
      extractedClauses: item.extractedClauses.map((clause) => clause.id === clauseId
        ? { ...clause, verifiedByHuman: !clause.verifiedByHuman } : clause),
    } : item));
  }

  function replaceClauses(clauses: ExtractedClause[], source: string, draft: Draft, analysisMode = "Manuel giriş") {
    const id = crypto.randomUUID();
    setScan({ draft, order: {
      ...order, analysisMode, evidence: draft, id, code: "S-" + id.slice(0,6), title: "Yeni üretim talebi", buyerMaskedName: "Belirtilmedi",
      channel: "private_rfq", publicRules: undefined, rawDocumentText: source, extractedClauses: clauses,
    } });
  }

  function newTender() {
    const draft = Object.fromEntries(Object.keys(fields).map(key => [key, { value: "", quote: "" }])) as Draft;
    replaceClauses((["permission","paymentAfterAcceptanceDays","penalty","toleranceSpec","sampleRule","drawingReleaseRule"] as Field[]).map(key => ({
      id: key, label: fields[key], value: "", sourceQuote: "", sourceRef: "Manuel giriş", severity: "critical", verifiedByHuman: false,
    })), "", draft);
  }

  function editOrder() {
    const values = { ...order, penalty: order.penaltyRatePerDay * 100,
      permission: order.subcontractingAllowed === null ? "" : order.subcontractingAllowed ? "yes" : "no" };
    const draft = Object.fromEntries((Object.keys(fields) as Field[]).map(key => [key, {
      value: String(values[key] ?? ""), model: order.evidence?.[key]?.model, quote: order.evidence?.[key]?.quote ?? order.extractedClauses.find(c => c.id === key)?.sourceQuote ?? "",
    }])) as Draft;
    setScan({ order, draft });
  }

  if (scan) return <main className="work-content"><OrderEditor scan={scan} cancel={() => setScan(null)}
    save={next => {
      setOrders(current => [...current.filter(item => item.id !== next.id), next]);
      setActiveOrderId(next.id);
      const previous = scenarios[next.id]?.input;
      const units = Math.max(0, next.quantity - Math.floor(lead.confirmedAvailableHours / next.hoursPerUnit));
      const updated = { ...(previous ?? standardInput), subcontractorUnits: previous && next.quantity === order.quantity && next.hoursPerUnit === order.hoursPerUnit ? previous.subcontractorUnits : units };
      setScenarios(current => ({ ...current, [next.id]: { input: updated, preset: "custom" } }));
      setScan(null);
      navigate("workshops");
    }} /></main>;

  function changeInput(next: StressScenarioInput) {
    setScenarios(current => ({ ...current, [order.id]: { ...scenario, input: next, preset: "custom" } }));
  }

  function selectPartner(id: string) {
    changeInput({ ...input, selectedPartnerId: id });
  }

  const tenderNotice = order.channel === "public_tender"
    ? <PublicTenderNotice order={order} lead={lead} partner={partner} /> : null;

  return (
    <>
      <WorkspaceShell view={view} onView={navigate} order={order} orders={orders}
        onOrder={id => { setEditing(null); setActiveOrderId(id); }} openClauses={report.unverifiedCriticalCount}
        onSummary={() => setShowSummary(true)}>
        {view === "tender" ? <div className="tender-start">
          <h1 id="page-title">İhalenize uygun üretici bulun</h1>
          <p>Şartnameyi yapıştırın, çıkan bilgileri kontrol edin ve üretim ortaklarını karşılaştırın.</p>
          <section className="panel">
            <ClauseVerifier standalone key={order.id} rawDocumentText="" isCustomSource={false} order={order}
              clauses={[]} onToggleVerify={toggleClause} onReplaceClauses={replaceClauses} />
            <button className="secondary-button" onClick={newTender}>Metin olmadan elle gir</button>
          </section>
          <p>Yalnızca örnek firmalar ve bu tarayıcıya eklediğiniz şirketler karşılaştırılır. Kamu ihalesi yeterliliği ayrıca incelenmelidir.</p>
          <button className="secondary-button" onClick={() => navigate("workshops")}>
            {order.custom ? "Kayıtlı" : "Örnek"} dosyanın firmalarını gör · {order.title} →
          </button>
        </div> : <section className="page-heading" aria-labelledby="page-title">
          <div>
            <h1 id="page-title">{views.find(item => item.id === view)?.label}</h1>
            <p className="order-title">{order.title}</p>
          </div>
          <dl className="order-facts">
            <div><dt><Package size={14} /> Miktar</dt><dd>{formatNumber(order.quantity)} adet</dd></div>
            <div><dt><Wallet size={14} /> Sipariş tutarı</dt><dd>{formatMillions(order.totalRevenueTry)}</dd></div>
            <div><dt><CalendarDays size={14} /> Teslim</dt><dd>{order.deliveryDays} gün</dd></div>
            <div><dt><Clock3 size={14} /> Ödeme vadesi</dt><dd>Kabul +{order.paymentAfterAcceptanceDays} gün</dd></div>
          </dl>
        </section>}

        {warning && <p role="alert" className="text-risk">{warning}</p>}
        {view === "cockpit" && <div className="overview-line">
          <span>{order.custom ? "Yerel talep · Örnek ana üretici" : "Üretim dağılımı"}</span>
          <span>{report.plan === report.sharedPlan ? partner?.alias.split(" — ")[0] + " · " + input.subcontractorUnits + " adet" : "Tekli plan"}</span>
          <button onClick={() => navigate("workshops")}>Üretim planını incele →</button>
          <button onClick={() => navigate("records")}>Karar ve işlemler →</button>
        </div>}
        {view === "finance" && <>
          <div className="tool-row"><span>Başlangıç · %{baseline.advancePercent} avans · {baseline.subcontractorUnits} adet fason · Güncel profiller</span>
            <button className="secondary-button" onClick={() => setScenarios(current => ({ ...current, [order.id]: { ...scenario, baseline: input } }))}>Güncel ayarları başlangıç yap</button></div>
          <Comparison baseline={baseReport} current={report} />
        </>}
        {view === "records" && <>
          <Actions key={order.id} report={report} order={order} navigate={navigate} />
          <div className="tool-row"><button className="primary-button" onClick={() => setShowSummary(true)}>Güncel raporu aç ve kaydet</button></div>
          <section className="panel actions"><h2>Kaydedilmiş kararlar</h2>
            {!history.some(entry => entry.orderId === order.id) && <p>Bu sipariş için kayıt yok.</p>}
            {history.filter(entry => entry.orderId === order.id).map((entry,index) => <details key={index}><summary>{entry.date}</summary><pre className="summary-text">{entry.text}</pre></details>)}
          </section>
        </>}
        {["cockpit","finance","impact"].includes(view) && (
          <>
            <DecisionCockpit view={view}
              order={order} lead={lead} partner={partner} input={input} report={report}
              presets={presets} activePreset={activePreset}
              onPreset={(id) => {
                const preset = presets.find((item) => item.id === id);
                if (preset) {
                  const { advancePercent, materialCostShockPercent, collectionDelayDays } = preset.input;
                  const updated = { ...input, advancePercent, materialCostShockPercent, collectionDelayDays };
                  setScenarios(current => ({ ...current, [order.id]: { ...scenario, input: updated, preset: preset.id } }));
                }
              }}
              onChange={changeInput} onNavigate={navigate}
            />

            {tenderNotice}
          </>
        )}
        {view === "clauses" && (
          <>
          <div className="tool-row">
          <button className="primary-button" onClick={newTender}>+ Yeni ihale veya sipariş</button>
          {order.custom && <button className="secondary-button" onClick={editOrder}>Sipariş girdilerini düzenle</button>}
          <span>Tarayıcıda yerel kayıt</span></div>
          <div className="order-list">{orders.map(item => <button key={item.id} aria-pressed={order.id === item.id} onClick={() => setActiveOrderId(item.id)}>
            <span>{item.title}</span><strong>{formatNumber(item.totalRevenueTry)} ₺</strong></button>)}</div>
          <ClauseVerifier key={order.id} rawDocumentText={order.rawDocumentText}
            isCustomSource={Boolean(order.custom)} order={order}
            clauses={order.extractedClauses} onToggleVerify={toggleClause} onReplaceClauses={replaceClauses} /></>
        )}
        {view === "workshops" && (
          <>
            {!editing && <section className="panel matches">
              <h2>Hangi firmayla çalışabilirim?</h2>
              {order.channel === "public_tender" && <p>Kamu ihalesi için bu liste yalnızca üretim ön değerlendirmesidir. İhale yeterliliği uzman incelemesi gerektirir.</p>}
              <p>Ana üretici örnek Firma A. {input.subcontractorUnits ? `Ortağa ayrılan miktar ${formatNumber(input.subcontractorUnits)} adet.` : "Ortağa pay ayrılmadı. Aşağıdaki miktar ayarından pay verebilirsiniz."} Makine ve teknik şartları ayrıca doğrulayın.</p>
              {[...ranked, ...comparisons.filter(row => !ranked.includes(row))].map(row => {
                const { workshop, plan } = row;
                const net = plan.netContributionAfterFinanceAndShockTry;
                return <article key={workshop.id}>
                  <div><strong>{workshop.alias.split(" — ")[0]} · {workshop.region}</strong>
                    <p>{workshop.localProfile ? "Kayıtlı" : "Örnek"} · {workshop.machineSpec}</p>
                    <p className={ranked.includes(row) && !plan.exceedsCashLimit ? "text-success" : "text-risk"}>
                      {!plan.feasibleCapacity ? plan.capacityReason : net <= 0 ? "Pozitif katkı sağlamıyor" : plan.exceedsCashLimit ? "Nakit limiti aşılıyor" : "Kapasite ve nakit limiti uygun"}
                      {plan.feasibleCapacity && ` · Net katkı ${formatNumber(net)} ₺`}
                    </p>
                  </div>
                  <button className="secondary-button" onClick={() => { selectPartner(workshop.id); navigate("cockpit"); }}>Planı incele</button>
                </article>;
              })}
              <button className="secondary-button" onClick={() => navigate("clauses")}>Şartnameyi kontrol et</button>
            </section>}
            {editing ? <PartnerEditor profile={editing === "new" ? undefined : editing} cancel={() => setEditing(null)} save={profile => {
              setCandidates(current => [...current.filter(w => w.id !== profile.id), profile]);
              setOrders(current => current.map(item => ({ ...item, technicalApprovals: item.technicalApprovals?.filter(id => id !== profile.id) })));
              setEditing(null);
            }} /> : <div className="tool-row"><button className="primary-button" onClick={() => setEditing("new")}>+ Üretim ortağı ekle</button>
              {best ? <button className="secondary-button" onClick={() => selectPartner(best.workshop.id)}>
                {best.workshop.alias.split(" — ")[0]} · {formatNumber(best.plan.netContributionAfterFinanceAndShockTry)} ₺ net · {best.plan.exceedsCashLimit ? "Ek avans gerekli" : "Limit içinde en yüksek ortak katkı"}
              </button> : <span>Bu dağılımda uygun ve pozitif katkılı ortak yok.</span>}</div>}
            {(order.custom || candidates.some(w => w.localProfile)) && <section className="panel">
              <p>{order.toleranceSpec} · Rev. {order.revision} · {order.sampleRule}</p>
              {[lead,...candidates].filter(w => order.custom || w.localProfile).map(w => <label key={w.id} className="block">
                <input type="checkbox" checked={order.technicalApprovals?.includes(w.id) ?? false}
                  onChange={event => {
                    const approvals = new Set(order.technicalApprovals);
                    if (event.target.checked) approvals.add(w.id);
                    else approvals.delete(w.id);
                    setOrders(current => current.map(item => item.id === order.id ? { ...item, technicalApprovals: [...approvals] } : item));
                  }} /> {w.alias.split(" — ")[0]} için teknik şartı ve numune koşulunu kontrol ettim
              </label>)}
            </section>}
            <WorkshopSelector onEdit={w => { setEditing(w); window.scrollTo(0,0); }} input={input} order={order} lead={lead} candidates={candidates} selectedPartner={partner}
              subcontractorUnits={input.subcontractorUnits} report={report}
              onSelectPartner={selectPartner} onChangeUnits={(subcontractorUnits) => changeInput({ ...input, subcontractorUnits })} />
            {tenderNotice}
          </>
        )}
      </WorkspaceShell>
      <HandoverSummaryModal onSave={text => setHistory(current => [{ orderId: order.id, date: new Date().toLocaleString("tr-TR"), text }, ...current])} open={showSummary} onClose={() => setShowSummary(false)}
        order={order} lead={lead} partner={partner} input={input} report={report} />
    </>
  );
}

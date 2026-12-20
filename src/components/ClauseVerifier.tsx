"use client";

import type { Draft } from "@/lib/rfq";
import { useEffect, useRef, useState } from "react";
import { Check, FileSearch, FileText, ScanText } from "lucide-react";
import type { ExtractedClause, OrderRequirement } from "@/types/domain";

interface ClauseVerifierProps {
  standalone?: boolean;
  rawDocumentText: string;
  isCustomSource: boolean;
  order: OrderRequirement;
  clauses: ExtractedClause[];
  onToggleVerify: (id: string) => void;
  onReplaceClauses: (clauses: ExtractedClause[], source: string, draft: Draft, mode: string) => void;
}

const severityLabels = { critical: "Kritik", warning: "Uyarı", info: "Bilgi" };
const severityTones = { critical: "risk", warning: "warning", info: "neutral" };

export function ClauseVerifier({
  standalone, rawDocumentText, isCustomSource, order, clauses, onToggleVerify, onReplaceClauses,
}: ClauseVerifierProps) {
  const [customText, setCustomText] = useState("");
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const [consent, setConsent] = useState(false);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);
  const verifiedCount = clauses.filter((clause) => clause.verifiedByHuman).length;

  async function handleExtract() {
    const source = customText.trim();
    if (!source || loading) return;
    setLoading(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/extract-rfq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: source, consent }),
      });
      const data = await response.json();
      if (!active.current) return;
      if (response.ok && Array.isArray(data.clauses)) {
        onReplaceClauses(data.clauses, source, data.draft, data.mode);
        setFeedback({ text: "Maddeler çıkarıldı. Kaynak alıntılarını kontrol edip doğrulayın." });
        setEditing(false);
      } else {
        setFeedback({ text: data.error ?? "Çıkarım yapılamadı.", error: true });
      }
    } catch {
      setFeedback({ text: "Bağlantı hatası. Metni yeniden taramayı deneyin.", error: true });
    } finally {
      setConsent(false);
      setLoading(false);
    }
  }

  const entryForm = (<form className="source-form" onSubmit={(event) => { event.preventDefault(); void handleExtract(); }}>
              <label htmlFor="clause-source">Talep veya şartname metni</label>
              <textarea id="clause-source" rows={7} value={customText} onChange={(event) => { setCustomText(event.target.value); setConsent(false); }}
                placeholder="İncelemek istediğiniz metni buraya yapıştırın." disabled={loading} />
              <label><input type="checkbox" checked={consent} disabled={loading} onChange={event => setConsent(event.target.checked)} /> Metni analiz için Meta’ya göndermeye yetkiliyim ve onaylıyorum.</label>
              <button className="primary-button" type="submit" disabled={loading || !customText.trim()}>
                {loading ? "Analiz sürüyor…" : consent ? "Meta ile analiz et" : "Şartları çıkar ve incele"}
              </button>
            </form>);
  if (standalone) return <div>{entryForm}{feedback?.error && <p role="alert" className="text-risk">{feedback.text}</p>}</div>;

  return (
    <>
      <section className="panel requirement-strip" aria-label="Sipariş gereksinimleri">
        <dl>
          <div><dt>Alıcı</dt><dd>{order.buyerMaskedName}</dd></div>
          <div><dt>Teknik şart</dt><dd>{order.toleranceSpec}</dd></div>
          <div><dt>Çizim paylaşımı</dt><dd>{order.drawingReleaseRule}</dd></div>
        </dl>
      </section>
      <div className="evidence-grid">
        <section className="panel evidence-source">
          <div className="panel-heading">
            <div><h2><FileText size={18} /> Kaynak metin</h2><p>{isCustomSource ? order.analysisMode ?? "Yerel sipariş" : "Sentetik örnek şartname"}</p></div>
            <button type="button" className="secondary-button" aria-expanded={editing} disabled={loading}
              onClick={() => setEditing((value) => !value)}>
              <ScanText size={16} /> {editing ? "İptal" : "Yeni metin tara"}
            </button>
          </div>
          {editing ? (
            entryForm
          ) : <pre className="source-text">{rawDocumentText || "Manuel giriş · Kaynak metin yok"}</pre>}
          {(editing || isCustomSource) &&
            <p className="panel-footnote">Kural tabanlı tarama sonrası sipariş değerlerini doğrulayın.</p>}
          {feedback && <p role={feedback.error ? "alert" : "status"}
            className={`panel-note tone-${feedback.error ? "risk" : "success"}`}>{feedback.text}</p>}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div><h2><FileSearch size={18} /> İncelenecek maddeler</h2><p>Kaynak alıntısını kontrol edip maddeyi doğrulayın.</p></div>
            <span className="verification-count">{verifiedCount}/{clauses.length} doğrulandı</span>
          </div>
          <div className="evidence-list">
            {clauses.map((clause) => (
              <article key={clause.id} className="evidence-item">
                <div className="evidence-title">
                  <div><h3>{clause.label}</h3><span className={`evidence-severity tone-${severityTones[clause.severity]}`}>{severityLabels[clause.severity]}</span></div>
                  <button type="button" className="secondary-button" aria-pressed={clause.verifiedByHuman}
                    aria-label={`${clause.label} doğrulaması`} onClick={() => onToggleVerify(clause.id)}>
                    <Check size={15} /> {clause.verifiedByHuman ? "Doğrulandı" : "Doğrula"}
                  </button>
                </div>
                <p className="evidence-value">{clause.value}</p>
                <blockquote>{clause.sourceQuote || "Alıntı yok"} <cite>{clause.sourceRef}</cite></blockquote>
                {clause.negotiationQuestion && <p className="evidence-question"><strong>Müzakere notu</strong> {clause.negotiationQuestion}</p>}
              </article>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

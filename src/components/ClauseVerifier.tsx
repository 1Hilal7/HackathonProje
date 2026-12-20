"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  FileText,
  Info,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { ExtractedClause } from "@/types/domain";

interface ClauseVerifierProps {
  rawDocumentText: string;
  clauses: ExtractedClause[];
  onToggleVerify: (id: string) => void;
  onReplaceClauses: (clauses: ExtractedClause[]) => void;
}

export function ClauseVerifier({
  rawDocumentText,
  clauses,
  onToggleVerify,
  onReplaceClauses,
}: ClauseVerifierProps) {
  const [customText, setCustomText] = useState("");
  const [showCustomBox, setShowCustomBox] = useState(false);
  const [loading, setLoading] = useState(false);
  const [extractInfo, setExtractInfo] = useState<string | null>(null);

  const verifiedCount = clauses.filter((c) => c.verifiedByHuman).length;

  async function handleExtract() {
    if (!customText.trim()) return;
    setLoading(true);
    setExtractInfo(null);
    try {
      const res = await fetch("/api/extract-rfq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: customText }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.clauses)) {
        onReplaceClauses(data.clauses);
        setExtractInfo(data.notice ?? "Kaynak cümleler çıkarıldı.");
        setShowCustomBox(false);
      } else {
        setExtractInfo(data.error ?? "Çıkarım yapılamadı.");
      }
    } catch {
      setExtractInfo("Bağlantı hatası.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Sol: Orijinal Belge & Canlı RFQ Analizörü */}
      <div className="space-y-4 lg:col-span-5">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-obsidian-850 dark:shadow-card-dark">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Kaynak Talep / Şartname Metni
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Her çıkarım doğrudan bu metinden alıntılanır
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowCustomBox((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {showCustomBox ? "Örneğe Dön" : "Yeni Metin Tara"}
            </button>
          </div>

          {showCustomBox ? (
            <div className="space-y-3">
              <textarea
                rows={9}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Örn: Alt yüklenici izni, ödeme vadesi (kabulden 45 gün sonra), günlük binde 2 gecikme cezası içeren yeni bir RFQ veya şartname metni yapıştırın..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-white/10 dark:bg-obsidian-950 dark:text-slate-200"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  İnsan onayı olmadan kritik koşul onaylı sayılmaz.
                </span>
                <button
                  type="button"
                  disabled={loading || !customText.trim()}
                  onClick={handleExtract}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                >
                  {loading ? "Taranıyor..." : "Şartları Çıkar"}
                </button>
              </div>
            </div>
          ) : (
            <pre className="whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-700 dark:border-white/[0.06] dark:bg-obsidian-950/80 dark:text-slate-300">
              {rawDocumentText}
            </pre>
          )}
        </div>
      </div>

      {/* Sağ: Kanıt & İnsan Onayı Kartları */}
      <div className="lg:col-span-7">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-white/[0.08] dark:bg-obsidian-850 dark:shadow-card-dark">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <FileSearch className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Çıkarılan Kanıtlar & İnsan Doğrulama Kapısı
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  AI yalnızca kaynak cümle çıkarır; kritik onayı insan operatör verir
                </p>
              </div>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-obsidian-900 dark:text-slate-300">
              {verifiedCount}/{clauses.length} Onaylı
            </span>
          </div>

          {extractInfo && (
            <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300">
              {extractInfo}
            </div>
          )}

          <div className="space-y-3">
            {clauses.map((clause) => {
              const severityBar =
                clause.severity === "critical"
                  ? "border-l-red-500"
                  : clause.severity === "warning"
                    ? "border-l-amber-500"
                    : "border-l-sky-500";

              const severityIcon =
                clause.severity === "critical" ? (
                  <ShieldAlert className="h-4 w-4 text-red-500" />
                ) : clause.severity === "warning" ? (
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                ) : (
                  <Info className="h-4 w-4 text-sky-500" />
                );

              return (
                <div
                  key={clause.id}
                  className={`rounded-xl border border-l-4 p-4 transition ${severityBar} ${
                    clause.verifiedByHuman
                      ? "border-slate-200/80 bg-slate-50/50 dark:border-white/[0.07] dark:bg-obsidian-900/50"
                      : "border-amber-400/50 bg-amber-50/40 dark:border-amber-500/30 dark:bg-amber-500/[0.06]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {severityIcon}
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {clause.label}
                        </span>
                        <span className="rounded-md bg-slate-200/70 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:bg-white/[0.07] dark:text-slate-400">
                          {clause.sourceRef}
                        </span>
                      </div>

                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {clause.value}
                      </p>

                      <blockquote className="rounded-lg bg-white/80 px-3 py-2 text-xs italic text-slate-600 dark:bg-obsidian-950/70 dark:text-slate-400">
                        “{clause.sourceQuote}”
                      </blockquote>

                      {clause.negotiationQuestion && (
                        <p className="text-xs text-sky-700 dark:text-sky-400">
                          <span className="font-semibold">Müzakere Sorusu:</span>{" "}
                          {clause.negotiationQuestion}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleVerify(clause.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                        clause.verifiedByHuman
                          ? "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                          : "bg-amber-500 text-slate-950 hover:bg-amber-400"
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {clause.verifiedByHuman ? "Onaylandı" : "Onayla"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

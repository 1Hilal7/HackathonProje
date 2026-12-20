import { NextResponse } from "next/server";
import type { ExtractedClause } from "@/types/domain";

/**
 * RFQ / Şartname metninden kaynak alıntılı şart çıkarımı yapan endpoint.
 * LLM API anahtarı bağlandığında gerçek model çağrısı buraya takılır;
 * anahtar yokken deterministik kural tabanlı çıkarım + insan onayı akışını çalıştırır.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { text?: string };
    const text = (body.text ?? "").trim();

    if (!text) {
      return NextResponse.json(
        { error: "Analiz edilecek RFQ veya şartname metni boş olamaz." },
        { status: 400 }
      );
    }

    const sentences = text
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 10);

    const findQuote = (patterns: RegExp[], fallback: string) => {
      const hit = sentences.find((s) => patterns.some((rx) => rx.test(s)));
      return hit ?? fallback;
    };

    const clauses: ExtractedClause[] = [];

    // 1. Fason / Dış Üretim / Konsorsiyum izni kontrolü
    const hasSubcontractMention = /fason|alt\s*y[uü]klenici|d[ıi][sş]\s*[uü]retim|konsorsiyum|i[sş]\s*ortakl[ıi][gğ][ıi]/i.test(
      text
    );
    const forbidsSubcontract = /alt\s*y[uü]klenici\s*(kullan[ıi]lamaz|yasak)|konsorsiyumlar\s*teklif\s*veremez/i.test(
      text
    );
    clauses.push({
      id: `ext-sub-${Date.now()}`,
      label: "Dış Üretim / Ortak Girişim İzni",
      value: forbidsSubcontract
        ? "Kısıtlı / Yasak (Kaynak cümleyi doğrulayın)"
        : hasSubcontractMention
          ? "Koşullu İzinli (Alıcı / İdare onayı aranır)"
          : "Metinde açık izin bulunamadı — Varsayılan olarak İZİNSİZ sayılır",
      sourceQuote: findQuote(
        [/fason/i, /alt\s*y[uü]klenici/i, /konsorsiyum/i, /ortakl/i],
        "Metinde açık alt yüklenici / fason maddesi tespit edilemedi."
      ),
      sourceRef: "Yüklenen Metin · Otomatik Tarama",
      severity: forbidsSubcontract || !hasSubcontractMention ? "critical" : "info",
      verifiedByHuman: false,
      negotiationQuestion:
        "Alıcı, çizim paylaşımı ve dış atölye üretimi için yazılı ön onay veriyor mu?",
    });

    // 2. Ödeme & Vade
    const paymentQuote = findQuote(
      [/[oö]deme/i, /vade/i, /avans/i, /kabul/i, /g[uü]n\s*sonra/i],
      "Açık ödeme vadesi bulunamadı — nakit takvimi belirsiz."
    );
    clauses.push({
      id: `ext-pay-${Date.now()}`,
      label: "Ödeme Vadesi & Avans",
      value: /avans/i.test(text)
        ? "Vadeli ödeme / Avans müzakereye açık"
        : "Avans belirtilmemiş (Nakit açığı riski)",
      sourceQuote: paymentQuote,
      sourceRef: "Yüklenen Metin · Ödeme Koşulu",
      severity: "warning",
      verifiedByHuman: false,
      negotiationQuestion:
        "Nakit limitini aşmamak için en az %21–%25 başlangıç avansı talep edilmeli mi?",
    });

    // 3. Gecikme cezası & Fiyat farkı
    const penaltyQuote = findQuote(
      [/ceza/i, /gecik/i, /binde/i, /fiyat\s*fark/i],
      "Gecikme cezası veya fiyat farkı maddesi metinde geçmedi."
    );
    clauses.push({
      id: `ext-pen-${Date.now()}`,
      label: "Cezai Şart / Fiyat Riski",
      value: /binde|ceza/i.test(text)
        ? "Günlük gecikme cezası maddesi tespit edildi"
        : "Cezai şart metinde açık değil — sözleşme taslağı istenmeli",
      sourceQuote: penaltyQuote,
      sourceRef: "Yüklenen Metin · Risk Taraması",
      severity: /binde|ceza|fiyat\s*fark/i.test(text) ? "critical" : "warning",
      verifiedByHuman: false,
      negotiationQuestion:
        "Numune onayında alıcıdan kaynaklanan beklemeler teslim süresine ekleniyor mu?",
    });

    return NextResponse.json({
      mode: process.env.LLM_API_KEY ? "llm_ready" : "deterministic_fallback",
      notice:
        "Her çıkarım kaynak cümle ile sunulur; insan onayı verilmeden kritik karar kilidi açılmaz.",
      clauses,
    });
  } catch {
    return NextResponse.json({ error: "İstek işlenemedi." }, { status: 400 });
  }
}

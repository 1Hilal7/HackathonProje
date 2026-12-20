import type { OrderRequirement, WorkshopPartner } from "@/types/domain";

export const SAMPLE_ORDERS: OrderRequirement[] = [
  {
    id: "rfq-cnc-841",
    title: "Seri CNC Hidrolik Manifold Gövde Siparişi",
    revision: "C",
    code: "PRC-2026-841 (Kodlanmış Parça)",
    channel: "private_rfq",
    buyerMaskedName: "Alıcı Firma #M-14 (İstanbul / Makine OEM — İzinli)",
    quantity: 1000,
    unitPriceTry: 12000,
    totalRevenueTry: 12_000_000,
    deliveryDays: 60,
    paymentAfterAcceptanceDays: 30,
    materialCostTotalTry: 6_000_000,
    hoursPerUnit: 1,
    subcontractingAllowed: true,
    drawingReleaseRule:
      "Ön teklifte yalnızca kodlanmış parça ve tolerans bandı paylaşılır; teknik çizim revizyonu alıcı yazılı onayı sonrası açılır.",
    toleranceSpec: "±0,02 mm CNC 5-Eksen İşleme, İlk Parça Numune Onayı Zorunlu",
    penaltyRatePerDay: 0.001, // Binde 1 / gün
    rawDocumentText: `TALEP KODU: PRC-2026-841 (REV. C)
KONU: 1.000 adet Hidrolik Manifold Gövde İşleme
TESLİM SÜRESİ: Sipariş onayından itibaren 60 takvim günü.
DIŞ ÜRETİM / FASON İZNİ: Ana yüklenici, alıcının yazılı ön onayı ve ilk parça numune kabulü şartıyla onaylı alt atölye kullanabilir (Madde 4.1).
ÖDEME KOŞULU: Kabul tutanağının imzalanmasından itibaren 30 gün sonra kalan bakiye ödenir; başlangıç avansı müzakereye tabidir (Madde 6.2).
CEZAİ ŞART: Gecikilen her takvim günü için toplam sipariş bedelinin binde 1'i (%0,1) oranında gecikme cezası uygulanır (Madde 8.4).
GİZLİLİK: Teknik çizimler alıcı izni olmaksızın üçüncü taraflarla paylaşılamaz (Madde 11.1).`,
    extractedClauses: [
      {
        id: "c1",
        label: "Dış Üretim / Fason İzni",
        value: "Alıcı yazılı onayı + ilk parça numune kabulü ile serbest",
        sourceQuote:
          "Ana yüklenici, alıcının yazılı ön onayı ve ilk parça numune kabulü şartıyla onaylı alt atölye kullanabilir.",
        sourceRef: "RFQ Metni · Madde 4.1",
        severity: "info",
        verifiedByHuman: true,
        negotiationQuestion: "Alıcı B atölyesi için çizim paylaşım iznini yazılı verdi mi?",
      },
      {
        id: "c2",
        label: "Ödeme Vadesi",
        value: "Kabulden 30 gün sonra bakiye (Avans belirsiz)",
        sourceQuote:
          "Kabul tutanağının imzalanmasından itibaren 30 gün sonra kalan bakiye ödenir; başlangıç avansı müzakereye tabidir.",
        sourceRef: "RFQ Metni · Madde 6.2",
        severity: "warning",
        verifiedByHuman: true,
        negotiationQuestion: "En az %21–%25 başlangıç avansı talep edilmezse 8M TL nakit limiti aşılır.",
      },
      {
        id: "c3",
        label: "Gecikme Cezası",
        value: "Günlük %0,1 (Binde 1 — 12.000 TL/gün)",
        sourceQuote:
          "Gecikilen her takvim günü için toplam sipariş bedelinin binde 1'i (%0,1) oranında gecikme cezası uygulanır.",
        sourceRef: "RFQ Metni · Madde 8.4",
        severity: "critical",
        verifiedByHuman: true,
        negotiationQuestion: "Ara sevkiyat ve numune onayı gecikmesi için mücbir ek süre maddesi eklenebilir mi?",
      },
      {
        id: "c4",
        label: "Ticari Sır ve Çizim Sınırı",
        value: "İzinsiz çizim paylaşımı yasak",
        sourceQuote: "Teknik çizimler alıcı izni olmaksızın üçüncü taraflarla paylaşılamaz.",
        sourceRef: "RFQ Metni · Madde 11.1",
        severity: "critical",
        verifiedByHuman: false,
        negotiationQuestion: "İlk sorguda yalnız parça kodu ve tolerans bandı açıldı mı?",
      },
    ],
    logistics: {
      baseRouteTonKm: 200, // 2 ton x 100 km
      sharedRouteTonKm: 216, // 2 ton x 60 km + 0.8 ton x 120 km
      baseMaterialKg: 4200,
      expectedAcceptedKg: 3990,
    },
  },
  {
    id: "kik-mal-2026-4734",
    title: "Kamu Mal Alımı: Endüstriyel Vana & Bağlantı Grubu (4734 / MAİUY)",
    code: "EKAP-TEMSİLİ-2026-09",
    channel: "public_tender",
    buyerMaskedName: "Örnek Kamu İdaresi (Temsili 4734 Mal Alımı Dosyası)",
    quantity: 1000,
    unitPriceTry: 12000,
    totalRevenueTry: 12_000_000,
    deliveryDays: 60,
    paymentAfterAcceptanceDays: 30,
    materialCostTotalTry: 6_000_000,
    hoursPerUnit: 1,
    subcontractingAllowed: true,
    drawingReleaseRule:
      "4734 m.14 kapsamında İş Ortaklığı teklifi verilebilir; konsorsiyum için idari şartnamede açık izin gerekir.",
    toleranceSpec: "TS EN Standart Uygunluğu + TOBB Kapasite Raporu / İş Deneyimi (MAİUY 27/1-ç)",
    penaltyRatePerDay: 0.001,
    rawDocumentText: `TEMSİLİ İDARİ ŞARTNAME ÖZETİ (4734 / MAİUY 09.05.2026)
İŞİN ADI: Endüstriyel Vana Grubu Özel İmalat Mal Alımı
KONSORSİYUM İZNİ: Konsorsiyumlar bu ihaleye teklif veremez; İş Ortaklığı teklif verebilir (Madde 17.2).
MESLEKİ YETERLİK: Özel imalat kapsamında iş deneyim belgesi VEYA geçerli TOBB Kapasite Raporu sunulabilir (MAİUY 27/1-ç).
TEMİNAT: En az %3 geçici teminat (360.000 TL), sözleşmede %6 kesin teminat (720.000 TL) aranır.`,
    extractedClauses: [
      {
        id: "p1",
        label: "Ortak Girişim Türü (4734 m.14)",
        value: "Yalnızca İş Ortaklığı (Konsorsiyum yasak)",
        sourceQuote: "Konsorsiyumlar bu ihaleye teklif veremez; İş Ortaklığı teklif verebilir.",
        sourceRef: "İdari Şartname · Madde 17.2",
        severity: "critical",
        verifiedByHuman: true,
        negotiationQuestion: "İş ortaklığında ortaklar idareye karşı müştereken ve müteselsilen sorumludur.",
      },
      {
        id: "p2",
        label: "Alternatif Belge Yolu (MAİUY 27/1-ç)",
        value: "İş Deneyimi VEYA Kapasite Raporu yeterli",
        sourceQuote:
          "Özel imalat kapsamında iş deneyim belgesi veya geçerli TOBB Kapasite Raporu sunulabilir.",
        sourceRef: "MAİUY m.27/1-ç",
        severity: "info",
        verifiedByHuman: true,
        negotiationQuestion: "Ortak aramadan önce kendi Kapasite Raporunuz tek başına yetiyor mu?",
      },
      {
        id: "p3",
        label: "Teminat Yükü (4734 m.33 & 43)",
        value: "%3 Geçici (360K TL) → %6 Kesin (720K TL)",
        sourceQuote:
          "En az %3 geçici teminat, sözleşmede %6 kesin teminat aranır.",
        sourceRef: "4734 m.33 & m.43",
        severity: "warning",
        verifiedByHuman: true,
        negotiationQuestion: "MAİUY 54/7 gereği teminat hisse oranına bağlı olmadan karşılanabilir; banka komisyonu ve limit teyit edildi mi?",
      },
    ],
    publicRules: {
      allowsConsortium: false,
      hasCapacityAlternative27_1c: true,
      minExperienceTry: 4_800_000,
      temporaryGuaranteeRate: 0.03,
      performanceGuaranteeRate: 0.06,
      requiresLocalCertOption: true,
    },
    logistics: {
      baseRouteTonKm: 200,
      sharedRouteTonKm: 216,
      baseMaterialKg: 4200,
      expectedAcceptedKg: 3990,
    },
  },
];

export const SAMPLE_WORKSHOPS: WorkshopPartner[] = [
  {
    id: "firm-a",
    alias: "Firma A — Ana Üretici (Gebze / Anadolu Yakası)",
    role: "lead_manufacturer",
    region: "Gebze OSB",
    machineSpec: "4 adet 5-Eksen CNC Dik İşleme Merkezi",
    confirmedAvailableHours: 600,
    capacityConfirmedAt: "20.12.2026 01:30",
    capacityExpiry: "2026-12-21T01:30:00+03:00",
    capacityValidUntil: "21.12.2026 01:30 (24s geçerli)",
    sampleApproved: true,
    sampleRevision: "C",
    sampleNote: "Alıcı onaylı ana tedarikçi",
    onTimeDeliveryRate: "18/19 lot zamanında (Son 12 ay)",
    unitProcessingCostTry: 4000,
    internalProcessingCostTry: 4000,
    extraShiftProcessingCostTry: 6500, // 400 saat x 6.500 = 2.600.000 TL
    cashLimitTry: 8_000_000,
    coordinationLogisticsCostTry: 300_000,
    publicProfile: {
      capacityReportValid: true,
      capacityReportExpiry: "14.08.2027",
      workExperienceTry: 3_100_000,
      hasLocalGoodsCert: true,
    },
  },
  {
    id: "firm-b",
    alias: "Firma B — Onaylı Fasoncu (Tuzla / İMES)",
    role: "approved_subcontractor",
    region: "Tuzla İMES OSB",
    machineSpec: "3 adet 5-Eksen CNC + CMM Ölçüm Laboratuvarı",
    confirmedAvailableHours: 420,
    capacityConfirmedAt: "20.12.2026 01:45",
    capacityExpiry: "2026-12-21T01:45:00+03:00",
    capacityValidUntil: "21.12.2026 01:45 (24s geçerli)",
    sampleApproved: true,
    sampleRevision: "C",
    sampleNote: "±0,02 mm İlk Parça Numune Onayı mevcut (Rev. C)",
    onTimeDeliveryRate: "11/12 lot zamanında (Son 6 ay)",
    unitProcessingCostTry: 4000, // 400 adet x 4.000 = 1.600.000 TL
    internalProcessingCostTry: 4000,
    cashLimitTry: 3_500_000,
    coordinationLogisticsCostTry: 500_000, // Kalite, lojistik ve koordinasyon toplamı
    publicProfile: {
      capacityReportValid: true,
      capacityReportExpiry: "02.11.2027",
      workExperienceTry: 2_400_000,
      hasLocalGoodsCert: false,
    },
  },
  {
    id: "firm-c",
    alias: "Firma C — Aday Atölye (Dilovası)",
    role: "candidate_subcontractor",
    region: "Dilovası Makine OSB",
    machineSpec: "2 adet 4-Eksen CNC Torna",
    confirmedAvailableHours: 450,
    capacityConfirmedAt: "15.12.2026 09:00",
    capacityValidUntil: "SÜRESİ DOLDU (Yeniden teyit gerekli)",
    sampleApproved: false,
    sampleNote: "İlk parça numune onayı YOK · Fiyatı ucuz ama kalite kanıtı eksik",
    onTimeDeliveryRate: "Kayıtlı geçmiş yok (Yeni aday)",
    unitProcessingCostTry: 3400,
    internalProcessingCostTry: 3400,
    cashLimitTry: 1_500_000,
    coordinationLogisticsCostTry: 650_000,
    publicProfile: {
      capacityReportValid: false,
      capacityReportExpiry: "Süresi dolmuş (01.10.2026)",
      workExperienceTry: 900_000,
      hasLocalGoodsCert: false,
    },
  },
];

import type {
  CashTimelinePoint,
  DecisionReport,
  OrderRequirement,
  PlanComparisonResult,
  StressScenarioInput,
  WorkshopPartner,
} from "@/types/domain";

/**
 * Günlük nakit akışı bakiyelerini ve örnek finansman maliyetini hesaplar.
 * Tüm tutarlar doğrudan girdi üzerinden deterministik hesaplanır; kredi onayı vaat etmez.
 */
function simulateCashTimeline(params: {
  revenueTry: number;
  materialCostTry: number;
  baseProcessingCostTry: number;
  incrementalAndCoordCostTry: number;
  advancePercent: number;
  collectionDelayDays: number;
  deliveryDays: number;
  paymentAfterAcceptanceDays: number;
  annualInterestRatePercent: number;
  cashLimitTry: number;
}): {
  timeline: CashTimelinePoint[];
  peakCashNeedNoAdvanceTry: number;
  peakCashNeedWithAdvanceTry: number;
  advanceAmountTry: number;
  financingCostTry: number;
  minimumRequiredAdvanceTry: number;
  minimumRequiredAdvancePercent: number;
} {
  const {
    revenueTry,
    materialCostTry,
    baseProcessingCostTry,
    incrementalAndCoordCostTry,
    advancePercent,
    collectionDelayDays,
    deliveryDays,
    paymentAfterAcceptanceDays,
    annualInterestRatePercent,
    cashLimitTry,
  } = params;

  const totalDirectCost =
    materialCostTry + baseProcessingCostTry + incrementalAndCoordCostTry;
  const advanceAmountTry = Math.round(revenueTry * (advancePercent / 100));
  const remainingCollection = revenueTry - advanceAmountTry;
  const collectionDay = deliveryDays + paymentAfterAcceptanceDays + collectionDelayDays;

  // Avanssız durumda tepe nakit açığı (tahsilat gelene kadar tüm doğrudan giderler)
  const peakCashNeedNoAdvanceTry = totalDirectCost;

  // Gün 0: Avans girişi ve hammadde çıkışı
  const day0Balance = advanceAmountTry - materialCostTry;
  // Gün 30: A'nın normal işleme, enerji ve işçilik ödemesi
  const day30Balance = day0Balance - baseProcessingCostTry;
  // Gün 60: Teslimat / fason & koordinasyon gideri çıkışı
  const day60Balance = day30Balance - incrementalAndCoordCostTry;

  const timeline: CashTimelinePoint[] = [
    {
      day: 0,
      label: "Gün 0 (Avans & Hammadde)",
      cashDeltaTry: day0Balance,
      cumulativeBalanceTry: day0Balance,
      limitTry: -cashLimitTry,
    },
    {
      day: 30,
      label: "Gün 30 (Ana İşleme)",
      cashDeltaTry: -baseProcessingCostTry,
      cumulativeBalanceTry: day30Balance,
      limitTry: -cashLimitTry,
    },
    {
      day: 60,
      label: "Gün 60 (Teslim & Fason)",
      cashDeltaTry: -incrementalAndCoordCostTry,
      cumulativeBalanceTry: day60Balance,
      limitTry: -cashLimitTry,
    },
  ];

  // Tahsilat 90. günden sonraya sarkıyorsa Gün 90'da bakiye hâlâ açıktadır (ek 30 gün faiz işler)
  if (collectionDay > 90) {
    timeline.push({
      day: 90,
      label: "Gün 90 (Tahsilat Gecikmesi)",
      cashDeltaTry: 0,
      cumulativeBalanceTry: day60Balance,
      limitTry: -cashLimitTry,
    });
  }

  const finalBalance = day60Balance + remainingCollection;
  timeline.push({
    day: collectionDay,
    label: `Gün ${collectionDay} (Bakiye Tahsilatı)`,
    cashDeltaTry: remainingCollection,
    cumulativeBalanceTry: finalBalance,
    limitTry: -cashLimitTry,
  });

  // Tepe nakit ihtiyacı (en düşük kümülatif bakiye üzerinden pozitif açık tutarı)
  const minBalance = Math.min(day0Balance, day30Balance, day60Balance, 0);
  const peakCashNeedWithAdvanceTry = Math.abs(minBalance);

  // Varsayımsal basit yıllık faiz (360 gün esası: her 30 günlük açık için annualRate / 12)
  const monthlyRate = annualInterestRatePercent / 100 / 12;
  let financingCostTry = 0;
  for (let i = 0; i < timeline.length - 1; i++) {
    const current = timeline[i];
    const next = timeline[i + 1];
    const periodDays = Math.max(0, next.day - current.day);
    if (current.cumulativeBalanceTry < 0 && periodDays > 0) {
      const deficit = Math.abs(current.cumulativeBalanceTry);
      financingCostTry += deficit * monthlyRate * (periodDays / 30);
    }
  }
  financingCostTry = Math.round(financingCostTry);

  const minimumRequiredAdvanceTry = Math.max(0, peakCashNeedNoAdvanceTry - cashLimitTry);
  const minimumRequiredAdvancePercent =
    revenueTry > 0 ? Number(((minimumRequiredAdvanceTry / revenueTry) * 100).toFixed(2)) : 0;

  return {
    timeline,
    peakCashNeedNoAdvanceTry,
    peakCashNeedWithAdvanceTry,
    advanceAmountTry,
    financingCostTry,
    minimumRequiredAdvanceTry,
    minimumRequiredAdvancePercent,
  };
}

/**
 * Tek başına (ek vardiya) vs Onaylı Fason (ortak üretim) senaryolarını kıyaslar.
 */
export function evaluateOrderDecision(
  order: OrderRequirement,
  lead: WorkshopPartner,
  selectedPartner: WorkshopPartner | null,
  input: StressScenarioInput
): DecisionReport {
  const totalRequiredHours = order.quantity * order.hoursPerUnit;
  const materialWithShock = Math.round(
    order.materialCostTotalTry * (1 + input.materialCostShockPercent / 100)
  );
  const penaltyCostTry = Math.round(
    order.totalRevenueTry * order.penaltyRatePerDay * input.deliveryDelayDays
  );
  const fxShockCostTry = Math.round(input.fxOpenExposureEur * input.fxShockTryPerEur);

  // 1. TEK BAŞINA PLAN (A kendi kapasitesi + kalanı ek vardiya)
  const leadBaseUnits = Math.min(
    order.quantity,
    Math.floor(lead.confirmedAvailableHours / order.hoursPerUnit)
  );
  const soloExtraUnits = Math.max(0, order.quantity - leadBaseUnits);
  const soloBaseCost = leadBaseUnits * lead.internalProcessingCostTry;
  const soloExtraUnitRate = lead.extraShiftProcessingCostTry ?? lead.unitProcessingCostTry * 1.625;
  const soloExtraCost = Math.round(soloExtraUnits * soloExtraUnitRate);
  const soloCoordCost = lead.coordinationLogisticsCostTry;
  const soloDirectCost = materialWithShock + soloBaseCost + soloExtraCost + soloCoordCost;
  const soloContributionBeforeFinance = order.totalRevenueTry - soloDirectCost;

  const soloSim = simulateCashTimeline({
    revenueTry: order.totalRevenueTry,
    materialCostTry: materialWithShock,
    baseProcessingCostTry: soloBaseCost,
    incrementalAndCoordCostTry: soloExtraCost + soloCoordCost,
    advancePercent: input.advancePercent,
    collectionDelayDays: input.collectionDelayDays,
    deliveryDays: order.deliveryDays,
    paymentAfterAcceptanceDays: order.paymentAfterAcceptanceDays,
    annualInterestRatePercent: input.annualInterestRatePercent,
    cashLimitTry: lead.cashLimitTry,
  });

  const soloNet =
    soloContributionBeforeFinance - soloSim.financingCostTry - penaltyCostTry - fxShockCostTry;

  const soloPlan: PlanComparisonResult = {
    mode: "solo_extra_shift",
    feasibleCapacity: soloExtraUnits === 0,
    capacityReason:
      soloExtraUnits === 0
        ? "Ana üretici tüm işi normal vardiyada çıkarabiliyor."
        : `Ana üreticinin ${lead.confirmedAvailableHours} saati yetmiyor; ${soloExtraUnits} adet için ek vardiya/operatör gerekli.`,
    revenueTry: order.totalRevenueTry,
    materialCostTry: materialWithShock,
    baseProcessingCostTry: soloBaseCost,
    incrementalProcessingCostTry: soloExtraCost,
    coordinationCostTry: soloCoordCost,
    totalDirectCostTry: soloDirectCost,
    contributionBeforeFinanceTry: soloContributionBeforeFinance,
    contributionMarginPercent: Number(
      ((soloContributionBeforeFinance / order.totalRevenueTry) * 100).toFixed(2)
    ),
    peakCashNeedNoAdvanceTry: soloSim.peakCashNeedNoAdvanceTry,
    peakCashNeedWithAdvanceTry: soloSim.peakCashNeedWithAdvanceTry,
    advanceAmountTry: soloSim.advanceAmountTry,
    minimumRequiredAdvanceTry: soloSim.minimumRequiredAdvanceTry,
    minimumRequiredAdvancePercent: soloSim.minimumRequiredAdvancePercent,
    financingCostTry: soloSim.financingCostTry,
    penaltyCostTry,
    fxShockCostTry,
    netContributionAfterFinanceAndShockTry: soloNet,
    exceedsCashLimit: soloSim.peakCashNeedWithAdvanceTry > lead.cashLimitTry,
    timeline: soloSim.timeline,
  };

  // 2. ORTAK ÜRETİM PLANI (A + Seçilen Atölye)
  const partnerUnits = selectedPartner
    ? Math.min(input.subcontractorUnits, order.quantity)
    : 0;
  const leadUnits = order.quantity - partnerUnits;
  const leadNeededHours = leadUnits * order.hoursPerUnit;
  const partnerNeededHours = partnerUnits * order.hoursPerUnit;

  const sharedCapacityOk =
    Boolean(selectedPartner) &&
    order.subcontractingAllowed &&
    Boolean(selectedPartner?.sampleApproved) &&
    leadNeededHours <= lead.confirmedAvailableHours &&
    partnerNeededHours <= (selectedPartner?.confirmedAvailableHours ?? 0);

  let sharedCapacityReason = "Onaylı atölye seçilmedi.";
  if (selectedPartner) {
    if (!order.subcontractingAllowed) {
      sharedCapacityReason = "İhale/RFQ şartnamesi dış üretime izin vermiyor.";
    } else if (!selectedPartner.sampleApproved) {
      sharedCapacityReason = `${selectedPartner.alias} ilk parça numune onayına sahip değil — kalite riski nedeniyle elendi.`;
    } else if (partnerNeededHours > selectedPartner.confirmedAvailableHours) {
      sharedCapacityReason = `Seçilen atölyenin teyitli saati (${selectedPartner.confirmedAvailableHours} s) istenen ${partnerNeededHours} saat için yetersiz.`;
    } else if (leadNeededHours > lead.confirmedAvailableHours) {
      sharedCapacityReason = `Ana üretici payı (${leadNeededHours} s) mevcut ${lead.confirmedAvailableHours} saati aşıyor.`;
    } else {
      sharedCapacityReason = `A (${leadUnits} adet / ${leadNeededHours}s) + ${selectedPartner.alias.split("—")[0].trim()} (${partnerUnits} adet / ${partnerNeededHours}s) toplam ${totalRequiredHours}s ihtiyacı karşılıyor.`;
    }
  }

  const sharedBaseCost = leadUnits * lead.internalProcessingCostTry;
  const sharedSubCost = selectedPartner
    ? partnerUnits * selectedPartner.unitProcessingCostTry
    : soloExtraCost;
  const sharedCoordCost = selectedPartner
    ? selectedPartner.coordinationLogisticsCostTry
    : soloCoordCost;
  const sharedDirectCost = materialWithShock + sharedBaseCost + sharedSubCost + sharedCoordCost;
  const sharedContributionBeforeFinance = order.totalRevenueTry - sharedDirectCost;

  const sharedSim = simulateCashTimeline({
    revenueTry: order.totalRevenueTry,
    materialCostTry: materialWithShock,
    baseProcessingCostTry: sharedBaseCost,
    incrementalAndCoordCostTry: sharedSubCost + sharedCoordCost,
    advancePercent: input.advancePercent,
    collectionDelayDays: input.collectionDelayDays,
    deliveryDays: order.deliveryDays,
    paymentAfterAcceptanceDays: order.paymentAfterAcceptanceDays,
    annualInterestRatePercent: input.annualInterestRatePercent,
    cashLimitTry: lead.cashLimitTry,
  });

  const sharedNet =
    sharedContributionBeforeFinance - sharedSim.financingCostTry - penaltyCostTry - fxShockCostTry;

  const sharedPlan: PlanComparisonResult = {
    mode: "shared_subcontract",
    feasibleCapacity: sharedCapacityOk,
    capacityReason: sharedCapacityReason,
    revenueTry: order.totalRevenueTry,
    materialCostTry: materialWithShock,
    baseProcessingCostTry: sharedBaseCost,
    incrementalProcessingCostTry: sharedSubCost,
    coordinationCostTry: sharedCoordCost,
    totalDirectCostTry: sharedDirectCost,
    contributionBeforeFinanceTry: sharedContributionBeforeFinance,
    contributionMarginPercent: Number(
      ((sharedContributionBeforeFinance / order.totalRevenueTry) * 100).toFixed(2)
    ),
    peakCashNeedNoAdvanceTry: sharedSim.peakCashNeedNoAdvanceTry,
    peakCashNeedWithAdvanceTry: sharedSim.peakCashNeedWithAdvanceTry,
    advanceAmountTry: sharedSim.advanceAmountTry,
    minimumRequiredAdvanceTry: sharedSim.minimumRequiredAdvanceTry,
    minimumRequiredAdvancePercent: sharedSim.minimumRequiredAdvancePercent,
    financingCostTry: sharedSim.financingCostTry,
    penaltyCostTry,
    fxShockCostTry,
    netContributionAfterFinanceAndShockTry: sharedNet,
    exceedsCashLimit: sharedSim.peakCashNeedWithAdvanceTry > lead.cashLimitTry,
    timeline: sharedSim.timeline,
  };

  // Karar motoru
  const unverifiedCriticalCount = order.extractedClauses.filter(
    (c) => c.severity === "critical" && !c.verifiedByHuman
  ).length;

  const reasons: string[] = [];
  const negotiationSuggestions: string[] = [];
  let status: DecisionReport["status"] = "ACCEPT";
  let headline = "Koşullu Kabul: Onaylı atölye ve mevcut avansla limit içinde kalıyor.";

  if (!sharedPlan.feasibleCapacity) {
    status = "REJECT";
    headline = "DUR / REDDET: Teyitli kapasite veya numune onayı sağlanmıyor.";
    reasons.push(sharedPlan.capacityReason);
  } else if (sharedPlan.netContributionAfterFinanceAndShockTry <= 0) {
    status = "REJECT";
    headline = "REDDET: Stres koşullarında sipariş net zarar üretiyor.";
    reasons.push(
      `Finansman ve risk şokları sonrası net sonuç ${sharedPlan.netContributionAfterFinanceAndShockTry.toLocaleString("tr-TR")} TL.`
    );
    if (sharedPlan.exceedsCashLimit) {
      reasons.push(
        `Tepe nakit ihtiyacı (${sharedPlan.peakCashNeedWithAdvanceTry.toLocaleString("tr-TR")} TL), ${lead.cashLimitTry.toLocaleString("tr-TR")} TL nakit limitini aşıyor.`
      );
    }
    negotiationSuggestions.push("Birim teklif fiyatını revize etmeden veya tahsilat vadesini kısaltmadan siparişi reddedin.");
  } else if (sharedPlan.exceedsCashLimit) {
    status = "NEGOTIATE_ADVANCE";
    headline = `AVANS İSTE: Tek başına limit (${(lead.cashLimitTry / 1_000_000).toFixed(1)}M TL) aşılıyor.`;
    reasons.push(
      `Mevcut %${input.advancePercent} avans ile tepe nakit ihtiyacı ${(sharedPlan.peakCashNeedWithAdvanceTry / 1_000_000).toFixed(2)}M TL oluyor.`
    );
    negotiationSuggestions.push(
      `Siparişi kabul etmek için en az ${sharedPlan.minimumRequiredAdvanceTry.toLocaleString("tr-TR")} TL (%${sharedPlan.minimumRequiredAdvancePercent}) başlangıç avansı veya tedarikçi vadesi şart.`
    );
  } else {
    reasons.push(
      `Ortak üretim ile finansman öncesi katkı ${(sharedPlan.contributionBeforeFinanceTry / 1_000_000).toFixed(2)}M TL (tekli plana göre +${((sharedPlan.contributionBeforeFinanceTry - soloPlan.contributionBeforeFinanceTry) / 1000).toLocaleString("tr-TR")} bin TL avantaj).`
    );
    reasons.push(
      `Tepe nakit açığı ${(sharedPlan.peakCashNeedWithAdvanceTry / 1_000_000).toFixed(2)}M TL — ${(lead.cashLimitTry / 1_000_000).toFixed(1)}M TL limitin içinde.`
    );
    if (unverifiedCriticalCount > 0) {
      negotiationSuggestions.push(
        `Dikkat: Şartnamede henüz insan onayı bekleyen ${unverifiedCriticalCount} kritik madde var — imzadan önce doğrulayın.`
      );
    }
  }

  // Sürdürülebilirlik ve Lojistik metrikleri
  const partnerConfirmedHours = selectedPartner?.confirmedAvailableHours ?? 0;
  const capacityUtilizationPercent =
    partnerConfirmedHours > 0
      ? Number(((partnerNeededHours / partnerConfirmedHours) * 100).toFixed(1))
      : 0;
  const materialYieldPercent = Number(
    ((order.logistics.expectedAcceptedKg / order.logistics.baseMaterialKg) * 100).toFixed(1)
  );
  const tonKmDeltaPercent = Number(
    (
      ((order.logistics.sharedRouteTonKm - order.logistics.baseRouteTonKm) /
        order.logistics.baseRouteTonKm) *
      100
    ).toFixed(1)
  );

  return {
    status,
    headline,
    reasons,
    negotiationSuggestions,
    soloPlan,
    sharedPlan,
    sustainabilityMetrics: {
      capacityUtilizationPercent,
      materialYieldPercent,
      baseTonKm: order.logistics.baseRouteTonKm,
      sharedTonKm: order.logistics.sharedRouteTonKm,
      tonKmDeltaPercent,
      honestNote:
        "Ara fason sevkiyatı toplam yük hareketini artırabilir; net emisyon sonucu gerçekleşen kWh ve araç doluluğu ölçülmeden iddia edilmez.",
    },
    unverifiedCriticalCount,
  };
}

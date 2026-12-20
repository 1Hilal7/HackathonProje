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

  // İşleme ödemesi üretimin ortasında, son giderler tahsilattan önce.
  const processingDay = Math.floor(deliveryDays / 2);
  let balance = 0;
  const timeline: CashTimelinePoint[] = [];
  function record(day: number, event: string, delta: number) {
    balance += delta;
    timeline.push({ day, label: `Gün ${day} (${event})`, cashDeltaTry: delta,
      cumulativeBalanceTry: balance, limitTry: -cashLimitTry });
  }
  record(0, "Avans ve malzeme", advanceAmountTry - materialCostTry);
  record(processingDay, "İşleme", -baseProcessingCostTry);
  record(deliveryDays, "Teslim ve kalan giderler", -incrementalAndCoordCostTry);
  record(collectionDay, "Bakiye tahsilatı", remainingCollection);

  // Tepe nakit ihtiyacı (en düşük kümülatif bakiye üzerinden pozitif açık tutarı)
  const minBalance = Math.min(0, ...timeline.map(point => point.cumulativeBalanceTry));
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
export const demoTime = Date.parse("2026-12-20T10:00:00+03:00");

export function validHours(workshop: WorkshopPartner, now: number) {
  const expiry = Date.parse(workshop.capacityExpiry ?? "");
  return expiry > (workshop.localProfile ? Date.now() : now) && !/doldu/iu.test(workshop.capacityValidUntil) ? workshop.confirmedAvailableHours : 0;
}

function qualityIssue(order: OrderRequirement, workshop: WorkshopPartner) {
  if (workshop.localProfile && !workshop.sampleRevision) return "Numune revizyonunu doğrulayın.";
  if (!workshop.sampleApproved) return "Numune onayı yok.";
  if (order.revision && workshop.sampleRevision !== order.revision)
    return "Revizyon uyuşmuyor. Numuneyi yeniden doğrulayın.";
  if ((order.custom || workshop.localProfile) && !order.technicalApprovals?.includes(workshop.id))
    return "Teknik uygunluk ve numune teyidi gerekiyor.";
  return "";
}

export function evaluateOrderDecision(
  order: OrderRequirement,
  lead: WorkshopPartner,
  selectedPartner: WorkshopPartner | null,
  input: StressScenarioInput,
  now = order.custom ? Date.now() : demoTime
): DecisionReport {
  if (selectedPartner?.id !== input.selectedPartnerId) selectedPartner = null;
  const positive = [order.quantity, order.hoursPerUnit, order.unitPriceTry, order.deliveryDays,
    order.totalRevenueTry, order.materialCostTotalTry, lead.cashLimitTry, lead.internalProcessingCostTry,
    selectedPartner?.unitProcessingCostTry ?? 1, lead.extraShiftProcessingCostTry ?? 1];
  const integers = [order.quantity, order.deliveryDays, order.paymentAfterAcceptanceDays,
    input.collectionDelayDays, input.deliveryDelayDays, input.subcontractorUnits];
  const nonnegative = [order.paymentAfterAcceptanceDays, order.penaltyRatePerDay,
    lead.confirmedAvailableHours, lead.coordinationLogisticsCostTry,
    selectedPartner?.confirmedAvailableHours ?? 0, selectedPartner?.coordinationLogisticsCostTry ?? 0,
    ...Object.values(input).filter((v): v is number => typeof v === "number")];
  if (positive.some(v => !Number.isFinite(v) || v <= 0) ||
      nonnegative.some(v => !Number.isFinite(v) || v < 0) ||
      integers.some(v => !Number.isSafeInteger(v)) || input.advancePercent > 100 ||
      order.penaltyRatePerDay > 1 || input.subcontractorUnits > order.quantity ||
      Math.abs(order.unitPriceTry * order.quantity - order.totalRevenueTry) > 0.005)
    throw new RangeError("Sipariş miktarını, fiyatı, toplamı ve senaryo girdilerini kontrol edin.");
  const available = validHours(lead, now);
  const partnerHours = selectedPartner ? validHours(selectedPartner, now) : 0;
  const leadIssue = qualityIssue(order, lead);
  const partnerIssue = selectedPartner ? qualityIssue(order, selectedPartner) : "";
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
    Math.floor(available / order.hoursPerUnit)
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
    feasibleCapacity: !leadIssue && soloExtraUnits === 0,
    capacityReason: leadIssue || (
      soloExtraUnits === 0
        ? "Ana üretici tüm işi normal vardiyada çıkarabiliyor."
        : `Ana üreticide ${available} saat geçerli kapasite var. ${soloExtraUnits} adet için ek vardiya teyitsiz.`),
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

  const blockers: string[] = [];
  if (!selectedPartner || !partnerUnits) blockers.push("Fason atölye veya miktar seçilmedi.");
  if (order.subcontractingAllowed !== true)
    blockers.push(order.subcontractingAllowed === false ? "Dış üretim yasak." : "Dış üretim izni belirsiz.");
  if (leadIssue) blockers.push("Ana üretici: " + leadIssue);
  if (partnerIssue) blockers.push(partnerIssue);
  if (partnerNeededHours > partnerHours) blockers.push(`Atölyede ${partnerHours} geçerli saat var, ${partnerNeededHours} saat gerekli.`);
  if (leadNeededHours > available) blockers.push(`Ana üreticide ${available} geçerli saat var, ${leadNeededHours} saat gerekli.`);
  const sharedCapacityOk = blockers.length === 0;
  const sharedCapacityReason = blockers.join(" ") || `${totalRequiredHours} saat karşılanıyor.`;

  const sharedBaseCost = leadUnits * lead.internalProcessingCostTry;
  const sharedSubCost = selectedPartner
    ? partnerUnits * selectedPartner.unitProcessingCostTry
    : 0;
  const sharedCoordCost = partnerUnits && selectedPartner
    ? selectedPartner.coordinationLogisticsCostTry
    : 0;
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

  if ([soloPlan, sharedPlan].some(p => Object.values(p).some(value =>
    typeof value === "number" && (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER))))
    throw new RangeError("Hesaplama sınırı aşıldı.");

  // Karar motoru
  const unverifiedCriticalCount = order.extractedClauses.filter(
    (c) => c.severity === "critical" && !c.verifiedByHuman
  ).length;

  const options = [soloPlan, sharedPlan].filter(p => p.feasibleCapacity);
  const viable = options.filter(p => p.netContributionAfterFinanceAndShockTry > 0);
  const funded = viable.filter(p => !p.exceedsCashLimit);
  const pool = funded.length ? funded : viable.length ? viable : options;
  const plan = pool.sort((a, b) =>
    b.netContributionAfterFinanceAndShockTry - a.netContributionAfterFinanceAndShockTry
  )[0] ?? (selectedPartner && partnerUnits ? sharedPlan : soloPlan);
  const status = !viable.length ? "REJECT" : !funded.length ? "NEGOTIATE_ADVANCE" : "ACCEPT";
  const pending = order.extractedClauses.filter(c => c.severity === "critical" && !c.verifiedByHuman).map(c => c.label);
  if (order.channel === "public_tender") pending.push("İhale koşulları için uzman incelemesi");
  const operationallyReady = status === "ACCEPT" && pending.length === 0;
  const headline = !plan.feasibleCapacity ? plan.capacityReason
    : status === "REJECT" ? "Net katkı pozitif değil. Fiyatı veya vadeyi yeniden görüşün."
    : status === "NEGOTIATE_ADVANCE" ? "Nakit limiti aşılıyor. Avansı artırın veya ek limit görüşün."
    : pending.length ? "Ekonomik olarak uygun. İmzadan önce açık maddeleri doğrulayın."
    : "Ekonomik ve operasyonel kontroller sağlandı.";
  const reasons = [soloPlan.capacityReason, sharedPlan.capacityReason];
  const negotiationSuggestions = [headline, ...pending];

  // Sürdürülebilirlik ve Lojistik metrikleri
  const partnerConfirmedHours = plan === sharedPlan && sharedCapacityOk ? partnerHours : 0;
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
    status, plan, pending, operationallyReady,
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

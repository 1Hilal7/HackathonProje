import test from "node:test";
import assert from "node:assert/strict";
import { SAMPLE_ORDERS, SAMPLE_WORKSHOPS } from "../src/data/sampleScenarios.ts";
import { evaluateOrderDecision } from "../src/lib/decisionEngine.ts";

const order = SAMPLE_ORDERS[0]; // 12M TL CNC siparişi
const firmA = SAMPLE_WORKSHOPS[0]; // 600 saat, 8M TL limit
const firmB = SAMPLE_WORKSHOPS[1]; // 420 saat, numune onaylı
const firmC = SAMPLE_WORKSHOPS[2]; // 450 saat, numune onaysız

test("Avans %0 iken 8M TL limit aşılır ve en az 2.5M TL (%20.83) avans istenir", () => {
  const report = evaluateOrderDecision(order, firmA, firmB, {
    advancePercent: 0,
    subcontractorUnits: 400,
    annualInterestRatePercent: 48,
    materialCostShockPercent: 0,
    collectionDelayDays: 0,
    deliveryDelayDays: 0,
    fxOpenExposureEur: 0,
    fxShockTryPerEur: 0,
    selectedPartnerId: firmB.id,
  });

  assert.equal(report.status, "NEGOTIATE_ADVANCE");
  assert.equal(report.sharedPlan.contributionBeforeFinanceTry, 1_500_000);
  assert.equal(report.sharedPlan.peakCashNeedNoAdvanceTry, 10_500_000);
  assert.equal(report.sharedPlan.minimumRequiredAdvanceTry, 2_500_000);
  assert.equal(report.sharedPlan.minimumRequiredAdvancePercent, 20.83);
  assert.equal(report.sharedPlan.exceedsCashLimit, true);
});

test("Avans %25 iken tepe nakit ihtiyacı 7.5M TL olur, faiz 636 bin TL ve net katkı 864 bin TL kalır", () => {
  const report = evaluateOrderDecision(order, firmA, firmB, {
    advancePercent: 25,
    subcontractorUnits: 400,
    annualInterestRatePercent: 48,
    materialCostShockPercent: 0,
    collectionDelayDays: 0,
    deliveryDelayDays: 0,
    fxOpenExposureEur: 0,
    fxShockTryPerEur: 0,
    selectedPartnerId: firmB.id,
  });

  assert.equal(report.status, "ACCEPT");
  assert.equal(report.sharedPlan.peakCashNeedWithAdvanceTry, 7_500_000);
  assert.equal(report.sharedPlan.financingCostTry, 636_000);
  assert.equal(report.sharedPlan.netContributionAfterFinanceAndShockTry, 864_000);
  assert.equal(report.soloPlan.contributionBeforeFinanceTry, 700_000);
  assert.equal(report.sustainabilityMetrics.tonKmDeltaPercent, 8);
});

test("Malzeme %10 artar ve tahsilat 30 gün gecikirse -132 bin TL ile REDDET kararı verilir", () => {
  const report = evaluateOrderDecision(order, firmA, firmB, {
    advancePercent: 25,
    subcontractorUnits: 400,
    annualInterestRatePercent: 48,
    materialCostShockPercent: 10,
    collectionDelayDays: 30,
    deliveryDelayDays: 0,
    fxOpenExposureEur: 0,
    fxShockTryPerEur: 0,
    selectedPartnerId: firmB.id,
  });

  assert.equal(report.status, "REJECT");
  assert.equal(report.sharedPlan.netContributionAfterFinanceAndShockTry, -132_000);
  assert.equal(report.sharedPlan.exceedsCashLimit, true);
});

test("Numune onayı olmayan Firma C seçildiğinde kalite riski nedeniyle REDDET kararı verilir", () => {
  const report = evaluateOrderDecision(order, firmA, firmC, {
    advancePercent: 25,
    subcontractorUnits: 400,
    annualInterestRatePercent: 48,
    materialCostShockPercent: 0,
    collectionDelayDays: 0,
    deliveryDelayDays: 0,
    fxOpenExposureEur: 0,
    fxShockTryPerEur: 0,
    selectedPartnerId: firmC.id,
  });

  assert.equal(report.status, "REJECT");
  assert.equal(report.sharedPlan.feasibleCapacity, false);
});

export type OrderChannel = "private_rfq" | "public_tender";

export type RiskSeverity = "critical" | "warning" | "info";

export interface ExtractedClause {
  id: string;
  label: string;
  value: string;
  sourceQuote: string;
  sourceRef: string; // e.g., "Sayfa 2, Madde 4.1"
  severity: RiskSeverity;
  verifiedByHuman: boolean;
  negotiationQuestion?: string;
}

export interface OrderRequirement {
  id: string;
  title: string;
  code: string; // Kodlanmış parça referansı (ticari sır gizliliği)
  channel: OrderChannel;
  buyerMaskedName: string;
  quantity: number;
  unitPriceTry: number;
  totalRevenueTry: number;
  deliveryDays: number;
  paymentAfterAcceptanceDays: number;
  materialCostTotalTry: number;
  /** Tek parça başına net tezgah saati (hazırlık + normal fire dahil) */
  hoursPerUnit: number;
  subcontractingAllowed: boolean | null;
  revision?: string;
  sampleRule?: string;
  custom?: boolean;
  product?: string;
  advance?: string;
  confidentiality?: string;
  analysisMode?: string;
  evidence?: Record<string, { quote: string; model?: boolean }>;
  technicalApprovals?: string[];
  drawingReleaseRule: string;
  toleranceSpec: string;
  penaltyRatePerDay: number; // örn. 0.001 = binde 1
  rawDocumentText: string;
  extractedClauses: ExtractedClause[];
  /** Kamu ihalesi varyantı için ek 4734 / MAİUY kuralları */
  publicRules?: {
    allowsConsortium: boolean;
    hasCapacityAlternative27_1c: boolean;
    minExperienceTry: number;
    temporaryGuaranteeRate: number; // %3
    performanceGuaranteeRate: number; // %6
    requiresLocalCertOption: boolean;
  };
  logistics: {
    baseRouteTonKm: number;
    sharedRouteTonKm: number;
    baseMaterialKg: number;
    expectedAcceptedKg: number;
  };
}

export interface WorkshopPartner {
  id: string;
  alias: string; // Örn: "Firma A (Ana Üretici)"
  role: "lead_manufacturer" | "approved_subcontractor" | "candidate_subcontractor";
  region: string;
  machineSpec: string;
  /** Süreli kapasite teyidi (24 saat geçerli) */
  confirmedAvailableHours: number;
  capacityConfirmedAt: string;
  capacityValidUntil: string;
  /** Onaylı numune ve kalite durumu */
  sampleApproved: boolean;
  localProfile?: boolean;
  sampleRevision?: string;
  capacityExpiry?: string;
  sampleNote: string;
  onTimeDeliveryRate: string; // Örn: "11/12 lot zamanında (Son 6 ay)"
  unitProcessingCostTry: number;
  internalProcessingCostTry: number;
  extraShiftProcessingCostTry?: number;
  cashLimitTry: number;
  /** Özel koordinasyon / kalite / nakliye gideri */
  coordinationLogisticsCostTry: number;
  /** Kamu ihalesi varyantı alanları */
  publicProfile?: {
    capacityReportValid: boolean;
    capacityReportExpiry: string;
    workExperienceTry: number;
    hasLocalGoodsCert: boolean;
  };
}

export interface StressScenarioInput {
  advancePercent: number; // 0 - 50
  subcontractorUnits: number; // B'ye verilen adet
  annualInterestRatePercent: number; // örn. 48
  materialCostShockPercent: number; // örn. 0 veya 10
  collectionDelayDays: number; // örn. 0 veya 30
  deliveryDelayDays: number; // örn. 0 veya 10
  fxOpenExposureEur: number; // örn. 0 veya 20000
  fxShockTryPerEur: number; // örn. 0 veya 5
  selectedPartnerId: string | null;
}

export interface CashTimelinePoint {
  day: number;
  label: string;
  cashDeltaTry: number;
  cumulativeBalanceTry: number;
  limitTry: number;
}

export type DecisionStatus = "ACCEPT" | "NEGOTIATE_ADVANCE" | "REJECT";

export interface PlanComparisonResult {
  mode: "solo_extra_shift" | "shared_subcontract";
  feasibleCapacity: boolean;
  capacityReason: string;
  revenueTry: number;
  materialCostTry: number;
  baseProcessingCostTry: number;
  incrementalProcessingCostTry: number;
  coordinationCostTry: number;
  totalDirectCostTry: number;
  contributionBeforeFinanceTry: number;
  contributionMarginPercent: number;
  peakCashNeedNoAdvanceTry: number;
  peakCashNeedWithAdvanceTry: number;
  advanceAmountTry: number;
  minimumRequiredAdvanceTry: number;
  minimumRequiredAdvancePercent: number;
  financingCostTry: number;
  penaltyCostTry: number;
  fxShockCostTry: number;
  netContributionAfterFinanceAndShockTry: number;
  exceedsCashLimit: boolean;
  timeline: CashTimelinePoint[];
}

export interface DecisionReport {
  status: DecisionStatus;
  headline: string;
  plan: PlanComparisonResult;
  pending: string[];
  operationallyReady: boolean;
  reasons: string[];
  negotiationSuggestions: string[];
  soloPlan: PlanComparisonResult;
  sharedPlan: PlanComparisonResult;
  /** İş/Malzeme/Taşıma verimlilik göstergeleri */
  sustainabilityMetrics: {
    capacityUtilizationPercent: number;
    materialYieldPercent: number;
    baseTonKm: number;
    sharedTonKm: number;
    tonKmDeltaPercent: number;
    honestNote: string;
  };
  /** Tüm kritik maddeler insan onaylı mı? */
  unverifiedCriticalCount: number;
}

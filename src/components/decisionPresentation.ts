import type { DecisionStatus } from "@/types/domain";

const numberFormatter = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
const compactFormatter = new Intl.NumberFormat("tr-TR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatNumber = (value: number) => numberFormatter.format(value);
export const formatMoney = (value: number) => `${formatNumber(value)} ₺`;
export const formatMillions = (value: number) => `${compactFormatter.format(value / 1_000_000)} mn ₺`;

export const decisionLabels: Record<DecisionStatus, string> = {
  ACCEPT: "Koşullu kabul",
  NEGOTIATE_ADVANCE: "Avans iste",
  REJECT: "Reddet",
};

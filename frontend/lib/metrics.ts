import { apiFetch } from "./api";

export type Metrics = {
  byStatus: { status: string; count: number }[];
  byCategory: { category: string; count: number }[];
  medianResolutionHours: number | null;
  overridePercentage: number;
};

export function getMetrics() {
  return apiFetch("/metrics") as Promise<Metrics>;
}

import { api } from './api';

export interface RentRange {
  minPrice: number;
  medianPrice: number;
  maxPrice: number;
  comparableCount: number;
  rating: 'GREAT_DEAL' | 'FAIR_PRICE' | 'ABOVE_MARKET';
  /** Share of comparables priced at or below this listing, 0 to 1. */
  percentile: number;
  valueDrivers: { label: string; impact: string; isPositive: boolean }[];
}

/** Null when there are too few comparable listings to say anything. */
export async function getRentEstimate(listingId: number): Promise<RentRange | null> {
  const answer = await api.get<RentRange & { available: boolean }>(`/api/properties/${listingId}/rent-estimate`);
  return answer.available ? answer : null;
}

import { api } from './api';

export interface RentRange {
  minPrice: number;
  medianPrice: number;
  maxPrice: number;
  comparableCount: number;
}

/** Null when there are too few comparable listings to say anything. */
export async function getRentEstimate(listingId: number): Promise<RentRange | null> {
  const answer = await api.get<RentRange & { available: boolean }>(`/api/properties/${listingId}/rent-estimate`);
  return answer.available ? answer : null;
}

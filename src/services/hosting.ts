import { api } from './api';
import type { ListingFilter, MyListingsPage } from '../types/hosting';

/** One page of the signed-in host's listings, plus counts over all of them. */
export function getMyListingsPage(page: number, filter: ListingFilter, size = 20): Promise<MyListingsPage> {
  return api.get<MyListingsPage>(`/api/v2/properties/my-listings?page=${page}&size=${size}&filter=${filter}`);
}

/** The owner's view of a listing after its location was checked. */
export interface VerifiedListing {
  verified: boolean;
  gpsVerified: boolean;
}

export function verifyListingGps(id: number, payload: Record<string, number>): Promise<VerifiedListing> {
  return api.post<VerifiedListing>(`/api/properties/${id}/verify-gps`, payload);
}

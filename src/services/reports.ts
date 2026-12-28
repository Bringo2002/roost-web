import { api } from './api';

/** `details` is the backend's field name. */
export const reportListing = (propertyId: number, reason: string, details?: string) =>
  api.post(`/api/properties/${propertyId}/report`, details ? { reason, details } : { reason });

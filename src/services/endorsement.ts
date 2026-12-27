import { api } from './api';

/** The parts of the listing the endorsement page shows. */
export interface EndorsementListing {
  title: string;
  location: string;
  price: number;
  country?: string;
  managerRole?: string;
  caretakerName?: string | null;
  caretakerPhone?: string | null;
  landlordPhone?: string | null;
  landlordEndorsed: boolean;
}

// Both routes are public: holding the token is the only credential.
const route = (token: string) => `/api/properties/endorse/${encodeURIComponent(token)}`;

export const getEndorsementListing = (token: string) =>
  api.get<EndorsementListing>(route(token));

export const endorseListing = (token: string, verifierName: string, verifierPhone: string) =>
  api.post<EndorsementListing>(route(token), { verifierName, verifierPhone });

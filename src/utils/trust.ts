import type { Property } from '../types/property';

export interface TrustCheck {
  key: 'phone' | 'gps' | 'doc';
  title: string;
  done: boolean;
  status: string;
  sheetTitle: string;
  body: string;
}

/**
 * What a renter can be told. The public API gives the Verified badge (which
 * requires phone, on-site check and photos) plus the GPS and document flags;
 * the owner also gets the full record. Nothing is claimed beyond that.
 */
export function trustChecks(p: Property): TrustCheck[] {
  const phone = p.verified || p.verification?.phone === 'VERIFIED';
  const gps = p.verified || p.gpsVerified;
  const doc = p.documentVerified;
  const submitted = p.documentCount > 0;
  const status = (done: boolean) => (done ? 'Verified' : 'Pending');
  return [
    {
      key: 'phone', title: 'Phone SMS', done: phone, status: status(phone),
      sheetTitle: 'Phone Authenticated',
      body: phone ? 'Landlord phone number verified via SMS OTP.' : 'Phone verification has not been confirmed for this listing.',
    },
    {
      key: 'gps', title: 'GPS Location', done: gps, status: status(gps),
      sheetTitle: 'On-Site GPS Location',
      body: gps ? 'Live coordinates were captured physically at the property.' : 'No on-site GPS check has passed for this listing.',
    },
    {
      key: 'doc', title: 'Doc Proof', done: doc, status: doc ? 'Verified' : submitted ? 'Under review' : 'Pending',
      sheetTitle: 'Ownership / Utility Proof',
      body: doc
        ? 'An ownership or utility document was accepted.'
        : submitted ? 'A document was uploaded and has not been accepted yet.' : 'No document has been uploaded.',
    },
  ];
}

export function verifiedBanner(p: Property): string | null {
  if (!p.verified) return null;
  return p.documentVerified
    ? 'Verified Listing — phone, on-site check, photos and documents confirmed.'
    : 'Verified Listing — phone, on-site check and photos confirmed.';
}

export function responseTimeLabel(raw: string | null | undefined): string {
  if (!raw) return 'Response time unavailable';
  return raw.toLowerCase().startsWith('usually') ? raw : `Usually responds within ${raw}`;
}

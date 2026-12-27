import type { PropertyVerification } from '../types/verification';

export type ProofTone = 'done' | 'pending' | 'problem' | 'none';
export interface ProofTag {
  label: string;
  tone: ProofTone;
}

type Tags<K extends keyof PropertyVerification> = Record<Extract<PropertyVerification[K], string>, ProofTag>;

const tag = (label: string, tone: ProofTone): ProofTag => ({ label, tone });

const PHONE: Tags<'phone'> = {
  VERIFIED: tag('Phone', 'done'),
  PENDING: tag('Phone pending', 'pending'),
  UNVERIFIED: tag('Phone unverified', 'none'),
};
const ON_SITE: Tags<'onSite'> = {
  PASSED: tag('GPS', 'done'),
  PENDING: tag('GPS pending', 'pending'),
  FAILED: tag('GPS failed', 'problem'),
  NOT_ATTEMPTED: tag('GPS', 'none'),
};
const PHOTOS: Tags<'photos'> = {
  APPROVED: tag('Photos', 'done'),
  SUBMITTED: tag('Photos pending', 'pending'),
  UNDER_REVIEW: tag('Photos pending', 'pending'),
  REJECTED: tag('Photos rejected', 'problem'),
  NOT_SUBMITTED: tag('Photos', 'none'),
};
const DOCUMENTS: Tags<'documents'> = {
  ACCEPTED: tag('Doc Proof', 'done'),
  UPLOADED: tag('Doc pending', 'pending'),
  UNDER_REVIEW: tag('Doc pending', 'pending'),
  REJECTED: tag('Doc rejected', 'problem'),
  NOT_SUBMITTED: tag('Doc Proof', 'none'),
};

/**
 * The hub's pills, from what the backend says has been checked. Without a
 * verification record, only the two flags it does send are shown.
 */
export function proofTagsFor(listing: {
  verification?: PropertyVerification | null;
  gpsVerified: boolean;
  documentVerified: boolean;
}): ProofTag[] {
  const v = listing.verification;
  if (!v) {
    return [
      tag('GPS', listing.gpsVerified ? 'done' : 'none'),
      tag('Doc Proof', listing.documentVerified ? 'done' : 'none'),
    ];
  }
  return [PHONE[v.phone], ON_SITE[v.onSite], PHOTOS[v.photos], DOCUMENTS[v.documents]];
}

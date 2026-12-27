/** The backend's per-listing verification record. */
export interface PropertyVerification {
  phone: 'UNVERIFIED' | 'PENDING' | 'VERIFIED';
  onSite: 'NOT_ATTEMPTED' | 'PENDING' | 'PASSED' | 'FAILED';
  photos: 'NOT_SUBMITTED' | 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  documents: 'NOT_SUBMITTED' | 'UPLOADED' | 'UNDER_REVIEW' | 'ACCEPTED' | 'REJECTED';
  /** The backend's decision; never worked out here. */
  badgeEarned: boolean;
}

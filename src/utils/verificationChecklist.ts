import type { PropertyVerification } from '../types/verification';

export interface ChecklistRow {
  title: string;
  complete: boolean;
  subtitle: string;
}

const PHONE_TODO = "You'll confirm this with an SMS code when you publish";
const PHONE = {
  VERIFIED: 'Confirmed with a code sent by SMS',
  PENDING: 'Code sent. Enter it to finish',
  UNVERIFIED: PHONE_TODO,
};
const ON_SITE_TODO = 'Stand at the property and tap "Confirm your GPS location"';
const ON_SITE = {
  PASSED: 'You were checked at the property',
  PENDING: 'Check in progress',
  FAILED: "The last check didn't pass. Try again at the property",
  NOT_ATTEMPTED: ON_SITE_TODO,
};
const PHOTOS_TODO = 'Add photos of the property';
const PHOTOS = {
  APPROVED: 'Approved by Roost',
  REJECTED: 'Rejected. Upload clearer photos of the property',
  SUBMITTED: 'Uploaded, waiting for Roost to review',
  UNDER_REVIEW: 'Uploaded, waiting for Roost to review',
  NOT_SUBMITTED: PHOTOS_TODO,
};
const DOCUMENTS_TODO = 'Optional: title deed, utility bill or ID photo';
const DOCUMENTS = {
  ACCEPTED: 'Accepted',
  UPLOADED: 'Uploaded, not reviewed yet',
  UNDER_REVIEW: 'Being reviewed',
  REJECTED: 'Rejected. Upload a clearer copy',
  NOT_SUBMITTED: DOCUMENTS_TODO,
};

/**
 * A step is done only when the backend says so. Before the first save there is
 * no backend state, so nothing counts. Documents don't count towards the badge.
 */
export function verificationChecklist(v: PropertyVerification | null) {
  const steps: ChecklistRow[] = [
    { title: 'Phone Number Confirmed', complete: v?.phone === 'VERIFIED', subtitle: v ? PHONE[v.phone] : PHONE_TODO },
    { title: 'On-Site Check Passed', complete: v?.onSite === 'PASSED', subtitle: v ? ON_SITE[v.onSite] : ON_SITE_TODO },
    { title: 'Photos Approved', complete: v?.photos === 'APPROVED', subtitle: v ? PHOTOS[v.photos] : PHOTOS_TODO },
  ];
  const documents: ChecklistRow = {
    title: 'Ownership / Utility Proof (optional)',
    complete: v?.documents === 'ACCEPTED',
    subtitle: v ? DOCUMENTS[v.documents] : DOCUMENTS_TODO,
  };
  return {
    rows: [...steps, documents],
    done: steps.filter(step => step.complete).length,
    earned: v?.badgeEarned ?? false,
  };
}

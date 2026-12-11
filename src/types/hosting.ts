// The landlord's own listings, as GET /api/v2/properties/my-listings returns them.

export type ListingFilter = 'ALL' | 'PUBLISHED' | 'DRAFT' | 'RENTED';

export const LISTING_FILTERS: ListingFilter[] = ['ALL', 'PUBLISHED', 'DRAFT', 'RENTED'];

/** One row of the dashboard: the backend's slim PropertyListItemDto. */
export interface HostedListing {
  id: number;
  title: string;
  location: string;
  price: number;
  bedrooms: number;
  type: string;
  available: boolean;
  imageUrl: string | null;
  verified: boolean;
  gpsVerified: boolean;
  /** 'DRAFT' or 'PUBLISHED' (others possible; treated as live). */
  status: string;
  listedAt: string | null;
  landlordEndorsed: boolean;
  endorsementToken: string | null;
  ownerVerifyName: string | null;
  ownerVerifyPhone: string | null;
  managerRole: string;
}

/** Totals over ALL of the owner's listings, whatever page or filter is showing. */
export interface ListingCounts {
  total: number;
  drafts: number;
  available: number;
  rented: number;
  verified: number;
}

export interface MyListingsPage {
  items: HostedListing[];
  page: number;
  size: number;
  hasNext: boolean;
  counts: ListingCounts;
}

export const NO_COUNTS: ListingCounts = { total: 0, drafts: 0, available: 0, rented: 0, verified: 0 };

/** Same rules as the backend's filters (and the app's LandlordListingOrganizer). */
export function listingMatches(listing: HostedListing, filter: ListingFilter): boolean {
  switch (filter) {
    case 'PUBLISHED':
      return listing.status === 'PUBLISHED' && listing.available;
    case 'DRAFT':
      return listing.status === 'DRAFT';
    case 'RENTED':
      return !listing.available;
    default:
      return true;
  }
}

/** Counts after `previous` becomes `updated`: each bucket moves only if membership changed. */
export function countsAfterChange(
  counts: ListingCounts,
  previous: HostedListing,
  updated: HostedListing,
): ListingCounts {
  const delta = (filter: ListingFilter) =>
    Number(listingMatches(updated, filter)) - Number(listingMatches(previous, filter));
  return {
    ...counts,
    available: counts.available + delta('PUBLISHED'),
    drafts: counts.drafts + delta('DRAFT'),
    rented: counts.rented + delta('RENTED'),
    verified: counts.verified + Number(updated.verified) - Number(previous.verified),
  };
}

/** Counts after a listing is deleted; never below zero. */
export function countsAfterDelete(counts: ListingCounts, removed: HostedListing): ListingCounts {
  const dec = (value: number, hit: boolean) => (hit ? Math.max(value - 1, 0) : value);
  return {
    total: Math.max(counts.total - 1, 0),
    available: dec(counts.available, listingMatches(removed, 'PUBLISHED')),
    drafts: dec(counts.drafts, listingMatches(removed, 'DRAFT')),
    rented: dec(counts.rented, listingMatches(removed, 'RENTED')),
    verified: dec(counts.verified, removed.verified),
  };
}

/** Drafts first, otherwise keeping order (the sort is stable). */
export function sortDraftsFirst(listings: HostedListing[]): HostedListing[] {
  return [...listings].sort((a, b) => (a.status === b.status ? 0 : a.status === 'DRAFT' ? -1 : 1));
}

/** "• reason" per line, for showing publication problems in a dialog. */
export function bulletList(messages: string[]): string {
  return messages.map(message => `• ${message}`).join('\n');
}

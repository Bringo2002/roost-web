// The "List a Property" form: its data, per-step validation and the request
// body sent to the backend. Mirrors the Android app's add-property flow
// (rules, messages and payload keys) so a listing made on web is
// indistinguishable from one made in the app.

export const STEP_LABELS = ['Photos', 'Basics', 'Location', 'Amenities', 'Contact', 'Review'] as const;
export const STEP_COUNT = STEP_LABELS.length;

export const MIN_PHOTOS = 3;
export const MAX_PHOTOS = 30;
export const MAX_DESCRIPTION_LENGTH = 500;

/** Country used until the multi-country config lands on web. */
export const DEFAULT_COUNTRY = { code: 'KE', dialCode: '+254', currencyCode: 'KES', flag: '🇰🇪' } as const;

export const HOUSE_TYPES = ['BEDSITTER', 'STUDIO', '1BR', '2BR', '3BR+'] as const;
export type ListingHouseType = (typeof HOUSE_TYPES)[number];

export const HOUSE_TYPE_LABELS: Record<ListingHouseType, string> = {
  BEDSITTER: 'Bedsitter',
  STUDIO: 'Studio',
  '1BR': '1 Bed',
  '2BR': '2 Bed',
  '3BR+': '3 Bed+',
};

export const ELECTRICITY_TYPES = ['tokens', 'postpaid', 'included'] as const;
export type ListingElectricity = (typeof ELECTRICITY_TYPES)[number];

export const ELECTRICITY_LABELS: Record<ListingElectricity, string> = {
  tokens: 'Prepaid Tokens',
  postpaid: 'Postpaid Bill',
  included: 'Included in Rent',
};

export type ListingManagerRole = 'LANDLORD' | 'CARETAKER' | 'AGENT';

export const AMENITY_OPTIONS = [
  { key: 'furnished', label: 'Furnished', color: '#6C63FF' },
  { key: 'wifi', label: 'WiFi / Fiber', color: '#00C896' },
  { key: 'water', label: '24hr Water / Borehole', color: '#29B6F6' },
  { key: 'generator', label: 'Backup Generator', color: '#FFB74D' },
  { key: 'solar', label: 'Solar Water Heater', color: '#FFD54F' },
  { key: 'ac', label: 'Air Conditioning', color: '#81D4FA' },
  { key: 'heating', label: 'Heating', color: '#FF8A65' },
  { key: 'laundry', label: 'In-Unit Laundry', color: '#90CAF9' },
  { key: 'dstv', label: 'DSTV / Cable TV', color: '#AB47BC' },
  { key: 'security', label: 'CCTV & Security', color: '#FF9F43' },
  { key: 'fence', label: 'Electric Fence', color: '#FF7043' },
  { key: 'intercom', label: 'Intercom Access', color: '#BA68C8' },
  { key: 'elevator', label: 'Elevator / Lift', color: '#4DB6AC' },
  { key: 'parking', label: 'Dedicated Parking', color: '#4FC3F7' },
  { key: 'caretaker', label: 'On-site Caretaker', color: '#A1887F' },
  { key: 'balcony', label: 'Private Balcony', color: '#A5D6A7' },
  { key: 'rooftop', label: 'Rooftop Terrace', color: '#B39DDB' },
  { key: 'garden', label: 'Garden / Lawn', color: '#81C784' },
  { key: 'storage', label: 'Storage Unit', color: '#DCE775' },
  { key: 'pool', label: 'Swimming Pool', color: '#4DD0E1' },
  { key: 'gym', label: 'Gym & Fitness', color: '#FF8A65' },
  { key: 'playArea', label: 'Kids Play Area', color: '#F48FB1' },
  { key: 'petFriendly', label: 'Pet Friendly', color: '#EF9A9A' },
  { key: 'cleaning', label: 'Housekeeping', color: '#80CBC4' },
  { key: 'garbage', label: 'Garbage Collection', color: '#B0BEC5' },
  { key: 'wheelchair', label: 'Wheelchair Access', color: '#9FA8DA' },
] as const;

export type AmenityKey = (typeof AMENITY_OPTIONS)[number]['key'];

/** What the form holds. Text inputs are kept as strings, exactly as typed. */
export interface ListingDraft {
  // Photos
  imageUrls: string[];
  videoUrl: string | null;
  // Basics
  title: string;
  buildingName: string;
  houseType: ListingHouseType;
  price: string;
  depositMonths: number;
  deposit: string;
  description: string;
  electricityType: ListingElectricity;
  waterFee: string;
  garbageFee: string;
  serviceCharge: string;
  bedrooms: number;
  bathrooms: number;
  // Location
  location: string;
  latitude: number | null;
  longitude: number | null;
  locationConfirmed: boolean;
  /** The backend confirmed the pin matches where the lister stood. Shown, not required. */
  gpsVerified: boolean;
  /** The area last filled in from the lister's position, so it can be told apart from typing. */
  suggestedLocation: string | null;
  // Amenities
  amenities: Record<AmenityKey, boolean>;
  customAmenities: string[];
  // Contact
  managerRole: ListingManagerRole;
  phone: string;
  caretakerLivesOnSite: boolean;
  noViewingFeePledge: boolean;
  caretakerName: string;
  caretakerPhone: string;
  ownerName: string;
  ownerPhone: string;
  // Verification
  documentUrls: string[];
}

export function emptyListingDraft(): ListingDraft {
  const amenities = Object.fromEntries(AMENITY_OPTIONS.map(a => [a.key, false])) as Record<AmenityKey, boolean>;
  // Offered by most places, so on by default (as in the app).
  amenities.water = true;
  amenities.security = true;
  return {
    imageUrls: [],
    videoUrl: null,
    title: '',
    buildingName: '',
    houseType: '1BR',
    price: '',
    depositMonths: 1,
    deposit: '',
    description: '',
    electricityType: 'tokens',
    waterFee: '',
    garbageFee: '',
    serviceCharge: '',
    bedrooms: 1,
    bathrooms: 1,
    location: '',
    latitude: null,
    longitude: null,
    locationConfirmed: false,
    gpsVerified: false,
    suggestedLocation: null,
    amenities,
    customAmenities: [],
    managerRole: 'LANDLORD',
    phone: '',
    caretakerLivesOnSite: true,
    noViewingFeePledge: false,
    caretakerName: '',
    caretakerPhone: '',
    ownerName: '',
    ownerPhone: '',
    documentUrls: [],
  };
}

// ── Parsing helpers ─────────────────────────────────────────────────────

/** Number from what the person typed, or null if it isn't one ("12,000" is not). */
export function parseAmount(raw: string): number | null {
  const text = raw.trim();
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(text) ? Number(text) : null;
}

/** An optional monthly fee: commas and spaces are ignored; blank or not a number counts as 0. */
export function parseFee(raw: string): number {
  return parseAmount(raw.replace(/[,\s]/g, '')) ?? 0;
}

/**
 * Full international number. A leading national "0" is dropped before the
 * country code is added, so 0712 345 678 becomes +254712345678 (not +2540712…).
 */
export function formatPhone(raw: string, dialCode: string = DEFAULT_COUNTRY.dialCode): string {
  const text = raw.trim().replace(/[\s-]/g, '');
  if (text === '') return '';
  if (text.startsWith('+')) return text;
  return `${dialCode}${text.replace(/^0/, '')}`;
}

/**
 * Whether a position-based area suggestion may replace what's in the field:
 * only when it's empty or still holds the previous suggestion untouched.
 */
export function shouldApplyAreaSuggestion(currentText: string, previousSuggestion: string | null): boolean {
  const text = currentText.trim();
  if (text === '') return true;
  return previousSuggestion !== null && text === previousSuggestion;
}

// ── Validation ──────────────────────────────────────────────────────────

export type StepErrors = Record<string, string>;

/**
 * Errors for one step (0-based), keyed like the app's: photos, title, price,
 * locationText, gps, phone, caretakerName, caretakerPhone. An empty object
 * means the step can continue.
 */
export function validateStep(draft: ListingDraft, step: number): StepErrors {
  const errors: StepErrors = {};

  if (step === 0) {
    if (draft.imageUrls.length < MIN_PHOTOS) {
      errors.photos = `Add at least ${MIN_PHOTOS} photos to continue`;
    }
  } else if (step === 1) {
    if (draft.title.trim() === '') errors.title = 'Give your listing a title';

    const priceText = draft.price.trim();
    const price = parseAmount(priceText);
    if (priceText === '') errors.price = 'Enter the monthly rent';
    else if (price === null || price <= 0) errors.price = 'Enter a valid amount';
  } else if (step === 2) {
    if (draft.location.trim() === '') errors.locationText = 'Add a neighborhood or street';
    if (!draft.locationConfirmed) errors.gps = 'Use your current location to continue';
  } else if (step === 4) {
    if (draft.phone.trim() === '') errors.phone = 'Add a contact phone number';
    if (draft.managerRole !== 'LANDLORD') {
      if (draft.caretakerName.trim() === '') errors.caretakerName = 'Enter the name of the on-site contact';
      if (draft.caretakerPhone.trim() === '') errors.caretakerPhone = 'Enter their phone number';
    }
  }
  return errors;
}

// ── Request body ────────────────────────────────────────────────────────

/**
 * The status to send when saving progress (not publishing). A listing that is
 * already live keeps its status: the backend treats a missing status as
 * PUBLISHED and an explicit DRAFT would take a live listing off the market.
 */
export function statusForProgressSave(editingStatus: string | null | undefined): string {
  return editingStatus ?? 'DRAFT';
}

export interface PayloadOptions {
  /** 'DRAFT' while the form is incomplete, 'PUBLISHED' on submit; see statusForProgressSave. */
  status: string;
  /** When editing, keep the listing's current values; new listings are available and unverified. */
  available?: boolean;
  verified?: boolean;
  country?: { code: string; dialCode: string; currencyCode?: string };
}

/**
 * The body for POST/PUT /api/properties. Keys, including the snake_case
 * duplicates and which ones are only present when filled in, are what the app
 * sends, with three differences: owner-endorsement details are dropped for
 * direct owners (the form hides them, so they could only be left over from a
 * role change); the endorsement token and flag are not sent at all (the
 * backend makes the token itself and never accepts either from a client); and
 * the "free viewings" pledge is not sent, as the backend has no field for it.
 */
export function buildPropertyPayload(draft: ListingDraft, options: PayloadOptions): Record<string, unknown> {
  const country = options.country ?? DEFAULT_COUNTRY;
  const trimmed = (text: string) => text.trim();
  const deposit = trimmed(draft.deposit);
  const buildingName = trimmed(draft.buildingName);
  const waterFee = parseFee(draft.waterFee);
  const garbageFee = parseFee(draft.garbageFee);
  const serviceCharge = parseFee(draft.serviceCharge);
  const hasManager = draft.managerRole !== 'LANDLORD';
  const ownerName = trimmed(draft.ownerName);
  const ownerPhone = trimmed(draft.ownerPhone);

  const payload: Record<string, unknown> = {
    title: trimmed(draft.title),
    buildingName: buildingName === '' ? null : buildingName,
    location: trimmed(draft.location),
    price: parseAmount(draft.price) ?? 0,
    deposit: deposit === '' ? null : deposit,
    bedrooms: draft.bedrooms,
    bathrooms: draft.bathrooms,
    houseType: draft.houseType,
    type: 'RENTAL',
    available: options.available ?? true,
    verified: options.verified ?? false,
    landlordPhone: formatPhone(draft.phone, country.dialCode),
    description: trimmed(draft.description),
    // The first photo is the cover.
    ...(draft.imageUrls.length > 0 ? { imageUrl: draft.imageUrls[0] } : {}),
    imageUrls: draft.imageUrls,
    videoUrl: draft.videoUrl,
    latitude: draft.latitude,
    longitude: draft.longitude,
    moveInDate: 'Immediate',
    country: country.code,
    status: options.status,
    customAmenities: draft.customAmenities,
    depositMonths: draft.depositMonths,
    deposit_months: draft.depositMonths,
    waterFee,
    water_fee: waterFee,
    garbageFee,
    garbage_fee: garbageFee,
    serviceCharge,
    service_charge: serviceCharge,
    electricityType: draft.electricityType,
    electricity_type: draft.electricityType,
    managerRole: draft.managerRole,
    ...(hasManager
      ? {
          caretakerName: trimmed(draft.caretakerName),
          caretakerPhone: formatPhone(draft.caretakerPhone, country.dialCode),
        }
      : {}),
    caretakerLivesOnSite: draft.caretakerLivesOnSite,
    documentUrls: draft.documentUrls,
    ...(hasManager && ownerName !== '' ? { ownerVerifyName: ownerName } : {}),
    ...(hasManager && ownerPhone !== '' ? { ownerVerifyPhone: formatPhone(ownerPhone, country.dialCode) } : {}),
  };

  for (const { key } of AMENITY_OPTIONS) payload[key] = draft.amenities[key] ?? false;
  return payload;
}

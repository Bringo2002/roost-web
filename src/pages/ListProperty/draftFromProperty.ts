import type { Property } from '../../types/property';
import {
  AMENITY_OPTIONS,
  ELECTRICITY_TYPES,
  HOUSE_TYPES,
  emptyListingDraft,
  type ListingDraft,
  type ListingElectricity,
  type ListingHouseType,
  type ListingManagerRole,
} from '../../types/listing';

/** Optional fees: empty when there is none, so the field shows blank rather than 0. */
const text = (value: number): string => (value > 0 ? String(value) : '');

function houseTypeOf(value: string): ListingHouseType {
  return (HOUSE_TYPES as readonly string[]).includes(value) ? (value as ListingHouseType) : '1BR';
}

/**
 * Older listings may carry the backend's own spellings; map them onto the
 * three billing options the form offers.
 */
function electricityOf(value: string): ListingElectricity {
  if ((ELECTRICITY_TYPES as readonly string[]).includes(value)) return value as ListingElectricity;
  switch (value.toUpperCase()) {
    case 'MONTHLY_BILL':
    case 'POSTPAID':
      return 'postpaid';
    case 'INCLUDED':
      return 'included';
    default:
      return 'tokens';
  }
}

function roleOf(value: string): ListingManagerRole {
  return value === 'CARETAKER' || value === 'AGENT' ? value : 'LANDLORD';
}

/**
 * The form's state for an existing listing, so it can be changed or finished.
 * Every field the form edits is carried over, all 26 amenities included.
 */
export function draftFromProperty(p: Property): ListingDraft {
  const draft = emptyListingDraft();
  const stored = p as unknown as Record<string, unknown>;

  const amenities = { ...draft.amenities };
  for (const { key } of AMENITY_OPTIONS) amenities[key] = stored[key] === true;

  const hasPin = p.latitude != null && p.longitude != null;

  return {
    ...draft,
    imageUrls: [...(p.imageUrls ?? [])],
    videoUrl: p.videoUrl ?? null,
    title: p.title ?? '',
    buildingName: p.buildingName ?? '',
    houseType: houseTypeOf(String(p.houseType ?? '')),
    price: String(p.price),
    depositMonths: p.depositMonths ?? 1,
    deposit: p.deposit ?? '',
    description: p.description ?? '',
    electricityType: electricityOf(String(p.electricityType ?? '')),
    waterFee: text(p.waterFee),
    garbageFee: text(p.garbageFee),
    serviceCharge: text(p.serviceCharge),
    bedrooms: p.bedrooms ?? 1,
    bathrooms: p.bathrooms ?? 1,
    location: p.location ?? '',
    latitude: hasPin ? (p.latitude as number) : null,
    longitude: hasPin ? (p.longitude as number) : null,
    // A saved pin counts as captured; whether the backend verified it is shown separately.
    locationConfirmed: hasPin,
    gpsVerified: p.gpsVerified === true,
    amenities,
    customAmenities: [...(p.customAmenities ?? [])],
    managerRole: roleOf(String(p.managerRole ?? 'LANDLORD')),
    phone: p.landlordPhone ?? '',
    caretakerLivesOnSite: p.caretakerLivesOnSite ?? true,
    caretakerName: p.caretakerName ?? '',
    caretakerPhone: p.caretakerPhone ?? '',
    ownerName: p.ownerVerifyName ?? '',
    ownerPhone: p.ownerVerifyPhone ?? '',
    documentUrls: [...(p.documentUrls ?? [])],
  };
}

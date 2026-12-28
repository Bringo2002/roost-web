import type { IconName } from '../components/Icon/Icon';

export interface NearbyPlace {
  name: string;
  category: string;
  distanceMeters: number;
  lat: number;
  lng: number;
}

/** The backend sends the list as a JSON string. Anything unusable is dropped. */
export function parseNearby(raw: string | null | undefined): NearbyPlace[] {
  if (!raw) return [];
  try {
    const decoded: unknown = JSON.parse(raw);
    if (!Array.isArray(decoded)) return [];
    return decoded.filter(
      (f): f is NearbyPlace =>
        typeof f?.name === 'string' && typeof f.category === 'string' &&
        Number.isFinite(f.distanceMeters) && Number.isFinite(f.lat) && Number.isFinite(f.lng),
    );
  } catch {
    return [];
  }
}

const CATEGORIES: Record<string, { label: string; icon: IconName }> = {
  supermarket: { label: 'Supermarket', icon: 'cart' },
  pharmacy: { label: 'Pharmacy', icon: 'pill' },
  mall: { label: 'Mall', icon: 'bag' },
  hospital: { label: 'Hospital', icon: 'hospital' },
  school: { label: 'School', icon: 'school' },
  bus_station: { label: 'Bus station', icon: 'bus' },
  bank: { label: 'Bank', icon: 'bank' },
  restaurant: { label: 'Restaurant', icon: 'restaurant' },
  police: { label: 'Police station', icon: 'shield-check' },
  gas_station: { label: 'Petrol station', icon: 'fuel' },
  road: { label: 'Major road', icon: 'road' },
};

export const categoryOf = (key: string): { label: string; icon: IconName } =>
  Object.prototype.hasOwnProperty.call(CATEGORIES, key) ? CATEGORIES[key] : { label: 'Place', icon: 'map-pin' };

/** "600m from TRM Mall". Rounded first, so 999.6m reads "1.0km". */
export function facilityLabel(place: NearbyPlace): string {
  const metres = Math.round(place.distanceMeters);
  const distance = metres < 1000 ? `${metres}m` : `${(place.distanceMeters / 1000).toFixed(1)}km`;
  return `${distance} from ${place.name}`;
}

export const directionsUrl = (place: NearbyPlace): string =>
  `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}&travelmode=driving`;

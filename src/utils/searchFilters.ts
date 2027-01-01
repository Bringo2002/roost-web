import type { PropertyFilters } from '../services/properties';

/** The values the backend stores, with the app's labels. */
export const HOUSE_TYPES = [
  { value: 'BEDSITTER', label: 'Bedsitter' },
  { value: 'STUDIO', label: 'Studio' },
  { value: '1BR', label: '1 Bedroom' },
  { value: '2BR', label: '2 Bedroom' },
  { value: '3BR+', label: '3 Bedroom+' },
];

/**
 * The backend's `type` parameter is the house type. "3BR+" isn't a stored
 * type: it means three or more bedrooms.
 */
export function houseTypeFilter(houseType: string, bedrooms = 0): Pick<PropertyFilters, 'type' | 'bedrooms'> {
  if (houseType === '3BR+') return { bedrooms: Math.max(bedrooms, 3) };
  return {
    ...(houseType ? { type: houseType } : {}),
    ...(bedrooms > 0 ? { bedrooms } : {}),
  };
}

export const SORTS = [
  { value: '', label: 'Newest' },
  { value: 'nearest', label: 'Nearest' },
  { value: 'recommended', label: 'Recommended' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
] as const;

export type SortChoice = (typeof SORTS)[number]['value'];

/**
 * Nearest is what the server does when it has a position and no `sort`. With
 * any other order the position only limits the area searched.
 */
export function sortFilter(sort: SortChoice, position: { lat: number; lng: number } | null): Pick<PropertyFilters, 'sort' | 'lat' | 'lng'> {
  return {
    ...(sort && sort !== 'nearest' ? { sort } : {}),
    // Without a sort value the server would order by distance, so Newest says so.
    ...(sort === '' && position ? { sort: 'newest' } : {}),
    ...(position ?? {}),
  };
}

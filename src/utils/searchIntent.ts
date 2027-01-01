// A port of the app's lib/utils/property_search.dart and search_request.dart.
// The app's local word matching isn't ported: the server matches the words
// (`q`), so only the constraints it can't see are checked here.
import { houseTypeFilter } from './searchFilters';
import type { PropertyFilters } from '../services/properties';
import type { Property } from '../types/property';

export interface SearchIntent {
  tokens: string[];
  minPrice?: number;
  maxPrice?: number;
  houseType?: string;
  furnished: boolean;
  unfurnished: boolean;
  amenities: string[];
}

const MULTIPLIERS: Record<string, number> = { k: 1000, thousand: 1000, million: 1000000 };

const NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
  // Common mistypings in front of "bedroom".
  oned: 1, onne: 1, onr: 1, twoo: 2, tow: 2, thre: 3, threee: 3, fuor: 4,
};

const STOP_WORDS = new Set(
  ('a an the and or for to of in at on near nearby around by with rent rental rentals let apartment apartments house houses ' +
    'home homes flat flats unit units place room rooms looking want need find me my i im am is are please cheap affordable ' +
    'nice good best available above plus within under below km kms minutes mins walk walking distance away from').split(' '),
);

const CUR = String.raw`(?:ksh|kes|shs?|\$)?\s*`;
const NUM = String.raw`(\d+(?:\.\d+)?)`;
const SUFFIX = String.raw`\s*(k|thousand|million)?`;
// Distances, times and room counts are never prices.
const UNIT_GUARD = String.raw`(?!\s*(?:km|kms|kilomet|meter|metre|min|mile|bed|br\b|bath|year|month|floor|stor|sq|m2))`;

const re = (source: string) => new RegExp(source, 'g');
const RANGE = re(String.raw`\b(?:between\s+)?` + CUR + NUM + SUFFIX + String.raw`\s*(?:to|-|–|and|until)\s*` + CUR + NUM + SUFFIX + String.raw`\b`);
const UPPER = re(String.raw`\b(?:under|below|less than|lower than|cheaper than|up to|upto|within|max(?:imum)?|not more than|at most|budget(?: of| is)?)\s*` + CUR + NUM + SUFFIX + String.raw`\b` + UNIT_GUARD);
const LOWER = re(String.raw`\b(?:above|over|more than|greater than|from|at least|minimum|min|starting(?: at| from)?)\s*` + CUR + NUM + SUFFIX + String.raw`\b` + UNIT_GUARD);
const POST_UPPER = re(String.raw`\b` + NUM + SUFFIX + String.raw`\s*(?:max|maximum|or less|or below|or under|and below|and under|or cheaper)\b`);
const POST_LOWER = re(String.raw`\b` + NUM + SUFFIX + String.raw`\s*(?:min|minimum|or more|or above|and above|and over)\b`);
const BARE_K = re(String.raw`\b` + CUR + NUM + String.raw`\s*(k|thousand)\b`);
const BARE_BIG = /\b(\d{4,7})\b(?!\s*(?:sq|sqft|m2|sqm|km|m\b))/g;

const BEDROOM_WORD = String.raw`(?:bed\s?r+o{0,3}[mn]s?|bdrms?|beds?)`;
const BEDROOMS = new RegExp(
  String.raw`\b(\d|one|two|three|four|five|six|oned|onne|onr|twoo|tow|threee|thre|fuor)\s*(?:` + BEDROOM_WORD +
    String.raw`|brs?|bhk)\b(?:\s*(?:and above|plus|or more))?`,
);
const LOOSE_BEDROOM = re(String.raw`\b` + BEDROOM_WORD + String.raw`\b`);
const BEDSITTER = /\b(?:bed\s?sit{1,2}(?:er)?s?|single\s+rooms?)\b/;
const STUDIO = /\bstudios?\b/;
const UNFURNISHED = /\b(?:unfurnished|(?:not|non)\s+furnished)\b/g;
const FURNISHED = /\b(?:semi\s+)?furnished\b/g;

type Flag = keyof Property;

/** key (also the listing's flag), pattern, and words that count in the listing's text. */
const AMENITIES: [Flag, RegExp, string[]][] = [
  ['parking', /\bparking\b/g, ['parking']],
  ['wifi', /\b(?:wi\s?fi|internet|fib(?:re|er))\b/g, ['wifi', 'internet', 'fibre', 'fiber']],
  ['water', /\bwater\b/g, ['water']],
  ['security', /\b(?:security|guards?)\b/g, ['security', 'guard', 'guards']],
  ['pool', /\b(?:swimming\s+pool|pool)\b/g, ['pool']],
  ['gym', /\bgym\b/g, ['gym']],
  ['ac', /\b(?:ac|air\s?con(?:ditioning|ditioner)?)\b/g, ['ac', 'aircon']],
  ['heating', /\bheating\b/g, ['heating']],
  ['laundry', /\b(?:laundry|washing machine)\b/g, ['laundry']],
  ['dstv', /\bdstv\b/g, ['dstv']],
  ['fence', /\bfenced?\b/g, ['fence', 'fenced']],
  ['intercom', /\bintercom\b/g, ['intercom']],
  ['elevator', /\b(?:elevator|lift)\b/g, ['elevator', 'lift']],
  ['caretaker', /\bcaretaker\b/g, ['caretaker']],
  ['rooftop', /\broof\s?top\b/g, ['rooftop']],
  ['garden', /\bgardens?\b/g, ['garden', 'gardens']],
  ['storage', /\bstorage\b/g, ['storage']],
  ['playArea', /\b(?:play\s?area|playground)\b/g, ['playground']],
  ['cleaning', /\bcleaning\b/g, ['cleaning']],
  ['garbage', /\bgarbage\b/g, ['garbage']],
  ['wheelchair', /\bwheelchair\b/g, ['wheelchair']],
  ['solar', /\bsolar\b/g, ['solar']],
  ['generator', /\b(?:generator|backup power)\b/g, ['generator']],
  ['balcony', /\bbalcon(?:y|ies)\b/g, ['balcony', 'balconies']],
  ['petFriendly', /\b(?:pet\s?friendly|pets?)\b/g, ['pets']],
];

export function parseSearch(query: string): SearchIntent {
  let t = ` ${query.toLowerCase()} `.replace(/a\/c/g, 'ac').replace(/(\d),(?=\d{3})/g, '$1');
  let minPrice: number | undefined;
  let maxPrice: number | undefined;
  const setMax = (v: number) => { maxPrice = maxPrice === undefined ? v : Math.min(maxPrice, v); };
  const setMin = (v: number) => { minPrice = minPrice === undefined ? v : Math.max(minPrice, v); };
  const value = (n: string, suffix?: string) => Number(n) * (suffix ? MULTIPLIERS[suffix] : 1);
  const take = (pattern: RegExp, set: (v: number) => void) => {
    t = t.replace(pattern, (_m, n: string, suffix: unknown) => {
      set(value(n, typeof suffix === 'string' ? suffix : undefined));
      return ' ';
    });
  };

  t = t.replace(RANGE, (match, n1: string, s1: string | undefined, n2: string, s2: string | undefined) => {
    // "15 to 25k" means both are thousands.
    const first = !s1 && s2 && Number(n1) < Number(n2) ? s2 : s1;
    const a = value(n1, first);
    const b = value(n2, s2);
    if (Math.max(a, b) < 1000) return match; // "1 to 2 bedroom"
    setMin(Math.min(a, b));
    setMax(Math.max(a, b));
    return ' ';
  });
  take(UPPER, setMax);
  take(LOWER, setMin);
  take(POST_UPPER, setMax);
  take(POST_LOWER, setMin);
  take(BARE_K, setMax);
  take(BARE_BIG, setMax);

  t = t.replace(/[-–_/+]/g, ' ').replace(/[^\p{L}\p{N}.\s]/gu, ' ').replace(/(?<!\d)\.|\.(?!\d)/g, ' ');

  let houseType: string | undefined;
  const bed = BEDROOMS.exec(t);
  if (bed) {
    const n = NUMBERS[bed[1]] ?? Number(bed[1]);
    if (n >= 1) houseType = n === 1 ? '1BR' : n === 2 ? '2BR' : '3BR+';
    t = t.replace(bed[0], ' ');
  } else {
    for (const [pattern, type] of [[BEDSITTER, 'BEDSITTER'], [STUDIO, 'STUDIO']] as const) {
      if (pattern.test(t)) {
        houseType = type;
        t = t.replace(pattern, ' ');
        break;
      }
    }
  }
  t = t.replace(LOOSE_BEDROOM, ' ');

  // "unfurnished" first: it is not "furnished".
  const take1 = (pattern: RegExp) => {
    const before = t;
    t = t.replace(pattern, ' ');
    return before !== t;
  };
  const unfurnished = take1(UNFURNISHED);
  const furnished = take1(FURNISHED);
  const amenities = AMENITIES.filter(([, pattern]) => take1(pattern)).map(([key]) => key as string);

  const tokens = t.split(/\s+/).filter((w, i, all) => w && !STOP_WORDS.has(w) && all.indexOf(w) === i && !/^\d{1,3}$/.test(w));

  return { tokens, minPrice, maxPrice, houseType, furnished, unfurnished, amenities };
}

/** The filter panel's own values; '' or undefined means not set. */
export interface SheetFilters {
  houseType?: string;
  bedrooms?: number;
  minPrice?: number;
  maxPrice?: number;
  furnished?: boolean;
  parking?: boolean;
  wifi?: boolean;
  water?: boolean;
  security?: boolean;
  verified?: boolean;
}

const SERVER_AMENITIES = ['parking', 'wifi', 'water', 'security'] as const;

/** The search box and the panel together, as /api/properties/filter parameters. */
export function searchFilterParams(text: string, sheet: SheetFilters = {}): PropertyFilters {
  const intent = parseSearch(text.trim());
  const { houseType, bedrooms, minPrice, maxPrice, furnished, ...toggles } = sheet;
  const params: PropertyFilters = { ...toggles, ...houseTypeFilter(houseType || intent.houseType || '', bedrooms) };

  // A price typed in the box can only tighten the panel's range.
  const low = [minPrice, intent.minPrice].filter((v): v is number => v !== undefined);
  const high = [maxPrice, intent.maxPrice].filter((v): v is number => v !== undefined);
  if (low.length) params.minPrice = Math.max(...low);
  if (high.length) params.maxPrice = Math.min(...high);

  if (furnished || intent.furnished) params.furnished = true;
  for (const key of SERVER_AMENITIES) if (intent.amenities.includes(key)) params[key] = true;
  if (intent.tokens.length) params.q = intent.tokens.join(' ');
  return params;
}

/** What the server can't check: the other amenity words, "unfurnished", and conflicts. */
export function matchesIntent(p: Property, intent: SearchIntent): boolean {
  const { houseType, minPrice, maxPrice } = intent;
  if (houseType && p.houseType?.toUpperCase() !== houseType && !(houseType === '3BR+' && p.bedrooms >= 3)) return false;
  if (maxPrice !== undefined && p.price > maxPrice) return false;
  if (minPrice !== undefined && p.price < minPrice) return false;
  if (intent.furnished && !p.furnished) return false;
  if (intent.unfurnished && p.furnished) return false;
  if (!intent.amenities.length) return true;

  const words = new Set(
    [p.title, p.buildingName, p.location, p.description, ...(Array.isArray(p.customAmenities) ? p.customAmenities : [])]
      .join(' ')
      .toLowerCase()
      .split(/[^a-z0-9]+/),
  );
  return AMENITIES.every(
    ([key, , synonyms]) => !intent.amenities.includes(key as string) || Boolean(p[key]) || synonyms.some(w => words.has(w)),
  );
}

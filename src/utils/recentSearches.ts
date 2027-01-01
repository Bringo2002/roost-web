// Kept in this browser only, like the app's per-device list.
const KEY = 'recent_searches';
const MAX = 8;

export function getRecentSearches(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter((q): q is string => typeof q === 'string') : [];
  } catch {
    return [];
  }
}

function save(list: string[]): string[] {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* private browsing: the list just isn't kept */
  }
  return list;
}

/** Newest first, one entry per search whatever its capitals. */
export function addRecentSearch(query: string): string[] {
  const text = query.trim();
  if (!text) return getRecentSearches();
  const rest = getRecentSearches().filter(q => q.toLowerCase() !== text.toLowerCase());
  return save([text, ...rest].slice(0, MAX));
}

export const removeRecentSearch = (query: string) => save(getRecentSearches().filter(q => q !== query));
export const clearRecentSearches = () => save([]);

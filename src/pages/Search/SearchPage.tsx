import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useProperties } from '../../hooks/useProperties';
import { useSavedProperties } from '../../hooks/useSavedProperties';
import { PropertyCard } from '../../components/PropertyCard/PropertyCard';
import type { PropertyFilters } from '../../services/properties';
import { HOUSE_TYPES, SORTS, sortFilter, type SortChoice } from '../../utils/searchFilters';
import { matchesIntent, parseSearch, searchFilterParams, type SheetFilters } from '../../utils/searchIntent';
import { addRecentSearch, clearRecentSearches, getRecentSearches, removeRecentSearch } from '../../utils/recentSearches';
import styles from './Search.module.css';

const TOGGLES = [
  { key: 'furnished', label: 'Furnished' },
  { key: 'parking', label: 'Parking' },
  { key: 'wifi', label: 'Wi-Fi' },
  { key: 'water', label: 'Water' },
  { key: 'security', label: 'Security' },
  { key: 'verified', label: 'Verified only' },
] as const;

type Toggle = (typeof TOGGLES)[number]['key'];

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const qFromUrl = searchParams.get('q') || '';

  const [search, setSearch] = useState(qFromUrl);
  const [houseType, setHouseType] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [toggles, setToggles] = useState<Partial<Record<Toggle, boolean>>>({});
  // Onboarding passes the location it was given, so nearest comes first.
  const shared = (useLocation().state as { position?: { lat: number; lng: number } } | null)?.position;
  const [sort, setSort] = useState<SortChoice>(shared ? 'nearest' : '');
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(shared ?? null);
  const [notice, setNotice] = useState('');
  const [applied, setApplied] = useState<{ text: string; sheet: SheetFilters }>({ text: qFromUrl, sheet: {} });
  const [recent, setRecent] = useState(getRecentSearches);

  // The header's search box changes the URL while this page is already open.
  useEffect(() => {
    setSearch(qFromUrl);
    setApplied(current => ({ ...current, text: qFromUrl }));
    setRecent(addRecentSearch(qFromUrl));
  }, [qFromUrl]);

  const { isSaved, toggle } = useSavedProperties();
  // The order applies at once; the other filters wait for the Search button.
  const filters: PropertyFilters = { ...searchFilterParams(applied.text, applied.sheet), ...sortFilter(sort, position), size: 40 };
  const { properties: found, isLoading, error } = useProperties(filters);
  const intent = parseSearch(applied.text);
  const properties = found.filter(p => matchesIntent(p, intent));

  const handleApply = (text = search) => {
    const sheet: SheetFilters = { houseType, ...toggles };
    if (bedrooms) sheet.bedrooms = Number(bedrooms);
    if (minPrice) sheet.minPrice = Number(minPrice);
    if (maxPrice) sheet.maxPrice = Number(maxPrice);
    setApplied({ text, sheet });
    setRecent(addRecentSearch(text));
  };

  const chooseSort = (choice: SortChoice) => {
    setNotice('');
    if (choice !== 'nearest' || position) {
      setSort(choice);
      return;
    }
    const denied = () => setNotice('Allow location access to see the nearest listings first.');
    if (!navigator.geolocation) {
      denied();
      return;
    }
    navigator.geolocation.getCurrentPosition(
      found => {
        setPosition({ lat: found.coords.latitude, lng: found.coords.longitude });
        setSort('nearest');
      },
      denied,
      { timeout: 10_000 },
    );
  };

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Search Properties</h1>

      <div className={styles.filters}>
        <div className={styles.filterGroup}>
          <label className={styles.filterLabel} htmlFor="search-q">Keyword</label>
          <input
            id="search-q"
            className={styles.filterInput}
            placeholder="e.g. bedsitter Kilimani under 15k"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleApply(); }}
          />
        </div>
        <div className={styles.filterGroup}>
          <label className={styles.filterLabel} htmlFor="search-house">House Type</label>
          <select id="search-house" className={styles.filterSelect} value={houseType} onChange={e => setHouseType(e.target.value)}>
            <option value="">Any</option>
            {HOUSE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
        <div className={styles.filterGroup}>
          <label className={styles.filterLabel} htmlFor="search-min">Min Price</label>
          <input id="search-min" className={styles.filterInput} type="number" placeholder="0" value={minPrice} onChange={e => setMinPrice(e.target.value)} />
        </div>
        <div className={styles.filterGroup}>
          <label className={styles.filterLabel} htmlFor="search-max">Max Price</label>
          <input id="search-max" className={styles.filterInput} type="number" placeholder="Any" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} />
        </div>
        <div className={styles.filterGroup}>
          <label className={styles.filterLabel} htmlFor="search-beds">Bedrooms</label>
          <select id="search-beds" className={styles.filterSelect} value={bedrooms} onChange={e => setBedrooms(e.target.value)}>
            <option value="">Any</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
          </select>
        </div>
        <div className={styles.toggles}>
          {TOGGLES.map(t => (
            <label key={t.key}>
              <input
                type="checkbox"
                checked={!!toggles[t.key]}
                onChange={e => setToggles(current => ({ ...current, [t.key]: e.target.checked || undefined }))}
              />
              {t.label}
            </label>
          ))}
        </div>
        <button className={styles.applyBtn} onClick={() => handleApply()} type="button">
          Search
        </button>
      </div>

      {recent.length > 0 && (
        <div className={styles.recent}>
          <span className={styles.filterLabel}>Recent searches</span>
          {recent.map(text => (
            <span key={text} className={styles.chip}>
              <button type="button" onClick={() => { setSearch(text); handleApply(text); }}>{text}</button>
              <button type="button" aria-label={`Remove ${text}`} onClick={() => setRecent(removeRecentSearch(text))}>×</button>
            </span>
          ))}
          <button type="button" className={styles.clear} onClick={() => setRecent(clearRecentSearches())}>Clear</button>
        </div>
      )}

      <div className={styles.toolbar}>
        <div className={styles.results}>
          {!isLoading && !error && `${properties.length} properties found`}
        </div>
        <label className={styles.filterLabel}>
          Sort by{' '}
          <select className={styles.filterSelect} value={sort} onChange={e => chooseSort(e.target.value as SortChoice)}>
            {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
      </div>
      {notice && <p className={styles.error} role="alert">{notice}</p>}

      {isLoading ? (
        <div className={styles.loading}><div className={styles.spinner} /></div>
      ) : error ? (
        <div className={styles.error}>{error}</div>
      ) : properties.length === 0 ? (
        <div className={styles.empty}>No properties match your filters. Try broadening your search.</div>
      ) : (
        <div className={styles.grid}>
          {properties.map(p => (
            <PropertyCard
              key={p.id}
              property={p}
              source={sort === 'recommended' ? 'SEARCH_RECOMMENDED' : 'SEARCH'}
              isSaved={isSaved(p.id)}
              onToggleSave={toggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}

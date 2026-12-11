import { useCallback, useEffect, useRef, useState } from 'react';
import { getMyListingsPage } from '../services/hosting';
import {
  NO_COUNTS,
  countsAfterChange,
  countsAfterDelete,
  listingMatches,
  type HostedListing,
  type ListingCounts,
  type ListingFilter,
} from '../types/hosting';

/** The same list and counts, to put back if a change the server then refuses was shown optimistically. */
export interface ListingsSnapshot {
  items: HostedListing[];
  counts: ListingCounts;
}

/**
 * The host's listings for one filter, loaded a page at a time. Changes (rent
 * it, delete it, publish it) show immediately and keep the counts in step;
 * `restore` undoes them if the server says no.
 */
export function useMyListings() {
  const [filter, setFilterState] = useState<ListingFilter>('ALL');
  const [items, setItems] = useState<HostedListing[]>([]);
  const [counts, setCounts] = useState<ListingCounts>(NO_COUNTS);
  const [hasNext, setHasNext] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const nextPage = useRef(0);
  // Switching filters quickly must not let a slow earlier answer overwrite a later one.
  const requestId = useRef(0);
  // Always the newest list/counts, for callbacks that outlive a render.
  const latest = useRef<ListingsSnapshot>({ items: [], counts: NO_COUNTS });
  latest.current = { items, counts };

  const message = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

  const loadFirstPage = useCallback(async (forFilter: ListingFilter) => {
    const id = ++requestId.current;
    setStatus('loading');
    setError(null);
    setItems([]);
    nextPage.current = 0;
    try {
      const result = await getMyListingsPage(0, forFilter);
      if (id !== requestId.current) return;
      setItems(result.items);
      setCounts(result.counts);
      setHasNext(result.hasNext);
      nextPage.current = result.page + 1;
      setStatus('ready');
    } catch (e) {
      if (id !== requestId.current) return;
      setError(message(e, ''));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    loadFirstPage(filter);
  }, [filter, loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasNext || status !== 'ready') return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const result = await getMyListingsPage(nextPage.current, filter);
      if (id !== requestId.current) return;
      setItems(current => {
        const seen = new Set(current.map(l => l.id));
        return [...current, ...result.items.filter(l => !seen.has(l.id))];
      });
      setCounts(result.counts);
      setHasNext(result.hasNext);
      nextPage.current = result.page + 1;
    } catch {
      // Leave the button available so the host can try again.
    } finally {
      setLoadingMore(false);
    }
  }, [filter, hasNext, loadingMore, status]);

  const setFilter = useCallback((next: ListingFilter) => setFilterState(current => (current === next ? current : next)), []);

  const snapshot = useCallback((): ListingsSnapshot => latest.current, []);
  const restore = useCallback((saved: ListingsSnapshot) => {
    setItems(saved.items);
    setCounts(saved.counts);
  }, []);

  /** Applies `change` to one listing; it leaves the list if it no longer fits the open filter. */
  const updateListing = useCallback(
    (id: number, change: Partial<HostedListing>) => {
      const { items: current, counts: currentCounts } = latest.current;
      const index = current.findIndex(l => l.id === id);
      if (index === -1) return;
      const previous = current[index];
      const updated = { ...previous, ...change };
      setCounts(countsAfterChange(currentCounts, previous, updated));
      setItems(
        listingMatches(updated, filter)
          ? current.map((l, i) => (i === index ? updated : l))
          : current.filter((_, i) => i !== index),
      );
    },
    [filter],
  );

  const removeListing = useCallback((id: number) => {
    const { items: current, counts: currentCounts } = latest.current;
    const removed = current.find(l => l.id === id);
    if (!removed) return;
    setCounts(countsAfterDelete(currentCounts, removed));
    setItems(current.filter(l => l.id !== id));
  }, []);

  return {
    filter,
    setFilter,
    items,
    setItems,
    counts,
    hasNext,
    status,
    error,
    loadingMore,
    loadMore,
    reload: () => loadFirstPage(filter),
    snapshot,
    restore,
    updateListing,
    removeListing,
  };
}

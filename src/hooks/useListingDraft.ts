import { useCallback, useEffect, useState } from 'react';
import { emptyListingDraft, STEP_COUNT, type ListingDraft } from '../types/listing';

const STORAGE_PREFIX = 'roost.listingDraft.v1:';

interface DraftState {
  draft: ListingDraft;
  /** Backend id once the draft has been saved; later saves update it. */
  listingId: number | null;
  step: number;
}

function initialState(): DraftState {
  return { draft: emptyListingDraft(), listingId: null, step: 0 };
}

function load(key: string): DraftState {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return initialState();
    const stored = JSON.parse(raw) as Partial<DraftState>;
    const empty = emptyListingDraft();
    return {
      draft: { ...empty, ...stored.draft, amenities: { ...empty.amenities, ...stored.draft?.amenities } },
      listingId: typeof stored.listingId === 'number' ? stored.listingId : null,
      step: Math.min(Math.max(Number(stored.step) || 0, 0), STEP_COUNT - 1),
    };
  } catch {
    return initialState();
  }
}

/**
 * The listing form's state. A new listing is kept in this browser as you go so
 * a refresh or a closed tab doesn't lose it (uploaded photos are already on
 * the server, only their links are kept here), private to the signed-in user.
 * Changing an existing listing starts from the saved listing instead.
 */
export function useListingDraft(userId: number, existing?: { draft: ListingDraft; listingId: number; step?: number }) {
  const key = `${STORAGE_PREFIX}${userId}`;
  // An existing listing is the source of truth on the server, so changing it
  // starts from that and isn't mixed with the saved new-listing form.
  const [state, setState] = useState<DraftState>(() =>
    existing ? { draft: existing.draft, listingId: existing.listingId, step: existing.step ?? 0 } : load(key),
  );

  useEffect(() => {
    if (existing) return;
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* storage full or blocked: the form still works, it just won't survive a refresh */
    }
  }, [existing, key, state]);

  const updateDraft = useCallback(
    (change: Partial<ListingDraft> | ((d: ListingDraft) => ListingDraft)) =>
      setState(s => ({
        ...s,
        draft: typeof change === 'function' ? change(s.draft) : { ...s.draft, ...change },
      })),
    [],
  );
  const setStep = useCallback((step: number) => setState(s => ({ ...s, step })), []);
  const setListingId = useCallback((listingId: number) => setState(s => ({ ...s, listingId })), []);
  const discard = useCallback(() => {
    if (existing) return;
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
    setState(initialState());
  }, [existing, key]);

  return { ...state, updateDraft, setStep, setListingId, discard };
}

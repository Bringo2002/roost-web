import { useCallback, useEffect, useState } from 'react';
import { getPropertyById } from '../services/properties';
import type { PropertyVerification } from '../types/verification';
import type { ListingDraft } from '../types/listing';

type Verified = { verification?: PropertyVerification | null };

/** The backend's word on what has been checked for the listing being edited. */
export function useListingVerification(
  listingId: number | null,
  initial: PropertyVerification | null | undefined,
  updateDraft: (change: Partial<ListingDraft>) => void,
) {
  const [verification, setVerification] = useState<PropertyVerification | null>(initial ?? null);

  // Saving can clear a check (moving the pin does), so take each answer.
  const adopt = useCallback(
    (saved: Verified | undefined) => {
      if (!saved?.verification) return;
      setVerification(saved.verification);
      updateDraft({ gpsVerified: saved.verification.onSite === 'PASSED' });
    },
    [updateDraft],
  );

  // A new listing restored from this browser (say, after verifying a phone)
  // has been saved before, so ask where it stands.
  const unknown = verification === null && listingId !== null;
  useEffect(() => {
    if (!unknown) return;
    let current = true;
    getPropertyById(listingId!)
      .then(property => {
        const found = (property as Verified).verification;
        if (current && found) setVerification(found);
      })
      .catch(() => { /* the checklist just shows nothing done yet */ });
    return () => { current = false; };
  }, [unknown, listingId]);

  return { verification, adopt };
}

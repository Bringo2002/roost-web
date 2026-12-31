import { useEffect, useRef } from 'react';
import { trackListing, type ListingEventSource } from '../services/listingEvents';

/** Reports a listing once at least half its card has been on screen for a second. */
export function useImpression(propertyId: number, source?: ListingEventSource) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !source || typeof IntersectionObserver === 'undefined') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry.isIntersecting) timer = setTimeout(() => trackListing(propertyId, 'IMPRESSION', source), 1000);
      },
      { threshold: 0.5 },
    );
    observer.observe(element);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [propertyId, source]);

  return ref;
}

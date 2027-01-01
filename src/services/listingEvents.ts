import { api, getAuthToken } from './api';

/** Interaction reporting for listing ranking, batched like the app's. */
export type ListingEventType = 'IMPRESSION' | 'CLICK' | 'SAVE' | 'CHAT_STARTED';
export type ListingEventSource = 'HOME_NEARBY' | 'SEARCH' | 'SEARCH_RECOMMENDED';

interface ListingEvent {
  propertyId: number;
  type: ListingEventType;
  source?: ListingEventSource;
}

const FLUSH_DELAY_MS = 10_000;
const MAX_BATCH = 50;

let queue: ListingEvent[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
// One impression per listing and feed per visit; later events keep the feed.
const impressed = new Set<string>();
const lastSource = new Map<number, ListingEventSource>();

export function flushListingEvents(): void {
  clearTimeout(timer);
  timer = undefined;
  const events = queue;
  queue = [];
  // The backend only takes events from signed-in users.
  if (events.length === 0 || !getAuthToken()) return;
  for (let i = 0; i < events.length; i += MAX_BATCH) {
    // Telemetry never gets in the way: a failed batch is dropped.
    api.post('/api/events/listings', { events: events.slice(i, i + MAX_BATCH) }).catch(() => {});
  }
}

export function trackListing(propertyId: number, type: ListingEventType, source?: ListingEventSource): void {
  if (!propertyId) return;
  if (source) lastSource.set(propertyId, source);
  const from = source ?? lastSource.get(propertyId);
  if (type === 'IMPRESSION') {
    const key = `${propertyId}:${from}`;
    if (impressed.has(key)) return;
    impressed.add(key);
  }
  queue.push(from ? { propertyId, type, source: from } : { propertyId, type });
  if (queue.length >= MAX_BATCH) flushListingEvents();
  else timer ??= setTimeout(flushListingEvents, FLUSH_DELAY_MS);
}

// Send what's waiting when the tab is hidden, before it may be closed.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushListingEvents();
  });
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useMyListings } from '../../hooks/useMyListings';
import { ApiError } from '../../services/api';
import { deleteProperty, publishProperty, toggleAvailability } from '../../services/properties';
import { verifyListingGps } from '../../services/hosting';
import { getVerificationFix, verificationPayload } from '../../services/location';
import {
  bulletList,
  sortDraftsFirst,
  type HostedListing,
  type ListingFilter,
} from '../../types/hosting';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { Icon, type IconName } from '../../components/Icon/Icon';
import { HostedListingCard } from './HostedListingCard';
import { ApplicationsSheet } from './ApplicationsSheet';
import { endorsementShareUrl } from '../../utils/endorsement';
import styles from './Hosting.module.css';

const FILTER_CHIPS: { key: ListingFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PUBLISHED', label: 'Available' },
  { key: 'DRAFT', label: 'Drafts' },
  { key: 'RENTED', label: 'Rented' },
];

interface Confirmation {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string | null;
  destructive?: boolean;
  onConfirm: () => void;
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function HostingPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const list = useMyListings();
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set());
  const [toast, setToast] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [applicationsFor, setApplicationsFor] = useState<HostedListing | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) navigate('/login');
  }, [authLoading, isAuthenticated, navigate]);

  const notify = useCallback((message: string, durationMs = 4000) => {
    setToast(message);
    setTimeout(() => setToast(null), durationMs);
  }, []);

  // A message handed over by the listing editor after saving, shown once.
  const arrivalToast = (location.state as { toast?: string } | null)?.toast;
  useEffect(() => {
    if (!arrivalToast) return;
    notify(arrivalToast);
    navigate(location.pathname, { replace: true, state: null });
  }, [arrivalToast, location.pathname, navigate, notify]);

  // Load the next page as the end of the list scrolls into view.
  const { loadMore } = list;
  useEffect(() => {
    const sentinel = sentinelRef.current;
    // Without observers the Load more button still works.
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) loadMore();
    }, { rootMargin: '400px' });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  const isBusy = (id: number) => busyIds.has(id);
  const withBusy = async (id: number, work: () => Promise<void>) => {
    setBusyIds(current => new Set(current).add(id));
    try {
      await work();
    } finally {
      setBusyIds(current => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  };

  const changeAvailability = (listing: HostedListing) =>
    withBusy(listing.id, async () => {
      const saved = list.snapshot();
      const available = !listing.available;
      list.updateListing(listing.id, { available });
      try {
        await toggleAvailability(listing.id, available);
      } catch (e) {
        list.restore(saved);
        notify(messageOf(e, "Couldn't update availability. Please try again."));
      }
    });

  const requestAvailabilityChange = (listing: HostedListing) => {
    if (isBusy(listing.id)) return;
    if (!listing.available) {
      changeAvailability(listing);
      return;
    }
    setConfirmation({
      title: 'Mark as Rented?',
      message: 'This listing will disappear from discovery. You can mark it available again anytime.',
      confirmLabel: 'Mark as Rented',
      onConfirm: () => changeAvailability(listing),
    });
  };

  const deleteListing = (listing: HostedListing) =>
    withBusy(listing.id, async () => {
      const saved = list.snapshot();
      list.removeListing(listing.id);
      try {
        await deleteProperty(listing.id);
      } catch (e) {
        list.restore(saved);
        notify(messageOf(e, "Couldn't delete this listing. Please try again."));
      }
    });

  const requestDelete = (listing: HostedListing) => {
    if (isBusy(listing.id)) return;
    setConfirmation({
      title: 'Delete Listing',
      message: 'Are you sure you want to delete this listing?',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => deleteListing(listing),
    });
  };

  const verifyGps = (listing: HostedListing) => {
    if (isBusy(listing.id)) return;
    return withBusy(listing.id, async () => {
      const fix = await getVerificationFix();
      if (!fix) {
        notify('Could not get your location. Check that location services are enabled.');
        return;
      }
      try {
        const result = await verifyListingGps(listing.id, verificationPayload(fix));
        list.updateListing(listing.id, { gpsVerified: result.gpsVerified, verified: result.verified });
        notify('📍 On-Site GPS Location Verified! Your physical presence has been confirmed at this property.', 6000);
      } catch (e) {
        notify(e instanceof ApiError ? e.message : "Couldn't verify this location. Please try again.", 8000);
      }
    });
  };

  const editListing = (listing: HostedListing) => navigate(`/hosting/edit/${listing.id}`);

  const publishDraft = (listing: HostedListing) => {
    if (isBusy(listing.id)) return;
    return withBusy(listing.id, async () => {
      try {
        await publishProperty(listing.id);
        list.updateListing(listing.id, { status: 'PUBLISHED' });
        list.setItems(items => sortDraftsFirst(items));
        notify('Listing published');
      } catch (e) {
        const violations = e instanceof ApiError ? e.violations : [];
        setConfirmation({
          title: 'Could not publish',
          message:
            violations.length > 0
              ? `Fix these before publishing:\n${bulletList(violations.map(v => v.message))}`
              : "This usually means your phone isn't verified yet. Open the listing to verify and publish?",
          confirmLabel: 'Open Listing',
          onConfirm: () => navigate(`/hosting/edit/${listing.id}`),
        });
      }
    });
  };

  const openEndorsement = (listing: HostedListing) =>
    navigate(`/endorse?token=${encodeURIComponent(listing.endorsementToken ?? '')}`);

  const shareEndorsement = (listing: HostedListing) => {
    if (!listing.endorsementToken) {
      notify("This listing has no endorsement link yet.");
      return;
    }
    const url = endorsementShareUrl(listing, listing.endorsementToken, window.location.origin);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const { counts, filter } = list;
  const chipLabel = (key: ListingFilter, label: string) => {
    const count = { ALL: counts.total, PUBLISHED: counts.available, DRAFT: counts.drafts, RENTED: counts.rented }[key];
    return `${label} (${count})`;
  };

  const stats: { key: ListingFilter; label: string; value: number; icon: IconName }[] = [
    { key: 'ALL', label: 'Total Listings', value: counts.total, icon: 'dashboard' },
    { key: 'DRAFT', label: 'Drafts', value: counts.drafts, icon: 'pen-line' },
    { key: 'PUBLISHED', label: 'Available', value: counts.available, icon: 'check-circle' },
  ];

  return (
    <div className={styles.page}>
      <div className={styles.headerRow}>
        <h1 className={styles.title}>My Listings</h1>
        <button className={styles.primaryBtn} onClick={() => navigate('/hosting/new')} type="button">
          <Icon name="plus" size={16} /> List a Property
        </button>
      </div>

      <div className={styles.stats}>
        {stats.map(stat => (
          <button
            key={stat.key}
            type="button"
            className={`${styles.stat} ${filter === stat.key ? styles.statOn : ''}`}
            aria-pressed={filter === stat.key}
            onClick={() => list.setFilter(stat.key)}
          >
            <Icon name={stat.icon} size={18} />
            <span className={styles.statValue}>{stat.value}</span>
            <span className={styles.statLabel}>{stat.label}</span>
          </button>
        ))}
      </div>

      <div className={styles.verifyBanner}>
        <Icon name="shield-check" size={24} />
        <div>
          <strong>Landlord Verification Center</strong>
          <p>
            {counts.total === 0
              ? 'Complete account & listing proof checks'
              : `${counts.verified}/${counts.total} Listings Fully Verified`}
          </p>
        </div>
        <button type="button" onClick={() => navigate('/hosting/verification')}>Manage</button>
      </div>

      <div className={styles.chips} role="group" aria-label="Filter listings">
        {FILTER_CHIPS.map(chip => (
          <button
            key={chip.key}
            type="button"
            className={`${styles.chip} ${filter === chip.key ? styles.chipOn : ''}`}
            aria-pressed={filter === chip.key}
            onClick={() => list.setFilter(chip.key)}
          >
            {chipLabel(chip.key, chip.label)}
          </button>
        ))}
      </div>

      {list.status === 'loading' ? (
        <div className={styles.list} aria-busy="true" aria-label="Loading your listings">
          {[0, 1, 2].map(i => <div className={styles.skeleton} key={i} />)}
        </div>
      ) : list.status === 'error' ? (
        <div className={styles.center}>
          <Icon name="alert-circle" size={40} className={styles.centerIcon} />
          <strong className={styles.centerTitle}>Couldn't load your listings</strong>
          <p className={styles.centerText}>{list.error || 'Check your connection and try again.'}</p>
          <button className={styles.outlineBtn} onClick={list.reload} type="button">Retry</button>
        </div>
      ) : list.items.length === 0 ? (
        <div className={styles.center}>
          <Icon name="home" size={44} className={styles.centerIcon} />
          <strong className={styles.centerTitle}>
            {filter === 'ALL' ? 'No properties listed yet' : `No ${filter} listings`}
          </strong>
          {filter === 'ALL' && (
            <>
              <p className={styles.centerText}>List your first property to start reaching renters</p>
              <button className={styles.primaryBtn} onClick={() => navigate('/hosting/new')} type="button">
                <Icon name="plus" size={16} /> List a Property
              </button>
            </>
          )}
        </div>
      ) : (
        <div className={styles.list}>
          {list.items.map(listing => (
            <HostedListingCard
              key={listing.id}
              listing={listing}
              busy={isBusy(listing.id)}
              onEdit={editListing}
              onViewApplications={setApplicationsFor}
              onPublish={publishDraft}
              onVerifyGps={verifyGps}
              onToggleAvailability={requestAvailabilityChange}
              onDelete={requestDelete}
              onShareEndorsement={shareEndorsement}
              onViewEndorsement={openEndorsement}
            />
          ))}
        </div>
      )}

      <div ref={sentinelRef} />
      {list.status === 'ready' && list.hasNext && (
        <button className={styles.loadMore} onClick={list.loadMore} disabled={list.loadingMore} type="button">
          {list.loadingMore ? 'Loading…' : 'Load more'}
        </button>
      )}

      {applicationsFor && (
        <ApplicationsSheet
          listing={{ id: applicationsFor.id, title: applicationsFor.title || 'Untitled Property' }}
          onClose={() => setApplicationsFor(null)}
        />
      )}

      {confirmation && (
        <ConfirmDialog
          title={confirmation.title}
          message={confirmation.message}
          confirmLabel={confirmation.confirmLabel}
          cancelLabel={confirmation.cancelLabel}
          destructive={confirmation.destructive}
          onCancel={() => setConfirmation(null)}
          onConfirm={() => {
            const run = confirmation.onConfirm;
            setConfirmation(null);
            run();
          }}
        />
      )}

      {toast && <div className={styles.toast} role="status">{toast}</div>}
    </div>
  );
}

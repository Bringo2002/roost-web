import { Link } from 'react-router-dom';
import type { HostedListing } from '../../types/hosting';
import { formatPrice } from '../../utils/format';
import { Icon } from '../../components/Icon/Icon';
import styles from './Hosting.module.css';

interface HostedListingCardProps {
  listing: HostedListing;
  busy: boolean;
  onEdit: (listing: HostedListing) => void;
  onViewApplications: (listing: HostedListing) => void;
  onPublish: (listing: HostedListing) => void;
  onVerifyGps: (listing: HostedListing) => void;
  onToggleAvailability: (listing: HostedListing) => void;
  onDelete: (listing: HostedListing) => void;
  onShareEndorsement: (listing: HostedListing) => void;
  onViewEndorsement: (listing: HostedListing) => void;
}

/** "12 Nov 2026" */
function listedDate(iso: string | null): string {
  if (!iso) return 'Listed recently';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Listed recently';
  return `Listed ${date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`;
}

function StatusBadge({ listing }: { listing: HostedListing }) {
  if (listing.status === 'DRAFT') return <span className={`${styles.badge} ${styles.badgeDraft}`}>DRAFT</span>;
  if (listing.gpsVerified) {
    return (
      <span className={`${styles.badge} ${styles.badgeVerified}`}>
        <Icon name="shield-check" size={11} /> VERIFIED
      </span>
    );
  }
  return <span className={`${styles.badge} ${styles.badgeLive}`}>LIVE</span>;
}

export function HostedListingCard({
  listing,
  busy,
  onEdit,
  onViewApplications,
  onPublish,
  onVerifyGps,
  onToggleAvailability,
  onDelete,
  onShareEndorsement,
  onViewEndorsement,
}: HostedListingCardProps) {
  const isDraft = listing.status === 'DRAFT';
  const isPublished = listing.status === 'PUBLISHED';
  const hasManager = listing.managerRole !== 'LANDLORD';
  const title = listing.title || 'Untitled Property';

  return (
    <article className={`${styles.card} ${busy ? styles.cardBusy : ''}`} aria-busy={busy}>
      <div className={styles.cardMain}>
        {listing.imageUrl ? (
          <img className={styles.thumb} src={listing.imageUrl} alt="" loading="lazy" />
        ) : (
          <span className={`${styles.thumb} ${styles.thumbEmpty}`}><Icon name="home" size={30} /></span>
        )}

        <div className={styles.cardBody}>
          <div className={styles.cardTop}>
            {isDraft ? (
              <span className={styles.cardTitle}>{title}</span>
            ) : (
              <Link className={styles.cardTitle} to={`/property/${listing.id}`}>{title}</Link>
            )}
            <StatusBadge listing={listing} />
          </div>
          <div className={styles.cardLocation}>
            <Icon name="map-pin" size={13} /> {listing.location || 'No location set'}
          </div>
          <div className={styles.cardPrice}>
            {formatPrice(listing.price)}
            {listing.type === 'RENTAL' && <span className={styles.period}>/mo</span>}
          </div>
          <div className={styles.cardDate}>
            <Icon name="clock" size={13} /> {isDraft ? 'Not published yet' : listedDate(listing.listedAt)}
          </div>
        </div>
      </div>

      {isDraft ? (
        <button className={styles.publishBtn} onClick={() => onPublish(listing)} disabled={busy} type="button">
          <Icon name="share" size={15} /> Publish
        </button>
      ) : (
        <button className={styles.applicationsBtn} onClick={() => onViewApplications(listing)} type="button">
          <Icon name="users" size={15} /> Applications
        </button>
      )}

      {isPublished && !listing.gpsVerified && (
        <button className={styles.gpsStrip} onClick={() => onVerifyGps(listing)} disabled={busy} type="button">
          <Icon name="locate" size={16} />
          <span>Stand at property &amp; tap to verify GPS location</span>
          <Icon name="chevron-right" size={16} />
        </button>
      )}

      {hasManager && (
        <div className={`${styles.endorse} ${listing.landlordEndorsed ? styles.endorsed : ''}`}>
          <Icon name={listing.landlordEndorsed ? 'shield-check' : 'user-check'} size={15} />
          <span className={styles.spacer}>
            {listing.landlordEndorsed ? 'Landlord Endorsed Listing' : 'Pending Owner Endorsement'}
          </span>
          <button
            type="button"
            className={styles.endorseAction}
            onClick={() => (listing.landlordEndorsed ? onViewEndorsement : onShareEndorsement)(listing)}
          >
            <Icon name={listing.landlordEndorsed ? 'check-circle' : 'share'} size={12} />
            {listing.landlordEndorsed ? 'View Badge' : 'Send Link'}
          </button>
        </div>
      )}

      <div className={styles.cardFooter}>
        <button className={styles.editBtn} onClick={() => onEdit(listing)} disabled={busy} type="button">
          <Icon name="pen-line" size={15} /> {isDraft ? 'Resume' : 'Edit'}
        </button>
        <button
          className={styles.iconAction}
          onClick={() => onDelete(listing)}
          disabled={busy}
          type="button"
          aria-label={`Delete ${title}`}
          title="Delete listing"
        >
          <Icon name="trash" size={18} />
        </button>
        <span className={styles.spacer} />
        <span className={styles.availLabel}>{listing.available ? 'Available' : 'Rented'}</span>
        <button
          type="button"
          role="switch"
          aria-checked={listing.available}
          aria-label={`${title} is ${listing.available ? 'available' : 'rented'}`}
          className={`${styles.switch} ${listing.available ? styles.switchOn : ''}`}
          onClick={() => onToggleAvailability(listing)}
          disabled={busy}
        >
          <span className={styles.switchKnob} />
        </button>
      </div>
    </article>
  );
}

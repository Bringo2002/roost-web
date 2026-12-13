import { useMemo } from 'react';
import { Icon } from '../../components/Icon/Icon';
import { formatPrice } from '../../utils/format';
import styles from './PublishedDialog.module.css';

export interface PublishedListing {
  id: number;
  title: string;
  location: string;
  price: number;
  bedrooms: number;
  imageUrl?: string;
}

interface PublishedDialogProps {
  listing: PublishedListing;
  /** Changes to a listing that was already live, rather than its first publication. */
  editing?: boolean;
  onPreview: () => void;
  onShare: () => void;
  onFinish: () => void;
}

const CONFETTI_COLORS = ['#00C896', '#FFD700', '#6C63FF', '#FF6B6B', '#00E5FF', '#FFFFFF'];
const CONFETTI_COUNT = 45;

/** "You're live" screen after a successful publish. Not dismissible by accident. */
export function PublishedDialog({ listing, editing = false, onPreview, onShare, onFinish }: PublishedDialogProps) {
  // Random once per showing, not on every re-render.
  const confetti = useMemo(
    () =>
      Array.from({ length: CONFETTI_COUNT }, () => {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 3.5;
        return {
          left: 50 + (Math.random() - 0.5) * 20,
          top: 30 + (Math.random() - 0.5) * 10,
          size: 5 + Math.random() * 7,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          dx: Math.cos(angle) * speed * 60,
          dy: Math.sin(angle) * speed * 80 - 2.5 * 80,
          spin: (Math.random() - 0.5) * 720,
          round: Math.random() < 0.5,
        };
      }),
    [],
  );

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-labelledby="published-title">
      <div className={styles.confetti} aria-hidden="true">
        {confetti.map((c, i) => (
          <span
            key={i}
            className={`${styles.piece} ${c.round ? styles.pieceRound : ''}`}
            style={{
              left: `${c.left}%`,
              top: `${c.top}%`,
              width: c.size,
              height: c.round ? c.size : c.size * 0.55,
              background: c.color,
              ['--dx' as string]: `${c.dx}px`,
              ['--dy' as string]: `${c.dy}px`,
              ['--spin' as string]: `${c.spin}deg`,
            }}
          />
        ))}
      </div>

      <div className={styles.dialog}>
        <span className={styles.livePill}>
          <span className={styles.liveDot} /> {editing ? 'LISTING UPDATED' : 'LIVE ON ROOST'}
        </span>

        <span className={styles.check}>
          <Icon name="check" size={46} />
        </span>

        <h2 className={styles.title} id="published-title">
          {editing ? 'Changes Are Live! ✨' : "You're Live on Roost! 🚀"}
        </h2>
        <p className={styles.subtitle}>
          {editing
            ? 'Your property updates have been successfully synced across Roost.'
            : 'Your property is now visible to thousands of verified renters searching in your area.'}
        </p>

        <div className={styles.summary}>
          {listing.imageUrl ? (
            <img className={styles.thumb} src={listing.imageUrl} alt="" />
          ) : (
            <span className={`${styles.thumb} ${styles.thumbEmpty}`}><Icon name="home" size={28} /></span>
          )}
          <div className={styles.summaryText}>
            <div className={styles.summaryTitle}>{listing.title || 'Untitled Property'}</div>
            <div className={styles.summaryLocation}>
              <Icon name="map-pin" size={13} /> {listing.location || 'Location set'}
            </div>
            <div className={styles.summaryPrice}>
              {formatPrice(listing.price)} <span>/ mo</span>
              {listing.bedrooms > 0 && <span className={styles.bedPill}>{listing.bedrooms} Bed</span>}
            </div>
          </div>
        </div>

        <button className={styles.primaryBtn} onClick={onPreview} type="button">
          <Icon name="eye" size={18} /> Preview Live Listing
        </button>
        <button className={styles.outlineBtn} onClick={onShare} type="button">
          <Icon name="share" size={18} /> Share Listing Link
        </button>
        <button className={styles.linkBtn} onClick={onFinish} type="button">
          <Icon name="dashboard" size={16} /> Return to My Properties
        </button>
      </div>
    </div>
  );
}

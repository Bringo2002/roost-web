import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getManagementBadge, type Property } from '../../types/property';
import { responseTimeLabel, trustChecks, verifiedBanner } from '../../utils/trust';
import { Icon } from '../Icon/Icon';
import styles from './TrustCard.module.css';

/** The "hosted by" card with its verification proof. */
export function TrustCard({ property: p }: { property: Property }) {
  const [open, setOpen] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const name = p.landlordName || p.owner?.name || 'Landlord';
  const avatar = p.owner?.avatarUrl;
  const checks = trustChecks(p);
  const banner = verifiedBanner(p);
  const endorsed = p.managerRole !== 'LANDLORD' && p.landlordEndorsed;

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  return (
    <section className={`${styles.card} ${p.verified ? styles.verified : ''}`}>
      <div className={styles.host}>
        {avatar && !photoFailed ? (
          <a href={avatar} target="_blank" rel="noreferrer" aria-label={`View photo of ${name}`}>
            <img className={styles.avatar} src={avatar} alt="" onError={() => setPhotoFailed(true)} />
          </a>
        ) : (
          <span className={styles.avatar} aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
        )}
        <div>
          <strong className={styles.name}>
            {name} {p.verified && <Icon name="shield-check" size={16} />}
          </strong>
          <span className={`${styles.role} ${endorsed ? styles.endorsed : ''}`}>{getManagementBadge(p)}</span>
          <span className={styles.muted}>{responseTimeLabel(p.owner?.responseTime)}</span>
          {p.owner?.id && <Link className={styles.profile} to={`/hosts/${p.owner.id}`}>View host profile</Link>}
        </div>
      </div>

      <h3 className={styles.heading}>Landlord Verification Proof</h3>
      <div className={styles.pills}>
        {checks.map(c => (
          <button
            key={c.key}
            type="button"
            className={`${styles.pill} ${c.done ? styles.done : ''}`}
            onClick={() => setOpen(true)}
            aria-label={`${c.title}, ${c.status}`}
          >
            <Icon name={c.done ? 'check-circle' : 'clock'} size={13} /> {c.title}
          </button>
        ))}
      </div>
      {banner && <p className={styles.banner}><Icon name="shield-check" size={16} /> {banner}</p>}

      {open && (
        <div className={styles.backdrop} onClick={() => setOpen(false)}>
          <div className={styles.sheet} role="dialog" aria-modal="true" aria-label="Roost Trust & Verification Proof" onClick={e => e.stopPropagation()}>
            <h3>Roost Trust &amp; Verification Proof</h3>
            <p className={styles.muted}>
              Roost checks phone numbers, locations and property documents to help protect tenants.
            </p>
            {checks.map(c => (
              <div key={c.key} className={styles.proof}>
                <Icon name={c.done ? 'check-circle' : 'clock'} size={20} />
                <div>
                  <strong>{c.sheetTitle}</strong>
                  <span className={styles.muted}>{c.status}. {c.body}</span>
                </div>
              </div>
            ))}
            <button type="button" className={styles.gotIt} onClick={() => setOpen(false)} autoFocus>Got It</button>
          </div>
        </div>
      )}
    </section>
  );
}

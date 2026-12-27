import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import { getVerificationFix, verificationPayload } from '../../services/location';
import { proofTagsFor } from '../../utils/proofTags';
import type { Property } from '../../types/property';
import type { PropertyVerification } from '../../types/verification';
import { Icon, type IconName } from '../../components/Icon/Icon';
import styles from './VerificationCenter.module.css';

type Listing = Property & { verification?: PropertyVerification | null };

const TIERS = {
  1: { title: 'Tier 1: Basic Verified Landlord', score: '33%', next: 'Verify physical GPS and upload ownership proof to reach Tier 3.' },
  2: { title: 'Tier 2: Gold Verified Landlord', score: '66%', next: 'Phone & GPS verified. Upload document proofs to unlock Tier 3 Platinum status.' },
  3: { title: 'Tier 3: Platinum Verified Landlord', score: '100%', next: 'All listing ownership proofs & physical GPS checks completed. Maximum tenant trust active.' },
} as const;

function tierOf(listings: Listing[]): 1 | 2 | 3 {
  if (listings.length === 0) return 1;
  if (listings.every(p => p.verified)) return 3;
  return listings.some(p => p.gpsVerified || p.documentVerified) ? 2 : 1;
}

const TONE_ICON: Record<string, IconName> = { done: 'check-circle', pending: 'clock', problem: 'alert-circle', none: 'alert-circle' };

export function VerificationCenterPage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<number[]>([]);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) navigate('/login');
  }, [isLoading, isAuthenticated, navigate]);

  const load = useCallback(async () => {
    setListings(null);
    setError('');
    try {
      setListings(await api.get<Listing[]>('/api/properties/my-listings'));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  const notify = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(''), 5000);
  };

  const verifyGps = async (id: number) => {
    setBusy(ids => [...ids, id]);
    try {
      const fix = await getVerificationFix();
      if (!fix) {
        notify('Could not obtain current GPS position. Check location permissions.');
        return;
      }
      // The whole updated listing comes back, with "verified" recomputed.
      const updated = await api.post<Listing>(`/api/properties/${id}/verify-gps`, verificationPayload(fix));
      setListings(current => current && current.map(p => (p.id === updated.id ? updated : p)));
      notify('📍 On-Site GPS position verified successfully!');
    } catch (e) {
      notify(`GPS Verification failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(ids => ids.filter(x => x !== id));
    }
  };

  // Opens the listing editor on the step that holds the document upload.
  const openDocuments = (id: number) => navigate(`/hosting/edit/${id}`, { state: { documents: true } });

  const all = listings ?? [];
  const tier = tierOf(all);
  const count = (test: (p: Listing) => boolean) => all.filter(test).length;
  const gps = count(p => p.gpsVerified);
  const docs = count(p => p.documentVerified);
  const phoneDone = user?.phoneVerified === true;

  const checkpoints: { title: string; subtitle: string; status: string; done: boolean; icon: IconName; onClick?: () => void }[] = [
    {
      title: 'Phone & SMS Identity',
      subtitle: 'Cryptographically verified via SMS OTP',
      status: phoneDone ? 'Verified' : 'Not verified',
      done: phoneDone,
      icon: 'user-check',
      onClick: phoneDone ? undefined : () => navigate('/verify-phone'),
    },
    {
      title: 'Physical On-Site GPS',
      subtitle: 'Matches physical device coordinates at property',
      status: `${gps}/${all.length} Listings`,
      done: gps > 0 && gps === all.length,
      icon: 'map-pin',
    },
    {
      title: 'Ownership & Title Deed Proofs',
      subtitle: 'Title deeds, land rate slips, or utility bill attachments',
      status: `${docs}/${all.length} Uploaded`,
      done: docs > 0 && docs === all.length,
      icon: 'file-check',
      onClick: all.length ? () => openDocuments((all.find(p => !p.documentVerified) ?? all[0]).id) : undefined,
    },
  ];

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <button type="button" className={styles.iconBtn} onClick={() => navigate(-1)} aria-label="Back">
          <Icon name="arrow-left" size={20} />
        </button>
        <h1 className={styles.title}>Landlord Verification Center</h1>
        <button type="button" className={styles.textBtn} onClick={load}>Refresh</button>
      </div>

      {error ? (
        <div className={styles.center} role="alert">
          <p>Error loading verification status: {error}</p>
          <button type="button" className={styles.action} onClick={load}>Retry</button>
        </div>
      ) : listings === null ? (
        <p className={styles.center} role="status">Loading…</p>
      ) : (
        <>
          <section className={`${styles.hero} ${tier === 3 ? styles.heroTop : ''}`}>
            <h2 className={styles.tier}><Icon name="shield-check" size={24} /> {TIERS[tier].title}</h2>
            <p className={styles.score}>Roost Trust Score: {TIERS[tier].score}</p>
            <p className={styles.muted}>{tier === 1 && phoneDone ? 'Phone SMS verified. ' : ''}
              {/* Tier 2 can be reached by documents alone, so only claim what is true. */}
              {tier === 2 && !(phoneDone && gps > 0) ? TIERS[2].next.replace('Phone & GPS verified. ', '') : TIERS[tier].next}</p>
            <progress className={styles.progress} value={tier} max={3} aria-label="Verification tier" />
          </section>

          <section className={styles.row}>
            <Icon name="user-check" size={22} />
            <div className={styles.grow}>
              <strong>Endorse a Caretaker</strong>
              <p className={styles.muted}>Have an endorsement code from your caretaker? Review &amp; grant official trust badge.</p>
            </div>
            <button type="button" className={styles.action} onClick={() => navigate('/endorse')}>Endorse</button>
          </section>

          <h3 className={styles.heading}>Verification checkpoints</h3>
          {checkpoints.map(point => {
            const content = (
              <>
                <Icon name={point.icon} size={20} />
                <span className={styles.grow}>
                  <strong>{point.title}</strong>
                  <span className={styles.muted}>{point.subtitle}</span>
                </span>
                <span className={point.done ? styles.done : styles.pending}>{point.status}</span>
              </>
            );
            return point.onClick ? (
              <button type="button" key={point.title} className={styles.row} onClick={point.onClick}>{content}</button>
            ) : (
              <div key={point.title} className={styles.row}>{content}</div>
            );
          })}

          <h3 className={styles.heading}>
            Property verification matrix
            <span className={styles.muted}>{count(p => p.verified)}/{all.length} Verified</span>
          </h3>
          {all.length === 0 && (
            <div className={styles.center}>
              <strong>No Properties Listed Yet</strong>
              <p className={styles.muted}>Create your first listing to begin the landlord verification pipeline.</p>
            </div>
          )}
          {all.map(p => (
            <article key={p.id} className={styles.property}>
              <div className={styles.propertyTop}>
                {p.imageUrls?.[0] ? <img className={styles.thumb} src={p.imageUrls[0]} alt="" /> : <Icon name="home" size={30} />}
                <div className={styles.grow}>
                  <strong>{p.title}</strong>
                  <p className={styles.muted}>{p.location}</p>
                </div>
                {p.verified && <span className={styles.done}>VERIFIED</span>}
              </div>
              <ul className={styles.tags}>
                {proofTagsFor(p).map(t => (
                  <li key={t.label} className={styles[t.tone]}><Icon name={TONE_ICON[t.tone]} size={11} /> {t.label}</li>
                ))}
              </ul>
              <div className={styles.buttons}>
                {!p.gpsVerified && (
                  <button type="button" className={styles.outline} disabled={busy.includes(p.id)} onClick={() => verifyGps(p.id)}>
                    <Icon name="locate" size={14} /> {busy.includes(p.id) ? 'Checking…' : 'Verify GPS On-Site'}
                  </button>
                )}
                <button type="button" className={styles.action} onClick={() => openDocuments(p.id)}>
                  {p.verified ? 'Manage Proofs' : 'Upload Ownership Doc'}
                </button>
              </div>
            </article>
          ))}
        </>
      )}
      {toast && <div className={styles.toast} role="status">{toast}</div>}
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useSavedProperties } from '../../hooks/useSavedProperties';
import { getPropertiesByOwner } from '../../services/properties';
import { PropertyCard } from '../../components/PropertyCard/PropertyCard';
import { Icon, type IconName } from '../../components/Icon/Icon';
import { UserSafety } from '../../components/Safety/UserSafety';
import { whatsappNumber } from '../../utils/phone';
import type { Property } from '../../types/property';
import styles from './Host.module.css';

/** The account's own number: on managed listings the owner field is someone else. */
function hostPhone(listings: Property[]): string {
  const own = listings.find(p => p.managerRole === 'LANDLORD' && p.landlordPhone);
  return own?.landlordPhone || listings.find(p => p.managerRole !== 'LANDLORD' && p.caretakerPhone)?.caretakerPhone || '';
}

/** A host's public page. Every figure on it comes from their live listings. */
export function HostProfilePage() {
  const hostId = Number(useParams().id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isSaved, toggle } = useSavedProperties();
  const [listings, setListings] = useState<Property[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState('');

  const load = useCallback(() => {
    let current = true;
    setListings(null);
    setFailed(false);
    getPropertiesByOwner(hostId)
      .then(found => { if (current) setListings(found); })
      .catch(() => { if (current) { setFailed(true); setListings([]); } });
    return () => { current = false; };
  }, [hostId]);

  useEffect(load, [load]);

  if (listings === null) return <p className={styles.center} role="status">Loading…</p>;

  const own = String(user?.id) === String(hostId);
  const owner = listings.find(p => p.owner)?.owner;
  const name = owner?.name || (own ? user?.name : '') || 'Host';
  const avatar = owner?.avatarUrl;
  const phone = hostPhone(listings);
  const count = (test: (p: Property) => boolean) => listings.filter(test).length;
  const verified = count(p => p.verified);
  const documents = count(p => p.documentVerified);
  const endorsed = count(p => p.managerRole !== 'LANDLORD' && p.landlordEndorsed);
  const landlord = owner?.role !== 'CARETAKER' && owner?.role !== 'AGENT' && listings.every(p => p.managerRole === 'LANDLORD');
  const role = landlord ? 'Landlord' : 'Caretaker / Agent';
  const of = (n: number) => `${n} of ${listings.length} listings`;

  const credentials: { icon: IconName; title: string; detail: string; done: boolean }[] = [
    { icon: 'file-check', title: 'Title Deed & Ownership Proof', detail: `Document accepted on ${of(documents)}`, done: documents > 0 },
    {
      icon: 'phone', title: 'Phone Number Verified',
      // The public API only reveals this through the Verified badge.
      detail: verified > 0 ? 'Confirmed for a verified listing' : 'Not confirmed on a public listing',
      done: verified > 0,
    },
    ...(endorsed > 0
      ? [{ icon: 'user-check' as IconName, title: 'Landlord Endorsed Listing', detail: `Owner endorsement on ${of(endorsed)}`, done: true }]
      : []),
  ];

  const share = async () => {
    const url = `${window.location.origin}/hosts/${hostId}`;
    const text = `Check out ${name}'s host profile on Roost!`;
    try {
      if (navigator.share) await navigator.share({ title: `${name} — Roost Host Profile`, text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setNotice('Link copied');
      }
    } catch (e) {
      // Closing the share sheet isn't a failure.
      if ((e as Error).name !== 'AbortError') setNotice(`Copy this link to share: ${url}`);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <button type="button" className={styles.iconButton} onClick={() => navigate(-1)} aria-label="Back">
          <Icon name="arrow-left" size={20} />
        </button>
        <h1 className={styles.title}>Host Profile</h1>
        <button type="button" className={styles.iconButton} onClick={share} aria-label="Share profile">
          <Icon name="share" size={20} />
        </button>
      </div>
      {notice && <p className={styles.muted} role="status">{notice}</p>}

      <section className={styles.hero}>
        {avatar ? (
          <a href={avatar} target="_blank" rel="noopener noreferrer" aria-label={`View photo of ${name}`}>
            <img className={styles.avatar} src={avatar} alt="" />
          </a>
        ) : (
          <span className={styles.avatar} aria-hidden="true">{name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}</span>
        )}
        <h2>{name}</h2>
        <span className={styles.role}>{verified > 0 && <Icon name="shield-check" size={14} />} {role}</span>
        {phone && !own && (
          <div className={styles.actions}>
            <a href={`tel:${phone}`}><Icon name="phone" size={16} /> Call</a>
            <a
              href={`https://wa.me/${whatsappNumber(phone)}?text=${encodeURIComponent(`Hi ${name}, I found your listing profile on Roost!`)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="message" size={16} /> WhatsApp
            </a>
          </div>
        )}
      </section>

      {!own && Number.isInteger(hostId) && <UserSafety key={hostId} userId={hostId} name={name} />}

      {failed ? (
        <div className={styles.center} role="alert">
          <p>Couldn’t load this host’s listings.</p>
          <button type="button" className={styles.retry} onClick={load}>Retry</button>
        </div>
      ) : (
        <>
          <dl className={styles.stats}>
            <div><dd>{listings.length}</dd><dt>Active Listings</dt></div>
            <div><dd>{verified}</dd><dt>Verified Listings</dt></div>
          </dl>

          {listings.length > 0 && (
            <>
              <h3 className={styles.heading}>Verifications & trust credentials</h3>
              <ul className={styles.credentials}>
                {credentials.map(c => (
                  <li key={c.title}>
                    <Icon name={c.icon} size={20} />
                    <div><strong>{c.title}</strong><span className={styles.muted}>{c.detail}</span></div>
                    <Icon name={c.done ? 'check-circle' : 'clock'} size={18} />
                  </li>
                ))}
              </ul>
            </>
          )}

          <h3 className={styles.heading}>Listings by {name}</h3>
          {listings.length === 0 ? (
            <p className={styles.muted}>No active listings.</p>
          ) : (
            <div className={styles.grid}>
              {listings.map(p => <PropertyCard key={p.id} property={p} isSaved={isSaved(p.id)} onToggleSave={toggle} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}

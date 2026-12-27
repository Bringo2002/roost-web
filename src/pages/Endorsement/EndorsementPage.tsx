import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { endorseListing, getEndorsementListing, type EndorsementListing } from '../../services/endorsement';
import { ApiError } from '../../services/api';
import { formatPrice } from '../../utils/format';
import { Icon } from '../../components/Icon/Icon';
import styles from './Endorsement.module.css';

const STEPS = [
  {
    title: 'Caretaker / Agent submits listing',
    body: "When a caretaker or agent adds a property, they enter the landlord's phone number to generate an endorsement link.",
  },
  {
    title: 'Landlord receives WhatsApp code',
    body: 'The owner receives a direct message with a 32-character endorsement token.',
  },
  {
    title: 'Verify & unlock Trust Badge',
    body: 'Enter the token above to review details and grant the official "Landlord Endorsed" badge to your listing.',
  },
];

export function EndorsementPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const linkToken = params.get('token')?.trim() ?? '';

  const [code, setCode] = useState(linkToken);
  // The listing on screen, with the token that found it: approving must use
  // that token even if the box has been edited since.
  const [found, setFound] = useState<{ token: string; listing: EndorsementListing } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const latest = useRef(0);

  const lookUp = useCallback(async (value: string) => {
    const token = value.trim();
    if (!token) return;
    const request = ++latest.current;
    setLoading(true);
    setError('');
    setNotice('');
    setFound(null);
    try {
      const listing = await getEndorsementListing(token);
      if (request === latest.current) setFound({ token, listing });
    } catch {
      if (request === latest.current) setError('Could not find a property matching this endorsement token.');
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    setCode(linkToken);
    lookUp(linkToken);
  }, [linkToken, lookUp]);

  const canApprove = name.trim() !== '' && phone.trim() !== '';

  const approve = async (event: FormEvent) => {
    event.preventDefault();
    if (!found || !canApprove || submitting) return;
    const request = latest.current;
    setSubmitting(true);
    setNotice('');
    try {
      const listing = await endorseListing(found.token, name.trim(), phone.trim());
      if (request === latest.current) setFound({ token: found.token, listing });
    } catch (e) {
      if (request === latest.current) {
        setNotice(e instanceof ApiError && e.message ? e.message : 'Could not endorse this listing. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const listing = found?.listing;
  const manager = listing?.caretakerName || 'Your Caretaker / Agent';

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <button type="button" className={styles.back} onClick={() => navigate(-1)} aria-label="Back">
          <Icon name="arrow-left" size={20} />
        </button>
        <h1 className={styles.title}>Landlord Endorsement</h1>
      </div>

      <form className={styles.card} onSubmit={e => { e.preventDefault(); lookUp(code); }}>
        <label className={styles.label} htmlFor="endorsement-code">Endorsement Code or Token</label>
        <p className={styles.hint}>Enter the 32-character code sent to your WhatsApp by your caretaker or agent.</p>
        <div className={styles.codeRow}>
          <input
            id="endorsement-code"
            className={`${styles.input} ${styles.code}`}
            value={code}
            onChange={e => setCode(e.target.value)}
            placeholder="e.g. 7f9a8b3c..."
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" className={styles.verify} disabled={loading}>
            {loading ? 'Checking…' : 'Verify'}
          </button>
        </div>
      </form>

      {error && (
        <div className={styles.error} role="alert">
          <Icon name="alert-circle" size={20} /> {error}
        </div>
      )}

      {listing ? (
        <section className={`${styles.listing} ${listing.landlordEndorsed ? styles.endorsed : ''}`}>
          <div className={styles.status}>
            <Icon name={listing.landlordEndorsed ? 'shield-check' : 'clock'} size={20} />
            {listing.landlordEndorsed ? 'Landlord Endorsed Listing' : 'Pending Landlord Endorsement'}
          </div>
          <div className={styles.body}>
            <div className={styles.summary}>
              <div>
                <h2 className={styles.listingTitle}>{listing.title}</h2>
                <p className={styles.hint}><Icon name="map-pin" size={14} /> {listing.location}</p>
              </div>
              <strong className={styles.price}>{formatPrice(listing.price, listing.country)}/mo</strong>
            </div>
            <div>
              <strong>{manager}</strong>
              <p className={styles.hint}>
                {listing.managerRole === 'CARETAKER' ? 'Caretaker' : 'Agent'} ({listing.caretakerPhone || listing.landlordPhone})
              </p>
            </div>
            <p className={styles.pledge}>
              By tapping "Approve &amp; Endorse", you confirm that {manager} is authorized to manage and show this
              property on Roost, and that all rental details listed are accurate.
            </p>

            {listing.landlordEndorsed ? (
              <div className={styles.done} role="status">
                <Icon name="check-circle" size={36} />
                <strong>Listing Fully Endorsed!</strong>
                <p className={styles.hint}>This property now displays the "Landlord Endorsed" verified badge to renters.</p>
              </div>
            ) : (
              <form className={styles.approveForm} onSubmit={approve}>
                <label className={styles.label}>
                  Your full name
                  <input className={styles.input} value={name} onChange={e => setName(e.target.value)} autoComplete="name" />
                </label>
                <label className={styles.label}>
                  Your phone number
                  <input className={styles.input} type="tel" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" />
                </label>
                {notice && <div className={styles.error} role="alert">{notice}</div>}
                <button type="submit" className={styles.approve} disabled={!canApprove || submitting}>
                  {submitting ? 'Endorsing…' : 'Approve & Endorse Listing'}
                </button>
                <button
                  type="button"
                  className={styles.decline}
                  disabled={submitting}
                  onClick={() => setNotice("Declining or reporting isn't available from this page yet.")}
                >
                  Decline / Report Unauthorized Listing
                </button>
              </form>
            )}
          </div>
        </section>
      ) : !loading && (
        <section className={styles.card}>
          <h2 className={styles.howTitle}><Icon name="shield-check" size={22} /> How Landlord Endorsement Works</h2>
          <ol className={styles.steps}>
            {STEPS.map(step => (
              <li key={step.title}>
                <strong>{step.title}</strong>
                <p className={styles.hint}>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

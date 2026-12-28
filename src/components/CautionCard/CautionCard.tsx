import { useEffect, useState } from 'react';
import { Icon } from '../Icon/Icon';
import styles from './CautionCard.module.css';

/** The flags the backend raises, with the app's wording. Unknown ones are ignored. */
const FLAGS: Record<string, { title: string; detail: string }> = {
  REPORTED: {
    title: 'Recently reported',
    detail: "One or more renters have flagged an issue with this listing. It hasn't been enough reports to remove it automatically, but worth reading up before you commit to anything.",
  },
  COMMUNITY_INACCURATE: {
    title: 'Mixed visitor feedback',
    detail: "Several renters who visited said this listing didn't fully match what was advertised — photos, location, or price.",
  },
  PRICE_BELOW_MARKET: {
    title: 'Price well below similar listings',
    detail: "This price is notably lower than comparable listings nearby. That's sometimes a genuine deal, but it's also a common pattern in scam listings — verify everything before sending any money.",
  },
};

export function CautionCard({ riskFlags }: { riskFlags?: string[] }) {
  const [open, setOpen] = useState(false);
  const known = (riskFlags ?? []).filter(flag => Object.prototype.hasOwnProperty.call(FLAGS, flag));

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  if (known.length === 0) return null;

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <Icon name="alert-triangle" size={20} />
        <div>
          <h2 className={styles.title}>Worth double-checking</h2>
          <p className={styles.muted}>Our system flagged this listing</p>
        </div>
      </div>
      <ul className={styles.chips}>
        {known.map(flag => <li key={flag}>{FLAGS[flag].title}</li>)}
      </ul>
      <button type="button" className={styles.more} onClick={() => setOpen(true)} aria-label="Learn more about why this listing was flagged">
        Learn more
      </button>

      {open && (
        <div className={styles.backdrop} onClick={() => setOpen(false)}>
          <div className={styles.sheet} role="dialog" aria-modal="true" aria-label="Worth double-checking" onClick={e => e.stopPropagation()}>
            <h3>Worth double-checking</h3>
            <p className={styles.muted}>
              Here's what our system flagged about this listing — none of these mean it's definitely a problem, just worth a closer look.
            </p>
            {known.map(flag => (
              <div key={flag}>
                <strong>{FLAGS[flag].title}</strong>
                <p className={styles.muted}>{FLAGS[flag].detail}</p>
              </div>
            ))}
            <button type="button" className={styles.more} onClick={() => setOpen(false)} autoFocus>Close</button>
          </div>
        </div>
      )}
    </section>
  );
}

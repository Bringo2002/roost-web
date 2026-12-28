import { useState } from 'react';
import type { RentRange } from '../../../services/rentEstimate';
import { DEFAULT_COUNTRY, type ListingDraft } from '../../../types/listing';
import { Icon } from '../../../components/Icon/Icon';
import styles from './RentAdvisor.module.css';

interface RentAdvisorProps {
  draft: ListingDraft;
  estimate: () => Promise<RentRange | null>;
  onApply: (price: string) => void;
}

const money = (amount: number) => `${DEFAULT_COUNTRY.currencyCode} ${Math.round(amount).toLocaleString('en-US')}`;

export function RentAdvisor({ draft, estimate, onApply }: RentAdvisorProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<{ range: RentRange; for: string } | null>(null);

  const location = draft.location.trim();
  // A range only stands for the details it was worked out from.
  const details = [draft.houseType, draft.bedrooms, location].join('|');
  const range = result?.for === details ? result.range : null;

  const calculate = async () => {
    if (!location) {
      setMessage('Please enter a location first to get AI rent estimates.');
      return;
    }
    setLoading(true);
    setMessage('');
    setResult(null);
    try {
      const found = await estimate();
      if (found) setResult({ range: found, for: details });
      else setMessage('Not enough comparable listings yet to suggest a range.');
    } catch (e) {
      setMessage(`Couldn't get an estimate: ${e instanceof Error ? e.message : 'please try again.'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <h3 className={styles.title}><Icon name="sparkles" size={16} /> AI Market Pricing Advisor</h3>
        <button type="button" className={styles.calculate} onClick={calculate} disabled={loading}>
          {loading ? 'Calculating…' : 'Calculate'}
        </button>
      </div>
      {range ? (
        <>
          <strong className={styles.range}>
            Fair Market Range: {money(range.minPrice)} – {money(range.maxPrice)} / mo
          </strong>
          <p className={styles.hint}>Based on {range.comparableCount} comparable listings in {location}.</p>
          <button type="button" className={styles.apply} onClick={() => onApply(String(Math.round(range.medianPrice)))}>
            Apply Recommended Rent ({money(range.medianPrice)})
          </button>
        </>
      ) : (
        !loading && (
          <p className={styles.hint} role="status">
            {message || 'Enter location above and tap Calculate for live market rate insights.'}
          </p>
        )
      )}
    </section>
  );
}

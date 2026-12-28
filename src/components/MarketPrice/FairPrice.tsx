import { useState } from 'react';
import type { Property } from '../../types/property';
import { formatPrice } from '../../utils/format';
import styles from './MarketPrice.module.css';

/** Differences smaller than this read as "in line". */
const NEUTRAL_BAND = 15;

export function FairPrice({ property: p }: { property: Property }) {
  const [open, setOpen] = useState(false);
  const { priceComparisonAverage: average, priceComparisonSampleSize: size, priceComparisonPercentDiff: diff } = p;
  if (average == null || diff == null || !size) return null;

  const label =
    diff <= -NEUTRAL_BAND ? `↓ ${Math.round(-diff)}% below similar listings nearby`
    : diff >= NEUTRAL_BAND ? `↑ ${Math.round(diff)}% above similar listings nearby`
    : '✓ In line with similar listings nearby';
  // -50% to +50% spans the bar.
  const position = Math.max(-50, Math.min(50, diff)) + 50;

  return (
    <div className={styles.fair}>
      <button type="button" className={styles.fairButton} onClick={() => setOpen(o => !o)} aria-expanded={open}>
        {label}
        <span className={styles.spectrum} aria-hidden="true"><span style={{ left: `${position}%` }} /></span>
        <span className={styles.ends} aria-hidden="true"><span>Cheaper</span><span>More expensive</span></span>
      </button>
      {open && (
        <p className={styles.muted} role="status">
          Based on {size} similar {size === 1 ? 'listing' : 'listings'} nearby. Average rent: {formatPrice(average, p.country)}.
        </p>
      )}
    </div>
  );
}

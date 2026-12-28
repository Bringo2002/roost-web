import { useCallback, useEffect, useState } from 'react';
import { getRentEstimate, type RentRange } from '../../services/rentEstimate';
import { formatPrice } from '../../utils/format';
import { Icon } from '../Icon/Icon';
import styles from './MarketPrice.module.css';

const RATINGS = {
  GREAT_DEAL: { label: 'Great Deal', subtitle: 'This rent is below the area median — strong value for tenants.' },
  FAIR_PRICE: { label: 'Fair Market Price', subtitle: 'This rent aligns with comparable listings in the neighborhood.' },
  ABOVE_MARKET: { label: 'Above Average', subtitle: 'This rent is above most comparables — premium positioning.' },
};

type State = { status: 'loading' } | { status: 'none' } | { status: 'error' } | { status: 'ready'; data: RentRange };

export function MarketPriceIndex({ listingId, country }: { listingId: number; country?: string }) {
  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt(a => a + 1), []);

  useEffect(() => {
    let current = true;
    setState({ status: 'loading' });
    getRentEstimate(listingId)
      .then(data => { if (current) setState(data ? { status: 'ready', data } : { status: 'none' }); })
      .catch(() => { if (current) setState({ status: 'error' }); });
    return () => { current = false; };
  }, [listingId, attempt]);

  const data = state.status === 'ready' ? state.data : null;
  const rating = data ? RATINGS[data.rating] : undefined;
  const percent = data ? Math.round(data.percentile * 100) : 0;

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <h2 className={styles.title}><Icon name="sparkles" size={18} /> Market Price Analysis</h2>
        {data && <span className={styles.muted}>{data.comparableCount} {data.comparableCount === 1 ? 'comp' : 'comps'}</span>}
      </div>

      {state.status === 'loading' && <p className={styles.muted} role="status">Loading…</p>}
      {state.status === 'none' && (
        <p className={styles.muted}>Not enough comparable listings in this area yet to generate a market estimate.</p>
      )}
      {state.status === 'error' && (
        <p className={styles.muted} role="alert">
          Couldn’t load the market estimate. <button type="button" className={styles.link} onClick={retry}>Retry</button>
        </p>
      )}

      {data && (
        <>
          {rating && (
            <div className={styles.rating}>
              <strong>{rating.label}</strong>
              <span className={styles.muted}>{rating.subtitle}</span>
            </div>
          )}
          <div role="img" aria-label={`Price position: ${percent}% of comparable listings are priced at or below this one.`}>
            <span className={styles.muted}>PRICE POSITION · {percent}%</span>
            <span className={styles.track}><span style={{ width: `${percent}%` }} /></span>
            <span className={styles.ends}><span>Lower</span><span>Neighborhood Average</span><span>Higher</span></span>
          </div>
          <dl className={styles.stats}>
            {([['Low', data.minPrice], ['Median', data.medianPrice], ['High', data.maxPrice]] as const).map(([label, value]) => (
              <div key={label}>
                <dt className={styles.muted}>{label}</dt>
                <dd>{formatPrice(value, country)}</dd>
              </div>
            ))}
          </dl>
          {data.valueDrivers.length > 0 && (
            <>
              <h3 className={styles.muted}>VALUE DRIVERS</h3>
              <ul className={styles.drivers}>
                {/* The backend's percentage ranges are not measured from prices, so they are not shown. */}
                {data.valueDrivers.map(d => (
                  <li key={d.label}>
                    <Icon name={d.isPositive ? 'check-circle' : 'alert-circle'} size={14} /> {d.label}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}

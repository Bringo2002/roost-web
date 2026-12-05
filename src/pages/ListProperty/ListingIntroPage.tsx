import { useNavigate } from 'react-router-dom';
import { Icon, type IconName } from '../../components/Icon/Icon';
import styles from './ListingIntro.module.css';

const REQUIREMENTS: { icon: IconName; color: string; title: string; subtitle: string }[] = [
  { icon: 'image', color: '#6C63FF', title: 'A few clear photos', subtitle: 'At least 3 shots — your first becomes the cover' },
  { icon: 'locate', color: '#00C896', title: 'Your exact GPS location', subtitle: 'Stand at the property — this earns your Verified badge' },
  { icon: 'tag', color: '#FF9F43', title: 'Price & basic details', subtitle: 'Rent amount, bedrooms, and house type' },
  { icon: 'smartphone', color: '#4FC3F7', title: 'A contact phone number', subtitle: 'So renters can reach you directly' },
];

/** The first screen of List a Property: what to have ready, then into the steps. */
export function ListingIntroPage() {
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      <button className={styles.back} onClick={() => navigate(-1)} type="button" aria-label="Back">
        <Icon name="arrow-left" size={20} />
      </button>

      <header className={`${styles.header} ${styles.rise}`}>
        <span className={styles.time}>
          <Icon name="timer" size={13} /> About 5 minutes
        </span>
        <h1 className={styles.title}>
          List your
          <br />
          property
        </h1>
        <p className={styles.lead}>
          We'll walk you through it step by step.
          <br />
          Here's what you'll want ready:
        </p>
      </header>

      <ul className={styles.list}>
        {REQUIREMENTS.map((item, i) => (
          <li
            className={`${styles.item} ${styles.slide}`}
            key={item.title}
            style={{ animationDelay: `${180 + i * 180}ms` }}
          >
            <span
              className={styles.itemIcon}
              style={{ background: `color-mix(in srgb, ${item.color} 14%, transparent)`, color: item.color }}
            >
              <Icon name={item.icon} size={21} />
            </span>
            <span>
              <span className={styles.itemTitle}>{item.title}</span>
              <span className={styles.itemSubtitle}>{item.subtitle}</span>
            </span>
          </li>
        ))}
      </ul>

      <button
        className={`${styles.cta} ${styles.rise}`}
        style={{ animationDelay: '720ms' }}
        onClick={() => navigate('/hosting/new/wizard', { replace: true })}
        type="button"
      >
        Let's get started <Icon name="arrow-right" size={18} />
      </button>
    </div>
  );
}

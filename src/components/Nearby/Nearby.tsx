import { categoryOf, directionsUrl, facilityLabel, parseNearby } from '../../utils/nearby';
import { Icon } from '../Icon/Icon';
import styles from './Nearby.module.css';

export function Nearby({ facilities }: { facilities: string | null | undefined }) {
  const places = parseNearby(facilities);
  if (places.length === 0) return null;

  return (
    <section className={styles.section}>
      <h2 className={styles.title}>Nearby</h2>
      <ul className={styles.list}>
        {places.map((place, i) => {
          const category = categoryOf(place.category);
          const label = facilityLabel(place);
          return (
            <li key={`${place.category}-${i}`}>
              <a
                className={styles.chip}
                href={directionsUrl(place)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${category.label}, ${label}`}
              >
                <Icon name={category.icon} size={16} /> {label}
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

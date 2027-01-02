import { Link } from 'react-router-dom';
import styles from './About.module.css';

const FEATURES = [
  { title: 'Verified Property Listings', text: 'Listings that pass phone, on-site and photo checks carry a Verified badge.' },
  { title: 'Direct Landlord Messaging', text: 'Message landlords, caretakers and agents directly.' },
  { title: 'Interactive Map Search', text: 'Explore rentals by location, neighbourhood and nearby places.' },
];

export function AboutPage() {
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <h1>ROOST</h1>
        <p>Modern Housing & Rental Discovery</p>
      </header>
      <section className={styles.card}>
        <h2>OUR MISSION</h2>
        <p>
          Roost is designed to make finding, booking and renting homes simple. We connect tenants with landlords,
          caretakers and agents, and simplify property search across Kenya and East Africa.
        </p>
      </section>
      <section className={styles.card}>
        <h2>KEY FEATURES</h2>
        {FEATURES.map(f => (
          <div key={f.title}>
            <strong>{f.title}</strong>
            <p>{f.text}</p>
          </div>
        ))}
      </section>
      <Link to="/privacy">Privacy policy</Link>
      <footer className={styles.footer}>© {new Date().getFullYear()} Roost Technologies Ltd. All rights reserved.</footer>
    </div>
  );
}

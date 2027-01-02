import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import styles from './Settings.module.css';

interface Item {
  to: string;
  label: string;
  hint?: string;
}

function Section({ title, items, children }: { title: string; items: Item[]; children?: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>{title}</h2>
      </div>
      {children}
      {items.map(item => (
        <Link key={item.to} to={item.to} className={`${styles.settingRow} ${styles.link}`}>
          <span className={styles.settingInfo}>
            <span className={styles.settingLabel}>{item.label}</span>
            {item.hint && <span className={styles.settingHint}>{item.hint}</span>}
          </span>
          <span aria-hidden="true">›</span>
        </Link>
      ))}
    </section>
  );
}

const LOCATION_LABELS = { granted: 'Allowed', denied: 'Blocked in your browser', prompt: 'Asked when needed' };

/** The browser's real answer. It can only be changed in the browser itself. */
function useLocationPermission(): string {
  const [label, setLabel] = useState('Asked when needed');
  useEffect(() => {
    let status: PermissionStatus | undefined;
    let current = true;
    const show = () => { if (current && status) setLabel(LOCATION_LABELS[status.state]); };
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then(found => {
        status = found;
        found.onchange = show;
        show();
      })
      .catch(() => {});
    return () => {
      current = false;
      if (status) status.onchange = null;
    };
  }, []);
  return label;
}

/** The entries the Android app keeps under Profile. */
export function SettingsPage() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocationPermission();
  const lister = user?.role === 'LANDLORD';

  const account: Item[] = user
    ? [
        {
          to: `/hosts/${user.id}`,
          label: 'View Public Profile',
          hint: lister ? 'Preview how tenants view your trust badges & listings' : 'Preview your user profile',
        },
        { to: '/saved', label: 'Saved Properties' },
        { to: '/applications', label: 'My Applications' },
        { to: '/inspections', label: 'My Inspections', hint: 'Move-in condition reports & deposit protection' },
        { to: '/profile', label: 'Edit Profile & Password' },
      ]
    : [{ to: '/login', label: 'Log In' }];

  const hosting: Item[] = lister
    ? [
        { to: '/hosting/verification', label: 'Landlord Verification Center', hint: 'Upload title deeds & AI verification' },
        { to: '/hosting', label: 'My Listed Properties' },
        { to: '/endorse', label: 'Endorse a Caretaker / Agent' },
      ]
    : [{ to: '/profile', label: 'Become a Host / List Property', hint: 'Enable hosting mode to list properties on Roost' }];

  const support: Item[] = [
    ...(isAuthenticated ? [{ to: '/blocked-users', label: 'Blocked users' }] : []),
    { to: '/privacy', label: 'Privacy Policy' },
    { to: '/about', label: 'About Roost' },
    { to: '/delete-account', label: 'Delete Account', hint: 'Delete your account and personal data' },
  ];

  return (
    <div className={styles.page}>
      <h1 className={styles.pageTitle}>Settings</h1>
      <Section title="Account Settings" items={account} />
      {isAuthenticated && <Section title="Hosting & Verification" items={hosting} />}
      <Section title="Preferences" items={[]}>
        <div className={styles.settingRow}>
          <div className={styles.settingInfo}>
            <div className={styles.settingLabel}>Location Access</div>
          </div>
          <span className={styles.settingHint}>{location}</span>
        </div>
      </Section>
      <Section title="Support & Legal" items={support} />
      {isAuthenticated && (
        <button
          type="button"
          className={styles.dangerBtn}
          onClick={() => {
            logout();
            navigate('/');
          }}
        >
          Log Out
        </button>
      )}
    </div>
  );
}

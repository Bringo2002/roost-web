import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getMyApplications } from '../../services/applications';
import type { Application } from '../../types/application';
import { formatPrice } from '../../utils/format';
import { Icon } from '../../components/Icon/Icon';
import styles from './Applications.module.css';

/** "12 Nov 2026, 3:45 PM" */
export function formatSubmitted(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const day = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${day}, ${time}`;
}

export function statusClass(status: string): string {
  if (status === 'APPROVED') return styles.statusApproved;
  if (status === 'REJECTED') return styles.statusRejected;
  return styles.statusPending;
}

/** Every application the signed-in person has sent, newest first. */
export function MyApplicationsPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) navigate('/login');
  }, [authLoading, isAuthenticated, navigate]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setApplications(await getMyApplications());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>My Applications</h1>

      {loading ? (
        <div className={styles.center}><div className={styles.spinner} /></div>
      ) : error ? (
        <div className={styles.center}>
          <p className={styles.errorText}>Error: {error}</p>
          <button className={styles.outlineBtn} onClick={load} type="button">Retry</button>
        </div>
      ) : applications.length === 0 ? (
        <div className={styles.center}>
          <Icon name="file-text" size={44} className={styles.emptyIcon} />
          <p className={styles.muted}>You have not submitted any applications yet</p>
        </div>
      ) : (
        <div className={styles.list}>
          {applications.map(app => (
            <Link className={styles.card} to={`/property/${app.property.id}`} key={app.id}>
              <div className={styles.cardTop}>
                <span className={styles.cardTitle}>{app.property.title}</span>
                <span className={`${styles.status} ${statusClass(app.status || 'PENDING')}`}>{app.status || 'PENDING'}</span>
              </div>
              <div className={styles.cardLocation}>{app.property.location}</div>
              <div className={styles.cardMeta}>
                <div>
                  <span className={styles.metaLabel}>Submitted on</span>
                  <span className={styles.metaValue}>{formatSubmitted(app.createdAt)}</span>
                </div>
                <div className={styles.metaRight}>
                  <span className={styles.metaLabel}>Rent</span>
                  <span className={styles.metaValue}>{formatPrice(app.property.price, app.property.country)}/mo</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

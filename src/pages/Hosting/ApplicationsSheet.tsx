import { useCallback, useEffect, useState } from 'react';
import { getPropertyApplications, updateApplicationStatus } from '../../services/applications';
import type { Application } from '../../types/application';
import { formatPrice } from '../../utils/format';
import { Icon } from '../../components/Icon/Icon';
import { Modal } from '../../components/Modal/Modal';
import styles from './ApplicationsSheet.module.css';

interface ApplicationsSheetProps {
  listing: { id: number; title: string };
  onClose: () => void;
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

function statusClass(status: string): string {
  if (status === 'APPROVED') return styles.approved;
  if (status === 'REJECTED') return styles.rejected;
  return styles.pending;
}

/** Everyone who applied to one listing, with Approve and Reject for the ones still waiting. */
export function ApplicationsSheet({ listing, onClose }: ApplicationsSheetProps) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState<number | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setApplications(await getPropertyApplications(listing.id));
    } catch (e) {
      setError(messageOf(e, 'Could not load the applications. Please try again.'));
    } finally {
      setLoading(false);
    }
  }, [listing.id]);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (application: Application, status: 'APPROVED' | 'REJECTED') => {
    if (updating !== null) return;
    setUpdating(application.id);
    setUpdateError(null);
    try {
      await updateApplicationStatus(application.id, status);
      await load();
    } catch (e) {
      setUpdateError(messageOf(e, "Couldn't update this application. Please try again."));
    } finally {
      setUpdating(null);
    }
  };

  return (
    <Modal title="Rental Applications" onClose={onClose}>
      <p className={styles.subtitle}>{listing.title}</p>

      {updateError && (
        <div className={styles.banner} role="alert">
          <Icon name="alert-circle" size={16} /> {updateError}
        </div>
      )}

      {loading && applications.length === 0 ? (
        <div className={styles.list} aria-busy="true" aria-label="Loading applications">
          {[0, 1, 2].map(i => <div className={styles.skeleton} key={i} />)}
        </div>
      ) : error ? (
        <p className={styles.errorText}>{error}</p>
      ) : applications.length === 0 ? (
        <div className={styles.empty}>
          <Icon name="inbox" size={44} className={styles.emptyIcon} />
          <p>No applications submitted yet</p>
        </div>
      ) : (
        <ul className={styles.list}>
          {applications.map(app => {
            const status = app.status || 'PENDING';
            const name = app.fullName || 'Applicant';
            return (
              <li className={styles.card} key={app.id}>
                <div className={styles.head}>
                  <span className={styles.avatar}>{name.charAt(0).toUpperCase()}</span>
                  <div className={styles.headText}>
                    <span className={styles.name}>{name}</span>
                    <span className={styles.employment}>Employment: {app.employmentStatus || 'N/A'}</span>
                  </div>
                  <span className={`${styles.badge} ${statusClass(status)}`}>{status}</span>
                </div>

                <div className={styles.details}>
                  <span>National ID: {app.nationalId || 'N/A'}</span>
                  <span className={styles.income}>Income: {formatPrice(app.monthlyIncome ?? 0)}</span>
                </div>

                {status === 'PENDING' && (
                  <div className={styles.actions}>
                    <button
                      className={styles.rejectBtn}
                      onClick={() => decide(app, 'REJECTED')}
                      disabled={updating !== null}
                      type="button"
                    >
                      Reject
                    </button>
                    <button
                      className={styles.approveBtn}
                      onClick={() => decide(app, 'APPROVED')}
                      disabled={updating !== null}
                      type="button"
                    >
                      Approve
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}

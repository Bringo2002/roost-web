import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { MAX_NOTE_LENGTH, REPORT_REASONS, blockUser, reportUser } from '../../services/safety';
import styles from './UserSafety.module.css';

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  });
  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.sheet} role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
}

/** Report and block, for someone else's profile. */
export function UserSafety({ userId, name }: { userId: number; name: string }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState<'report' | 'block' | null>(null);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const start = (which: 'report' | 'block') => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setError('');
    setDone('');
    setReason('');
    setNote('');
    setOpen(which);
  };
  const close = () => { if (!busy) setOpen(null); };

  const run = async (action: () => Promise<unknown>, success: string, failure: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
      setOpen(null);
      setDone(success);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : failure);
    } finally {
      setBusy(false);
    }
  };

  const sendReport = (event: FormEvent) => {
    event.preventDefault();
    if (!reason || busy) return;
    run(() => reportUser(userId, reason, note), 'Thanks for letting us know. Our team will review your report.', 'Could not send your report. Please try again.');
  };

  return (
    <div className={styles.actions}>
      <button type="button" onClick={() => start('report')}>Report user</button>
      <button type="button" className={styles.danger} onClick={() => start('block')}>Block user</button>
      {done && <p role="status">{done}</p>}

      {open === 'report' && (
        <Dialog title={`Report ${name}`} onClose={close}>
          <p className={styles.muted}>Why are you reporting them? Our team reviews every report.</p>
          <form className={styles.form} onSubmit={sendReport}>
            {REPORT_REASONS.map(r => (
              <label key={r.value} className={styles.option}>
                <input type="radio" name="reason" checked={reason === r.value} onChange={() => setReason(r.value)} />
                {r.label}
              </label>
            ))}
            <textarea
              className={styles.note}
              aria-label="Add details (optional)"
              placeholder="Add details (optional)"
              maxLength={MAX_NOTE_LENGTH}
              value={note}
              onChange={e => setNote(e.target.value)}
            />
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button type="submit" className={styles.confirm} disabled={!reason || busy}>Send report</button>
            <button type="button" onClick={close}>Cancel</button>
          </form>
        </Dialog>
      )}

      {open === 'block' && (
        <Dialog title={`Block ${name}?`} onClose={close}>
          <p className={styles.muted}>
            They won't be able to message you, and you won't see their messages. You can unblock them any time from Profile &gt; Blocked users.
          </p>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button
            type="button"
            className={styles.confirm}
            disabled={busy}
            onClick={() => run(() => blockUser(userId), `${name} blocked`, 'Could not block this user. Please try again.')}
          >
            Block
          </button>
          <button type="button" onClick={close}>Cancel</button>
        </Dialog>
      )}
    </div>
  );
}

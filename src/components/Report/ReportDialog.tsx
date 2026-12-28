import { useEffect, useState, type FormEvent } from 'react';
import { reportListing } from '../../services/reports';
import styles from './Report.module.css';

const KINDS = {
  listing: {
    title: 'Report Listing',
    subtitle: 'Help us keep Roost safe and verified. Why are you reporting this property?',
    options: ['Fake listing', 'Incorrect price / hidden fees', 'Already taken / not available', 'Fraud or scam attempt', 'Inaccurate photos / location', 'Other'],
    done: 'Report submitted. Thank you for keeping Roost safe!',
    failed: 'Could not submit',
    send: (id: number, choice: string) => reportListing(id, choice),
  },
  viewingFee: {
    title: 'Report Viewing Fee',
    subtitle: 'Property viewings on Roost are always free. If someone asked you to pay, let us know so we can take action.',
    options: ['Asked to pay before viewing', 'Charged during the viewing', 'Charged after the viewing', 'Deposit demanded before seeing the unit', 'Other fee requested'],
    done: 'Report submitted. We take viewing fees very seriously.',
    failed: 'Could not submit report',
    send: (id: number, choice: string) => reportListing(id, 'Viewing fee charged', choice),
  },
};

export type ReportKind = keyof typeof KINDS;

export function ReportDialog({ kind, propertyId, onClose }: { kind: ReportKind; propertyId: number; onClose: () => void }) {
  const config = KINDS[kind];
  const [choice, setChoice] = useState(config.options[0]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError('');
    try {
      await config.send(propertyId, choice);
      setSent(true);
    } catch (e) {
      setError(`${config.failed}: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <form className={styles.sheet} role="dialog" aria-modal="true" aria-label={config.title} onClick={e => e.stopPropagation()} onSubmit={submit}>
        <h3>{config.title}</h3>
        {sent ? (
          <p role="status">{config.done}</p>
        ) : (
          <>
            <p className={styles.muted}>{config.subtitle}</p>
            <fieldset className={styles.options} disabled={sending}>
              {config.options.map(option => (
                <label key={option} className={styles.option}>
                  <input type="radio" name="report" checked={choice === option} onChange={() => setChoice(option)} />
                  {option}
                </label>
              ))}
            </fieldset>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button type="submit" className={styles.submit} disabled={sending}>
              {sending ? 'Submitting…' : 'Submit Report'}
            </button>
          </>
        )}
        <button type="button" className={styles.close} onClick={onClose}>Close</button>
      </form>
    </div>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../services/api';
import styles from './CommunityCheck.module.css';

const QUESTIONS = [
  { key: 'photosAccurate', label: 'Photos were accurate' },
  { key: 'locationAccurate', label: 'Location was accurate' },
  { key: 'priceAccurate', label: 'Price was accurate' },
  { key: 'wouldRecommend', label: 'I would recommend this listing' },
] as const;
const VISITED = { key: 'visited', label: 'I visited or contacted about this property' } as const;

type Key = typeof VISITED.key | (typeof QUESTIONS)[number]['key'];

/** Shown only to renters the backend confirms applied and haven't answered. */
export function CommunityCheck({ propertyId }: { propertyId: number }) {
  const { isAuthenticated } = useAuth();
  const [eligible, setEligible] = useState(false);
  const [open, setOpen] = useState(false);
  // Nothing is pre-ticked: these answers earn or cost a listing its standing.
  const [answers, setAnswers] = useState<Partial<Record<Key, boolean>>>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;
    let current = true;
    api
      .get<{ eligible: boolean }>(`/api/properties/${propertyId}/community-check/eligible`)
      .then(result => { if (current) setEligible(result.eligible === true); })
      .catch(() => { /* no prompt if we can't tell */ });
    return () => { current = false; };
  }, [isAuthenticated, propertyId]);

  if (!isAuthenticated || !eligible) return null;

  const questions = answers.visited ? [VISITED, ...QUESTIONS] : [VISITED];
  const complete = questions.every(q => answers[q.key] !== undefined);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!complete || sending) return;
    setSending(true);
    setError('');
    try {
      const yes = (key: Key) => answers.visited === true && answers[key] === true;
      await api.post(`/api/properties/${propertyId}/community-check`, {
        visited: answers.visited,
        photosAccurate: yes('photosAccurate'),
        locationAccurate: yes('locationAccurate'),
        priceAccurate: yes('priceAccurate'),
        wouldRecommend: yes('wouldRecommend'),
      });
      setSent(true);
    } catch (e) {
      setError(`Could not submit: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setSending(false);
    }
  };

  if (sent) return <p className={styles.card} role="status">Thanks for helping keep Roost accurate.</p>;

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>Did this listing match what was advertised?</h2>
      <p className={styles.muted}>Since you applied to this property, your answer helps build trust for other renters.</p>
      {!open ? (
        <button type="button" className={styles.button} onClick={() => setOpen(true)}>Confirm accuracy</button>
      ) : (
        <form className={styles.form} onSubmit={submit}>
          {questions.map(q => (
            <fieldset key={q.key} className={styles.question} disabled={sending}>
              <legend>{q.label}</legend>
              {[true, false].map(value => (
                <label key={String(value)}>
                  <input
                    type="radio"
                    name={q.key}
                    checked={answers[q.key] === value}
                    onChange={() => setAnswers(a => ({ ...a, [q.key]: value }))}
                  />
                  {value ? 'Yes' : 'No'}
                </label>
              ))}
            </fieldset>
          ))}
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button type="submit" className={styles.button} disabled={!complete || sending}>
            {sending ? 'Submitting…' : 'Submit'}
          </button>
        </form>
      )}
    </section>
  );
}

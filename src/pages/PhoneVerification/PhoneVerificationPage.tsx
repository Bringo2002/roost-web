import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  firebaseSignOut,
  phoneAuthErrorMessage,
  startPhoneVerification,
  type PhoneCodeSession,
} from '../../services/firebase';
import { verifyPhone } from '../../services/users';
import { DEFAULT_COUNTRY, formatPhone } from '../../types/listing';
import { Icon } from '../../components/Icon/Icon';
import styles from './PhoneVerification.module.css';

/**
 * Confirms the account's phone number with an SMS code (Firebase sends it, the
 * backend double-checks it). Landlords must do this before publishing. Opened
 * with `state: { returnTo: '/some/path' }` it goes back there afterwards.
 */
export function PhoneVerificationPage() {
  const { isAuthenticated, refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = (location.state as { returnTo?: string } | null)?.returnTo ?? '/profile';

  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [session, setSession] = useState<PhoneCodeSession | null>(null);
  const [sentTo, setSentTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recaptchaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAuthenticated) navigate('/login');
  }, [isAuthenticated, navigate]);

  const sendCode = async () => {
    if (phone.trim() === '') {
      setError('Enter your phone number');
      return;
    }
    if (!recaptchaRef.current) return;
    setBusy(true);
    setError(null);
    const full = formatPhone(phone, DEFAULT_COUNTRY.dialCode);
    try {
      const started = await startPhoneVerification(full, recaptchaRef.current);
      setSession(started);
      setSentTo(full);
    } catch (e) {
      setError(phoneAuthErrorMessage(e, 'Could not send verification code. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const confirmCode = async () => {
    if (code.trim() === '' || !session) {
      setError('Enter the code sent to your phone');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const idToken = await session.confirm(code.trim());
      await verifyPhone(idToken);
      // The SMS check signs Firebase in as the phone number; this app's own
      // session is separate, so drop it rather than leave it half-signed-in.
      await firebaseSignOut();
      await refreshUser();
      navigate(returnTo, { replace: true });
    } catch (e) {
      setError(phoneAuthErrorMessage(e, `Verification failed: ${e instanceof Error ? e.message : String(e)}`));
      setBusy(false);
    }
  };

  const useDifferentNumber = () => {
    setSession(null);
    setCode('');
    setError(null);
  };

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <button className={styles.iconBtn} onClick={() => navigate(-1)} type="button" aria-label="Back">
          <Icon name="arrow-left" size={20} />
        </button>
        <h1 className={styles.heading}>Verify Phone Number</h1>
      </div>

      <p className={styles.lead}>
        {session
          ? `Enter the 6-digit code sent to ${sentTo}`
          : 'Landlords must verify a phone number before publishing a listing.'}
      </p>

      {!session ? (
        <div className={styles.phoneRow}>
          <span className={styles.dial}>{DEFAULT_COUNTRY.dialCode}</span>
          <input
            className={styles.input}
            value={phone}
            onChange={e => setPhone(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !busy) sendCode();
            }}
            placeholder="712 345 678"
            inputMode="tel"
            autoComplete="tel-national"
            aria-label="Phone number"
          />
        </div>
      ) : (
        <input
          className={`${styles.input} ${styles.codeInput}`}
          value={code}
          onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          onKeyDown={e => {
            if (e.key === 'Enter' && !busy) confirmCode();
          }}
          placeholder="000000"
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label="Verification code"
        />
      )}

      {error && <p className={styles.error} role="alert">{error}</p>}

      <button className={styles.primaryBtn} onClick={session ? confirmCode : sendCode} disabled={busy} type="button">
        {busy ? <span className={styles.spinner} aria-label="Please wait" /> : session ? 'Confirm Code' : 'Send Code'}
      </button>

      {session && (
        <button className={styles.linkBtn} onClick={useDifferentNumber} disabled={busy} type="button">
          Use a different number
        </button>
      )}

      {/* Firebase attaches its invisible reCAPTCHA here. */}
      <div ref={recaptchaRef} />
    </div>
  );
}

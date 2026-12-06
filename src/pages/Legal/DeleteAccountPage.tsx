import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { api, ApiError } from '../../services/api';
import { LEGAL } from '../../config/legal';
import { LegalDocument, LegalSection } from './LegalDocument';
import styles from './Legal.module.css';

/**
 * The server stores times without a zone, in UTC. Without the "Z" a browser
 * would read them as local time and show the wrong day.
 */
function parseServerDate(value: string): Date {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`);
}

function formatDate(value: string): string {
  return parseServerDate(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function messageOf(err: unknown): string {
  return err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
}

/**
 * Public page that explains how to delete a {@link LEGAL.appName} account and
 * lets a signed-in user do it, so deletion does not depend on having the app
 * installed. Linked from the privacy policy and from the Play Store listing.
 */
export function DeleteAccountPage() {
  const { user, isAuthenticated, isLoading, refreshUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [justRequested, setJustRequested] = useState(false);

  const requiresPassword = user?.emailVerified !== true;

  const requestDeletion = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!user || email.trim().toLowerCase() !== user.email.trim().toLowerCase()) {
      setError('That does not match the email on your account.');
      return;
    }
    if (requiresPassword && password.length === 0) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/api/users/me/delete-account', {
        email: email.trim(),
        ...(requiresPassword ? { password } : {}),
      });
      await refreshUser();
      setJustRequested(true);
      setPassword('');
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSubmitting(false);
    }
  };

  const cancelDeletion = async () => {
    setError('');
    setSubmitting(true);
    try {
      await api.post('/api/users/me/cancel-deletion');
      await refreshUser();
      setJustRequested(false);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setSubmitting(false);
    }
  };

  const renderAction = () => {
    if (isLoading) {
      return null;
    }

    if (!isAuthenticated || !user) {
      return (
        <div className={styles.card}>
          <h3 className={styles.cardTitle}>Sign in to delete your account</h3>
          <p>We need to know it is really you before we delete anything.</p>
          <Link to="/login" state={{ from: '/delete-account' }} className={styles.linkButton}>
            Sign in
          </Link>
        </div>
      );
    }

    if (user.deletionScheduledAt) {
      return (
        <div className={styles.card}>
          <h3 className={styles.cardTitle}>
            {justRequested ? 'Deletion requested' : 'Deletion scheduled'}
          </h3>
          <p>
            Your account will be permanently deleted on{' '}
            <strong>{formatDate(user.deletionScheduledAt)}</strong>. Until then it keeps working,
            and you can cancel.
          </p>
          {error && <p className={styles.error}>{error}</p>}
          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={cancelDeletion}
            disabled={submitting}
          >
            {submitting ? 'Cancelling…' : 'Cancel deletion'}
          </button>
        </div>
      );
    }

    return (
      <form className={styles.card} onSubmit={requestDeletion} noValidate>
        <h3 className={styles.cardTitle}>Delete the account for {user.email}</h3>
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.field}>
          <label className={styles.label} htmlFor="confirm-email">Type your email to confirm</label>
          <input
            id="confirm-email"
            className={styles.input}
            type="email"
            autoComplete="off"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder={user.email}
          />
        </div>
        {requiresPassword && (
          <div className={styles.field}>
            <label className={styles.label} htmlFor="confirm-password">Password</label>
            <input
              id="confirm-password"
              className={styles.input}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Your password"
            />
          </div>
        )}
        <button type="submit" className={styles.buttonDanger} disabled={submitting}>
          {submitting ? 'Requesting…' : 'Delete my account'}
        </button>
      </form>
    );
  };

  return (
    <LegalDocument title="Delete your account" updated={LEGAL.policyLastUpdated}>
      <p>
        You can delete your {LEGAL.appName} account and the personal data in it at any time. There
        are three ways to do it:
      </p>
      <ul>
        <li>
          <strong>In the app:</strong> open Profile, scroll to the bottom and tap Delete Account.
        </li>
        <li>
          <strong>On this page:</strong> sign in and use the form below.
        </li>
        <li>
          <strong>By email:</strong> if you cannot sign in, write to{' '}
          <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a> from the address on
          your account and we will help you.
        </li>
      </ul>

      {renderAction()}

      <LegalSection title="What happens">
        <ul>
          <li>
            <strong>{LEGAL.deletionGraceDays} days to change your mind.</strong> Your account keeps
            working, and you can cancel the deletion by signing in.
          </li>
          <li>
            <strong>Then it is erased.</strong> Your name, email, phone number, photo and
            encryption keys are removed. Your applications and your messages are deleted. Your
            listings are taken down and their contact details removed. Verification documents and
            the analysis of them are removed.
          </li>
          <li>
            <strong>Files</strong> you uploaded (photos, videos, documents, chat attachments) are
            removed from storage within {LEGAL.fileRetentionDays} days after that. A photo another
            listing also uses is kept for that listing.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="What we keep">
        <ul>
          <li>
            <strong>Move-in inspections</strong> are kept for {LEGAL.inspectionRetentionMonths}{' '}
            months after completion, with the tenant’s and landlord’s names, signatures and meter
            readings, so either side can settle a deposit dispute. They are then deleted.
          </li>
          <li>
            <strong>Reviews, reports and a short verification record</strong> can remain, shown as
            from “Deleted user”, with your personal details removed.
          </li>
          <li>
            <strong>Backups</strong> can hold erased data for up to {LEGAL.backupRetentionDays}{' '}
            days before they are overwritten.
          </li>
        </ul>
        <p>
          The full details are in our <Link to="/privacy">Privacy Policy</Link>.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}

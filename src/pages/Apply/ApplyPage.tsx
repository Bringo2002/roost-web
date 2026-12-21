import { useCallback, useEffect, useId, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getPropertyById } from '../../services/properties';
import { submitApplication } from '../../services/applications';
import type { Property } from '../../types/property';
import {
  EMPLOYMENT_OPTIONS,
  buildApplicationRequest,
  canApplyFor,
  validateApplication,
  type ApplicationErrors,
  type ApplicationForm,
} from '../../types/application';
import { DEFAULT_COUNTRY } from '../../types/listing';
import { Icon } from '../../components/Icon/Icon';
import styles from './Apply.module.css';

const EMPTY_FORM: ApplicationForm = { fullName: '', nationalId: '', employment: null, income: '' };

/** A short rental application for one listing. */
export function ApplyPage() {
  const { id } = useParams();
  const propertyId = Number(id);
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [property, setProperty] = useState<Property | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<ApplicationForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<ApplicationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const nameId = useId();
  const nationalIdId = useId();
  const incomeId = useId();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) navigate('/login');
  }, [authLoading, isAuthenticated, navigate]);

  const load = useCallback(async () => {
    setLoadError(null);
    if (Number.isNaN(propertyId)) {
      setLoadError("That listing doesn't exist.");
      return;
    }
    try {
      setProperty(await getPropertyById(propertyId));
    } catch (e) {
      setLoadError(e instanceof Error && e.message ? e.message : 'Check your connection and try again.');
    }
  }, [propertyId]);

  useEffect(() => {
    load();
  }, [load]);

  // Their account name is a good starting point, unless they've already typed.
  const accountName = user?.name;
  useEffect(() => {
    if (accountName) setForm(current => (current.fullName === '' ? { ...current, fullName: accountName } : current));
  }, [accountName]);

  const change = (patch: Partial<ApplicationForm>, clear?: keyof ApplicationErrors) => {
    setForm(current => ({ ...current, ...patch }));
    if (clear) setErrors(current => ({ ...current, [clear]: undefined }));
  };

  const submit = async () => {
    if (submitting) return;
    const found = validateApplication(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitApplication(buildApplicationRequest(propertyId, form));
      navigate(`/property/${propertyId}`, {
        replace: true,
        state: { toast: 'Application sent. The host will review it.' },
      });
    } catch (e) {
      setSubmitError(e instanceof Error && e.message ? e.message : "Couldn't send your application. Please try again.");
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <div className={styles.center}>
        <p className={styles.muted}>Couldn't load this listing: {loadError}</p>
        <div className={styles.row}>
          <button className={styles.outlineBtn} onClick={() => navigate(-1)} type="button">Back</button>
          <button className={styles.primaryBtn} onClick={load} type="button">Retry</button>
        </div>
      </div>
    );
  }
  if (!property || authLoading) {
    return <div className={styles.center}><div className={styles.spinner} /></div>;
  }
  if (!canApplyFor(property, user?.id)) {
    return (
      <div className={styles.center}>
        <p className={styles.muted}>You can't apply to this listing.</p>
        <button className={styles.outlineBtn} onClick={() => navigate(`/property/${propertyId}`)} type="button">Back to listing</button>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <button className={styles.iconBtn} onClick={() => navigate(-1)} type="button" aria-label="Back">
          <Icon name="arrow-left" size={20} />
        </button>
        <h1 className={styles.heading}>Apply</h1>
      </div>

      <p className={styles.propertyTitle}>{property.title}</p>
      <p className={styles.intro}>Share a few details so the host can review your application.</p>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={nameId}>Full name</label>
        <input
          id={nameId}
          className={`${styles.input} ${errors.fullName ? styles.inputError : ''}`}
          value={form.fullName}
          onChange={e => change({ fullName: e.target.value }, 'fullName')}
          disabled={submitting}
          autoComplete="name"
          aria-invalid={errors.fullName ? true : undefined}
        />
        {errors.fullName && <p className={styles.error} role="alert">{errors.fullName}</p>}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={nationalIdId}>National ID (optional)</label>
        <input
          id={nationalIdId}
          className={`${styles.input} ${errors.nationalId ? styles.inputError : ''}`}
          value={form.nationalId}
          onChange={e => change({ nationalId: e.target.value }, 'nationalId')}
          disabled={submitting}
          autoComplete="off"
          aria-invalid={errors.nationalId ? true : undefined}
        />
        {errors.nationalId && <p className={styles.error} role="alert">{errors.nationalId}</p>}
      </div>

      <div className={styles.field}>
        <span className={styles.label}>Employment status (optional)</span>
        <div className={styles.chips} role="group" aria-label="Employment status (optional)">
          {EMPLOYMENT_OPTIONS.map(option => (
            <button
              key={option}
              type="button"
              className={`${styles.chip} ${form.employment === option ? styles.chipOn : ''}`}
              aria-pressed={form.employment === option}
              disabled={submitting}
              onClick={() => change({ employment: form.employment === option ? null : option })}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={incomeId}>Monthly income (optional)</label>
        <div className={`${styles.inputWrap} ${errors.income ? styles.inputError : ''}`}>
          <span className={styles.prefix}>{DEFAULT_COUNTRY.currencyCode}</span>
          <input
            id={incomeId}
            className={styles.bareInput}
            value={form.income}
            // Digits, dots and commas only, like the app.
            onChange={e => change({ income: e.target.value.replace(/[^0-9.,]/g, '') }, 'income')}
            disabled={submitting}
            inputMode="decimal"
            autoComplete="off"
            aria-invalid={errors.income ? true : undefined}
          />
        </div>
        {errors.income && <p className={styles.error} role="alert">{errors.income}</p>}
      </div>

      {submitError && (
        <div className={styles.banner} role="alert">
          <Icon name="alert-circle" size={18} />
          <span>{submitError}</span>
        </div>
      )}

      <button className={styles.primaryBtn} onClick={submit} disabled={submitting} type="button">
        {submitting ? <span className={styles.spinnerSmall} aria-label="Submitting application" /> : 'Submit application'}
      </button>
    </div>
  );
}

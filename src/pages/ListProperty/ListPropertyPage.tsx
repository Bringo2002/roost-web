import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { ApiError } from '../../services/api';
import { becomeHost, isPhoneVerified } from '../../services/users';
import { getPropertyById } from '../../services/properties';
import { gpsVerificationFailureMessage, saveListing, verifyGps } from '../../services/listings';
import { getVerificationFix, verificationPayload } from '../../services/location';
import { reverseGeocodeArea } from '../../services/geocoding';
import { useListingDraft } from '../../hooks/useListingDraft';
import { draftFromProperty } from './draftFromProperty';
import type { ListingDraft } from '../../types/listing';
import {
  STEP_COUNT,
  STEP_LABELS,
  buildPropertyPayload,
  parseAmount,
  shouldApplyAreaSuggestion,
  statusForProgressSave,
  validateStep,
  type StepErrors,
} from '../../types/listing';
import { formatPrice } from '../../utils/format';
import { wizardPublicationErrors } from '../../utils/publicationErrors';
import { Icon } from '../../components/Icon/Icon';
import { PhotosStep } from './steps/PhotosStep';
import { BasicsStep } from './steps/BasicsStep';
import { LocationStep } from './steps/LocationStep';
import { AmenitiesStep } from './steps/AmenitiesStep';
import { ContactStep } from './steps/ContactStep';
import { ReviewStep } from './steps/ReviewStep';
import { useListingVerification } from '../../hooks/useListingVerification';
import type { PropertyVerification } from '../../types/verification';
import { getRentEstimate } from '../../services/rentEstimate';
import { useDocumentUploads } from '../../hooks/useDocumentUploads';
import { PublishedDialog, type PublishedListing } from './PublishedDialog';
import styles from './ListProperty.module.css';

/**
 * The List a Property flow. Only hosts can list, so anyone else is first
 * offered to become one (as on the app's profile screen).
 */
export function ListPropertyPage() {
  const { user, isAuthenticated, refreshUser } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) navigate('/login');
  }, [isAuthenticated, navigate]);

  if (!user) {
    return <div className={styles.center}><div className={styles.spinner} /></div>;
  }
  if (user.role.toUpperCase() !== 'LANDLORD') {
    return <BecomeHost onDone={refreshUser} />;
  }
  if (id !== undefined) return <EditListing userId={user.id} listingId={Number(id)} />;
  return <ListingForm userId={user.id} />;
}

/** What the form needs to know about the listing it is changing. */
interface Editing {
  id: number;
  /** DRAFT or PUBLISHED; progress saves keep it. */
  status: string;
  available: boolean;
  verified: boolean;
  existing: { draft: ListingDraft; listingId: number; step: number };
  verification?: PropertyVerification | null;
}

/** Opens an existing listing (a draft to finish or a live one to change) in the form. */
function EditListing({ userId, listingId }: { userId: number; listingId: number }) {
  const navigate = useNavigate();
  const openDocuments = Boolean((useLocation().state as { documents?: boolean } | null)?.documents);
  const [state, setState] = useState<
    { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; editing: Editing }
  >({ kind: 'loading' });

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    if (Number.isNaN(listingId)) {
      setState({ kind: 'error', message: "That listing doesn't exist." });
      return;
    }
    try {
      const property = await getPropertyById(listingId);
      setState({
        kind: 'ready',
        editing: {
          id: listingId,
          status: property.status,
          available: property.available,
          verified: property.verified,
          verification: (property as { verification?: PropertyVerification | null }).verification,
          // Step 3 (Location) holds the document upload.
          existing: { draft: draftFromProperty(property), listingId, step: openDocuments ? 2 : 0 },
        },
      });
    } catch (e) {
      setState({ kind: 'error', message: e instanceof Error && e.message ? e.message : 'Check your connection and try again.' });
    }
  }, [listingId, openDocuments]);

  useEffect(() => {
    load();
  }, [load]);

  if (state.kind === 'loading') {
    return <div className={styles.center}><div className={styles.spinner} /></div>;
  }
  if (state.kind === 'error') {
    return (
      <div className={styles.center}>
        <p className={styles.mutedText}>Couldn't load this listing: {state.message}</p>
        <div className={styles.rowButtons}>
          <button className={styles.outlineBtnWide} onClick={() => navigate('/hosting')} type="button">Back</button>
          <button className={styles.primaryBtnWide} onClick={load} type="button">Retry</button>
        </div>
      </div>
    );
  }
  return <ListingForm userId={userId} editing={state.editing} />;
}

function BecomeHost({ onDone }: { onDone: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enable = async () => {
    setBusy(true);
    setError(null);
    try {
      await becomeHost();
      await onDone();
    } catch (e) {
      setError(`Could not enable hosting: ${e instanceof Error ? e.message : String(e)}`);
      setBusy(false);
    }
  };

  return (
    <div className={styles.center}>
      <h1 className={styles.stepTitle}>Become a host</h1>
      <p className={styles.mutedText}>
        Turn on hosting to list your property and reach verified tenants directly.
      </p>
      {error && <p className={styles.fieldError} role="alert">{error}</p>}
      <button className={styles.primaryBtn} onClick={enable} disabled={busy} type="button">
        {busy ? 'Enabling…' : 'Enable hosting'}
      </button>
    </div>
  );
}

function ListingForm({ userId, editing }: { userId: number; editing?: Editing }) {
  const navigate = useNavigate();
  const { draft, listingId, step, updateDraft, setStep, setListingId, discard } = useListingDraft(
    userId,
    editing?.existing,
  );
  // A live listing being changed, as opposed to a new one or a draft being finished.
  const isLive = editing !== undefined && editing.status !== 'DRAFT';
  const progressStatus = statusForProgressSave(editing?.status);
  const payloadOptions = (status: string) => ({
    status,
    available: editing?.available,
    verified: editing?.verified,
  });
  const [errors, setErrors] = useState<StepErrors>({});
  const [busy, setBusy] = useState(false);
  const [checkingGps, setCheckingGps] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState<PublishedListing | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string, durationMs = 4000) => {
    setToast(message);
    setTimeout(() => setToast(null), durationMs);
  }, []);

  const uploads = useDocumentUploads(updateDraft, notify);
  const { verification, adopt } = useListingVerification(listingId, editing?.verification, updateDraft);

  const clErr = useCallback((key: string) => {
    setErrors(current => {
      if (!(key in current)) return current;
      const { [key]: _removed, ...rest } = current;
      return rest;
    });
  }, []);

  const goTo = (next: number) => {
    setErrors({});
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  const next = () => {
    if (busy) return;
    const found = step < STEP_COUNT - 1 ? validateStep(draft, step) : {};
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    if (step < STEP_COUNT - 1) goTo(step + 1);
  };

  // The backend estimates from a saved listing. Drafts are saved first so it
  // sees what's on screen; a live listing isn't, because saving would publish
  // the changes before the lister asked to.
  const estimateRent = async () => {
    let id = listingId;
    if (!isLive) {
      const saved = await saveListing(id, buildPropertyPayload(draft, payloadOptions(progressStatus)));
      setListingId(saved.id);
      adopt(saved);
      id = saved.id;
    }
    return getRentEstimate(id!);
  };

  // Pin the listing to where the lister is standing, then ask the backend to
  // confirm it. The listing is saved first because the backend checks the
  // reading against the saved pin and address.
  const captureLocation = async () => {
    if (checkingGps) return;
    // On a listing that isn't a draft, the new pin is public as soon as it's saved.
    if (
      isLive &&
      !window.confirm(
        "This saves your current position as this listing's pin straight away. Continue only if you're at the property.",
      )
    ) {
      return;
    }
    setCheckingGps(true);
    try {
      const fix = await getVerificationFix();
      if (!fix) {
        notify("Couldn't get your location. Make sure location access is allowed for Roost, then try again.");
        return;
      }

      // Write only the fields this flow owns: the form may have changed while
      // the position was being read.
      const pin = {
        latitude: fix.latitude,
        longitude: fix.longitude,
        locationConfirmed: true,
        gpsVerified: false,
      };
      updateDraft(pin);
      clErr('gps');

      // Suggest the area before saving: the backend checks the listing's
      // address against this very position, so an empty or unfindable address
      // would fail verification.
      let toSave = { ...draft, ...pin };
      const area = await reverseGeocodeArea(fix.latitude, fix.longitude);
      if (area && shouldApplyAreaSuggestion(draft.location, draft.suggestedLocation)) {
        const suggestion = { location: area, suggestedLocation: area };
        updateDraft(suggestion);
        clErr('locationText');
        toSave = { ...toSave, ...suggestion };
      }

      try {
        // Verifying needs the pin and address saved first. A draft can take the
        // whole form; otherwise only those go over what renters already see,
        // and the rest waits for Save.
        let outgoing = toSave;
        if (isLive) {
          const current = draftFromProperty(await getPropertyById(listingId!));
          const { latitude, longitude, locationConfirmed, gpsVerified, location, suggestedLocation } = toSave;
          outgoing = { ...current, latitude, longitude, locationConfirmed, gpsVerified, location, suggestedLocation };
        }
        const saved = await saveListing(listingId, buildPropertyPayload(outgoing, payloadOptions(progressStatus)));
        setListingId(saved.id);
        adopt(saved);
        if (isLive) notify('Location saved to your listing. Your other changes are saved when you tap Save.', 6000);
        const checked = await verifyGps(saved.id, verificationPayload(fix));
        updateDraft({ gpsVerified: true });
        adopt(checked);
      } catch (e) {
        // The pin stays and the card shows "Location captured"; the lister can retry.
        notify(gpsVerificationFailureMessage(e), 8000);
      }
    } finally {
      setCheckingGps(false);
    }
  };

  // Check every step in order (opening the first with a problem), make sure the
  // host's phone is verified, then publish. Anything the backend still objects
  // to is shown beside the field it belongs to.
  const publish = async () => {
    if (busy || publishing) return;
    // Publishing now would leave the document off the listing.
    if (uploads.uploading) {
      notify('Your document is still uploading. Try again in a moment.');
      return;
    }
    for (let s = 0; s < STEP_COUNT - 1; s++) {
      const found = validateStep(draft, s);
      if (Object.keys(found).length > 0) {
        setStep(s);
        setErrors(found);
        window.scrollTo({ top: 0 });
        return;
      }
    }

    setPublishing(true);
    try {
      let phoneVerified = false;
      try {
        phoneVerified = await isPhoneVerified();
      } catch {
        // Can't tell: send them to verify, where the check is made again.
      }
      if (!phoneVerified) {
        if (editing) {
          // Changes to an existing listing aren't kept in the browser, so save
          // them first (without changing its status) and reopen it afterwards.
          try {
            await saveListing(listingId, buildPropertyPayload(draft, payloadOptions(progressStatus)));
          } catch {
            /* still send them to verify; the changes on screen are lost only if this failed */
          }
          navigate('/verify-phone', { state: { returnTo: `/hosting/edit/${editing.id}` } });
        } else {
          // A new listing is kept in this browser, so they pick up right here afterwards.
          navigate('/verify-phone', { state: { returnTo: '/hosting/new/wizard' } });
        }
        return;
      }

      const saved = await saveListing(listingId, buildPropertyPayload(draft, payloadOptions('PUBLISHED')));
      setPublished({
        id: saved.id,
        title: draft.title.trim(),
        location: draft.location.trim(),
        price: parseAmount(draft.price) ?? 0,
        bedrooms: draft.bedrooms,
        imageUrl: draft.imageUrls[0],
      });
      discard();
    } catch (e) {
      if (e instanceof ApiError && e.violations.length > 0) {
        const mapped = wizardPublicationErrors(e.violations);
        setErrors(mapped.errors);
        if (mapped.firstStep !== null) setStep(mapped.firstStep);
        window.scrollTo({ top: 0 });
        notify(
          mapped.unplacedMessages.length === 0
            ? 'Fix the highlighted fields to publish.'
            : mapped.unplacedMessages.join(' '),
          8000,
        );
      } else {
        notify(`Failed to publish listing: ${e instanceof Error ? e.message : String(e)}`, 8000);
      }
    } finally {
      setPublishing(false);
    }
  };

  const shareListing = async () => {
    if (!published) return;
    const url = `${window.location.origin}/property/${published.id}`;
    const price = published.price > 0 ? ` ${formatPrice(published.price)}/mo` : '';
    const text =
      `Check out my property on Roost: "${published.title}" in ${published.location}${price}!\n` +
      'Download Roost to schedule viewings & submit applications.';
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ text, url });
      } else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        notify('Listing link copied to clipboard');
      }
    } catch {
      /* the person dismissed the share sheet */
    }
  };

  const saveDraft = async () => {
    setBusy(true);
    try {
      const saved = await saveListing(listingId, buildPropertyPayload(draft, payloadOptions(progressStatus)));
      setListingId(saved.id);
      // The saved listing is now the source of truth; reopen it from the dashboard.
      discard();
      navigate('/hosting', {
        state: { toast: isLive ? 'Changes saved.' : 'Draft saved. Resume it anytime from your listings.' },
      });
    } catch (e) {
      notify(`Could not save draft: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <button className={styles.iconBtn} onClick={() => navigate('/hosting')} type="button" aria-label="Back to hosting">
          <Icon name="arrow-left" size={20} />
        </button>
        <h1 className={styles.heading}>{editing ? 'Edit Listing' : 'List a Property'}</h1>
        <button className={styles.textBtn} onClick={saveDraft} disabled={busy} type="button">
          {isLive ? 'Save' : 'Save Draft'}
        </button>
      </div>

      <div className={styles.progress} aria-hidden="true">
        {STEP_LABELS.map((label, i) => (
          <span key={label} className={`${styles.progressSeg} ${i <= step ? styles.progressOn : ''}`} />
        ))}
      </div>
      <div className={styles.stepMeta}>
        <span>Step {step + 1} of {STEP_COUNT}</span>
        <span className={styles.stepName}>{STEP_LABELS[step]}</span>
      </div>

      {step === 0 ? (
        <PhotosStep draft={draft} updateDraft={updateDraft} error={errors.photos} notify={notify} />
      ) : step === 1 ? (
        <BasicsStep draft={draft} updateDraft={updateDraft} errors={errors} clearError={clErr} estimateRent={estimateRent} />
      ) : step === 2 ? (
        <LocationStep
          draft={draft}
          updateDraft={updateDraft}
          errors={errors}
          clearError={clErr}
          checkingGps={checkingGps}
          onCapture={captureLocation}
          uploads={uploads}
          verification={verification}
        />
      ) : step === 3 ? (
        <AmenitiesStep draft={draft} updateDraft={updateDraft} />
      ) : step === 4 ? (
        <ContactStep draft={draft} updateDraft={updateDraft} errors={errors} clearError={clErr} />
      ) : (
        <ReviewStep draft={draft} onEdit={goTo} />
      )}

      <div className={styles.navBar}>
        {step > 0 && (
          <button className={styles.outlineBtn} onClick={() => goTo(step - 1)} disabled={busy} type="button" aria-label="Back">
            <Icon name="arrow-left" size={18} />
          </button>
        )}
        {step === STEP_COUNT - 1 ? (
          <button className={styles.primaryBtn} onClick={publish} disabled={busy || publishing} type="button">
            {publishing ? <span className={styles.spinnerOnGold} aria-label="Publishing" /> : isLive ? 'Save Changes' : 'Publish Listing'}
          </button>
        ) : (
          <button className={styles.primaryBtn} onClick={next} disabled={busy} type="button">
            Continue <Icon name="arrow-right" size={18} />
          </button>
        )}
      </div>

      {published && (
        <PublishedDialog
          listing={published}
          editing={isLive}
          onPreview={() => navigate(`/property/${published.id}`)}
          onShare={shareListing}
          onFinish={() => navigate('/hosting')}
        />
      )}

      {toast && <div className={styles.toast} role="status">{toast}</div>}
    </div>
  );
}

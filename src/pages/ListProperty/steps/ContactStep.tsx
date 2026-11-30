import { useId } from 'react';
import {
  DEFAULT_COUNTRY,
  MAX_DESCRIPTION_LENGTH,
  type ListingDraft,
  type ListingManagerRole,
  type StepErrors,
} from '../../../types/listing';
import { Icon, type IconName } from '../../../components/Icon/Icon';
import { TextField } from '../fields';
import styles from '../ListProperty.module.css';

interface ContactStepProps {
  draft: ListingDraft;
  updateDraft: (change: Partial<ListingDraft> | ((d: ListingDraft) => ListingDraft)) => void;
  errors: StepErrors;
  clearError: (key: string) => void;
}

const ROLES: { role: ListingManagerRole; label: string; icon: IconName }[] = [
  { role: 'LANDLORD', label: 'Direct Owner', icon: 'home' },
  { role: 'CARETAKER', label: 'Caretaker', icon: 'user-check' },
  { role: 'AGENT', label: 'Agent', icon: 'headset' },
];

const dialPrefix = `${DEFAULT_COUNTRY.flag} ${DEFAULT_COUNTRY.dialCode}`;

export function ContactStep({ draft, updateDraft, errors, clearError }: ContactStepProps) {
  const descriptionId = useId();
  const isCaretaker = draft.managerRole === 'CARETAKER';
  const hasManager = draft.managerRole !== 'LANDLORD';
  const descLength = draft.description.length;

  const chooseRole = (role: ListingManagerRole) =>
    updateDraft(d => ({
      ...d,
      managerRole: role,
      // A caretaker listing has a caretaker, so the amenity follows.
      amenities: role === 'CARETAKER' ? { ...d.amenities, caretaker: true } : d.amenities,
    }));

  return (
    <div className={styles.stepBody}>
      <h2 className={styles.stepTitle}>Contact &amp; Management</h2>
      <p className={styles.stepSubtitle}>Who manages this property and how renters can reach them</p>

      <div className={styles.field}>
        <span className={styles.sectionLabel}>Who are you?</span>
        <div className={styles.roleRow} role="group" aria-label="Who are you?">
          {ROLES.map(({ role, label, icon }) => (
            <button
              key={role}
              type="button"
              className={`${styles.roleChip} ${draft.managerRole === role ? styles.chipOn : ''}`}
              aria-pressed={draft.managerRole === role}
              onClick={() => chooseRole(role)}
            >
              <Icon name={icon} size={20} />
              {label}
            </button>
          ))}
        </div>
      </div>

      <TextField
        label="Your phone number"
        value={draft.phone}
        onChange={phone => {
          updateDraft({ phone });
          clearError('phone');
        }}
        error={errors.phone}
        inputMode="tel"
        autoComplete="tel-national"
        prefix={dialPrefix}
      />

      {hasManager && (
        <>
          <div className={`${styles.sectionCard} ${styles.sectionCardIndigo}`}>
            <div className={styles.cardTitleRow}>
              <Icon name={isCaretaker ? 'user-check' : 'headset'} size={20} className={styles.cardTitleIcon} />
              <strong>{isCaretaker ? 'On-site Caretaker Details' : 'Agent Details'}</strong>
            </div>
            <p className={styles.stepSubtitle}>Tenants will see this contact for property viewings</p>
            <TextField
              label={isCaretaker ? 'Caretaker full name' : 'Agent full name'}
              value={draft.caretakerName}
              onChange={caretakerName => {
                updateDraft({ caretakerName });
                clearError('caretakerName');
              }}
              error={errors.caretakerName}
              autoComplete="off"
            />
            <TextField
              label={isCaretaker ? 'Caretaker phone' : 'Agent phone'}
              value={draft.caretakerPhone}
              onChange={caretakerPhone => {
                updateDraft({ caretakerPhone });
                clearError('caretakerPhone');
              }}
              error={errors.caretakerPhone}
              inputMode="tel"
              autoComplete="off"
              prefix={dialPrefix}
            />
            {isCaretaker && (
              <ToggleRow
                label="Lives on the property"
                value={draft.caretakerLivesOnSite}
                onChange={caretakerLivesOnSite => updateDraft({ caretakerLivesOnSite })}
              />
            )}
          </div>

          <div className={`${styles.sectionCard} ${styles.sectionCardGreen}`}>
            <div className={styles.cardTitleRow}>
              <Icon name="shield-check" size={20} className={styles.cardTitleIconGreen} />
              <strong>Landlord Endorsement (optional)</strong>
            </div>
            <p className={styles.stepSubtitle}>
              Add the property owner's details so they can endorse your listing via WhatsApp. This earns a
              trust badge but is not required to publish.
            </p>
            <TextField
              label="Owner / Landlord name"
              value={draft.ownerName}
              onChange={ownerName => updateDraft({ ownerName })}
              autoComplete="off"
            />
            <TextField
              label="Owner / Landlord phone"
              value={draft.ownerPhone}
              onChange={ownerPhone => updateDraft({ ownerPhone })}
              inputMode="tel"
              autoComplete="off"
              prefix={dialPrefix}
            />
          </div>
        </>
      )}

      <button
        type="button"
        className={`${styles.pledge} ${draft.noViewingFeePledge ? styles.pledgeOn : ''}`}
        aria-pressed={draft.noViewingFeePledge}
        onClick={() => updateDraft({ noViewingFeePledge: !draft.noViewingFeePledge })}
      >
        <Icon name={draft.noViewingFeePledge ? 'check-circle' : 'circle'} size={22} className={styles.pledgeIcon} />
        <span>
          <strong>100% Free Viewings Guarantee</strong>
          <span className={styles.pledgeText}>I pledge never to charge tenants for property viewings</span>
        </span>
      </button>

      <div className={styles.field}>
        <label className={styles.label} htmlFor={descriptionId}>Describe the property (optional)</label>
        <div className={styles.textareaWrap}>
          <textarea
            id={descriptionId}
            className={styles.textarea}
            rows={5}
            maxLength={MAX_DESCRIPTION_LENGTH}
            value={draft.description}
            onChange={e => updateDraft({ description: e.target.value })}
          />
          <span className={`${styles.charCount} ${descLength > MAX_DESCRIPTION_LENGTH * 0.9 ? styles.charCountWarn : ''}`}>
            {descLength} / {MAX_DESCRIPTION_LENGTH}
          </span>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className={styles.toggleRow}>
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        aria-label={label}
        className={`${styles.switch} ${value ? styles.switchOn : ''}`}
        onClick={() => onChange(!value)}
      >
        <span className={styles.switchKnob} />
      </button>
    </div>
  );
}

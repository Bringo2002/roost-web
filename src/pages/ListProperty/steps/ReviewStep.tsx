import {
  AMENITY_OPTIONS,
  HOUSE_TYPE_LABELS,
  MIN_PHOTOS,
  formatPhone,
  parseAmount,
  type ListingDraft,
} from '../../../types/listing';
import { formatPrice } from '../../../utils/format';
import { PropertyCard } from '../../../components/PropertyCard/PropertyCard';
import { Icon, type IconName } from '../../../components/Icon/Icon';
import { buildPreviewProperty } from '../previewProperty';
import styles from '../ListProperty.module.css';

interface ReviewStepProps {
  draft: ListingDraft;
  onEdit: (step: number) => void;
}

/** One-line description of who manages the listing, as in the app. */
export function managementSummary(draft: ListingDraft): string {
  if (draft.managerRole === 'LANDLORD') return 'Direct Owner';
  const role = draft.managerRole === 'CARETAKER' ? 'Caretaker' : 'Agent';
  const parts = [`${role}: ${draft.caretakerName.trim()}`];
  if (draft.managerRole === 'CARETAKER' && draft.caretakerLivesOnSite) parts.push('Lives on-site');
  const ownerName = draft.ownerName.trim();
  if (ownerName !== '') parts.push(`Owner: ${ownerName} (pending endorsement)`);
  if (draft.noViewingFeePledge) parts.push('Free viewings pledged');
  return parts.join(' | ');
}

export function ReviewStep({ draft, onEdit }: ReviewStepProps) {
  const price = parseAmount(draft.price) ?? 0;
  const photoCount = draft.imageUrls.length;
  const chosen = [
    ...AMENITY_OPTIONS.filter(a => draft.amenities[a.key]).map(a => a.label),
    ...draft.customAmenities,
  ];
  const phone = draft.phone.trim();

  const rows: {
    icon: IconName;
    title: string;
    value: string;
    ok: boolean;
    step: number;
    badge?: string;
  }[] = [
    {
      icon: 'image',
      title: 'Photos',
      value: `${photoCount} photo${photoCount === 1 ? '' : 's'} added`,
      ok: photoCount >= MIN_PHOTOS,
      step: 0,
    },
    {
      icon: 'home',
      title: 'Basics',
      value: `${HOUSE_TYPE_LABELS[draft.houseType] ?? draft.houseType} · ${formatPrice(price)}/mo\n${draft.bedrooms} bed · ${draft.bathrooms} bath`,
      ok: draft.title.trim() !== '' && price > 0,
      step: 1,
    },
    {
      icon: 'map-pin',
      title: 'Location',
      value: draft.location.trim() === '' ? '(not set)' : draft.location.trim(),
      ok: draft.locationConfirmed && draft.location.trim() !== '',
      step: 2,
      badge: draft.gpsVerified ? 'GPS verified' : undefined,
    },
    {
      icon: 'check-circle',
      title: 'Amenities',
      value: chosen.length === 0 ? 'None selected' : chosen.join(' · '),
      ok: true,
      step: 3,
    },
    {
      icon: 'phone',
      title: 'Contact',
      value: phone === '' ? '(no phone)' : formatPhone(phone),
      ok: phone !== '',
      step: 4,
    },
    {
      icon: 'user-check',
      title: 'Management',
      value: managementSummary(draft),
      ok: true,
      step: 4,
    },
  ];

  return (
    <div className={styles.stepBody}>
      <h2 className={styles.stepTitle}>Review Your Listing</h2>
      <p className={styles.stepSubtitle}>Everything looks right? Hit publish!</p>

      {/* A look at the card renters will see; not clickable. */}
      <div className={styles.preview} aria-label="Listing preview">
        <PropertyCard property={buildPreviewProperty(draft)} />
      </div>

      <div className={styles.reviewRows}>
        {rows.map(row => (
          <div className={`${styles.reviewRow} ${row.ok ? '' : styles.reviewRowWarn}`} key={row.title}>
            <Icon name={row.icon} size={20} className={row.ok ? styles.reviewIcon : styles.reviewIconWarn} />
            <div className={styles.reviewText}>
              <div className={styles.reviewTitle}>
                {row.title}
                {row.badge && <span className={styles.reviewBadge}>{row.badge}</span>}
              </div>
              <div className={styles.reviewValue}>{row.value}</div>
            </div>
            {!row.ok && <Icon name="alert-circle" size={18} className={styles.reviewIconWarn} />}
            <button className={styles.editBtn} onClick={() => onEdit(row.step)} type="button" aria-label={`Edit ${row.title}`}>
              Edit
            </button>
          </div>
        ))}
      </div>

      <p className={styles.disclaimer}>
        By publishing you agree to our listing guidelines and confirm
        <br />
        this property is available for rent.
      </p>
    </div>
  );
}

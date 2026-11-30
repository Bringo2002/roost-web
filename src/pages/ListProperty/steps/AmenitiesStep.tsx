import { useState, type CSSProperties } from 'react';
import {
  Accessibility,
  ArrowUpDown,
  Armchair,
  Baby,
  BellRing,
  CircleParking,
  Droplet,
  Dumbbell,
  Fence,
  Flame,
  Package,
  PawPrint,
  PlugZap,
  Snowflake,
  Sparkles,
  Sun,
  Trash2,
  Trees,
  Tv,
  UserCheck,
  Waves,
  Wifi,
  WashingMachine,
  Building2,
  DoorOpen,
  Shield,
  type LucideIcon,
} from 'lucide-react';
import { AMENITY_OPTIONS, type AmenityKey, type ListingDraft } from '../../../types/listing';
import { Icon } from '../../../components/Icon/Icon';
import { Modal } from '../../../components/Modal/Modal';
import styles from '../ListProperty.module.css';

const AMENITY_ICONS: Record<AmenityKey, LucideIcon> = {
  furnished: Armchair,
  wifi: Wifi,
  water: Droplet,
  generator: PlugZap,
  solar: Sun,
  ac: Snowflake,
  heating: Flame,
  laundry: WashingMachine,
  dstv: Tv,
  security: Shield,
  fence: Fence,
  intercom: BellRing,
  elevator: ArrowUpDown,
  parking: CircleParking,
  caretaker: UserCheck,
  balcony: DoorOpen,
  rooftop: Building2,
  garden: Trees,
  storage: Package,
  pool: Waves,
  gym: Dumbbell,
  playArea: Baby,
  petFriendly: PawPrint,
  cleaning: Sparkles,
  garbage: Trash2,
  wheelchair: Accessibility,
};

interface AmenitiesStepProps {
  draft: ListingDraft;
  updateDraft: (change: Partial<ListingDraft> | ((d: ListingDraft) => ListingDraft)) => void;
}

export function AmenitiesStep({ draft, updateDraft }: AmenitiesStepProps) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');

  const toggle = (key: AmenityKey) =>
    updateDraft(d => ({ ...d, amenities: { ...d.amenities, [key]: !d.amenities[key] } }));

  const closeDialog = () => {
    setAdding(false);
    setName('');
  };

  const addCustom = () => {
    const text = name.trim();
    if (text !== '' && !draft.customAmenities.includes(text)) {
      updateDraft(d => ({ ...d, customAmenities: [...d.customAmenities, text] }));
    }
    closeDialog();
  };

  return (
    <div className={styles.stepBody}>
      <h2 className={styles.stepTitle}>Amenities &amp; Features</h2>
      <p className={styles.stepSubtitle}>Select all features available at your property</p>

      <div className={styles.amenityGrid}>
        {AMENITY_OPTIONS.map(option => {
          const on = draft.amenities[option.key] ?? false;
          const AmenityIcon = AMENITY_ICONS[option.key];
          return (
            <button
              key={option.key}
              type="button"
              className={`${styles.amenity} ${on ? styles.amenityOn : ''}`}
              style={{ '--amenity-color': option.color } as CSSProperties}
              aria-pressed={on}
              onClick={() => toggle(option.key)}
            >
              <AmenityIcon size={20} aria-hidden="true" className={styles.amenityIcon} />
              <span className={styles.amenityLabel}>{option.label}</span>
              {on && <Icon name="check-circle" size={16} className={styles.amenityIcon} />}
            </button>
          );
        })}
      </div>

      <hr className={styles.divider} />

      <div className={styles.customHead}>
        <div>
          <strong className={styles.customTitle}>Custom Amenities</strong>
          <p className={styles.stepSubtitle}>Add unique features not listed above</p>
        </div>
        <button className={styles.addCustomBtn} onClick={() => setAdding(true)} type="button">
          <Icon name="plus" size={16} /> Add Custom
        </button>
      </div>

      {draft.customAmenities.length === 0 ? (
        <div className={styles.customEmpty}>
          <Icon name="sparkles" size={20} /> No custom amenities added yet
        </div>
      ) : (
        <div className={styles.customList}>
          {draft.customAmenities.map(custom => (
            <span className={styles.customChip} key={custom}>
              <Icon name="sparkles" size={16} className={styles.customChipIcon} />
              {custom}
              <button
                className={styles.customRemove}
                onClick={() =>
                  updateDraft(d => ({ ...d, customAmenities: d.customAmenities.filter(c => c !== custom) }))
                }
                type="button"
                aria-label={`Remove ${custom}`}
              >
                <Icon name="close" size={14} />
              </button>
            </span>
          ))}
        </div>
      )}

      {adding && (
        <Modal
          title="Add Custom Amenity"
          onClose={closeDialog}
          footer={
            <>
              <button className={styles.outlineBtnWide} onClick={closeDialog} type="button">Cancel</button>
              <button className={styles.primaryBtnWide} onClick={addCustom} type="button">Add Amenity</button>
            </>
          }
        >
          <p className={styles.stepSubtitle}>
            Enter any amenity or special feature available at your property:
          </p>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="custom-amenity">Amenity Name (e.g. Sauna, EV Charger)</label>
            <div className={styles.inputWrap}>
              <input
                id="custom-amenity"
                className={styles.input}
                value={name}
                onChange={e => setName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustom();
                  }
                }}
                autoFocus
                autoComplete="off"
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

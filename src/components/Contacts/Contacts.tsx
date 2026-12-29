import { getPrimaryContact, type Property } from '../../types/property';
import { whatsappNumber } from '../../utils/phone';
import { Icon, type IconName } from '../Icon/Icon';
import styles from './Contacts.module.css';

interface RowProps {
  role: string;
  name: string;
  phone: string;
  icon: IconName;
  note?: string;
  endorsed?: boolean;
}

function Row({ role, name, phone, icon, note, endorsed }: RowProps) {
  return (
    <div className={styles.row}>
      <Icon name={icon} size={20} />
      <div className={styles.who}>
        <strong>
          {name} {endorsed && <span className={styles.badge}>Endorsed</span>}
        </strong>
        <span className={styles.muted}>{role}{note ? ` · ${note}` : ''}</span>
      </div>
      {phone && (
        <>
          <a className={styles.action} href={`tel:${phone}`} aria-label={`Call ${name}`}><Icon name="phone" size={16} /></a>
          <a className={styles.action} href={`https://wa.me/${whatsappNumber(phone)}`} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${name}`}>
            <Icon name="message" size={16} />
          </a>
        </>
      )}
    </div>
  );
}

/** Both contacts, for a listing someone manages on the owner's behalf. */
export function Contacts({ property: p }: { property: Property }) {
  if (p.managerRole === 'LANDLORD' || !p.managerRole || !p.caretakerName) return null;
  const caretaker = p.managerRole === 'CARETAKER';

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>Property Contacts</h2>
      <p className={styles.muted}>Both contacts are shown for your trust and convenience</p>
      <Row
        role={caretaker ? 'On-site Caretaker' : 'Authorized Agent'}
        name={p.caretakerName}
        phone={p.caretakerPhone ?? ''}
        icon={caretaker ? 'user-check' : 'headset'}
        note={caretaker && p.caretakerLivesOnSite ? 'Lives on-site' : undefined}
      />
      <Row
        role="Property Owner"
        name={p.landlordName || p.owner?.name || 'Landlord'}
        phone={p.landlordPhone ?? ''}
        icon="home"
        endorsed={p.landlordEndorsed}
      />
    </section>
  );
}

/** Calls whoever handles viewings: the caretaker or agent when there is one. */
export function CallButton({ property, className }: { property: Property; className: string }) {
  const { phone } = getPrimaryContact(property);
  if (!phone) return null;
  return (
    <a className={className} href={`tel:${phone}`}>
      <Icon name="phone" size={16} /> Call
    </a>
  );
}

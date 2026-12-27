import { verificationChecklist } from '../../../utils/verificationChecklist';
import type { PropertyVerification } from '../../../types/verification';
import { Icon } from '../../../components/Icon/Icon';
import styles from './VerifiedChecklist.module.css';

export function VerifiedChecklist({ verification }: { verification: PropertyVerification | null }) {
  const { rows, done, earned } = verificationChecklist(verification);
  return (
    <section className={`${styles.card} ${earned ? styles.earned : ''}`}>
      <div className={styles.header}>
        <h3 className={styles.title}><Icon name="shield-check" size={20} /> Earn Your VERIFIED Badge</h3>
        <span className={styles.count}>{done} / 3 Done</span>
      </div>
      <progress className={styles.progress} value={done} max={3} aria-label="Verification steps done" />
      <ul className={styles.rows}>
        {rows.map(row => (
          <li key={row.title} className={row.complete ? styles.complete : ''}>
            {row.complete ? <Icon name="check-circle" size={18} /> : <span className={styles.circle} />}
            <div>
              <span className={styles.rowTitle}>{row.title}</span>
              <span className={styles.subtitle}>{row.subtitle}</span>
              <span className={styles.srOnly}>{row.complete ? 'Done' : 'Not done'}</span>
            </div>
          </li>
        ))}
      </ul>
      <p className={styles.footer}>
        {earned
          ? '🎉 All requirements met! This property will feature the official VERIFIED checkmark badge.'
          : 'A confirmed phone, a passed on-site check and approved photos earn top feed placement and the official VERIFIED badge.'}
      </p>
    </section>
  );
}

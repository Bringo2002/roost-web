import type { ReactNode } from 'react';
import styles from './Legal.module.css';

interface LegalDocumentProps {
  title: string;
  /** Shown as "Last updated: …" under the title. */
  updated: string;
  children: ReactNode;
}

/** Page frame shared by the privacy policy and the account-deletion page. */
export function LegalDocument({ title, updated, children }: LegalDocumentProps) {
  return (
    <article className={styles.document}>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.updated}>Last updated: {updated}</p>
      {children}
    </article>
  );
}

interface LegalSectionProps {
  title: string;
  children: ReactNode;
}

export function LegalSection({ title, children }: LegalSectionProps) {
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>{title}</h2>
      {children}
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { DOC_TYPES, documentTitle, type DocCheck, type DocType } from '../../../services/documents';
import type { DocumentUploads } from '../../../hooks/useDocumentUploads';
import { Icon, type IconName } from '../../../components/Icon/Icon';
import styles from './DocumentsSection.module.css';

function checkLabel(check: DocCheck | undefined): { text: string; icon: IconName; tone: string } {
  if (check?.riskLevel === 'verified') return { text: 'AI verified — looks authentic', icon: 'shield-check', tone: styles.verified };
  if (check?.riskLevel === 'flagged') {
    const flags = (check.flags ?? []).map(f => f.replace(/_/g, ' ').toLowerCase()).join(', ');
    return { text: flags ? `Flagged: ${flags}` : 'Flagged — admin review', icon: 'alert-circle', tone: styles.flagged };
  }
  return { text: 'Pending admin review', icon: 'clock', tone: styles.pending };
}

export function DocumentsSection({ documents, uploads }: { documents: string[]; uploads: DocumentUploads }) {
  const [type, setType] = useState<DocType>(DOC_TYPES[0]);
  const input = useRef<HTMLInputElement>(null);
  const busy = uploads.uploading || uploads.analyzing;

  // Sent here from the Verification Center: bring the upload into view. (A
  // browser won't open the file picker without a tap, as the app does.)
  const section = useRef<HTMLElement>(null);
  const wanted = Boolean((useLocation().state as { documents?: boolean } | null)?.documents);
  useEffect(() => {
    if (wanted) section.current?.scrollIntoView?.({ block: 'center' });
  }, [wanted]);

  return (
    <section className={styles.section} ref={section}>
      <h3 className={styles.title}>Upload Verification Documents</h3>
      <p className={styles.hint}>Attach document proof (PDF, JPG, PNG) to confirm landlord authorization.</p>

      <div className={styles.types} role="group" aria-label="Document type">
        {DOC_TYPES.map(option => (
          <button
            key={option.backend}
            type="button"
            className={`${styles.type} ${type === option ? styles.typeOn : ''}`}
            aria-pressed={type === option}
            onClick={() => setType(option)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <input
        ref={input}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg"
        hidden
        onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) uploads.attach(file, type);
        }}
      />
      <button type="button" className={styles.attach} disabled={busy} onClick={() => input.current?.click()}>
        <Icon name="file-check" size={18} /> {uploads.uploading ? 'Uploading Document...' : `Attach ${type.label}`}
      </button>
      {uploads.analyzing && <p className={styles.hint} role="status">AI analyzing document...</p>}

      {documents.map(ref => {
        const check = uploads.checks[ref];
        const result = checkLabel(check);
        const title = documentTitle(ref, uploads.labels[ref]);
        return (
          <div className={styles.item} key={ref}>
            <div className={styles.itemTop}>
              <Icon name="file-check" size={16} />
              <span className={styles.name}>{title}</span>
              <button type="button" className={styles.remove} onClick={() => uploads.remove(ref)} aria-label={`Remove ${title}`}>
                <Icon name="trash" size={16} />
              </button>
            </div>
            <span className={`${styles.check} ${result.tone}`}>
              <Icon name={result.icon} size={12} /> {result.text}
            </span>
            {check?.extractedName && <p className={styles.hint}>Name on doc: {check.extractedName}</p>}
          </div>
        );
      })}
    </section>
  );
}

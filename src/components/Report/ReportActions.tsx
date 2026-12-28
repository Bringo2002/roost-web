import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Icon } from '../Icon/Icon';
import { ReportDialog, type ReportKind } from './ReportDialog';
import styles from './Report.module.css';

/** The free-viewings banner or the report link, each opening its form. */
export function ReportActions({ variant, propertyId }: { variant: ReportKind; propertyId: number }) {
  const [open, setOpen] = useState(false);
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const close = useCallback(() => setOpen(false), []);
  // Reports are tied to an account.
  const start = () => (isAuthenticated ? setOpen(true) : navigate('/login'));

  return (
    <>
      {variant === 'viewingFee' ? (
        <div className={styles.banner}>
          <Icon name="shield-check" size={22} />
          <div>
            <strong>100% Free Viewings Guarantee</strong>
            <p className={styles.muted}>Roost prohibits charging for property viewings. Report any fees.</p>
          </div>
          <button type="button" onClick={start} aria-label="Report a viewing fee">Report</button>
        </div>
      ) : (
        <button type="button" className={styles.link} onClick={start}>Report an issue with this listing</button>
      )}
      {open && <ReportDialog kind={variant} propertyId={propertyId} onClose={close} />}
    </>
  );
}

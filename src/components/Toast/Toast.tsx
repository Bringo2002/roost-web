import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import styles from './Toast.module.css';

/**
 * A short message at the bottom of the screen. Also shows (once) a message
 * handed over by the page the person just came from, sent as
 * `navigate(path, { state: { toast: '...' } })`.
 */
export function useToast() {
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const notify = useCallback((message: string, durationMs = 4000) => {
    setToast(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), durationMs);
  }, []);

  const arrival = (location.state as { toast?: string } | null)?.toast;
  useEffect(() => {
    if (!arrival) return;
    notify(arrival);
    navigate(location.pathname + location.search, { replace: true, state: null });
  }, [arrival, location.pathname, location.search, navigate, notify]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return { toast, notify };
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return <div className={styles.toast} role="status">{message}</div>;
}

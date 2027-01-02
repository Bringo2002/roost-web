import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { getBlockedUsers, unblockUser, type BlockedUser } from '../../services/safety';
import styles from './Blocked.module.css';

/** The server sends UTC times without a zone. */
const blockedOn = (value: string) =>
  new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function BlockedUsersPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<BlockedUser[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<number[]>([]);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) navigate('/login');
  }, [isLoading, isAuthenticated, navigate]);

  const load = useCallback(async () => {
    setFailed(false);
    setUsers(null);
    try {
      setUsers(await getBlockedUsers());
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) load();
  }, [isAuthenticated, load]);

  const unblock = async (user: BlockedUser, name: string) => {
    setBusy(ids => [...ids, user.id]);
    setNotice('');
    try {
      await unblockUser(user.id);
      setUsers(list => list && list.filter(u => u.id !== user.id));
      setNotice(`${name} unblocked`);
    } catch {
      setNotice('Could not unblock this user. Please try again.');
    } finally {
      setBusy(ids => ids.filter(id => id !== user.id));
    }
  };

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Blocked users</h1>
      {notice && <p role="status">{notice}</p>}
      {failed ? (
        <div role="alert">
          <p>Could not load your blocked users. Please try again.</p>
          <button type="button" className={styles.button} onClick={load}>Try again</button>
        </div>
      ) : users === null ? (
        <p role="status">Loading…</p>
      ) : users.length === 0 ? (
        <div>
          <strong>You haven't blocked anyone.</strong>
          <p className={styles.muted}>
            People you block can't message you, and you won't see their messages. You can block someone from their host profile.
          </p>
        </div>
      ) : (
        <ul className={styles.list}>
          {users.map(user => {
            const name = user.name?.trim() || 'Roost user';
            return (
              <li key={user.id}>
                {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : <span className={styles.initial}>{name[0].toUpperCase()}</span>}
                <div>
                  <strong>{name}</strong>
                  <span className={styles.muted}>Blocked {blockedOn(user.blockedAt)}</span>
                </div>
                <button type="button" className={styles.button} disabled={busy.includes(user.id)} onClick={() => unblock(user, name)}>
                  Unblock
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

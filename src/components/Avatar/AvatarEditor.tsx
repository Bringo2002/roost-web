import { useRef, useState } from 'react';
import { api } from '../../services/api';
import { uploadImage } from '../../services/media';
import { resizeToJpeg } from '../../utils/resizeImage';
import styles from './AvatarEditor.module.css';

interface Props {
  avatarUrl?: string;
  name: string;
  initial: string;
  onSaved: () => Promise<void>;
}

export function AvatarEditor({ avatarUrl, name, initial, onSaved }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Uploaded but not yet on the profile: retrying shouldn't upload it again.
  const [unsaved, setUnsaved] = useState('');

  const save = async (url: string) => {
    await api.patch('/api/users/me', { avatarUrl: url });
    setUnsaved('');
    await onSaved();
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const choose = (file: File) =>
    run(async () => {
      const url = await uploadImage(await resizeToJpeg(file), `avatar_${Date.now()}.jpg`);
      setUnsaved(url);
      try {
        await save(url);
      } catch {
        throw new Error('Photo uploaded but could not be saved to your profile. Please try again.');
      }
    });

  return (
    <div className={styles.editor}>
      {avatarUrl ? (
        <a href={avatarUrl} target="_blank" rel="noopener noreferrer" aria-label="View profile photo">
          <img className={styles.photo} src={avatarUrl} alt={name} />
        </a>
      ) : (
        <span className={styles.photo}>{initial}</span>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) choose(file);
        }}
      />
      <button type="button" className={styles.action} disabled={busy} onClick={() => input.current?.click()}>
        {busy ? 'Saving…' : avatarUrl ? 'Change photo' : 'Add photo'}
      </button>
      {avatarUrl && (
        <button type="button" className={styles.action} disabled={busy} onClick={() => run(() => save(''))}>
          Remove photo
        </button>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {unsaved && !busy && (
        <button type="button" className={styles.action} onClick={() => run(() => save(unsaved))}>Retry</button>
      )}
    </div>
  );
}

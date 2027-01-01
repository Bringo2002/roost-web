import { useEffect, useRef, useState, type TouchEvent } from 'react';
import styles from './Gallery.module.css';

/** A sideways swipe of at least this many pixels changes slide. */
const SWIPE = 50;

function useSwipe(step: (by: number) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: TouchEvent) => {
      // Two fingers is a pinch-zoom, not a swipe.
      start.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    },
    onTouchEnd: (e: TouchEvent) => {
      if (!start.current) return;
      const dx = e.changedTouches[0].clientX - start.current.x;
      const dy = e.changedTouches[0].clientY - start.current.y;
      start.current = null;
      if (Math.abs(dx) >= SWIPE && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    },
  };
}

interface LightboxProps {
  photos: string[];
  title: string;
  start: number;
  onClose: (lastShown: number) => void;
}

/** Full-screen photos. The video stays in the gallery, with the browser's controls. */
function Lightbox({ photos, title, start, onClose }: LightboxProps) {
  const [index, setIndex] = useState(start);
  const step = (by: number) => setIndex(i => (i + by + photos.length) % photos.length);
  const swipe = useSwipe(step);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(index);
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // The page behind shouldn't scroll while the viewer is up.
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = before; };
  }, []);

  return (
    <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label={`Photos of ${title}`} {...swipe}>
      <button type="button" className={styles.close} onClick={() => onClose(index)} autoFocus aria-label="Close">×</button>
      <img src={photos[index]} alt={`${title}, photo ${index + 1} of ${photos.length}`} />
      {photos.length > 1 && (
        <>
          <button type="button" className={`${styles.nav} ${styles.prev}`} onClick={() => step(-1)} aria-label="Previous photo">‹</button>
          <button type="button" className={`${styles.nav} ${styles.next}`} onClick={() => step(1)} aria-label="Next photo">›</button>
          <span className={styles.counter}>{index + 1} / {photos.length}</span>
        </>
      )}
    </div>
  );
}

export function Gallery({ photos, videoUrl, title }: { photos: string[]; videoUrl?: string | null; title: string }) {
  const video = videoUrl?.trim() || null;
  // As in the app, the video sits right after the cover photo.
  const videoSlide = video ? (photos.length ? 1 : 0) : -1;
  const count = photos.length + (video ? 1 : 0);
  const [slide, setSlide] = useState(0);
  const [playNow, setPlayNow] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);

  const step = (by: number) => {
    setPlayNow(false);
    setSlide(i => (i + by + count) % count);
  };
  const swipe = useSwipe(step);

  if (count === 0) return null;

  const onVideo = slide === videoSlide;
  const photo = videoSlide >= 0 && slide > videoSlide ? slide - 1 : slide;
  const slideOf = (p: number) => (videoSlide >= 0 && p >= videoSlide ? p + 1 : p);

  return (
    // Swiping is left to the player on the video slide, where it seeks.
    <div className={styles.gallery} {...(onVideo || count < 2 ? {} : swipe)}>
      {onVideo ? (
        videoFailed ? (
          <p className={styles.failed}>
            This video can’t play here. <a href={video!} target="_blank" rel="noopener noreferrer">Open the video</a>
          </p>
        ) : (
          <video
            className={styles.media}
            src={video!}
            controls
            playsInline
            autoPlay={playNow}
            poster={photos[0]}
            onError={() => setVideoFailed(true)}
          />
        )
      ) : (
        <button type="button" className={styles.open} onClick={() => setViewing(photo)} aria-label="View photo full screen">
          <img className={styles.media} src={photos[photo]} alt={`${title} ${photo + 1}`} />
        </button>
      )}

      {video && !onVideo && (
        <button type="button" className={styles.tour} onClick={() => { setPlayNow(true); setSlide(videoSlide); }}>
          ▶ Video tour
        </button>
      )}
      {count > 1 && (
        <>
          <button type="button" className={`${styles.nav} ${styles.prev}`} onClick={() => step(-1)} aria-label="Previous">‹</button>
          <button type="button" className={`${styles.nav} ${styles.next}`} onClick={() => step(1)} aria-label="Next">›</button>
          <span className={styles.counter}>
            {slide + 1} / {count}
          </span>
        </>
      )}

      {viewing !== null && (
        <Lightbox
          photos={photos}
          title={title}
          start={viewing}
          onClose={last => { setViewing(null); setSlide(slideOf(last)); }}
        />
      )}
    </div>
  );
}

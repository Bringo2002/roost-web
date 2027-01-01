import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { addBaseTiles } from '../../utils/map';
import styles from './MapPreview.module.css';

interface MapPreviewProps {
  propertyId: number;
  lat: number;
  lng: number;
}

/** A still map of the listing; the full map and directions are one tap away. */
export default function MapPreview({ propertyId, lat, lng }: MapPreviewProps) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const map = L.map(container.current!, {
      zoomControl: false,
      dragging: false,
      touchZoom: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      keyboard: false,
    }).setView([lat, lng], 14);
    addBaseTiles(map);
    L.circleMarker([lat, lng], { radius: 9, color: '#fff', weight: 3, fillColor: '#000', fillOpacity: 1, interactive: false }).addTo(map);
    return () => { map.remove(); };
  }, [lat, lng]);

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <h2 className={styles.title}>Location & Surroundings</h2>
        <Link className={styles.link} to={`/property/${propertyId}/map`}>Fullscreen</Link>
      </div>
      <div className={styles.frame}>
        <div ref={container} className={styles.map} aria-hidden="true" />
        <Link className={styles.tap} to={`/property/${propertyId}/map`} aria-label="Map showing where this property is">
          <span className={styles.hint}>Tap to Explore Map</span>
        </Link>
        {/* The map's credit sits above the tap target so its link still works. */}
        <a className={styles.credit} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          © OpenStreetMap
        </a>
      </div>
      <a
        className={styles.navigate}
        href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Navigate
      </a>
    </section>
  );
}

import { MapPin, ExternalLink } from 'lucide-react';
import { buildGoogleMapsUrl } from '../utils/maps';

/**
 * Clickable Google Maps pin link for stations, vendors, and locations.
 * Prioritizes exact GPS coordinates (lat/lng), then legacy mapsUrl, then query text.
 * Stops click propagation so tapping inside a row/card opens Maps directly.
 */
export default function MapsLink({
  query,
  lat,
  lng,
  mapsUrl,
  label,
  title,
  compact = false,
  className = '',
}) {
  const href = buildGoogleMapsUrl(query, { lat, lng, mapsUrl });
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`maps-link ${compact ? 'compact' : ''} ${className}`.trim()}
      title={title || 'Google Maps'}
      aria-label={title || `Open ${label || query} in Google Maps`}
      onClick={(e) => e.stopPropagation()}
    >
      <MapPin size={compact ? 11.5 : 13} />
      {label ? <span>{label}</span> : null}
      {!compact && <ExternalLink size={11} style={{ opacity: 0.7 }} />}
    </a>
  );
}

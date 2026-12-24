import { MapPin, ExternalLink } from 'lucide-react';
import { buildGoogleMapsUrl } from '../utils/maps';

/**
 * Clickable Google Maps pin link for stations, vendors, and locations.
 * Calls stopPropagation so tapping inside a clickable card/row opens Maps
 * instead of triggering the parent edit modal.
 */
export default function MapsLink({
  query,
  mapsUrl,
  label,
  title,
  compact = false,
  className = '',
}) {
  const href = buildGoogleMapsUrl(query, mapsUrl);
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

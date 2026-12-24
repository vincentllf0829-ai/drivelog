/**
 * Build a Google Maps URL from either a custom pasted maps link
 * or a free-text place / vendor / gas station name.
 */
export function buildGoogleMapsUrl(query = '', customUrl = '') {
  const url = String(customUrl || '').trim();
  if (url && /^https?:\/\//i.test(url)) {
    return url;
  }
  const q = String(query || '').trim();
  if (!q) return '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

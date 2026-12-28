/**
 * Slugs for the few brands that currently have no match on open car-logo CDNs.
 * BrandLogo.jsx always tries official CDN logos first for all 130 brands, and
 * falls back to CustomBrandSvg.jsx only when every CDN source fails.
 */
export const CUSTOM_BRAND_SLUGS = new Set([
  'fuso',
  'kawasaki',
  'modenas',
  'naza',
  'neta',
  'piaggio',
  'sym',
  'yamaha',
]);

export function hasCustomBrandSvg(slug = '') {
  return CUSTOM_BRAND_SLUGS.has(String(slug || '').toLowerCase());
}

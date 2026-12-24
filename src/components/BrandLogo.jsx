import { useState, useEffect, useMemo } from 'react';
import { Car } from 'lucide-react';
import { findBrandByName, getBrandLogoSources } from '../data/carBrands';

/**
 * Displays a car brand's official logo via CDN with automatic multi-source fallback
 * and a crisp colored monogram badge when offline or for custom brand names.
 */
export default function BrandLogo({ brand, size = 36, className = '' }) {
  const entry = useMemo(
    () => (typeof brand === 'string' ? findBrandByName(brand) : brand),
    [brand]
  );

  const sources = useMemo(() => getBrandLogoSources(entry), [entry]);
  const [srcIdx, setSrcIdx] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const brandKey = entry?.slug || String(brand || '');
  useEffect(() => {
    setSrcIdx(0);
    setLoaded(false);
  }, [brandKey]);

  const activeUrl = srcIdx < sources.length ? sources[srcIdx] : null;
  const label = typeof brand === 'string' ? brand.trim() : entry?.name || '';
  const monogram =
    entry?.monogram ||
    (label ? label.replace(/[^A-Za-z0-9\u4e00-\u9fa5]/g, '').slice(0, 2).toUpperCase() : '');
  const bg = entry?.color || '#475569';

  return (
    <span
      className={`brand-logo-box ${className}`.trim()}
      style={{
        width: size,
        height: size,
        borderRadius: Math.max(8, Math.round(size * 0.26)),
        background: loaded ? '#ffffff' : label ? bg : 'var(--bg-subtle)',
        color: label ? '#ffffff' : 'var(--text-muted)',
      }}
      title={label}
    >
      {activeUrl && (
        <img
          src={activeUrl}
          alt={label}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setSrcIdx((i) => i + 1);
          }}
          style={{
            width: Math.round(size * 0.78),
            height: Math.round(size * 0.78),
            objectFit: 'contain',
            display: loaded ? 'block' : 'none',
          }}
        />
      )}
      {!loaded &&
        (monogram ? (
          <span
            style={{
              fontSize: Math.max(10, Math.round(size * (monogram.length > 2 ? 0.28 : 0.34))),
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1,
            }}
          >
            {monogram}
          </span>
        ) : (
          <Car size={Math.round(size * 0.5)} />
        ))}
    </span>
  );
}

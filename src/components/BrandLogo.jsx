import { useState, useEffect, useMemo } from 'react';
import { Car } from 'lucide-react';
import { findBrandByName, getBrandLogoSources } from '../data/carBrands';

/**
 * Displays a car brand's real official emblem/logo from open CDN datasets.
 * IMPORTANT: Uses opacity transition instead of display:none (and no lazy-loading)
 * so iOS Safari / Chrome ALWAYS fetch the logo image immediately.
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
  const showFallback = !loaded && (!activeUrl || srcIdx >= sources.length);

  return (
    <span
      className={`brand-logo-box ${className}`.trim()}
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: Math.max(8, Math.round(size * 0.26)),
        background: activeUrl && !showFallback ? '#ffffff' : label ? bg : 'var(--bg-subtle)',
        color: label ? '#ffffff' : 'var(--text-muted)',
      }}
      title={label}
    >
      {activeUrl && (
        <img
          src={activeUrl}
          alt={label}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setSrcIdx((i) => i + 1);
          }}
          style={{
            width: Math.round(size * 0.82),
            height: Math.round(size * 0.82),
            objectFit: 'contain',
            display: 'block',
            opacity: loaded ? 1 : 0,
            transition: 'opacity 0.16s ease',
          }}
        />
      )}
      {!loaded && (
        <span
          style={{
            position: 'absolute',
            inset: 0,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: label ? bg : 'var(--bg-subtle)',
            color: label ? '#ffffff' : 'var(--text-muted)',
          }}
        >
          {monogram ? (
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
          )}
        </span>
      )}
    </span>
  );
}

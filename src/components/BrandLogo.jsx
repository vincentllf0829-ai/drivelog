import { useState, useEffect, useMemo } from 'react';
import { Car } from 'lucide-react';
import { findBrandByName, getBrandLogoSources } from '../data/carBrands';
import CustomBrandSvg, { hasCustomBrandSvg } from './CustomBrandSvg';

// Cache successfully loaded logo URLs so tab switches and re-renders never flash
const loadedLogoCache = new Set();

/**
 * Displays a car brand's real official emblem/logo:
 * - Instant offline inline SVG emblems for brands often missing from CDNs (Fuso, GAC, Aion, etc.).
 * - Open CDN datasets with in-memory loadedLogoCache for all other global brands.
 * - Clean minimalist neutral car icon while loading (zero colored monogram letters).
 */
export default function BrandLogo({ brand, size = 36, className = '' }) {
  const entry = useMemo(
    () => (typeof brand === 'string' ? findBrandByName(brand) : brand),
    [brand]
  );

  const useInlineSvg = Boolean(entry?.slug && hasCustomBrandSvg(entry.slug));
  const sources = useMemo(
    () => (useInlineSvg ? [] : getBrandLogoSources(entry)),
    [entry, useInlineSvg]
  );
  const cachedIdx = useMemo(
    () => sources.findIndex((url) => loadedLogoCache.has(url)),
    [sources]
  );

  const [srcIdx, setSrcIdx] = useState(cachedIdx >= 0 ? cachedIdx : 0);
  const [loaded, setLoaded] = useState(cachedIdx >= 0);

  const brandKey = entry?.slug || String(brand || '');
  useEffect(() => {
    if (useInlineSvg) return;
    const idx = sources.findIndex((url) => loadedLogoCache.has(url));
    if (idx >= 0) {
      setSrcIdx(idx);
      setLoaded(true);
    } else {
      setSrcIdx(0);
      setLoaded(false);
    }
  }, [brandKey, sources, useInlineSvg]);

  const activeUrl = !useInlineSvg && srcIdx < sources.length ? sources[srcIdx] : null;
  const label = typeof brand === 'string' ? brand.trim() : entry?.name || '';

  return (
    <span
      className={`brand-logo-box ${className}`.trim()}
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: Math.max(7, Math.round(size * 0.26)),
        background: '#ffffff',
        border: '1px solid rgba(15, 23, 42, 0.08)',
        color: 'var(--text-muted)',
        flexShrink: 0,
      }}
      title={label}
    >
      {useInlineSvg ? (
        <CustomBrandSvg slug={entry.slug} size={Math.round(size * 0.86)} />
      ) : (
        <>
          {activeUrl && (
            <img
              src={activeUrl}
              alt={label}
              decoding="async"
              referrerPolicy="no-referrer"
              onLoad={() => {
                loadedLogoCache.add(activeUrl);
                setLoaded(true);
              }}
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
                transition: 'opacity 0.14s ease',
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
                color: 'var(--text-muted)',
              }}
            >
              <Car size={Math.max(12, Math.round(size * 0.52))} strokeWidth={2} />
            </span>
          )}
        </>
      )}
    </span>
  );
}

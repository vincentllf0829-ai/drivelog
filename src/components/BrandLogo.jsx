import { useState, useEffect, useMemo, useRef } from 'react';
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
 * - Supports `watermark` mode (frameless oversized translucent white silhouette for Hero Card background).
 */
export default function BrandLogo({ brand, size = 36, className = '', watermark = false }) {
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
  const imgRef = useRef(null);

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
  const isJpegUrl = Boolean(activeUrl && /\.jpe?g(\?|$)/i.test(activeUrl));

  // Catch already-complete cached images whose onLoad fired before effect attached
  useEffect(() => {
    if (useInlineSvg || !activeUrl || loaded) return;
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      loadedLogoCache.add(activeUrl);
      setLoaded(true);
    }
  }, [activeUrl, loaded, useInlineSvg]);

  if (watermark) {
    if (!useInlineSvg && !activeUrl) return null;
    return (
      <span
        className={`hero-brand-watermark ${className}`.trim()}
        aria-hidden="true"
        style={{ width: size, height: size }}
      >
        {useInlineSvg ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              height: '100%',
              opacity: 0.25,
              filter: 'brightness(0) invert(1)',
              transform: 'translateZ(0)',
            }}
          >
            <CustomBrandSvg slug={entry.slug} size={size} />
          </span>
        ) : (
          <img
            ref={imgRef}
            src={activeUrl}
            alt=""
            decoding="sync"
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
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
              opacity: loaded ? (isJpegUrl ? 0.22 : 0.26) : 0,
              filter: isJpegUrl ? 'grayscale(1) contrast(1.1)' : 'brightness(0) invert(1)',
              transform: 'translateZ(0)',
              transition: 'opacity 0.22s ease',
            }}
          />
        )}
      </span>
    );
  }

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
              ref={imgRef}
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

import { useState, useEffect, useMemo, useRef } from 'react';
import { Car } from 'lucide-react';
import { findBrandByName, getBrandLogoSources } from '../data/carBrands';
import { hasCustomBrandSvg } from '../data/customBrandSlugs';
import CustomBrandSvg from './CustomBrandSvg';

// Cache successfully loaded logo URLs so tab switches and re-renders never flash
const loadedLogoCache = new Set();

/**
 * Displays a car brand's real official emblem/logo:
 * - Instant offline inline SVG emblems for brands often missing from CDNs (Fuso, GAC, Aion, etc.).
 * - Open CDN datasets with in-memory loadedLogoCache for all other global brands.
 * - Clean minimalist neutral car icon while loading (zero colored monogram letters).
 * - Supports `heroIcon` (and legacy `watermark` alias) mode: frameless full-color official emblem
 *   with zero white box background and soft drop shadow for Hero Card.
 */
export default function BrandLogo({ brand, size = 36, className = '', heroIcon = false, watermark = false }) {
  const isHeroEmblem = Boolean(heroIcon || watermark);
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

  const brandKey = entry?.slug || String(brand || '');
  const [imgState, setImgState] = useState(() => ({
    key: brandKey,
    srcIdx: cachedIdx >= 0 ? cachedIdx : 0,
    loaded: cachedIdx >= 0,
  }));
  const imgRef = useRef(null);

  const isSameBrand = imgState.key === brandKey;
  const srcIdx = isSameBrand ? imgState.srcIdx : cachedIdx >= 0 ? cachedIdx : 0;
  const loaded = isSameBrand ? imgState.loaded : cachedIdx >= 0;

  const setSrcIdx = (updater) => {
    setImgState((prev) => {
      const baseIdx = prev.key === brandKey ? prev.srcIdx : cachedIdx >= 0 ? cachedIdx : 0;
      const baseLoaded = prev.key === brandKey ? prev.loaded : cachedIdx >= 0;
      const nextIdx = typeof updater === 'function' ? updater(baseIdx) : updater;
      return { key: brandKey, srcIdx: nextIdx, loaded: baseLoaded };
    });
  };
  const setLoaded = (nextLoaded) => {
    setImgState((prev) => {
      const baseIdx = prev.key === brandKey ? prev.srcIdx : cachedIdx >= 0 ? cachedIdx : 0;
      return { key: brandKey, srcIdx: baseIdx, loaded: nextLoaded };
    });
  };

  const activeUrl = !useInlineSvg && srcIdx < sources.length ? sources[srcIdx] : null;
  const label = typeof brand === 'string' ? brand.trim() : entry?.name || '';

  // Catch already-complete cached images whose onLoad fired before effect attached
  useEffect(() => {
    if (useInlineSvg || !activeUrl || loaded) return;
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      loadedLogoCache.add(activeUrl);
      const id = requestAnimationFrame(() => {
        setImgState((prev) =>
          prev.key === brandKey ? { ...prev, loaded: true } : { key: brandKey, srcIdx, loaded: true }
        );
      });
      return () => cancelAnimationFrame(id);
    }
  }, [activeUrl, brandKey, loaded, srcIdx, useInlineSvg]);

  if (isHeroEmblem) {
    if (!useInlineSvg && !activeUrl) return null;
    return (
      <span
        className={`hero-brand-emblem ${className}`.trim()}
        style={{ width: size, height: size }}
        title={label}
      >
        {useInlineSvg ? (
          <CustomBrandSvg slug={entry.slug} size={size} />
        ) : (
          <img
            ref={imgRef}
            src={activeUrl}
            alt={label}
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
              opacity: loaded ? 1 : 0,
              filter: 'drop-shadow(0 4px 12px rgba(0, 0, 0, 0.28))',
              transition: 'opacity 0.18s ease',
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

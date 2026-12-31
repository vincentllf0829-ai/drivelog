import { useState, useEffect, useMemo, useRef } from 'react';
import { Fuel } from 'lucide-react';
import { detectStationBrand } from '../data/fuelStations';

// Cache successfully loaded station logo URLs so tab switches and re-renders never flash
const loadedStationLogoCache = new Set();

function FallbackStationSvg({ brandId, size }) {
  if (brandId === 'petronas') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-label="Petronas">
        <path
          d="M18 3C11.5 11.2 8 16.5 8 21.8C8 27.6 12.5 32.5 18 32.5C23.5 32.5 28 27.6 28 21.8C28 16.5 24.5 11.2 18 3Z"
          fill="#00A19C"
        />
        <circle cx="18" cy="22.5" r="5.3" fill="#ffffff" />
        <path d="M18 11.5C15.5 14.9 14.2 17.5 14.2 19.4H21.8C21.8 17.5 20.5 14.9 18 11.5Z" fill="#ffffff" opacity="0.92" />
      </svg>
    );
  }
  if (brandId === 'shell') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-label="Shell">
        <path
          d="M18 4C10.1 4 4.5 10 4.5 17.4C4.5 22.7 7.8 27.3 12.2 29.2L13.5 32H22.5L23.8 29.2C28.2 27.3 31.5 22.7 31.5 17.4C31.5 10 25.9 4 18 4Z"
          fill="#DD1D21"
        />
        <path
          d="M18 7C11.9 7 7.5 11.6 7.5 17.3C7.5 21.4 10.1 25 13.7 26.6L14.8 29H21.2L22.3 26.6C25.9 25 28.5 21.4 28.5 17.3C28.5 11.6 24.1 7 18 7Z"
          fill="#FBCE07"
        />
        <path
          d="M18 8.5V28M14 9.5L16.5 28M22 9.5L19.5 28M10.2 12.8L15 27.5M25.8 12.8L21 27.5M8.3 17.4L13.8 26.6M27.7 17.4L22.2 26.6"
          stroke="#DD1D21"
          strokeWidth="1.65"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (brandId === 'petron') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-label="Petron">
        <path d="M6 10.5L18 3.5L30 10.5V25.5L18 32.5L6 25.5V10.5Z" fill="#003A8F" />
        <path d="M6 16.5L18 9.5L30 16.5V25.5L18 32.5L6 25.5V16.5Z" fill="#E31E24" />
        <text
          x="18"
          y="22.8"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="16"
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          P
        </text>
      </svg>
    );
  }
  if (brandId === 'caltex') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-label="Caltex">
        <circle cx="18" cy="18" r="14.5" fill="#E31937" />
        <polygon
          points="18,6 21.1,14.2 29.8,14.5 22.9,19.8 25.4,28.2 18,23.3 10.6,28.2 13.1,19.8 6.2,14.5 14.9,14.2"
          fill="#ffffff"
        />
        <polygon
          points="18,10.2 20,15.5 25.6,15.7 21.2,19.1 22.7,24.5 18,21.3 13.3,24.5 14.8,19.1 10.4,15.7 16,15.5"
          fill="#00A9B7"
        />
      </svg>
    );
  }
  if (brandId === 'bhpetrol') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-label="BHPetrol">
        <rect x="2" y="6" width="32" height="24" rx="6" fill="#003366" />
        <path d="M2 20C11 16 25 16 34 20V24C34 27.3 31.3 30 28 30H8C4.7 30 2 27.3 2 24V20Z" fill="#F36F21" />
        <text
          x="18"
          y="22.5"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="11.5"
          fontWeight="900"
          letterSpacing="-0.5"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          BHP
        </text>
      </svg>
    );
  }
  if (brandId === 'buraqoil') {
    return (
      <svg viewBox="0 0 40 40" width={size} height={size} aria-label="BuraqOil">
        <circle cx="22" cy="17" r="7.5" fill="#fde047" />
        <path d="M8 10c4 1 7 3.5 9.5 7-4-1.2-7-1-9.5 0 2-1.8 2-4.2 0-7z" fill="#dc2626" />
        <path d="M7 14c4 .2 8 1.8 11 4.5-4.3-.4-7.6.2-10 1.6 1.5-2.1 1.2-4.1-1-6.1z" fill="#ea580c" />
        <path d="M16 18c2-3.5 6-5.2 9.5-3.2 1.2.7 2.5 1.1 3.3 2.3-1.4.4-2.5.4-3.7 1.3-.6 2.3-2 4.3-4.6 5.2l-1.5-2.8-3 2.2-1.4-2.3c-1.8.8-3.8 1.1-5.8 1.1 2.2-2.2 4.6-3.4 7.2-3.8z" fill="#dc2626" />
        <text x="20" y="34" textAnchor="middle" fill="#c81e1e" fontSize="7.1" fontWeight="900" fontStyle="italic" fontFamily="system-ui, -apple-system, sans-serif">
          BURAQOIL
        </text>
      </svg>
    );
  }
  if (brandId === 'five') {
    const gradId = `five-station-grad-${size}`;
    return (
      <svg viewBox="0 0 40 40" width={size} height={size} aria-label="FIVE">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="50%" stopColor="#9333ea" />
            <stop offset="100%" stopColor="#e11d48" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="16" r="11" fill="none" stroke={`url(#${gradId})`} strokeWidth="2.7" />
        <text x="20" y="21.5" textAnchor="middle" fill="#1d4ed8" fontSize="14" fontWeight="900" fontFamily="system-ui, -apple-system, sans-serif">
          5
        </text>
        <text x="20" y="35.5" textAnchor="middle" fill={`url(#${gradId})`} fontSize="9.5" fontWeight="900" letterSpacing="1.2" fontFamily="system-ui, -apple-system, sans-serif">
          FIVE
        </text>
      </svg>
    );
  }
  if (brandId === 'petros') {
    return (
      <svg viewBox="0 0 44 40" width={size} height={size} aria-label="PETROS">
        <text x="3" y="24" fill="#d92b2b" fontSize="9.6" fontWeight="900" letterSpacing="-0.2" fontFamily="system-ui, -apple-system, sans-serif">
          PETR
        </text>
        <path d="M31.2 13.8c-1.8 2.9-3.1 4.8-3.1 6.7 0 2 1.4 3.5 3.1 3.5s3.1-1.5 3.1-3.5c0-1.9-1.3-3.8-3.1-6.7z" fill="#111827" />
        <path d="M31.2 16.5c-.9 1.6-1.5 2.7-1.5 3.8 0 1 .7 1.8 1.5 1.8s1.5-.8 1.5-1.8c0-1.1-.6-2.2-1.5-3.8z" fill="#facc15" />
        <text x="35.4" y="24" fill="#d92b2b" fontSize="9.6" fontWeight="900" fontFamily="system-ui, -apple-system, sans-serif">
          S
        </text>
      </svg>
    );
  }
  if (brandId === 'xcel') {
    return (
      <svg viewBox="0 0 44 40" width={size} height={size} aria-label="Xcel">
        <text x="22" y="25" textAnchor="middle" fill="#1c6e45" fontSize="17" fontWeight="900" letterSpacing="-0.6" fontFamily="system-ui, -apple-system, sans-serif">
          Xcel
        </text>
      </svg>
    );
  }
  if (brandId === 'smart') {
    return (
      <svg viewBox="0 0 40 40" width={size} height={size} aria-label="smart">
        <circle cx="20" cy="14.5" r="9.5" fill="#1e40af" stroke="#dc2626" strokeWidth="2.4" />
        <path d="M12.5 18.5c4.5-3.5 10.5-1 15-5" fill="none" stroke="#ef4444" strokeWidth="2.2" strokeLinecap="round" />
        <text x="20" y="18.8" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900" fontStyle="italic" fontFamily="system-ui, -apple-system, sans-serif">
          S
        </text>
        <text x="20" y="34" textAnchor="middle" fill="#1d4ed8" fontSize="9" fontWeight="800" letterSpacing="0.9" fontFamily="system-ui, -apple-system, sans-serif">
          smart
        </text>
      </svg>
    );
  }
  return null;
}

/**
 * Displays a Malaysian fuel station's official high-res brand logo
 * with in-memory loadedStationLogoCache and instant inline SVG fallback
 * when offline or if a CDN URL fails.
 */
export default function StationLogo({ name = '', size = 32, className = '' }) {
  const brand = useMemo(() => detectStationBrand(name), [name]);
  const sources = useMemo(() => brand?.logoUrls || [], [brand]);
  const cachedIdx = useMemo(
    () => sources.findIndex((url) => loadedStationLogoCache.has(url)),
    [sources]
  );

  const brandId = brand?.id || '';
  const [imgState, setImgState] = useState(() => ({
    key: brandId,
    srcIdx: cachedIdx >= 0 ? cachedIdx : 0,
    loaded: cachedIdx >= 0,
  }));
  const imgRef = useRef(null);

  const isSameBrand = imgState.key === brandId;
  const srcIdx = isSameBrand ? imgState.srcIdx : cachedIdx >= 0 ? cachedIdx : 0;
  const loaded = isSameBrand ? imgState.loaded : cachedIdx >= 0;

  const setSrcIdx = (updater) => {
    setImgState((prev) => {
      const baseIdx = prev.key === brandId ? prev.srcIdx : cachedIdx >= 0 ? cachedIdx : 0;
      const baseLoaded = prev.key === brandId ? prev.loaded : cachedIdx >= 0;
      const nextIdx = typeof updater === 'function' ? updater(baseIdx) : updater;
      return { key: brandId, srcIdx: nextIdx, loaded: baseLoaded };
    });
  };
  const setLoaded = (nextLoaded) => {
    setImgState((prev) => {
      const baseIdx = prev.key === brandId ? prev.srcIdx : cachedIdx >= 0 ? cachedIdx : 0;
      return { key: brandId, srcIdx: baseIdx, loaded: nextLoaded };
    });
  };

  const activeUrl = srcIdx < sources.length ? sources[srcIdx] : null;

  // Catch already-complete cached images whose onLoad fired before effect attached
  useEffect(() => {
    if (!activeUrl || loaded) return;
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      loadedStationLogoCache.add(activeUrl);
      const id = requestAnimationFrame(() => {
        setImgState((prev) =>
          prev.key === brandId ? { ...prev, loaded: true } : { key: brandId, srcIdx, loaded: true }
        );
      });
      return () => cancelAnimationFrame(id);
    }
  }, [activeUrl, brandId, loaded, srcIdx]);

  const radius = Math.max(6, Math.round(size * 0.28));
  const inner = Math.round(size * 0.84);

  if (!brand) {
    return (
      <span
        className={`station-logo-box ${className}`.trim()}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          background: 'var(--fuel-soft)',
          color: 'var(--fuel)',
        }}
        title={name || 'Gas Station'}
      >
        <Fuel size={Math.max(12, Math.round(size * 0.54))} />
      </span>
    );
  }

  return (
    <span
      className={`station-logo-box ${className}`.trim()}
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: radius,
        background: '#ffffff',
        border: '1px solid rgba(15, 23, 42, 0.09)',
        overflow: 'hidden',
      }}
      title={name || brand.name}
    >
      {activeUrl && (
        <img
          ref={imgRef}
          src={activeUrl}
          alt={brand.name}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => {
            loadedStationLogoCache.add(activeUrl);
            setLoaded(true);
          }}
          onError={() => {
            setLoaded(false);
            setSrcIdx((i) => i + 1);
          }}
          style={{
            width: inner,
            height: inner,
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
          }}
        >
          <FallbackStationSvg brandId={brand.id} size={Math.round(size * 0.78)} />
        </span>
      )}
    </span>
  );
}

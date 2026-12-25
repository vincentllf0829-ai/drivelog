import { useState, useEffect, useMemo, useRef } from 'react';
import { Fuel } from 'lucide-react';
import { detectStationBrand } from '../data/fuelStations';

// Cache successfully loaded station logo URLs so tab switches and re-renders never flash
const loadedStationLogoCache = new Set();

function renderFallbackSvgMarkup(brandId, inner) {
  if (brandId === 'petronas') {
    return `<svg viewBox="0 0 36 36" width="${inner}" height="${inner}"><path d="M18 3C11.5 11.2 8 16.5 8 21.8C8 27.6 12.5 32.5 18 32.5C23.5 32.5 28 27.6 28 21.8C28 16.5 24.5 11.2 18 3Z" fill="#00A19C"/><circle cx="18" cy="22.5" r="5.3" fill="#ffffff"/><path d="M18 11.5C15.5 14.9 14.2 17.5 14.2 19.4H21.8C21.8 17.5 20.5 14.9 18 11.5Z" fill="#ffffff" opacity="0.92"/></svg>`;
  }
  if (brandId === 'shell') {
    return `<svg viewBox="0 0 36 36" width="${inner}" height="${inner}"><path d="M18 4C10.1 4 4.5 10 4.5 17.4C4.5 22.7 7.8 27.3 12.2 29.2L13.5 32H22.5L23.8 29.2C28.2 27.3 31.5 22.7 31.5 17.4C31.5 10 25.9 4 18 4Z" fill="#DD1D21"/><path d="M18 7C11.9 7 7.5 11.6 7.5 17.3C7.5 21.4 10.1 25 13.7 26.6L14.8 29H21.2L22.3 26.6C25.9 25 28.5 21.4 28.5 17.3C28.5 11.6 24.1 7 18 7Z" fill="#FBCE07"/><path d="M18 8.5V28M14 9.5L16.5 28M22 9.5L19.5 28M10.2 12.8L15 27.5M25.8 12.8L21 27.5M8.3 17.4L13.8 26.6M27.7 17.4L22.2 26.6" stroke="#DD1D21" stroke-width="1.65" stroke-linecap="round"/></svg>`;
  }
  if (brandId === 'petron') {
    return `<svg viewBox="0 0 36 36" width="${inner}" height="${inner}"><path d="M6 10.5L18 3.5L30 10.5V25.5L18 32.5L6 25.5V10.5Z" fill="#003A8F"/><path d="M6 16.5L18 9.5L30 16.5V25.5L18 32.5L6 25.5V16.5Z" fill="#E31E24"/><text x="18" y="22.8" text-anchor="middle" fill="#ffffff" font-size="16" font-weight="900" font-family="system-ui,sans-serif">P</text></svg>`;
  }
  if (brandId === 'caltex') {
    return `<svg viewBox="0 0 36 36" width="${inner}" height="${inner}"><circle cx="18" cy="18" r="14.5" fill="#E31937"/><polygon points="18,6 21.1,14.2 29.8,14.5 22.9,19.8 25.4,28.2 18,23.3 10.6,28.2 13.1,19.8 6.2,14.5 14.9,14.2" fill="#ffffff"/><polygon points="18,10.2 20,15.5 25.6,15.7 21.2,19.1 22.7,24.5 18,21.3 13.3,24.5 14.8,19.1 10.4,15.7 16,15.5" fill="#00A9B7"/></svg>`;
  }
  if (brandId === 'bhpetrol') {
    return `<svg viewBox="0 0 36 36" width="${inner}" height="${inner}"><rect x="2" y="6" width="32" height="24" rx="6" fill="#003366"/><path d="M2 20C11 16 25 16 34 20V24C34 27.3 31.3 30 28 30H8C4.7 30 2 27.3 2 24V20Z" fill="#F36F21"/><text x="18" y="22.5" text-anchor="middle" fill="#ffffff" font-size="11.5" font-weight="900" font-family="system-ui,sans-serif">BHP</text></svg>`;
  }
  if (brandId === 'five') {
    return `<svg viewBox="0 0 36 36" width="${inner}" height="${inner}"><rect x="3" y="3" width="30" height="30" rx="8" fill="#D71920"/><text x="18" y="25" text-anchor="middle" fill="#ffffff" font-size="20" font-weight="900" font-family="system-ui,sans-serif">5</text></svg>`;
  }
  if (brandId === 'esso') {
    return `<svg viewBox="0 0 36 36" width="${inner}" height="${inner}"><ellipse cx="18" cy="18" rx="15" ry="11" fill="#ffffff" stroke="#0055A4" stroke-width="2.8"/><text x="18" y="21.5" text-anchor="middle" fill="#D71920" font-size="10.5" font-weight="900" font-family="system-ui,sans-serif">Esso</text></svg>`;
  }
  if (brandId === 'mobil') {
    return `<svg viewBox="0 0 36 36" width="${inner}" height="${inner}"><ellipse cx="18" cy="18" rx="15" ry="11" fill="#ffffff" stroke="#0055A4" stroke-width="2.8"/><text x="18" y="21.5" text-anchor="middle" fill="#D71920" font-size="9.5" font-weight="900" font-family="system-ui,sans-serif">Mobil</text></svg>`;
  }
  if (brandId === 'total') {
    return `<svg viewBox="0 0 36 36" width="${inner}" height="${inner}"><circle cx="18" cy="18" r="14" fill="#F8FAFC"/><path d="M9 12C15 6 26 9 27 18C27.5 23 22 28 16 27C19 25 22 21 21 17C20 13 14 12 9 12Z" fill="#ED1C24"/><path d="M10 21C11 26 16 29 22 27C17 26 13 22 14 17C14.5 14 18 12 22 12C15 11 9.2 15.5 10 21Z" fill="#0070C0"/></svg>`;
  }
  return '';
}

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
  if (brandId === 'five') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-label="Five">
        <rect x="3" y="3" width="30" height="30" rx="8" fill="#D71920" />
        <text
          x="18"
          y="25"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="20"
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          5
        </text>
      </svg>
    );
  }
  if (brandId === 'esso') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-label="Esso">
        <ellipse cx="18" cy="18" rx="15" ry="11" fill="#ffffff" stroke="#0055A4" strokeWidth="2.8" />
        <text
          x="18"
          y="21.5"
          textAnchor="middle"
          fill="#D71920"
          fontSize="10.5"
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          Esso
        </text>
      </svg>
    );
  }
  if (brandId === 'mobil') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-label="Mobil">
        <ellipse cx="18" cy="18" rx="15" ry="11" fill="#ffffff" stroke="#0055A4" strokeWidth="2.8" />
        <text
          x="18"
          y="21.5"
          textAnchor="middle"
          fill="#D71920"
          fontSize="9.5"
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          Mobil
        </text>
      </svg>
    );
  }
  if (brandId === 'total') {
    return (
      <svg viewBox="0 0 36 36" width={size} height={size} aria-label="TotalEnergies">
        <circle cx="18" cy="18" r="14" fill="#F8FAFC" />
        <path d="M9 12C15 6 26 9 27 18C27.5 23 22 28 16 27C19 25 22 21 21 17C20 13 14 12 9 12Z" fill="#ED1C24" />
        <path d="M10 21C11 26 16 29 22 27C17 26 13 22 14 17C14.5 14 18 12 22 12C15 11 9.2 15.5 10 21Z" fill="#0070C0" />
      </svg>
    );
  }
  return null;
}

/**
 * Returns HTML string for Leaflet divIcon markers on the map.
 * Uses the official brand HD image with offline inline SVG fallback.
 */
export function getStationLogoSvgHtml(name = '', size = 28) {
  const brand = detectStationBrand(name);
  const inner = Math.round(size * 0.8);
  const radius = Math.max(7, Math.round(size * 0.28));

  const wrap = (content, bg = '#ffffff', border = '1.5px solid rgba(15,23,42,0.16)') =>
    `<div style="width:${size}px;height:${size}px;border-radius:${radius}px;background:${bg};border:${border};box-shadow:0 3px 8px rgba(15,23,42,0.22);display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;">${content}</div>`;

  if (!brand) {
    return wrap(
      `<svg viewBox="0 0 24 24" width="${Math.round(size * 0.56)}" height="${Math.round(size * 0.56)}" fill="none" stroke="#D97706" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 22h12"/><path d="M4 9h10"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 2 2a2 2 0 0 0 2-2V9.83a2 2 0 0 0-.59-1.42L18 5"/></svg>`,
      '#FFF7ED',
      '1.5px solid #FDBA74'
    );
  }

  const fallbackSvg = renderFallbackSvgMarkup(brand.id, inner);
  const primaryUrl = brand.logoUrls?.[0];
  if (!primaryUrl) return wrap(fallbackSvg);

  return wrap(
    `<img src="${primaryUrl}" alt="${brand.name}" referrerpolicy="no-referrer" style="width:${inner}px;height:${inner}px;object-fit:contain;display:block;" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';" /><span style="display:none;align-items:center;justify-content:center;width:${inner}px;height:${inner}px;">${fallbackSvg}</span>`
  );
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

  const [srcIdx, setSrcIdx] = useState(cachedIdx >= 0 ? cachedIdx : 0);
  const [loaded, setLoaded] = useState(cachedIdx >= 0);
  const imgRef = useRef(null);

  const brandId = brand?.id || '';
  useEffect(() => {
    const idx = sources.findIndex((url) => loadedStationLogoCache.has(url));
    if (idx >= 0) {
      setSrcIdx(idx);
      setLoaded(true);
    } else {
      setSrcIdx(0);
      setLoaded(false);
    }
  }, [brandId, sources]);

  const activeUrl = srcIdx < sources.length ? sources[srcIdx] : null;

  // Catch already-complete cached images whose onLoad fired before effect attached
  useEffect(() => {
    if (!activeUrl || loaded) return;
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      loadedStationLogoCache.add(activeUrl);
      setLoaded(true);
    }
  }, [activeUrl, loaded]);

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

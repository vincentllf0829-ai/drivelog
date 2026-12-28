/**
 * Offline vector fallback emblems used ONLY when a brand has no reachable
 * official logo on open CDNs (fuso, kawasaki, modenas, naza, neta, piaggio,
 * sym, yamaha). All other 122 brands load real official HD logos from CDNs.
 */
export default function CustomBrandSvg({ slug = '', size = 30 }) {
  const s = String(slug || '').toLowerCase();

  switch (s) {
    case 'fuso':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Fuso">
          <polygon points="24,5 29,14 24,23 19,14" fill="#D6001C" />
          <polygon points="14,23 24,23 19,32 9,32" fill="#D6001C" />
          <polygon points="34,23 24,23 29,32 39,32" fill="#D6001C" />
          <text x="24" y="43" textAnchor="middle" fill="#1F2937" fontSize="9.5" fontWeight="900" letterSpacing="0.8" fontFamily="system-ui,sans-serif">FUSO</text>
        </svg>
      );

    case 'neta':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Neta">
          <circle cx="24" cy="24" r="19" fill="#0D9488" />
          <path d="M11 26C16 17 32 17 37 26L24 33L11 26Z" fill="#FFFFFF" />
          <circle cx="24" cy="22" r="2.6" fill="#0D9488" />
        </svg>
      );

    case 'modenas':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Modenas">
          <circle cx="24" cy="24" r="19" fill="#1D4ED8" />
          <path d="M12 31V18L24 27L36 18V31" fill="none" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'naza':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Naza">
          <rect x="4" y="13" width="40" height="22" rx="5" fill="#0369A1" />
          <text x="24" y="28.5" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900" letterSpacing="1" fontFamily="system-ui,sans-serif">NAZA</text>
        </svg>
      );

    case 'sym':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="SYM">
          <ellipse cx="24" cy="24" rx="20" ry="13.5" fill="#DC2626" />
          <text x="24" y="28.5" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900" letterSpacing="0.8" fontFamily="system-ui,sans-serif">SYM</text>
        </svg>
      );

    case 'piaggio':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Piaggio">
          <polygon points="24,6 39,15 39,33 24,42 9,33 9,15" fill="#0284C7" stroke="#F8FAFC" strokeWidth="2" />
          <path d="M18 33V16H27C30 16 32 18 32 21C32 24 30 26 27 26H18" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'yamaha':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Yamaha">
          <circle cx="24" cy="24" r="19" fill="#DC2626" stroke="#F8FAFC" strokeWidth="2" />
          <line x1="24" y1="9" x2="24" y2="39" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="11" y1="31.5" x2="37" y2="16.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="11" y1="16.5" x2="37" y2="31.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="24" r="3" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );

    case 'kawasaki':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Kawasaki">
          <circle cx="24" cy="24" r="19" fill="#111827" stroke="#22C55E" strokeWidth="2.6" />
          <path d="M12 32L24 12L36 32M19 32L24 23L29 32" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    default:
      return null;
  }
}

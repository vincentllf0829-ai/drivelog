/**
 * Offline inline SVG emblems for car/truck/motorcycle brands that are often missing
 * or flaky in open car-logo CDN datasets (e.g. Fuso, GAC, Aion, Hino, Jaecoo, Omoda,
 * Zeekr, Leapmotor, Neta, Denza, Foton, Maxus, Jetour, UD Trucks, Modenas, SYM, etc.).
 */
export function hasCustomBrandSvg(slug = '') {
  return CUSTOM_BRAND_SLUGS.has(String(slug || '').toLowerCase());
}

const CUSTOM_BRAND_SLUGS = new Set([
  'fuso',
  'gac',
  'aion',
  'hino',
  'foton',
  'maxus',
  'jetour',
  'jaecoo',
  'omoda',
  'leapmotor',
  'neta',
  'zeekr',
  'denza',
  'hongqi',
  'gwm',
  'great-wall',
  'haval',
  'ora',
  'tank',
  'kgm',
  'ud-trucks',
  'isuzu',
  'scania',
  'man',
  'iveco',
  'xpeng',
  'li-auto',
  'nio',
  'wuling',
  'changan',
  'chery',
  'vinfast',
  'lynk-and-co',
  'modenas',
  'naza',
  'sym',
  'sinotruk',
  'jac',
  'jmc',
  'baic',
  'dongfeng',
  'piaggio',
  'range-rover',
  'yamaha',
  'kawasaki',
]);

export default function CustomBrandSvg({ slug = '', size = 30 }) {
  const s = String(slug || '').toLowerCase();

  switch (s) {
    case 'fuso':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Fuso">
          {/* Mitsubishi-Fuso crisp red triple diamond + FUSO bar */}
          <polygon points="24,5 29,14 24,23 19,14" fill="#D6001C" />
          <polygon points="14,23 24,23 19,32 9,32" fill="#D6001C" />
          <polygon points="34,23 24,23 29,32 39,32" fill="#D6001C" />
          <text x="24" y="43" textAnchor="middle" fill="#1F2937" fontSize="9.5" fontWeight="900" letterSpacing="0.8" fontFamily="system-ui,sans-serif">FUSO</text>
        </svg>
      );

    case 'gac':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="GAC">
          {/* GAC stylized chrome/blue oval G emblem */}
          <ellipse cx="24" cy="24" rx="20" ry="13.5" fill="#1E3A8A" stroke="#93C5FD" strokeWidth="2.2" />
          <path d="M18 15C12.5 16.8 9.5 20.5 9.5 24C9.5 29.2 15.8 33 24 33C31 33 36.8 29.8 38.2 25.2H26.5V21.5H39.5" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 11V19" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'aion':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Aion">
          {/* GAC Aion sharp silver/blue A arrow emblem */}
          <circle cx="24" cy="24" r="20" fill="#0F172A" />
          <path d="M24 8L37 36H31.5L24 19L16.5 36H11L24 8Z" fill="#38BDF8" />
          <path d="M19 29H29" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'hino':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Hino">
          <ellipse cx="24" cy="24" rx="21" ry="14" fill="#DC2626" />
          <path d="M11 29C15 17 20 13 24 13C28 13 33 17 37 29C32 23 28 21 24 21C20 21 16 23 11 29Z" fill="#FFFFFF" />
          <circle cx="24" cy="27" r="3" fill="#FFFFFF" />
        </svg>
      );

    case 'isuzu':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Isuzu">
          <rect x="3" y="13" width="42" height="22" rx="5" fill="#DC2626" />
          <text x="24" y="28" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="900" letterSpacing="0.8" fontFamily="system-ui,sans-serif">ISUZU</text>
        </svg>
      );

    case 'ud-trucks':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="UD Trucks">
          <circle cx="24" cy="24" r="19" fill="#FFFFFF" stroke="#DC2626" strokeWidth="3.5" />
          <text x="24" y="29" textAnchor="middle" fill="#1F2937" fontSize="16" fontWeight="900" letterSpacing="-0.5" fontFamily="system-ui,sans-serif">UD</text>
        </svg>
      );

    case 'foton':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Foton">
          <polygon points="24,6 41,19 34,40 14,40 7,19" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="2" />
          <polygon points="24,11 35,20 30,35 18,35 13,20" fill="#FFFFFF" opacity="0.92" />
          <polygon points="24,16 30,22 24,33 18,22" fill="#1D4ED8" />
        </svg>
      );

    case 'maxus':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Maxus">
          <polygon points="24,5 39,14 39,34 24,43 9,34 9,14" fill="#0369A1" />
          <path d="M16 31V18L24 25L32 18V31" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'scania':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Scania">
          <circle cx="24" cy="24" r="19" fill="#1E3A8A" stroke="#DC2626" strokeWidth="2.5" />
          <circle cx="24" cy="24" r="13" fill="none" stroke="#FBBF24" strokeWidth="1.8" />
          <text x="24" y="28" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="900" letterSpacing="0.5" fontFamily="system-ui,sans-serif">SCANIA</text>
        </svg>
      );

    case 'man':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="MAN">
          <rect x="4" y="10" width="40" height="28" rx="6" fill="#1F2937" />
          <path d="M10 15H38" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
          <text x="24" y="31" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="900" letterSpacing="1" fontFamily="system-ui,sans-serif">MAN</text>
        </svg>
      );

    case 'iveco':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Iveco">
          <rect x="3" y="13" width="42" height="22" rx="5" fill="#0051A2" />
          <text x="24" y="28.5" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="900" letterSpacing="0.6" fontFamily="system-ui,sans-serif">IVECO</text>
        </svg>
      );

    case 'sinotruk':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Sinotruk">
          <polygon points="24,6 41,24 24,42 7,24" fill="#B91C1C" />
          <polygon points="24,13 34,24 24,35 14,24" fill="#FFFFFF" />
          <polygon points="24,18 29,24 24,30 19,24" fill="#B91C1C" />
        </svg>
      );

    case 'jaecoo':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Jaecoo">
          <rect x="3" y="13" width="42" height="22" rx="5" fill="#111827" />
          <text x="24" y="27.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.8" fontWeight="800" letterSpacing="1.2" fontFamily="system-ui,sans-serif">JAECOO</text>
        </svg>
      );

    case 'omoda':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Omoda">
          <rect x="3" y="13" width="42" height="22" rx="5" fill="#0F172A" />
          <text x="24" y="27.5" textAnchor="middle" fill="#FFFFFF" fontSize="9.2" fontWeight="800" letterSpacing="1.1" fontFamily="system-ui,sans-serif">OMODA</text>
        </svg>
      );

    case 'chery':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Chery">
          <ellipse cx="24" cy="24" rx="20" ry="13.5" fill="#B91C1C" />
          <path d="M13 31L24 12L35 31M18 25H30" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'jetour':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Jetour">
          <rect x="3" y="13" width="42" height="22" rx="5" fill="#1E40AF" />
          <text x="24" y="27.5" textAnchor="middle" fill="#FFFFFF" fontSize="9.2" fontWeight="900" letterSpacing="1" fontFamily="system-ui,sans-serif">JETOUR</text>
        </svg>
      );

    case 'zeekr':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Zeekr">
          <rect x="8" y="6" width="32" height="36" rx="4" fill="#111827" />
          <path d="M24 6V20L17 24L24 28V42" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M8 24H17M31 24H40" stroke="#FFFFFF" strokeWidth="2.8" />
        </svg>
      );

    case 'leapmotor':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Leapmotor">
          <rect x="5" y="10" width="38" height="28" rx="8" fill="#047857" />
          <path d="M14 29V18H21V24H34M27 18V29" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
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

    case 'denza':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Denza">
          <circle cx="24" cy="24" r="19" fill="#1E3A8A" />
          <path d="M24 9C16 14 14 22 14 28C18 33 24 38 24 38C24 38 30 33 34 28C34 22 32 14 24 9Z" fill="none" stroke="#FFFFFF" strokeWidth="2.6" />
          <circle cx="24" cy="22" r="3" fill="#FFFFFF" />
        </svg>
      );

    case 'hongqi':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Hongqi">
          <path d="M24 6C15 11 10 21 12 34L24 42L36 34C38 21 33 11 24 6Z" fill="#B91C1C" stroke="#FBBF24" strokeWidth="2" />
          <path d="M24 10V38" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'gwm':
    case 'great-wall':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="GWM">
          <ellipse cx="24" cy="24" rx="20" ry="14" fill="#1F2937" />
          <text x="24" y="28.5" textAnchor="middle" fill="#FFFFFF" fontSize="12.5" fontWeight="900" letterSpacing="0.5" fontFamily="system-ui,sans-serif">GWM</text>
        </svg>
      );

    case 'haval':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Haval">
          <rect x="3" y="13" width="42" height="22" rx="5" fill="#B91C1C" />
          <text x="24" y="28" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="900" letterSpacing="1" fontFamily="system-ui,sans-serif">HAVAL</text>
        </svg>
      );

    case 'ora':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Ora">
          <circle cx="24" cy="24" r="19" fill="#FFFFFF" stroke="#DB2777" strokeWidth="3" />
          <path d="M24 11V37M18 17C14 21 14 27 18 31M30 17C34 21 34 27 30 31" fill="none" stroke="#DB2777" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'tank':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Tank">
          <path d="M12 10H36L40 24L24 40L8 24L12 10Z" fill="#374151" />
          <text x="24" y="26" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="900" letterSpacing="0.8" fontFamily="system-ui,sans-serif">TANK</text>
        </svg>
      );

    case 'kgm':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="KGM">
          <circle cx="24" cy="24" r="19" fill="#1E3A8A" />
          <text x="24" y="28.5" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900" letterSpacing="0.4" fontFamily="system-ui,sans-serif">KGM</text>
        </svg>
      );

    case 'xpeng':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="XPeng">
          <circle cx="24" cy="24" r="19" fill="#0F172A" />
          <path d="M11 16L22 24L11 32M37 16L26 24L37 32" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'li-auto':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Li Auto">
          <rect x="6" y="8" width="36" height="32" rx="9" fill="#0F172A" />
          <text x="24" y="30" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="900" fontFamily="system-ui,sans-serif">Li</text>
        </svg>
      );

    case 'nio':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="NIO">
          <circle cx="24" cy="24" r="19" fill="#0284C7" />
          <path d="M12 22C15 14 33 14 36 22" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M15 33L24 23L33 33" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'wuling':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Wuling">
          <polygon points="24,18 32,26 24,34 16,26" fill="#DC2626" />
          <polygon points="15,15 21,21 15,27 9,21" fill="#DC2626" />
          <polygon points="33,15 39,21 33,27 27,21" fill="#DC2626" />
          <polygon points="24,8 29,13 24,18 19,13" fill="#DC2626" />
          <polygon points="24,28 29,33 24,38 19,33" fill="#DC2626" />
        </svg>
      );

    case 'changan':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Changan">
          <ellipse cx="24" cy="24" rx="20" ry="14" fill="#0369A1" />
          <path d="M12 16L24 35L36 16" fill="none" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'vinfast':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="VinFast">
          <circle cx="24" cy="24" r="19" fill="#1D4ED8" />
          <path d="M11 16L24 34L37 16" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 18L24 29L32 18" fill="none" stroke="#93C5FD" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'lynk-and-co':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Lynk & Co">
          <rect x="4" y="13" width="40" height="22" rx="5" fill="#111827" />
          <text x="24" y="27.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.8" fontWeight="900" letterSpacing="0.5" fontFamily="system-ui,sans-serif">LYNK</text>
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

    case 'jac':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="JAC">
          <ellipse cx="24" cy="24" rx="20" ry="14" fill="#B91C1C" />
          <polygon points="24,10 27,20 38,20 29,26 32,36 24,30 16,36 19,26 10,20 21,20" fill="#FFFFFF" />
        </svg>
      );

    case 'jmc':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="JMC">
          <rect x="4" y="13" width="40" height="22" rx="5" fill="#DC2626" />
          <text x="24" y="28.5" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900" letterSpacing="0.8" fontFamily="system-ui,sans-serif">JMC</text>
        </svg>
      );

    case 'baic':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="BAIC">
          <rect x="4" y="13" width="40" height="22" rx="5" fill="#1F2937" />
          <text x="24" y="28" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="900" letterSpacing="1" fontFamily="system-ui,sans-serif">BAIC</text>
        </svg>
      );

    case 'dongfeng':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Dongfeng">
          <circle cx="24" cy="24" r="19" fill="#DC2626" />
          <path d="M12 20C17 13 28 13 33 20C28 17 20 18 16 24C21 29 31 28 36 22C33 34 15 35 12 20Z" fill="#FFFFFF" />
        </svg>
      );

    case 'piaggio':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Piaggio">
          <polygon points="24,6 39,15 39,33 24,42 9,33 9,15" fill="#0284C7" stroke="#F8FAFC" strokeWidth="2" />
          <path d="M18 33V16H27C30 16 32 18 32 21C32 24 30 26 27 26H18" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'range-rover':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-label="Range Rover">
          <ellipse cx="24" cy="24" rx="21" ry="13.5" fill="#005A2B" stroke="#E2E8F0" strokeWidth="2.2" />
          <text x="24" y="21.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.6" fontWeight="900" letterSpacing="0.8" fontFamily="system-ui,sans-serif">RANGE</text>
          <text x="24" y="30" textAnchor="middle" fill="#FFFFFF" fontSize="6.6" fontWeight="900" letterSpacing="0.8" fontFamily="system-ui,sans-serif">ROVER</text>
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

/**
 * Offline inline SVG emblems for the remaining 89 automotive & motorcycle brands
 * so all 130 brands in CAR_BRANDS render instantaneously offline with zero CDN 404s.
 */
export const EXTENDED_BRAND_SLUGS = new Set([
  'abarth', 'acura', 'alfa-romeo', 'alpine', 'aston-martin', 'audi', 'bentley',
  'bmw', 'bugatti', 'buick', 'byd', 'cadillac', 'chevrolet', 'chrysler',
  'citroen', 'cupra', 'dacia', 'daewoo', 'daihatsu', 'dodge', 'ds', 'ducati',
  'ferrari', 'fiat', 'fisker', 'ford', 'geely', 'genesis', 'gmc', 'honda',
  'hummer', 'hyundai', 'infiniti', 'jaguar', 'jeep', 'kawasaki', 'kia',
  'koenigsegg', 'ktm', 'lada', 'lamborghini', 'lancia', 'land-rover', 'lexus',
  'lincoln', 'lotus', 'lucid', 'mahindra', 'maserati', 'maybach', 'mazda',
  'mclaren', 'mercedes-benz', 'mg', 'mini', 'mitsubishi', 'nissan', 'oldsmobile',
  'opel', 'pagani', 'perodua', 'peugeot', 'piaggio', 'polestar', 'pontiac',
  'porsche', 'proton', 'ram', 'range-rover', 'renault', 'rivian', 'rolls-royce',
  'rover', 'saab', 'scion', 'seat', 'skoda', 'smart', 'ssangyong', 'subaru',
  'suzuki', 'tata', 'tesla', 'toyota', 'vauxhall', 'vespa', 'volkswagen',
  'volvo', 'yamaha',
]);

const f = 'system-ui,-apple-system,sans-serif';

export function renderExtendedBrandSvg(s, size = 30) {
  const S = (children, label) => (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-label={label}>
      {children}
    </svg>
  );

  switch (s) {
    /* ===== Malaysian Top & Popular Brands ===== */
    case 'perodua':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="21" ry="14" fill="#00843D" stroke="#D1FAE5" strokeWidth="1.8" />
          <path d="M9 28C13 15 21 12 31 15C36 16.5 39 20 39 23.5C39 29 33 32 25 32C19 32 14 30.5 9 28Z" fill="#FFFFFF" opacity="0.95" />
          <path d="M12.5 27.2C16.5 19.5 23 17 30.5 18.5C33.5 19 35.5 21 35.5 23C35.5 26 31.5 28 25.5 28C21 28 16.5 27.8 12.5 27.2Z" fill="#00843D" />
          <path d="M14 25.5C19 21 25 20.5 33 23.5C27 25 20 26.2 14 25.5Z" fill="#FFFFFF" />
        </>,
        'Perodua'
      );

    case 'proton':
      return S(
        <>
          <path d="M24 5L40 10.5V24.5C40 33.8 32.8 40.2 24 43C15.2 40.2 8 33.8 8 24.5V10.5L24 5Z" fill="#003876" stroke="#E2E8F0" strokeWidth="2.2" />
          <circle cx="24" cy="23.5" r="11" fill="#1E293B" stroke="#CBD5E1" strokeWidth="1.8" />
          <path d="M17.5 18L20.5 16L24 19.5L27.5 16L30.5 18L29.5 24.5L24 30.5L18.5 24.5Z" fill="#E2E8F0" />
          <circle cx="21" cy="22" r="1.4" fill="#003876" />
          <circle cx="27" cy="22" r="1.4" fill="#003876" />
          <path d="M21.5 25.5H26.5L24 28Z" fill="#003876" />
        </>,
        'Proton'
      );

    case 'toyota':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="20" ry="13.5" fill="#EB0A1E" />
          <ellipse cx="24" cy="24" rx="18" ry="11.5" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          <ellipse cx="24" cy="20" rx="11.5" ry="4.5" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
          <ellipse cx="24" cy="24" rx="4.2" ry="11.2" fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
        </>,
        'Toyota'
      );

    case 'honda':
      return S(
        <>
          <path d="M9.5 10C9.5 8 11 7 13.5 7H34.5C37 7 38.5 8 38.5 10L36.5 36.5C36.3 39.2 34.4 41 31.6 41H16.4C13.6 41 11.7 39.2 11.5 36.5L9.5 10Z" fill="#CC0000" stroke="#FEE2E2" strokeWidth="1.6" />
          <path d="M15.5 11.5H19.5L21 21.5H27L28.5 11.5H32.5L30.5 36.5H26.5L27 25.5H21L21.5 36.5H17.5L15.5 11.5Z" fill="#FFFFFF" />
        </>,
        'Honda'
      );

    case 'mitsubishi':
      return S(
        <>
          <polygon points="24,6 30.5,17.2 24,28.4 17.5,17.2" fill="#E60012" />
          <polygon points="17.5,28.4 24,28.4 17.5,39.6 4.5,39.6 11,28.4" fill="#E60012" />
          <polygon points="30.5,28.4 24,28.4 30.5,39.6 43.5,39.6 37,28.4" fill="#E60012" />
        </>,
        'Mitsubishi'
      );

    case 'mazda':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#1F2937" stroke="#CBD5E1" strokeWidth="2.2" />
          <path d="M8.5 19.5C15 21 20 24.5 24 31C28 24.5 33 21 39.5 19.5" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10.5 15.5C16.5 18 21 20.5 24 25.5C27 20.5 31.5 18 37.5 15.5" fill="none" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
        </>,
        'Mazda'
      );

    case 'byd':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="21" ry="12.5" fill="#C8102E" stroke="#FCA5A5" strokeWidth="1.5" />
          <text x="24" y="28.5" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="900" letterSpacing="1.2" fontFamily={f}>BYD</text>
        </>,
        'BYD'
      );

    case 'mercedes-benz':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#111827" stroke="#E2E8F0" strokeWidth="2.6" />
          <polygon points="24,6.5 26.8,22.4 24,24 21.2,22.4" fill="#FFFFFF" />
          <polygon points="39.2,32.8 25.4,24.8 24,24 26.5,22" fill="#FFFFFF" />
          <polygon points="8.8,32.8 22.6,24.8 24,24 21.5,22" fill="#FFFFFF" />
          <circle cx="24" cy="24" r="2.2" fill="#CBD5E1" />
        </>,
        'Mercedes-Benz'
      );

    case 'bmw':
      return S(
        <>
          <circle cx="24" cy="24" r="20" fill="#111827" stroke="#CBD5E1" strokeWidth="1.8" />
          <circle cx="24" cy="24" r="13.5" fill="#FFFFFF" />
          <path d="M24 10.5A13.5 13.5 0 0 0 10.5 24H24Z" fill="#0066B1" />
          <path d="M24 24H37.5A13.5 13.5 0 0 1 24 37.5Z" fill="#0066B1" />
          <circle cx="24" cy="24" r="13.5" fill="none" stroke="#111827" strokeWidth="1.4" />
          <text x="24" y="8.2" textAnchor="middle" fill="#FFFFFF" fontSize="5.2" fontWeight="800" fontFamily={f}>B M W</text>
        </>,
        'BMW'
      );

    case 'nissan':
      return S(
        <>
          <circle cx="24" cy="24" r="17" fill="#1F2937" stroke="#CBD5E1" strokeWidth="2.8" />
          <rect x="4" y="19" width="40" height="10" rx="2" fill="#C3002F" stroke="#FFFFFF" strokeWidth="1.2" />
          <text x="24" y="27" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="900" letterSpacing="0.8" fontFamily={f}>NISSAN</text>
        </>,
        'Nissan'
      );

    case 'hyundai':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="20.5" ry="12.5" fill="#002C5F" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M13 31.5L19.5 16.5M28.5 31.5L35 16.5M16.2 24.8C20.5 22.8 27.5 22.8 31.8 24.8" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" fill="none" />
        </>,
        'Hyundai'
      );

    case 'kia':
      return S(
        <>
          <rect x="4" y="13" width="40" height="22" rx="6" fill="#05141F" />
          <path d="M9.5 31V17L16.5 24L22.5 17V31M26.5 17L32.5 31M26.5 31L33 17H38.5L32.5 31" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>,
        'Kia'
      );

    case 'ford':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="21" ry="12" fill="#003478" stroke="#E2E8F0" strokeWidth="2" />
          <text x="24" y="29" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontStyle="italic" fontWeight="800" fontFamily="Georgia,serif">Ford</text>
        </>,
        'Ford'
      );

    case 'volvo':
      return S(
        <>
          <circle cx="23" cy="25" r="14.5" fill="#003057" stroke="#CBD5E1" strokeWidth="3" />
          <line x1="33" y1="15" x2="41" y2="7" stroke="#CBD5E1" strokeWidth="3.2" strokeLinecap="round" />
          <polyline points="35,7 41,7 41,13" fill="none" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="6" y="20.5" width="34" height="9" rx="1.5" fill="#003057" stroke="#CBD5E1" strokeWidth="1.2" />
          <text x="23" y="27.8" textAnchor="middle" fill="#FFFFFF" fontSize="7.8" fontWeight="900" letterSpacing="1" fontFamily={f}>VOLVO</text>
        </>,
        'Volvo'
      );

    case 'lexus':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="20.5" ry="13.5" fill="#1F2937" stroke="#E2E8F0" strokeWidth="2.2" />
          <path d="M27.5 14L15.5 29.5C15 30.2 15.5 31 16.5 31H35" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Lexus'
      );

    case 'mg':
      return S(
        <>
          <polygon points="15,5 33,5 43,15 43,33 33,43 15,43 5,33 5,15" fill="#C8102E" stroke="#F8FAFC" strokeWidth="2" />
          <polygon points="16.5,8.5 31.5,8.5 39.5,16.5 39.5,31.5 31.5,39.5 16.5,39.5 8.5,31.5 8.5,16.5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
          <text x="24" y="29" textAnchor="middle" fill="#FFFFFF" fontSize="14.5" fontWeight="900" letterSpacing="0.5" fontFamily={f}>MG</text>
        </>,
        'MG'
      );

    case 'tesla':
      return S(
        <>
          <path d="M24 6C31 6 38 7.6 41 9.5L39 13C35 11.2 30 10 24 10C18 10 13 11.2 9 13L7 9.5C10 7.6 17 6 24 6Z" fill="#E31937" />
          <path d="M12.5 15.5C16.5 14 20.5 13.5 24 16C27.5 13.5 31.5 14 35.5 15.5L33 18.5C30.5 17.5 28.5 17.5 27.2 19L24 42L20.8 19C19.5 17.5 17.5 17.5 15 18.5L12.5 15.5Z" fill="#E31937" />
        </>,
        'Tesla'
      );

    case 'volkswagen':
      return S(
        <>
          <circle cx="24" cy="24" r="19.5" fill="#001E50" stroke="#E2E8F0" strokeWidth="2.4" />
          <path d="M14.5 12L24 27.5L33.5 12" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10.5 19.5L18.5 36.5L24 25L29.5 36.5L37.5 19.5" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Volkswagen'
      );

    case 'suzuki':
      return S(
        <>
          <path d="M35 8L11 19L21 25L12 31L22 40L37 29L27 23L36 17L35 8Z" fill="#DC2626" />
          <path d="M35 8L21 17L30 22" fill="none" stroke="#FCA5A5" strokeWidth="1.2" />
        </>,
        'Suzuki'
      );

    case 'subaru':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="20.5" ry="13.5" fill="#003399" stroke="#CBD5E1" strokeWidth="2" />
          <polygon points="15,15 16.4,20.6 22,22 16.4,23.4 15,29 13.6,23.4 8,22 13.6,20.6" fill="#FFFFFF" />
          <circle cx="25" cy="17.5" r="2.2" fill="#FFFFFF" />
          <circle cx="30" cy="21" r="1.9" fill="#FFFFFF" />
          <circle cx="26.5" cy="26" r="1.7" fill="#FFFFFF" />
          <circle cx="33.5" cy="26.5" r="1.8" fill="#FFFFFF" />
          <circle cx="35.5" cy="18.5" r="1.5" fill="#FFFFFF" />
        </>,
        'Subaru'
      );

    case 'peugeot':
      return S(
        <>
          <path d="M24 5L40 9.5V24C40 34 32 40.5 24 43C16 40.5 8 34 8 24V9.5L24 5Z" fill="#002F6C" stroke="#E2E8F0" strokeWidth="2" />
          <path d="M18 16L22 13L29 15L32 22L28 28L23 26L20 30L16 25L18 16Z" fill="#FFFFFF" />
          <text x="24" y="37" textAnchor="middle" fill="#FFFFFF" fontSize="5.2" fontWeight="800" letterSpacing="0.5" fontFamily={f}>PEUGEOT</text>
        </>,
        'Peugeot'
      );

    case 'audi':
      return S(
        <>
          <circle cx="11" cy="24" r="6.8" fill="none" stroke="#111827" strokeWidth="2.8" />
          <circle cx="19.6" cy="24" r="6.8" fill="none" stroke="#111827" strokeWidth="2.8" />
          <circle cx="28.3" cy="24" r="6.8" fill="none" stroke="#111827" strokeWidth="2.8" />
          <circle cx="37" cy="24" r="6.8" fill="none" stroke="#111827" strokeWidth="2.8" />
        </>,
        'Audi'
      );

    case 'porsche':
      return S(
        <>
          <path d="M24 5L39 9V25C39 34 32 40 24 43C16 40 9 34 9 25V9L24 5Z" fill="#EAB308" stroke="#111827" strokeWidth="2" />
          <path d="M11 10.5H24V24H11Z" fill="#111827" />
          <path d="M24 24H37V30C37 33 33 38 24 41Z" fill="#111827" />
          <rect x="24" y="10.5" width="13" height="4.5" fill="#B91C1C" />
          <rect x="24" y="19.5" width="13" height="4.5" fill="#B91C1C" />
          <rect x="11" y="24" width="13" height="4.5" fill="#B91C1C" />
          <path d="M20 18H28L27 29L24 31L21 29Z" fill="#FACC15" stroke="#111827" strokeWidth="1" />
        </>,
        'Porsche'
      );

    case 'daihatsu':
      return S(
        <>
          <path d="M7 14C13 10.5 23 9.5 31 12.5C38 15 41 19.5 41 24C41 29.5 36.5 34.5 28 36.5C19 38.5 11 36.5 7 33.5L15 24L7 14Z" fill="#DC2626" />
          <path d="M15 17C22 15.5 30 16.5 33 21.5C35.5 25.5 31.5 31 23 32L18 24L27 22.5L15 17Z" fill="#FFFFFF" />
        </>,
        'Daihatsu'
      );

    /* ===== European / US / Luxury / Performance ===== */
    case 'abarth':
      return S(
        <>
          <path d="M24 5L39 9V25C39 34 32 40 24 43C16 40 9 34 9 25V9L24 5Z" fill="#D12026" stroke="#FACC15" strokeWidth="2" />
          <rect x="9" y="6" width="30" height="8" fill="#111827" />
          <rect x="9" y="13" width="10" height="4" fill="#16A34A" />
          <rect x="19" y="13" width="10" height="4" fill="#FFFFFF" />
          <rect x="29" y="13" width="10" height="4" fill="#D12026" />
          <path d="M24 20V36M19 25H29M18 30H30" stroke="#111827" strokeWidth="2.6" strokeLinecap="round" />
        </>,
        'Abarth'
      );

    case 'acura':
      return S(
        <>
          <path d="M24 7C33.5 7 40 12.5 40 24C40 35.5 33.5 41 24 41C14.5 41 8 35.5 8 24C8 12.5 14.5 7 24 7Z" fill="#1F2937" stroke="#CBD5E1" strokeWidth="2.2" />
          <path d="M24 11L15 35H19L24 21L29 35H33L24 11Z" fill="#FFFFFF" />
          <line x1="19.5" y1="26.5" x2="28.5" y2="26.5" stroke="#FFFFFF" strokeWidth="2.2" />
        </>,
        'Acura'
      );

    case 'alfa-romeo':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#FFFFFF" stroke="#1E3A8A" strokeWidth="3.5" />
          <clipPath id="alfaHalf"><rect x="7" y="7" width="17" height="34" /></clipPath>
          <rect x="13.5" y="7" width="4" height="34" fill="#DC2626" clipPath="url(#alfaHalf)" />
          <rect x="7" y="22" width="17" height="4" fill="#DC2626" />
          <path d="M28 14C34 16 33 22 29 24C34 27 33 32 28 34" fill="none" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
        </>,
        'Alfa Romeo'
      );

    case 'alpine':
      return S(
        <>
          <rect x="4" y="9" width="40" height="30" rx="8" fill="#1D4ED8" />
          <path d="M12 31L26 15H33L24 31M11 26H35" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>,
        'Alpine'
      );

    case 'aston-martin':
      return S(
        <>
          <path d="M4 18C14 14 34 14 44 18L36 30C29 33 19 33 12 30L4 18Z" fill="#065F46" stroke="#E2E8F0" strokeWidth="1.8" />
          <path d="M8 21H40M11 24.5H37M14 28H34" stroke="#E2E8F0" strokeWidth="1.4" strokeLinecap="round" />
          <rect x="15" y="16" width="18" height="6" rx="1" fill="#064E3B" />
          <text x="24" y="20.6" textAnchor="middle" fill="#FFFFFF" fontSize="4.6" fontWeight="800" fontFamily={f}>ASTON</text>
        </>,
        'Aston Martin'
      );

    case 'bentley':
      return S(
        <>
          <path d="M4 19C12 16 17 17 24 19C31 17 36 16 44 19L40 28C33 27 29 29 24 30C19 29 15 27 8 28L4 19Z" fill="#CBD5E1" stroke="#334155" strokeWidth="1.2" />
          <circle cx="24" cy="24" r="9.5" fill="#1E3A2F" stroke="#F8FAFC" strokeWidth="1.8" />
          <text x="24" y="28.8" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="900" fontFamily="Georgia,serif">B</text>
        </>,
        'Bentley'
      );

    case 'bugatti':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="21" ry="13.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2.5" />
          <ellipse cx="24" cy="24" rx="19" ry="11.5" fill="none" stroke="#FCA5A5" strokeWidth="1.2" strokeDasharray="1.8 2" />
          <text x="24" y="27.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.8" fontWeight="900" letterSpacing="0.5" fontFamily={f}>BUGATTI</text>
        </>,
        'Bugatti'
      );

    case 'buick':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#1F2937" stroke="#CBD5E1" strokeWidth="2.2" />
          <path d="M13 18L17 16L17 30L13 32Z" fill="#DC2626" />
          <path d="M22 14L26 12L26 26L22 28Z" fill="#E2E8F0" />
          <path d="M31 18L35 16L35 30L31 32Z" fill="#2563EB" />
        </>,
        'Buick'
      );

    case 'cadillac':
      return S(
        <>
          <rect x="6" y="13" width="36" height="22" rx="3" fill="#1F2937" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="9" y="16" width="14" height="8" fill="#EAB308" />
          <rect x="25" y="16" width="14" height="8" fill="#DC2626" />
          <rect x="9" y="24" width="14" height="8" fill="#1D4ED8" />
          <rect x="25" y="24" width="14" height="8" fill="#EAB308" />
        </>,
        'Cadillac'
      );

    case 'chevrolet':
      return S(
        <>
          <polygon points="4,19 18,19 19,14 29,14 30,19 44,19 41,29 30,29 29,34 19,34 18,29 7,29" fill="#EAB308" stroke="#92400E" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="7.5,21 19.5,21 20.5,16 27.5,16 28.5,21 40.5,21 38.5,27 28.5,27 27.5,32 20.5,32 19.5,27 9.5,27" fill="#FACC15" opacity="0.6" />
        </>,
        'Chevrolet'
      );

    case 'chrysler':
      return S(
        <>
          <path d="M4 21C14 17 34 17 44 21L41 27C32 24.5 16 24.5 7 27L4 21Z" fill="#CBD5E1" stroke="#1E3A8A" strokeWidth="1.4" />
          <rect x="13" y="19" width="22" height="10" rx="2" fill="#1E3A8A" />
          <text x="24" y="26.2" textAnchor="middle" fill="#FFFFFF" fontSize="5.8" fontWeight="800" letterSpacing="0.5" fontFamily={f}>CHRYSLER</text>
        </>,
        'Chrysler'
      );

    case 'citroen':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="17" ry="19" fill="#111827" stroke="#CBD5E1" strokeWidth="1.8" />
          <path d="M14 22L24 12L34 22" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 33L24 23L34 33" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Citroen'
      );

    case 'cupra':
      return S(
        <>
          <rect x="5" y="5" width="38" height="38" rx="10" fill="#1C1917" />
          <path d="M14 13L24 27L34 13M16 34L24 21L32 34" fill="none" stroke="#C27849" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Cupra'
      );

    case 'dacia':
      return S(
        <>
          <rect x="4" y="13" width="40" height="22" rx="6" fill="#4B5563" />
          <path d="M10 18H19L23.5 24L19 30H10M38 18H29L24.5 24L29 30H38" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Dacia'
      );

    case 'daewoo':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="20" ry="14" fill="#1E40AF" />
          <path d="M13 31C14 22 18 16 24 16C30 16 34 22 35 31M24 16V31" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
        </>,
        'Daewoo'
      );

    case 'dodge':
      return S(
        <>
          <rect x="4" y="15" width="40" height="18" rx="4" fill="#111827" />
          <polygon points="30,17 34,17 28,31 24,31" fill="#DC2626" />
          <polygon points="36,17 40,17 34,31 30,31" fill="#DC2626" />
          <text x="15" y="27.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.6" fontWeight="900" fontFamily={f}>DODGE</text>
        </>,
        'Dodge'
      );

    case 'ds':
      return S(
        <>
          <rect x="5" y="5" width="38" height="38" rx="10" fill="#111827" />
          <text x="24" y="29.5" textAnchor="middle" fill="#E2E8F0" fontSize="18" fontWeight="800" letterSpacing="1" fontFamily="Georgia,serif">DS</text>
        </>,
        'DS'
      );

    case 'ducati':
      return S(
        <>
          <path d="M24 5L39 9V25C39 34 32 40 24 43C16 40 9 34 9 25V9L24 5Z" fill="#CC0000" stroke="#F8FAFC" strokeWidth="2" />
          <path d="M13 32C19 25 27 21 36 16" fill="none" stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" />
          <text x="24" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="6" fontWeight="900" letterSpacing="0.6" fontFamily={f}>DUCATI</text>
        </>,
        'Ducati'
      );

    case 'ferrari':
      return S(
        <>
          <path d="M24 5L38 9V25C38 33.5 31.5 39.8 24 43C16.5 39.8 10 33.5 10 25V9L24 5Z" fill="#FACC15" stroke="#111827" strokeWidth="2" />
          <rect x="11" y="6.5" width="26" height="4" fill="#16A34A" />
          <rect x="11" y="9" width="26" height="2.2" fill="#FFFFFF" />
          <rect x="11" y="11" width="26" height="2.5" fill="#DC2626" />
          <path d="M25 16L29 20L26 24L29 31L25 36L22 30L18 33L19 27L22 23L20 18Z" fill="#111827" />
        </>,
        'Ferrari'
      );

    case 'fiat':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#991B1B" stroke="#E2E8F0" strokeWidth="2.5" />
          <text x="24" y="29" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="900" letterSpacing="1" fontFamily={f}>FIAT</text>
        </>,
        'Fiat'
      );

    case 'fisker':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#0284C7" stroke="#F8FAFC" strokeWidth="2" />
          <line x1="16" y1="9" x2="16" y2="39" stroke="#F97316" strokeWidth="3.5" />
          <line x1="32" y1="9" x2="32" y2="39" stroke="#F97316" strokeWidth="3.5" />
          <circle cx="24" cy="24" r="19" fill="none" stroke="#FFFFFF" strokeWidth="2" />
        </>,
        'Fisker'
      );

    case 'geely':
      return S(
        <>
          <path d="M24 6L40 12V25C40 34 32.5 40 24 42.5C15.5 40 8 34 8 25V12L24 6Z" fill="#0369A1" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M10 18H38M10 26H38M19 10V38M29 10V38" stroke="#1E293B" strokeWidth="1.6" />
          <rect x="20" y="19" width="8" height="6" fill="#38BDF8" />
        </>,
        'Geely'
      );

    case 'genesis':
      return S(
        <>
          <path d="M4 19L16 17L24 19L32 17L44 19L38 28L24 31L10 28L4 19Z" fill="#1F2937" stroke="#CBD5E1" strokeWidth="1.8" />
          <path d="M8 21.5H40M11 25H37" stroke="#94A3B8" strokeWidth="1.3" />
          <rect x="17" y="18" width="14" height="10" rx="2" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.2" />
          <text x="24" y="25.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="900" fontFamily={f}>GEN</text>
        </>,
        'Genesis'
      );

    case 'gmc':
      return S(
        <>
          <rect x="4" y="15" width="40" height="18" rx="4" fill="#B91C1C" stroke="#FFFFFF" strokeWidth="1.5" />
          <text x="24" y="28.5" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="900" letterSpacing="0.8" fontFamily={f}>GMC</text>
        </>,
        'GMC'
      );

    case 'hummer':
      return S(
        <>
          <rect x="4" y="14" width="40" height="20" rx="3" fill="#374151" stroke="#E2E8F0" strokeWidth="1.8" />
          <text x="24" y="27.5" textAnchor="middle" fill="#FFFFFF" fontSize="7.4" fontWeight="900" letterSpacing="0.6" fontFamily={f}>HUMMER</text>
        </>,
        'Hummer'
      );

    case 'infiniti':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="20.5" ry="13.5" fill="#1F2937" stroke="#E2E8F0" strokeWidth="2.2" />
          <path d="M12 31L24 14L36 31" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Infiniti'
      );

    case 'jaguar':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#111827" stroke="#CBD5E1" strokeWidth="2.2" />
          <path d="M12 28C16 20 25 18 36 20L32 24C25 23.5 20 25.5 16 30Z" fill="#E2E8F0" />
          <circle cx="33" cy="19.5" r="2.2" fill="#E2E8F0" />
        </>,
        'Jaguar'
      );

    case 'jeep':
      return S(
        <>
          <rect x="4" y="11" width="40" height="26" rx="6" fill="#1E3A2F" />
          <text x="24" y="28.5" textAnchor="middle" fill="#FFFFFF" fontSize="14.5" fontWeight="900" letterSpacing="0.5" fontFamily={f}>Jeep</text>
        </>,
        'Jeep'
      );

    case 'kawasaki':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#111827" stroke="#22C55E" strokeWidth="2.6" />
          <path d="M12 32L24 12L36 32M19 32L24 23L29 32" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Kawasaki'
      );

    case 'koenigsegg':
      return S(
        <>
          <path d="M24 5L39 9V25C39 34 32 40 24 43C16 40 9 34 9 25V9L24 5Z" fill="#DC2626" stroke="#FACC15" strokeWidth="2" />
          <polygon points="24,11 33,19 24,27 15,19" fill="#FACC15" />
          <polygon points="24,22 33,30 24,38 15,30" fill="#FACC15" />
        </>,
        'Koenigsegg'
      );

    case 'ktm':
      return S(
        <>
          <rect x="4" y="13" width="40" height="22" rx="4" fill="#FF6600" />
          <text x="24" y="29" textAnchor="middle" fill="#111827" fontSize="14" fontWeight="900" letterSpacing="0.8" fontFamily={f}>KTM</text>
        </>,
        'KTM'
      );

    case 'lada':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="20" ry="13" fill="#1D4ED8" stroke="#E2E8F0" strokeWidth="2" />
          <path d="M14 28C19 22 25 18 29 14V28H14Z" fill="#FFFFFF" />
          <path d="M12 30H35L32 33H15Z" fill="#FFFFFF" />
        </>,
        'Lada'
      );

    case 'lamborghini':
      return S(
        <>
          <path d="M24 5L39 9V25C39 34 32 40 24 43C16 40 9 34 9 25V9L24 5Z" fill="#111827" stroke="#EAB308" strokeWidth="2.4" />
          <path d="M17 20L24 16L31 20L29 31L24 35L19 31Z" fill="#EAB308" />
          <path d="M18 20L15 16M30 20L33 16" stroke="#EAB308" strokeWidth="2.2" strokeLinecap="round" />
        </>,
        'Lamborghini'
      );

    case 'lancia':
      return S(
        <>
          <path d="M24 5L39 9V25C39 34 32 40 24 43C16 40 9 34 9 25V9L24 5Z" fill="#1E3A8A" stroke="#CBD5E1" strokeWidth="2" />
          <circle cx="24" cy="24" r="10.5" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          <line x1="17" y1="14" x2="17" y2="34" stroke="#FFFFFF" strokeWidth="2.2" />
          <polygon points="17,18 33,22 17,26" fill="#FFFFFF" />
        </>,
        'Lancia'
      );

    case 'land-rover':
    case 'range-rover':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="21" ry="13.5" fill="#005A2B" stroke="#E2E8F0" strokeWidth="2.2" />
          <text x="24" y="21.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.6" fontWeight="900" letterSpacing="0.8" fontFamily={f}>
            {s === 'range-rover' ? 'RANGE' : 'LAND'}
          </text>
          <text x="24" y="30" textAnchor="middle" fill="#FFFFFF" fontSize="6.6" fontWeight="900" letterSpacing="0.8" fontFamily={f}>ROVER</text>
        </>,
        s === 'range-rover' ? 'Range Rover' : 'Land Rover'
      );

    case 'lincoln':
      return S(
        <>
          <rect x="13" y="5" width="22" height="38" rx="4" fill="#1F2937" stroke="#CBD5E1" strokeWidth="2" />
          <polygon points="24,9 26,22 33,24 26,26 24,39 22,26 15,24 22,22" fill="#FFFFFF" />
        </>,
        'Lincoln'
      );

    case 'lotus':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#004225" stroke="#FACC15" strokeWidth="2.6" />
          <polygon points="24,10 38,31 10,31" fill="#FACC15" />
          <text x="24" y="27.5" textAnchor="middle" fill="#004225" fontSize="7.4" fontWeight="900" letterSpacing="0.6" fontFamily={f}>LOTUS</text>
        </>,
        'Lotus'
      );

    case 'lucid':
      return S(
        <>
          <rect x="4" y="13" width="40" height="22" rx="6" fill="#111827" />
          <text x="24" y="28" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800" letterSpacing="2" fontFamily={f}>LUCID</text>
        </>,
        'Lucid'
      );

    case 'mahindra':
      return S(
        <>
          <rect x="4" y="12" width="40" height="24" rx="6" fill="#DC2626" />
          <path d="M12 31V17L24 26L36 17V31" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Mahindra'
      );

    case 'maserati':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="16.5" ry="20" fill="#1E3A8A" stroke="#E2E8F0" strokeWidth="2" />
          <path d="M24 10V36M16 16V22C16 25 20 26 24 26C28 26 32 25 32 22V16M19 32H29" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </>,
        'Maserati'
      );

    case 'maybach':
      return S(
        <>
          <path d="M24 7L39 14L34 39H14L9 14L24 7Z" fill="#111827" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M14 31L20 15L24 25L28 15L34 31" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Maybach'
      );

    case 'mclaren':
      return S(
        <>
          <rect x="4" y="12" width="40" height="24" rx="6" fill="#111827" />
          <path d="M9 28C18 16 30 14 39 19C31 20 24 23 19 30C16 27 13 26.5 9 28Z" fill="#F97316" />
        </>,
        'McLaren'
      );

    case 'mini':
      return S(
        <>
          <path d="M4 19H44L38 29H10L4 19Z" fill="#111827" />
          <line x1="7" y1="21.5" x2="41" y2="21.5" stroke="#CBD5E1" strokeWidth="1" />
          <line x1="9" y1="26.5" x2="39" y2="26.5" stroke="#CBD5E1" strokeWidth="1" />
          <circle cx="24" cy="24" r="9" fill="#111827" stroke="#FFFFFF" strokeWidth="2" />
          <text x="24" y="26.8" textAnchor="middle" fill="#FFFFFF" fontSize="6.4" fontWeight="900" letterSpacing="0.5" fontFamily={f}>MINI</text>
        </>,
        'Mini'
      );

    case 'oldsmobile':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="18" ry="18" fill="#374151" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M24 9L29 36H24L22 25L17 36H14L24 9Z" fill="#FFFFFF" />
        </>,
        'Oldsmobile'
      );

    case 'opel':
      return S(
        <>
          <circle cx="24" cy="24" r="16.5" fill="#111827" stroke="#FACC15" strokeWidth="3" />
          <polyline points="5,26 26,20 22,28 43,22" fill="none" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Opel'
      );

    case 'pagani':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="20.5" ry="12" fill="#475569" stroke="#E2E8F0" strokeWidth="2" />
          <text x="24" y="27.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.2" fontWeight="800" letterSpacing="1" fontFamily={f}>PAGANI</text>
        </>,
        'Pagani'
      );

    case 'piaggio':
      return S(
        <>
          <polygon points="24,6 39,15 39,33 24,42 9,33 9,15" fill="#0284C7" stroke="#F8FAFC" strokeWidth="2" />
          <path d="M18 33V16H27C30 16 32 18 32 21C32 24 30 26 27 26H18" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Piaggio'
      );

    case 'polestar':
      return S(
        <>
          <rect x="5" y="5" width="38" height="38" rx="10" fill="#1E293B" />
          <polygon points="24,8 26.5,21.5 40,24 26.5,26.5 24,40 21.5,26.5 8,24 21.5,21.5" fill="#FFFFFF" />
        </>,
        'Polestar'
      );

    case 'pontiac':
      return S(
        <>
          <path d="M24 5L34 12L28 43H20L14 12L24 5Z" fill="#B91C1C" stroke="#E2E8F0" strokeWidth="1.8" />
          <polygon points="24,13 26.2,19 32,19 27.3,22.5 29,28.5 24,24.8 19,28.5 20.7,22.5 16,19 21.8,19" fill="#FFFFFF" />
        </>,
        'Pontiac'
      );

    case 'ram':
      return S(
        <>
          <path d="M24 6L39 11V24C39 33 32 39.5 24 42.5C16 39.5 9 33 9 24V11L24 6Z" fill="#1F2937" stroke="#CBD5E1" strokeWidth="2" />
          <text x="24" y="28.5" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontWeight="900" letterSpacing="0.8" fontFamily={f}>RAM</text>
        </>,
        'Ram'
      );

    case 'renault':
      return S(
        <>
          <polygon points="24,5 39,24 24,43 9,24" fill="#111827" stroke="#FACC15" strokeWidth="2.2" />
          <polygon points="24,12 33,24 24,36 15,24" fill="none" stroke="#FFFFFF" strokeWidth="2.6" />
        </>,
        'Renault'
      );

    case 'rivian':
      return S(
        <>
          <rect x="5" y="5" width="38" height="38" rx="10" fill="#0F766E" />
          <polygon points="24,9 32,19 24,24 16,19" fill="#FACC15" />
          <polygon points="24,39 32,29 24,24 16,29" fill="#FACC15" />
        </>,
        'Rivian'
      );

    case 'rolls-royce':
      return S(
        <>
          <rect x="11" y="5" width="26" height="38" rx="3" fill="#111827" stroke="#E2E8F0" strokeWidth="2" />
          <line x1="11" y1="12" x2="37" y2="12" stroke="#E2E8F0" strokeWidth="1.2" />
          <line x1="11" y1="36" x2="37" y2="36" stroke="#E2E8F0" strokeWidth="1.2" />
          <text x="24" y="29" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="800" fontFamily="Georgia,serif">RR</text>
        </>,
        'Rolls-Royce'
      );

    case 'rover':
      return S(
        <>
          <path d="M24 5L39 9V25C39 34 32 40 24 43C16 40 9 34 9 25V9L24 5Z" fill="#7F1D1D" stroke="#FACC15" strokeWidth="2" />
          <path d="M16 28C20 19 27 16 32 14V28H16Z" fill="#FACC15" />
          <path d="M15 30H33L30 34H18Z" fill="#FFFFFF" />
        </>,
        'Rover'
      );

    case 'saab':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#1E3A8A" stroke="#CBD5E1" strokeWidth="2.2" />
          <path d="M16 17L24 13L31 19L29 29H19L16 17Z" fill="#DC2626" stroke="#FACC15" strokeWidth="1.4" />
          <text x="24" y="38.5" textAnchor="middle" fill="#FFFFFF" fontSize="6.4" fontWeight="900" letterSpacing="1" fontFamily={f}>SAAB</text>
        </>,
        'Saab'
      );

    case 'scion':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="20" ry="13" fill="#374151" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M12 24C18 16 30 16 36 24C30 32 18 32 12 24Z" fill="#FFFFFF" />
          <circle cx="24" cy="24" r="4" fill="#374151" />
        </>,
        'Scion'
      );

    case 'seat':
      return S(
        <>
          <rect x="6" y="8" width="36" height="32" rx="8" fill="#111827" />
          <path d="M14 14H34L14 23H34L14 34H34" fill="none" stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Seat'
      );

    case 'skoda':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#111827" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M12 28C16 19 25 14 36 16L29 22L36 24L24 27L19 32Z" fill="#4BA82E" />
          <circle cx="29" cy="20" r="1.6" fill="#FFFFFF" />
        </>,
        'Skoda'
      );

    case 'smart':
      return S(
        <>
          <circle cx="20" cy="24" r="13" fill="#FFFFFF" stroke="#475569" strokeWidth="3" />
          <polygon points="33,13 43,24 33,35 37,24" fill="#F59E0B" />
        </>,
        'Smart'
      );

    case 'ssangyong':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="20" ry="13.5" fill="#1E3A8A" stroke="#CBD5E1" strokeWidth="2" />
          <path d="M10 28C14 18 19 18 24 24C29 18 34 18 38 28" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
        </>,
        'SsangYong'
      );

    case 'tata':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="20" ry="13.5" fill="#1D4ED8" stroke="#E2E8F0" strokeWidth="2" />
          <path d="M11 20C18 15 30 15 37 20M24 18V34" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
        </>,
        'Tata'
      );

    case 'vauxhall':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#DC2626" stroke="#E2E8F0" strokeWidth="2.2" />
          <path d="M15 32L20 15L31 19L28 29L20 27" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        'Vauxhall'
      );

    case 'vespa':
      return S(
        <>
          <ellipse cx="24" cy="24" rx="21" ry="12" fill="#059669" stroke="#D1FAE5" strokeWidth="1.8" />
          <text x="24" y="28.5" textAnchor="middle" fill="#FFFFFF" fontSize="11.5" fontStyle="italic" fontWeight="800" fontFamily="Georgia,serif">Vespa</text>
        </>,
        'Vespa'
      );

    case 'yamaha':
      return S(
        <>
          <circle cx="24" cy="24" r="19" fill="#DC2626" stroke="#F8FAFC" strokeWidth="2" />
          <line x1="24" y1="9" x2="24" y2="39" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="11" y1="31.5" x2="37" y2="16.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="11" y1="16.5" x2="37" y2="31.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="24" cy="24" r="3" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
        </>,
        'Yamaha'
      );

    default:
      return null;
  }
}

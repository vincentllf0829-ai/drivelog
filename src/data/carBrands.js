import { hasCustomBrandSvg } from './customBrandSlugs';

/**
 * Comprehensive global & Malaysian automotive brand directory (130 brands).
 * Logo URLs prioritize official HD logos from open CDN datasets
 * (filippofilip95/car-logos-dataset optimized/thumb, vehiclespecs/brand-logos SVG,
 * Simple Icons SVG) with offline vector fallbacks only for brands missing on CDNs.
 */
const B = (name, slug, color, opts = {}) => ({
  name,
  slug,
  color,
  popular: Boolean(opts.popular),
  altSlug: opts.altSlug || slug,
});

export const CAR_BRANDS = [
  // Popular in Malaysia & Southeast Asia (also included in A–Z sort)
  B('Abarth', 'abarth', '#D12026'),
  B('Acura', 'acura', '#1F2937'),
  B('Aion', 'aion', '#0EA5E9', { altSlug: 'gac-aion' }),
  B('Alfa Romeo', 'alfa-romeo', '#991B1B'),
  B('Alpine', 'alpine', '#1D4ED8'),
  B('Aston Martin', 'aston-martin', '#065F46'),
  B('Audi', 'audi', '#111827', { popular: true }),
  B('BAIC', 'baic', '#1F2937'),
  B('Bentley', 'bentley', '#1E3A2F'),
  B('BMW', 'bmw', '#0066B1', { popular: true }),
  B('Bugatti', 'bugatti', '#1D4ED8'),
  B('Buick', 'buick', '#374151'),
  B('BYD', 'byd', '#C8102E', { popular: true }),
  B('Cadillac', 'cadillac', '#1F2937'),
  B('Changan', 'changan', '#0369A1'),
  B('Chery', 'chery', '#B91C1C', { popular: true }),
  B('Chevrolet', 'chevrolet', '#C69214'),
  B('Chrysler', 'chrysler', '#1E3A8A'),
  B('Citroen', 'citroen', '#9F1239'),
  B('Cupra', 'cupra', '#92400E'),
  B('Dacia', 'dacia', '#4B5563'),
  B('Daewoo', 'daewoo', '#1E40AF'),
  B('Daihatsu', 'daihatsu', '#DC2626', { popular: true }),
  B('Denza', 'denza', '#1E3A8A'),
  B('Dodge', 'dodge', '#B91C1C'),
  B('Dongfeng', 'dongfeng', '#DC2626'),
  B('DS', 'ds', '#111827', { altSlug: 'ds-automobiles' }),
  B('Ducati', 'ducati', '#CC0000'),
  B('Ferrari', 'ferrari', '#DC0000'),
  B('Fiat', 'fiat', '#991B1B'),
  B('Fisker', 'fisker', '#0284C7'),
  B('Ford', 'ford', '#003478', { popular: true }),
  B('Foton', 'foton', '#1D4ED8'),
  B('Fuso', 'fuso', '#B91C1C', { altSlug: 'mitsubishi-fuso' }),
  B('GAC', 'gac', '#1E3A8A', { altSlug: 'trumpchi' }),
  B('Geely', 'geely', '#0369A1'),
  B('Genesis', 'genesis', '#1F2937'),
  B('GMC', 'gmc', '#B91C1C'),
  B('Great Wall', 'great-wall', '#374151', { altSlug: 'gwm' }),
  B('GWM', 'gwm', '#374151', { popular: true, altSlug: 'great-wall' }),
  B('Haval', 'haval', '#B91C1C'),
  B('Hino', 'hino', '#DC2626'),
  B('Honda', 'honda', '#CC0000', { popular: true }),
  B('Hongqi', 'hongqi', '#B91C1C'),
  B('Hummer', 'hummer', '#374151'),
  B('Hyundai', 'hyundai', '#002C5F', { popular: true }),
  B('Infiniti', 'infiniti', '#1F2937'),
  B('Isuzu', 'isuzu', '#DC2626', { popular: true }),
  B('Iveco', 'iveco', '#0051A2'),
  B('JAC', 'jac', '#B91C1C'),
  B('Jaecoo', 'jaecoo', '#1F2937', { popular: true }),
  B('Jaguar', 'jaguar', '#111827'),
  B('Jeep', 'jeep', '#1F2937'),
  B('Jetour', 'jetour', '#1E40AF', { popular: true }),
  B('JMC', 'jmc', '#DC2626'),
  B('Kawasaki', 'kawasaki', '#16A34A'),
  B('KGM', 'kgm', '#1E3A8A', { altSlug: 'ssangyong' }),
  B('Kia', 'kia', '#05141F', { popular: true }),
  B('Koenigsegg', 'koenigsegg', '#374151'),
  B('KTM', 'ktm', '#FF6600'),
  B('Lada', 'lada', '#1D4ED8'),
  B('Lamborghini', 'lamborghini', '#CA8A04'),
  B('Lancia', 'lancia', '#1E3A8A'),
  B('Land Rover', 'land-rover', '#005A2B'),
  B('Leapmotor', 'leapmotor', '#047857'),
  B('Lexus', 'lexus', '#1F2937', { popular: true }),
  B('Li Auto', 'li-auto', '#0F172A'),
  B('Lincoln', 'lincoln', '#374151'),
  B('Lotus', 'lotus', '#004225'),
  B('Lucid', 'lucid', '#111827'),
  B('Lynk & Co', 'lynk-and-co', '#111827'),
  B('Mahindra', 'mahindra', '#DC2626'),
  B('MAN', 'man', '#1F2937'),
  B('Maserati', 'maserati', '#1E3A8A'),
  B('Maxus', 'maxus', '#0369A1'),
  B('Maybach', 'maybach', '#111827'),
  B('Mazda', 'mazda', '#101010', { popular: true }),
  B('McLaren', 'mclaren', '#F97316'),
  B('Mercedes-Benz', 'mercedes-benz', '#1F2937', { popular: true }),
  B('MG', 'mg', '#C8102E', { popular: true }),
  B('Mini', 'mini', '#111827'),
  B('Mitsubishi', 'mitsubishi', '#E60012', { popular: true }),
  B('Modenas', 'modenas', '#1D4ED8'),
  B('Naza', 'naza', '#0369A1'),
  B('Neta', 'neta', '#0D9488'),
  B('NIO', 'nio', '#0284C7'),
  B('Nissan', 'nissan', '#C3002F', { popular: true }),
  B('Oldsmobile', 'oldsmobile', '#374151'),
  B('Omoda', 'omoda', '#0F172A'),
  B('Opel', 'opel', '#CA8A04'),
  B('Ora', 'ora', '#DB2777'),
  B('Pagani', 'pagani', '#475569'),
  B('Perodua', 'perodua', '#00843D', { popular: true }),
  B('Peugeot', 'peugeot', '#002F6C', { popular: true }),
  B('Piaggio', 'piaggio', '#0284C7'),
  B('Polestar', 'polestar', '#334155'),
  B('Pontiac', 'pontiac', '#B91C1C'),
  B('Porsche', 'porsche', '#B91C1C', { popular: true }),
  B('Proton', 'proton', '#003876', { popular: true }),
  B('Ram', 'ram', '#1F2937'),
  B('Range Rover', 'range-rover', '#005A2B', { altSlug: 'land-rover' }),
  B('Renault', 'renault', '#CA8A04'),
  B('Rivian', 'rivian', '#0F766E'),
  B('Rolls-Royce', 'rolls-royce', '#1F2937'),
  B('Rover', 'rover', '#7F1D1D'),
  B('Saab', 'saab', '#1E3A8A'),
  B('Scania', 'scania', '#1E3A8A'),
  B('Scion', 'scion', '#374151'),
  B('Seat', 'seat', '#DC2626'),
  B('Sinotruk', 'sinotruk', '#B91C1C'),
  B('Skoda', 'skoda', '#4BA82E'),
  B('Smart', 'smart', '#F59E0B'),
  B('SsangYong', 'ssangyong', '#1E3A8A'),
  B('Subaru', 'subaru', '#003399', { popular: true }),
  B('Suzuki', 'suzuki', '#003893', { popular: true }),
  B('SYM', 'sym', '#DC2626'),
  B('Tank', 'tank', '#374151'),
  B('Tata', 'tata', '#1D4ED8'),
  B('Tesla', 'tesla', '#E31937', { popular: true }),
  B('Toyota', 'toyota', '#EB0A1E', { popular: true }),
  B('UD Trucks', 'ud-trucks', '#DC2626', { altSlug: 'ud' }),
  B('Vauxhall', 'vauxhall', '#DC2626'),
  B('Vespa', 'vespa', '#059669'),
  B('VinFast', 'vinfast', '#1D4ED8'),
  B('Volkswagen', 'volkswagen', '#001E50', { popular: true }),
  B('Volvo', 'volvo', '#003057', { popular: true }),
  B('Wuling', 'wuling', '#DC2626'),
  B('XPeng', 'xpeng', '#0F172A'),
  B('Yamaha', 'yamaha', '#DC2626'),
  B('Zeekr', 'zeekr', '#111827'),
];

// Ordered by 2026 Malaysia JPJ / data.gov.my new registration sales ranking
export const MALAYSIA_2026_BRAND_ORDER = [
  'Perodua',
  'Proton',
  'Toyota',
  'Honda',
  'Chery',
  'Mitsubishi',
  'Mazda',
  'Jetour',
  'BYD',
  'Mercedes-Benz',
  'BMW',
  'Isuzu',
  'Nissan',
  'Hyundai',
  'Jaecoo',
  'Kia',
  'Ford',
  'Volvo',
  'Lexus',
  'MG',
  'GWM',
  'Tesla',
  'Volkswagen',
  'Suzuki',
  'Subaru',
  'Peugeot',
  'Audi',
  'Porsche',
  'Daihatsu',
];

export const POPULAR_BRANDS = (() => {
  const rankMap = new Map(MALAYSIA_2026_BRAND_ORDER.map((n, idx) => [n.toLowerCase(), idx]));
  return CAR_BRANDS.filter((b) => b.popular).sort((a, b) => {
    const ra = rankMap.has(a.name.toLowerCase()) ? rankMap.get(a.name.toLowerCase()) : 999;
    const rb = rankMap.has(b.name.toLowerCase()) ? rankMap.get(b.name.toLowerCase()) : 999;
    if (ra !== rb) return ra - rb;
    return a.name.localeCompare(b.name);
  });
})();

export function findBrandByName(name) {
  if (!name) return null;
  const key = String(name).trim().toLowerCase();
  if (!key) return null;
  return (
    CAR_BRANDS.find((b) => b.name.toLowerCase() === key) ||
    CAR_BRANDS.find((b) => key.includes(b.name.toLowerCase())) ||
    null
  );
}

const LOGO_SLUG_OVERRIDES = {
  gwm: 'great-wall',
  gac: 'trumpchi',
  'range-rover': 'land-rover',
  'ud-trucks': 'ud',
};

const VEHICLESPECS_SVG_SLUGS = new Set(['baic']);
const SIMPLEICONS_SVG_SLUGS = new Set(['ducati', 'vespa']);

export function getBrandLogoSources(brand, opts = {}) {
  if (!brand) return [];
  const s1 = String(brand.slug || '').toLowerCase();
  if (!s1 || hasCustomBrandSvg(s1)) return [];
  if (VEHICLESPECS_SVG_SLUGS.has(s1)) {
    return [`https://cdn.jsdelivr.net/gh/vehiclespecs/brand-logos@main/${s1}-logo.svg`];
  }
  if (SIMPLEICONS_SVG_SLUGS.has(s1)) {
    return [`https://cdn.simpleicons.org/${s1}`];
  }
  const highRes = Boolean(opts.highRes);
  const slug = LOGO_SLUG_OVERRIDES[s1] || s1;
  const primaryFolder = highRes ? 'optimized' : 'thumb';
  const secondaryFolder = highRes ? 'thumb' : 'optimized';
  return [
    `https://cdn.jsdelivr.net/gh/filippofilip95/car-logos-dataset@v2.8.0/logos/${primaryFolder}/${slug}.png`,
    `https://cdn.jsdelivr.net/gh/filippofilip95/car-logos-dataset@v2.8.0/logos/${secondaryFolder}/${slug}.png`,
  ];
}

const DEFAULT_HERO_GRADIENT = 'linear-gradient(135deg, #0B7A75 0%, #095C58 58%, #0F172A 150%)';

function parseHexRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function mixRgb(a, b, t) {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

/**
 * Generates a refined, high-contrast gradient derived from the brand's official color
 * so white card text always remains crisp and legible.
 */
export function getBrandHeroGradient(brandName) {
  const entry = findBrandByName(brandName);
  const rgb = entry?.color ? parseHexRgb(entry.color) : null;
  if (!rgb) return DEFAULT_HERO_GRADIENT;

  const darkSlate = [15, 23, 42]; // #0F172A
  // Relative luminance check to gently deepen very bright brand colors (yellow/orange/bright green)
  const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  const startMix = lum > 0.52 ? 0.36 : lum > 0.35 ? 0.2 : 0.08;
  const c1 = mixRgb(rgb, darkSlate, startMix);
  const c2 = mixRgb(rgb, darkSlate, 0.44);
  const c3 = mixRgb(rgb, darkSlate, 0.78);
  return `linear-gradient(135deg, ${c1} 0%, ${c2} 58%, ${c3} 135%)`;
}

function mixRgbValues(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function luminance(rgb) {
  return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
}

/**
 * Computes accessible CSS custom properties (--accent, --accent-hover, --accent-soft, --accent-glow, --accent-ink)
 * matching the active vehicle's brand color for both light and dark themes.
 */
export function getBrandThemeVars(brandName, theme = 'light') {
  const entry = findBrandByName(brandName);
  const baseRgb = entry?.color ? parseHexRgb(entry.color) : null;
  if (!baseRgb) return null;

  const isDark = theme === 'dark';
  const slate = [15, 23, 42];
  const white = [255, 255, 255];
  const baseLum = luminance(baseRgb);

  let accentRgb = baseRgb;
  if (isDark) {
    // Lift dark brand colors so icons/links stay crisp against #0D1117
    if (baseLum < 0.18) accentRgb = mixRgbValues(baseRgb, white, 0.58);
    else if (baseLum < 0.32) accentRgb = mixRgbValues(baseRgb, white, 0.42);
    else if (baseLum < 0.45) accentRgb = mixRgbValues(baseRgb, white, 0.24);
  } else {
    // Deepen overly bright brand colors so text/buttons stay sharp on white surfaces
    if (baseLum > 0.58) accentRgb = mixRgbValues(baseRgb, slate, 0.32);
    else if (baseLum > 0.46) accentRgb = mixRgbValues(baseRgb, slate, 0.16);
  }

  const hoverRgb = isDark
    ? mixRgbValues(accentRgb, slate, 0.14)
    : mixRgbValues(accentRgb, slate, 0.18);
  const accentLum = luminance(accentRgb);
  const ink = accentLum > 0.58 ? '#0B1120' : '#FFFFFF';

  return {
    '--accent': `rgb(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]})`,
    '--accent-hover': `rgb(${hoverRgb[0]}, ${hoverRgb[1]}, ${hoverRgb[2]})`,
    '--accent-soft': `rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, ${isDark ? 0.18 : 0.11})`,
    '--accent-glow': `rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, ${isDark ? 0.36 : 0.32})`,
    '--accent-ink': ink,
  };
}

/**
 * Formats a vehicle's display name with its brand prefixed cleanly (avoiding duplicates).
 */
export function formatVehicleDisplayName(vehicle) {
  const name = String(vehicle?.name || '').trim();
  const brand = String(vehicle?.brand || '').trim();
  if (!brand) return name || 'My Vehicle';
  if (!name) return brand;
  if (name.toLowerCase().startsWith(brand.toLowerCase())) return name;
  return `${brand} ${name}`;
}

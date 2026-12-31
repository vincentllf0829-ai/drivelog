export const FUEL_STATION_BRANDS = [
  {
    id: 'petronas',
    name: 'Petronas',
    match: /petronas|mesra|setel/i,
    color: '#00A19C',
    bg: '#E6F6F5',
    logoUrls: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b5/Petronas_Logo.svg/250px-Petronas_Logo.svg.png',
      'https://images.seeklogo.com/logo-png/22/2/petronas-logo-png_seeklogo-221020.png',
      'https://images.seeklogo.com/logo-png/47/1/petronas-logo-png_seeklogo-474701.png',
    ],
  },
  {
    id: 'shell',
    name: 'Shell',
    match: /\bshell\b|helix|v-?power/i,
    color: '#DD1D21',
    bg: '#FFF8DB',
    logoUrls: [
      'https://thumb.wikimedia.org/wikipedia/en/thumb/e/e8/Shell_logo.svg/250px-Shell_logo.svg.png',
      'https://images.seeklogo.com/logo-png/19/2/shell-logo-png_seeklogo-196150.png',
      'https://images.seeklogo.com/logo-png/18/1/shell-logo-png_seeklogo-184167.png',
    ],
  },
  {
    id: 'petron',
    name: 'Petron',
    match: /\bpetron\b|blaze/i,
    color: '#003A8F',
    bg: '#EAF0FA',
    logoUrls: [
      'https://upload.wikimedia.org/wikipedia/ms/5/5c/Petron.png',
      'https://images.seeklogo.com/logo-png/10/2/petron-logo-png_seeklogo-108078.png',
      'https://images.seeklogo.com/logo-png/10/1/petron-logo-png_seeklogo-108079.png',
    ],
  },
  {
    id: 'caltex',
    name: 'Caltex',
    match: /\bcaltex\b|techron/i,
    color: '#E31937',
    bg: '#FCEBEC',
    logoUrls: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f6/Caltex_brand_logo.svg/330px-Caltex_brand_logo.svg.png',
      'https://images.seeklogo.com/logo-png/2/2/caltex-logo-png_seeklogo-25055.png',
      'https://images.seeklogo.com/logo-png/2/1/caltex-logo-png_seeklogo-25051.png',
    ],
  },
  {
    id: 'bhpetrol',
    name: 'BHPetrol',
    match: /bhpetrol|\bbhp\b|infiniti/i,
    color: '#F36F21',
    bg: '#FEF0E6',
    logoUrls: [
      'https://images.seeklogo.com/logo-png/23/1/bhp-petrol-logo-png_seeklogo-238851.png',
      'https://images.seeklogo.com/logo-png/1/2/bhpetrol-logo-png_seeklogo-19045.png',
      'https://images.seeklogo.com/logo-png/1/1/bhpetrol-logo-png_seeklogo-19046.png',
    ],
  },
  {
    id: 'buraqoil',
    name: 'BuraqOil',
    match: /buraq\s?oil/i,
    color: '#DC2626',
    bg: '#FEF2F2',
    logoUrls: [
      'https://buraqoil.com.my/v/wp-content/uploads/2016/03/logo.png',
      'https://buraqoil.com.my/v/wp-content/uploads/elementor/thumbs/LOGO-BURAQ-BULAT-02-oz4e7jajeaaoiv351tv9mrz33n69eyemghxc2rf30g.png',
    ],
  },
  {
    id: 'five',
    name: 'FIVE',
    match: /\bfive\b|5petrol/i,
    color: '#2563EB',
    bg: '#EEF2FF',
    logoUrls: [
      'https://play-lh.googleusercontent.com/wZN76Ig3_bamTodrTfmKepy7tp_CKO2l8276u5q1TyRGYyvCs-L101rlcwbv2c7qY88T6IZG_9Q6elmjFdK1tQ',
    ],
  },
  {
    id: 'petros',
    name: 'PETROS',
    match: /\bpetros\b|petroleum\s+sarawak/i,
    color: '#D92B2B',
    bg: '#FEF2F2',
    logoUrls: [
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/67/Petros_Logo.svg/1280px-Petros_Logo.svg.png',
      'https://upload.wikimedia.org/wikipedia/commons/6/67/Petros_Logo.svg',
    ],
  },
  {
    id: 'xcel',
    name: 'Xcel',
    match: /\bxcel\b/i,
    color: '#1C6E45',
    bg: '#ECFDF5',
    logoUrls: [
      'https://www.hockleegroup.com.my/images/xcellogo.jpg',
      'http://www.xcel.hlgoc.com/images/xcellogo.jpg',
    ],
  },
  {
    id: 'smart',
    name: 'smart',
    match: /smart\s?stream|\bsmart\b/i,
    color: '#1D4ED8',
    bg: '#EFF6FF',
    logoUrls: [
      'https://www.smartstream.my/images/logo-smartstream.png',
      'https://images.seeklogo.com/logo-png/30/1/smart-stream-logo-png_seeklogo-304098.png',
    ],
  },
];

export function detectStationBrand(name = '') {
  const s = String(name || '').trim();
  if (!s) return null;
  return FUEL_STATION_BRANDS.find((b) => b.match.test(s)) || null;
}

export function isGenericStationName(name = '') {
  const s = String(name || '').trim().toLowerCase();
  if (!s) return true;
  return [
    'petronas',
    'shell',
    'petron',
    'caltex',
    'bhpetrol',
    'bhp',
    'buraqoil',
    'five',
    'petros',
    'xcel',
    'smart',
    'other',
  ].includes(s);
}

export const QUICK_STATION_PREFIXES = [
  'Petronas',
  'Shell',
  'Petron',
  'Caltex',
  'BHPetrol',
  'BuraqOil',
  'FIVE',
  'PETROS',
  'Xcel',
  'smart',
];

/**
 * Split a combined station name like "Shell - Jalan Persisiran Perling"
 * into { brand: "Shell", area: "Jalan Persisiran Perling" }.
 */
export function splitStationBrandAndArea(fullName = '') {
  const s = String(fullName || '').trim();
  if (!s) return { brand: '', area: '' };

  const m = s.match(/^(.+?)\s*-\s*(.*)$/);
  if (m) {
    const head = m[1].trim();
    const rest = m[2].trim();
    const exact = QUICK_STATION_PREFIXES.find((b) => b.toLowerCase() === head.toLowerCase());
    if (exact) return { brand: exact, area: rest };
    const detected = detectStationBrand(head);
    if (detected) return { brand: detected.name, area: rest };
  }

  const exactWhole = QUICK_STATION_PREFIXES.find((b) => b.toLowerCase() === s.toLowerCase());
  if (exactWhole) return { brand: exactWhole, area: '' };

  return { brand: '', area: s };
}

/**
 * Combine separate brand + area name into stored display format.
 */
export function joinStationBrandAndArea(brand = '', area = '') {
  const b = String(brand || '').trim();
  const a = String(area || '').trim();
  if (b && a) return `${b} - ${a}`;
  if (b) return b;
  return a;
}

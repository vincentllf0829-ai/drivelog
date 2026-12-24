export const FUEL_STATION_BRANDS = [
  {
    id: 'petronas',
    name: 'Petronas',
    match: /petronas|mesra|setel/i,
    color: '#00A19C',
    bg: '#E6F6F5',
  },
  {
    id: 'shell',
    name: 'Shell',
    match: /\bshell\b|helix|v-?power/i,
    color: '#DD1D21',
    bg: '#FFF8DB',
  },
  {
    id: 'petron',
    name: 'Petron',
    match: /\bpetron\b|blaze/i,
    color: '#003A8F',
    bg: '#EAF0FA',
  },
  {
    id: 'caltex',
    name: 'Caltex',
    match: /\bcaltex\b|techron/i,
    color: '#E31937',
    bg: '#FCEBEC',
  },
  {
    id: 'bhpetrol',
    name: 'BHPetrol',
    match: /bhpetrol|\bbhp\b|infiniti/i,
    color: '#F36F21',
    bg: '#FEF0E6',
  },
  {
    id: 'five',
    name: 'Five',
    match: /\bfive\b/i,
    color: '#D71920',
    bg: '#FDECEC',
  },
  {
    id: 'mobil',
    name: 'Mobil',
    match: /\bmobil\b|\besso\b/i,
    color: '#D71920',
    bg: '#FDECEC',
  },
  {
    id: 'total',
    name: 'TotalEnergies',
    match: /\btotal\b|totalenergies/i,
    color: '#ED1C24',
    bg: '#FDECEC',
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
  return ['petronas', 'shell', 'petron', 'caltex', 'bhpetrol', 'bhp', 'five', 'esso', 'mobil', 'totalenergies', 'other'].includes(s);
}

const STATION_INITIAL_MAP = {
  s: 'Shell',
  p: 'Petronas',
  c: 'Caltex',
  b: 'BHPetrol',
  f: 'Five',
  m: 'Mobil',
  e: 'Esso',
  t: 'TotalEnergies',
};

export const QUICK_STATION_PREFIXES = [
  'Shell',
  'Petronas',
  'Petron',
  'Caltex',
  'BHPetrol',
  'Five',
  'Mobil',
  'Esso',
  'TotalEnergies',
];

/**
 * When typing the first letter of a fuel station brand into an empty field
 * (e.g. "s" or "S"), auto-expand to "Shell - " so user can type the area name.
 * Never triggers while deleting/backspacing or after text already exists.
 */
export function expandStationBrandPrefix(nextValue = '', prevValue = '') {
  const prev = String(prevValue || '');
  const next = String(nextValue || '');
  if (prev.trim().length > 0) return null;
  if (next.length !== 1) return null;
  const brand = STATION_INITIAL_MAP[next.toLowerCase()];
  if (!brand) return null;
  return `${brand} - `;
}

/**
 * Swap or insert a station brand prefix while preserving any typed area name.
 */
export function swapStationBrandPrefix(currentValue = '', brandName = '') {
  const brand = String(brandName || '').trim();
  if (!brand) return String(currentValue || '');
  const cur = String(currentValue || '').trim();
  if (!cur) return `${brand} - `;

  const m = cur.match(/^(.+?)\s*-\s*(.*)$/);
  if (m) {
    const head = m[1].trim();
    const rest = m[2].trim();
    if (isGenericStationName(head) || detectStationBrand(head)) {
      return rest ? `${brand} - ${rest}` : `${brand} - `;
    }
  }
  if (isGenericStationName(cur) || cur.length === 1) {
    return `${brand} - `;
  }
  return `${brand} - ${cur}`;
}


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
  return ['petronas', 'shell', 'petron', 'caltex', 'bhpetrol', 'bhp', 'five', 'esso', 'mobil', 'other'].includes(s);
}

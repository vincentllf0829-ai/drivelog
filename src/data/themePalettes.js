export const DEFAULT_PALETTE_ID = 'oatmeal';

export const THEME_PALETTES = [
  {
    id: 'oatmeal',
    nativeMood: 'light',
    labels: { zh: '静奢', en: 'Oatmeal', ms: 'Oat' },
    fullLabels: { zh: '静奢手账风', en: 'Quiet Oat', ms: 'Jurnal Oat' },
    dot: 'linear-gradient(135deg, #D97706 0%, #92400E 100%)',
    ring: '#B45309',
    hero: {
      light: {
        bg: 'linear-gradient(135deg, #B45309 0%, #92400E 54%, #451A03 100%)',
        ink: '#FFFBEB',
        border: 'rgba(254, 243, 199, 0.34)',
        glow: 'rgba(180, 83, 9, 0.28)',
      },
      dark: {
        bg: 'linear-gradient(135deg, #92400E 0%, #5C280B 56%, #291206 100%)',
        ink: '#FEF3C7',
        border: 'rgba(253, 230, 138, 0.28)',
        glow: 'rgba(217, 119, 6, 0.24)',
      },
    },
  },
  {
    id: 'minimal',
    nativeMood: 'light',
    labels: { zh: '极简', en: 'Minimal', ms: 'Minimal' },
    fullLabels: { zh: '理性极简风', en: 'Frost Minimal', ms: 'Minimal Sejuk' },
    dot: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
    ring: '#2563EB',
    hero: {
      light: {
        bg: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 54%, #1E3A8A 100%)',
        ink: '#FFFFFF',
        border: 'rgba(191, 219, 254, 0.38)',
        glow: 'rgba(37, 99, 235, 0.3)',
      },
      dark: {
        bg: 'linear-gradient(135deg, #1D4ED8 0%, #1E3A8A 58%, #0F172A 100%)',
        ink: '#EFF6FF',
        border: 'rgba(147, 197, 253, 0.3)',
        glow: 'rgba(37, 99, 235, 0.3)',
      },
    },
  },
  {
    id: 'obsidian',
    nativeMood: 'dark',
    labels: { zh: '黑金', en: 'Obsidian', ms: 'Emas' },
    fullLabels: { zh: '黑金私行风', en: 'Obsidian Gold', ms: 'Obsidian Emas' },
    dot: 'linear-gradient(135deg, #E7C866 0%, #8C6D1F 100%)',
    ring: '#D4AF37',
    hero: {
      dark: {
        bg: 'linear-gradient(135deg, #27241D 0%, #181716 55%, #0D0D10 100%)',
        ink: '#FBF3D5',
        border: 'rgba(212, 175, 55, 0.42)',
        glow: 'rgba(212, 175, 55, 0.2)',
      },
      light: {
        bg: 'linear-gradient(135deg, #27241D 0%, #151412 58%, #0C0D10 100%)',
        ink: '#FBF3D5',
        border: 'rgba(212, 175, 55, 0.44)',
        glow: 'rgba(161, 126, 28, 0.24)',
      },
    },
  },
  {
    id: 'sage',
    nativeMood: 'light',
    labels: { zh: '森系', en: 'Sage', ms: 'Rimba' },
    fullLabels: { zh: '治愈森系风', en: 'Sage Forest', ms: 'Rimba Tenang' },
    dot: 'linear-gradient(135deg, #528C6B 0%, #3D6B52 60%, #D97757 100%)',
    ring: '#3D6B52',
    hero: {
      light: {
        bg: 'linear-gradient(135deg, #4E8266 0%, #3D6B52 54%, #20392B 100%)',
        ink: '#F3F7F4',
        border: 'rgba(217, 119, 87, 0.34)',
        glow: 'rgba(61, 107, 82, 0.28)',
      },
      dark: {
        bg: 'linear-gradient(135deg, #3D6B52 0%, #264434 56%, #13221A 100%)',
        ink: '#F0F6F2',
        border: 'rgba(167, 212, 186, 0.28)',
        glow: 'rgba(61, 107, 82, 0.28)',
      },
    },
  },
  {
    id: 'cyber',
    nativeMood: 'dark',
    labels: { zh: '先锋', en: 'Cyber', ms: 'Siber' },
    fullLabels: { zh: '先锋潮流风', en: 'Slate Cyber', ms: 'Siber Pudina' },
    dot: 'linear-gradient(135deg, #00E599 0%, #059669 100%)',
    ring: '#00E599',
    hero: {
      dark: {
        bg: 'linear-gradient(135deg, #0A3D2E 0%, #141B20 52%, #0D0F13 100%)',
        ink: '#FFFFFF',
        border: 'rgba(0, 229, 153, 0.44)',
        glow: 'rgba(0, 229, 153, 0.2)',
      },
      light: {
        bg: 'linear-gradient(135deg, #00A870 0%, #0D5C43 56%, #111827 100%)',
        ink: '#FFFFFF',
        border: 'rgba(0, 229, 153, 0.38)',
        glow: 'rgba(0, 185, 122, 0.28)',
      },
    },
  },
];

const LEGACY_PALETTE_MAP = {
  emerald: 'sage',
  carbon: 'obsidian',
  cobalt: 'minimal',
  copper: 'oatmeal',
  aurora: 'cyber',
};

const PALETTE_MAP = Object.fromEntries(THEME_PALETTES.map((p) => [p.id, p]));

export function normalizePaletteId(value) {
  if (typeof value !== 'string') return DEFAULT_PALETTE_ID;
  if (PALETTE_MAP[value]) return value;
  if (LEGACY_PALETTE_MAP[value]) return LEGACY_PALETTE_MAP[value];
  return DEFAULT_PALETTE_ID;
}

export function getPaletteById(value) {
  return PALETTE_MAP[normalizePaletteId(value)] || THEME_PALETTES[0];
}

export function getPaletteNativeMood(value) {
  return getPaletteById(value).nativeMood || 'light';
}

export function getPaletteLabel(value, lang = 'zh') {
  const p = getPaletteById(value);
  return p.fullLabels?.[lang] || p.labels[lang] || p.labels.zh;
}

export function getPaletteHeroStyle(value, theme = null) {
  const p = getPaletteById(value);
  const effectiveTheme = theme || p.nativeMood || 'light';
  const h = effectiveTheme === 'dark' ? p.hero.dark : p.hero.light;
  return {
    background: h.bg,
    color: h.ink,
    borderColor: h.border,
    '--hero-glow': h.glow,
  };
}

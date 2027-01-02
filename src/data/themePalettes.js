export const DEFAULT_PALETTE_ID = 'emerald';

export const THEME_PALETTES = [
  {
    id: 'emerald',
    labels: { zh: '碧海青', en: 'Emerald', ms: 'Zamrud' },
    dot: 'linear-gradient(135deg, #2dd4bf, #0b7a75)',
    ring: '#0d9488',
    hero: {
      light: {
        bg: 'linear-gradient(135deg, #18a99e 0%, #0b7a75 52%, #074f4c 100%)',
        ink: '#ffffff',
        border: 'rgba(255, 255, 255, 0.28)',
        glow: 'rgba(11, 122, 117, 0.42)',
      },
      dark: {
        bg: 'linear-gradient(135deg, #139b92 0%, #0b6461 52%, #08373a 100%)',
        ink: '#f0fdfa',
        border: 'rgba(94, 234, 212, 0.34)',
        glow: 'rgba(20, 184, 166, 0.38)',
      },
    },
  },
  {
    id: 'carbon',
    labels: { zh: '钛金', en: 'Titanium', ms: 'Titanium' },
    dot: 'linear-gradient(135deg, #fbbf24, #27272a)',
    ring: '#d97706',
    hero: {
      light: {
        bg: 'linear-gradient(135deg, #3f3a36 0%, #23201e 55%, #12100f 100%)',
        ink: '#fef3c7',
        border: 'rgba(251, 191, 36, 0.36)',
        glow: 'rgba(180, 83, 9, 0.34)',
      },
      dark: {
        bg: 'linear-gradient(135deg, #322c26 0%, #1d1916 55%, #110f0d 100%)',
        ink: '#fef3c7',
        border: 'rgba(251, 191, 36, 0.35)',
        glow: 'rgba(245, 158, 11, 0.3)',
      },
    },
  },
  {
    id: 'cobalt',
    labels: { zh: '湛蓝', en: 'Cobalt', ms: 'Kobalt' },
    dot: 'linear-gradient(135deg, #38bdf8, #1d4ed8)',
    ring: '#2563eb',
    hero: {
      light: {
        bg: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 56%, #1e3a8a 100%)',
        ink: '#ffffff',
        border: 'rgba(191, 219, 254, 0.38)',
        glow: 'rgba(37, 99, 235, 0.42)',
      },
      dark: {
        bg: 'linear-gradient(135deg, #2563eb 0%, #1e40af 56%, #0f172a 100%)',
        ink: '#eff6ff',
        border: 'rgba(147, 197, 253, 0.36)',
        glow: 'rgba(37, 99, 235, 0.42)',
      },
    },
  },
  {
    id: 'copper',
    labels: { zh: '古铜', en: 'Copper', ms: 'Tembaga' },
    dot: 'linear-gradient(135deg, #fb923c, #9a3412)',
    ring: '#ea580c',
    hero: {
      light: {
        bg: 'linear-gradient(135deg, #f97316 0%, #c2410c 55%, #7c2d12 100%)',
        ink: '#fff7ed',
        border: 'rgba(254, 215, 170, 0.4)',
        glow: 'rgba(234, 88, 12, 0.38)',
      },
      dark: {
        bg: 'linear-gradient(135deg, #c2410c 0%, #7c2d12 58%, #2e1208 100%)',
        ink: '#ffedd5',
        border: 'rgba(253, 186, 116, 0.34)',
        glow: 'rgba(234, 88, 12, 0.36)',
      },
    },
  },
  {
    id: 'aurora',
    labels: { zh: '靛紫', en: 'Aurora', ms: 'Indigo' },
    dot: 'linear-gradient(135deg, #c4b5fd, #4f46e5)',
    ring: '#6366f1',
    hero: {
      light: {
        bg: 'linear-gradient(135deg, #818cf8 0%, #4f46e5 52%, #312e81 100%)',
        ink: '#ffffff',
        border: 'rgba(221, 214, 254, 0.38)',
        glow: 'rgba(79, 70, 229, 0.42)',
      },
      dark: {
        bg: 'linear-gradient(135deg, #6366f1 0%, #4338ca 52%, #1e1b4b 100%)',
        ink: '#f5f3ff',
        border: 'rgba(196, 181, 253, 0.36)',
        glow: 'rgba(99, 102, 241, 0.4)',
      },
    },
  },
];

const PALETTE_MAP = Object.fromEntries(THEME_PALETTES.map((p) => [p.id, p]));

export function normalizePaletteId(value) {
  if (typeof value === 'string' && PALETTE_MAP[value]) return value;
  return DEFAULT_PALETTE_ID;
}

export function getPaletteById(value) {
  return PALETTE_MAP[normalizePaletteId(value)] || THEME_PALETTES[0];
}

export function getPaletteLabel(value, lang = 'zh') {
  const p = getPaletteById(value);
  return p.labels[lang] || p.labels.zh;
}

export function getPaletteHeroStyle(value, theme = 'light') {
  const p = getPaletteById(value);
  const h = theme === 'dark' ? p.hero.dark : p.hero.light;
  return {
    background: h.bg,
    color: h.ink,
    borderColor: h.border,
    '--hero-glow': h.glow,
  };
}

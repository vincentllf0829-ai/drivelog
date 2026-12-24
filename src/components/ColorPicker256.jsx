import { useState, useMemo } from 'react';
import { Palette, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { VEHICLE_COLORS } from '../constants';

function hslToHex(h, s, l) {
  const s1 = s / 100;
  const l1 = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s1 * Math.min(l1, 1 - l1);
  const f = (n) =>
    l1 - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x) =>
    Math.round(255 * x)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`.toUpperCase();
}

/**
 * Generates a harmonious 256-color swatch grid (16 columns × 16 rows):
 * - 15 rows × 16 hues spanning deep rich shades → vibrant mids → soft pastels (240 colors)
 * - 1 row × 16 grayscale ramp from deep obsidian black to crisp light silver (16 colors)
 */
export function buildPalette256() {
  const colors = [];
  const hues = Array.from({ length: 16 }, (_, i) => Math.round((i * 360) / 16));
  const levels = [
    [68, 18],
    [76, 24],
    [82, 30],
    [86, 36],
    [88, 42],
    [85, 48],
    [80, 54],
    [74, 60],
    [72, 66],
    [68, 72],
    [64, 78],
    [52, 32],
    [46, 44],
    [40, 56],
    [32, 68],
  ];

  for (const [s, l] of levels) {
    for (const h of hues) {
      colors.push(hslToHex(h, s, l));
    }
  }

  // 16 grayscale shades (row 16)
  for (let i = 0; i < 16; i++) {
    const v = Math.round((i * 238) / 15 + 10);
    const hex = v.toString(16).padStart(2, '0').toUpperCase();
    colors.push(`#${hex}${hex}${hex}`);
  }

  return colors; // exact 256 colors
}

const PALETTE_256 = buildPalette256();

export default function ColorPicker256({ value, onChange, t }) {
  const [expanded, setExpanded] = useState(false);
  const [hexDraft, setHexDraft] = useState(value || '#0B7A75');

  const normalized = (value || '#0B7A75').toUpperCase();
  const isPreset = useMemo(
    () => VEHICLE_COLORS.some((c) => c.toUpperCase() === normalized),
    [normalized]
  );

  const pickColor = (hex) => {
    const up = hex.toUpperCase();
    setHexDraft(up);
    onChange(up);
  };

  const handleHexInput = (e) => {
    const raw = e.target.value.toUpperCase();
    setHexDraft(raw);
    if (/^#[0-9A-F]{6}$/.test(raw)) {
      onChange(raw);
    }
  };

  return (
    <div className="field">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <label className="field-label">{t('vehicleColor')}</label>
        <span className="num" style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 4,
              background: normalized,
              border: '1px solid var(--border-strong)',
              display: 'inline-block',
            }}
          />
          {normalized}
        </span>
      </div>

      {/* Quick presets + 256-color toggle */}
      <div className="swatch-row" style={{ alignItems: 'center' }}>
        {VEHICLE_COLORS.map((c) => {
          const active = c.toUpperCase() === normalized;
          return (
            <button
              key={c}
              type="button"
              className={`color-swatch ${active ? 'active' : ''}`}
              style={{ background: c }}
              onClick={() => pickColor(c)}
              aria-label={c}
            >
              {active && <Check size={14} color="#fff" strokeWidth={3} />}
            </button>
          );
        })}

        {!isPreset && (
          <button
            type="button"
            className="color-swatch active"
            style={{ background: normalized }}
            onClick={() => setExpanded((v) => !v)}
            aria-label={normalized}
            title={normalized}
          >
            <Check size={14} color="#fff" strokeWidth={3} />
          </button>
        )}

        <button
          type="button"
          id="toggle-256-colors-btn"
          className={`btn btn-secondary btn-sm ${expanded ? 'active-pill' : ''}`}
          style={{
            padding: '6px 10px',
            borderRadius: 999,
            border: expanded ? '1.5px solid var(--accent)' : '1.5px solid var(--border)',
            background: expanded ? 'var(--accent-soft)' : 'var(--bg)',
            color: expanded ? 'var(--accent)' : 'var(--text-secondary)',
            fontSize: 12,
          }}
          onClick={() => {
            setHexDraft(normalized);
            setExpanded((v) => !v);
          }}
        >
          <Palette size={14} />
          <span>{t('colorPalette256')}</span>
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* Expandable 256-color swatch grid + custom color picker */}
      {expanded && (
        <div className="palette-256-panel">
          <div className="palette-256-grid" role="listbox" aria-label={t('colorPalette256')}>
            {PALETTE_256.map((hex, idx) => {
              const active = hex === normalized;
              return (
                <button
                  key={`${hex}_${idx}`}
                  type="button"
                  role="option"
                  aria-selected={active}
                  aria-label={hex}
                  title={hex}
                  className={`palette-cell ${active ? 'active' : ''}`}
                  style={{ background: hex }}
                  onClick={() => pickColor(hex)}
                />
              );
            })}
          </div>

          <div className="palette-custom-row">
            <label className="palette-native-wrap" title={t('customColor')}>
              <input
                type="color"
                value={/^#[0-9A-F]{6}$/.test(normalized) ? normalized : '#0B7A75'}
                onChange={(e) => pickColor(e.target.value)}
              />
              <span style={{ fontSize: 12.5, fontWeight: 700 }}>{t('customColor')}</span>
            </label>
            <input
              type="text"
              className="input num"
              value={hexDraft}
              onChange={handleHexInput}
              maxLength={7}
              placeholder="#0B7A75"
              style={{ width: 106, minHeight: 36, height: 36, padding: '6px 10px', fontSize: 13 }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

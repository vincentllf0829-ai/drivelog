import { useState, useMemo } from 'react';
import { X, Search, Check, Plus, PenLine } from 'lucide-react';
import { CAR_BRANDS, POPULAR_BRANDS } from '../data/carBrands';
import BrandLogo from './BrandLogo';

export default function BrandPickerModal({ value, t, onSelect, onSelectOther, onClose }) {
  const [query, setQuery] = useState('');

  const trimmed = query.trim();
  const filtered = useMemo(() => {
    const q = trimmed.toLowerCase();
    if (!q) return CAR_BRANDS;
    const prefixMatches = CAR_BRANDS.filter((b) => b.name.toLowerCase().startsWith(q));
    if (q.length <= 2) {
      return prefixMatches.length > 0
        ? prefixMatches
        : CAR_BRANDS.filter((b) => b.name.toLowerCase().includes(q));
    }
    const subMatches = CAR_BRANDS.filter(
      (b) => !b.name.toLowerCase().startsWith(q) && b.name.toLowerCase().includes(q)
    );
    return [...prefixMatches, ...subMatches];
  }, [trimmed]);

  const exactMatch = useMemo(
    () => CAR_BRANDS.some((b) => b.name.toLowerCase() === trimmed.toLowerCase()),
    [trimmed]
  );

  const selectedKey = (value || '').trim().toLowerCase();

  return (
    <div className="modal-backdrop" style={{ zIndex: 95 }} onClick={onClose}>
      <div
        className="modal-sheet brand-picker-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">{t('selectBrandTitle')}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '12px 18px 8px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div className="search-box" style={{ height: 42 }}>
            <Search size={17} color="var(--text-muted)" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchBrandPh')}
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear">
                <X size={16} color="var(--text-muted)" />
              </button>
            )}
          </div>
        </div>

        <div className="modal-body" style={{ padding: '10px 14px calc(18px + env(safe-area-inset-bottom))', gap: 10 }}>
          {/* Custom brand shortcut when searching */}
          {trimmed && !exactMatch && (
            <button
              type="button"
              className="brand-row"
              onClick={() => onSelect(trimmed)}
              style={{ background: 'var(--accent-soft)', borderColor: 'rgba(11, 122, 117, 0.25)' }}
            >
              <span
                className="brand-logo-box"
                style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--accent)', color: 'var(--accent-ink)' }}
              >
                <Plus size={18} />
              </span>
              <span style={{ flex: 1, fontWeight: 700, fontSize: 14, color: 'var(--accent)' }}>
                {t('useCustomBrand')}: &ldquo;{trimmed}&rdquo;
              </span>
            </button>
          )}

          {/* Popular section (only when search is empty) */}
          {!trimmed && (
            <div>
              <div className="section-label" style={{ paddingTop: 2 }}>{t('popularBrands')}</div>
              <div className="brand-popular-grid">
                {POPULAR_BRANDS.map((b) => {
                  const active = b.name.toLowerCase() === selectedKey;
                  return (
                    <button
                      key={`pop_${b.slug}`}
                      type="button"
                      className={`brand-tile ${active ? 'active' : ''}`}
                      onClick={() => onSelect(b.name)}
                    >
                      <BrandLogo brand={b} size={38} />
                      <span className="brand-tile-name">{b.name}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  id="brand-other-tile"
                  className="brand-tile"
                  onClick={() => onSelectOther('')}
                >
                  <span
                    className="brand-logo-box"
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: 'var(--accent-soft)',
                      color: 'var(--accent)',
                    }}
                  >
                    <PenLine size={18} />
                  </span>
                  <span className="brand-tile-name" style={{ color: 'var(--accent)' }}>
                    {t('otherBrand')}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Full A–Z list */}
          <div>
            {!trimmed && (
              <div className="section-label" style={{ paddingTop: 6 }}>
                {t('allBrands')} ({CAR_BRANDS.length})
              </div>
            )}
            <div className="brand-list">
              {filtered.map((b) => {
                const active = b.name.toLowerCase() === selectedKey;
                return (
                  <button
                    key={b.slug}
                    type="button"
                    className={`brand-row ${active ? 'active' : ''}`}
                    onClick={() => onSelect(b.name)}
                  >
                    <BrandLogo brand={b} size={40} />
                    <span className="brand-row-name">{b.name}</span>
                    {active && <Check size={17} color="var(--accent)" />}
                  </button>
                );
              })}

              {/* Explicit "Other" option at bottom of list */}
              <button
                type="button"
                id="brand-other-row"
                className="brand-row"
                onClick={() => onSelectOther(trimmed)}
              >
                <span
                  className="brand-logo-box"
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: 'var(--accent-soft)',
                    color: 'var(--accent)',
                  }}
                >
                  <PenLine size={18} />
                </span>
                <span className="brand-row-name" style={{ color: 'var(--accent)' }}>
                  {t('otherBrandOption')}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

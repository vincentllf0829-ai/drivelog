import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Search, X } from 'lucide-react';

function getCatLabel(c, lang) {
  if (!c) return '';
  if (lang === 'en') return c.en || c.zh || c.name || '';
  if (lang === 'ms') return c.ms || c.en || c.zh || c.name || '';
  return c.zh || c.en || c.name || '';
}

export default function CategoryPickerSheet(props) {
  if (!props.open) return null;
  return <CategoryPickerSheetBody {...props} />;
}

function CategoryPickerSheetBody({
  title,
  categories = [],
  builtinIds = null,
  selectedIds = [],
  multi = true,
  lang = 'zh',
  t,
  onToggle,
  onSelectSingle,
  onClose,
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'builtin' | 'custom' | 'selected'
  const searchRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  const builtinSet = useMemo(() => {
    if (builtinIds instanceof Set) return builtinIds;
    return new Set(Array.isArray(builtinIds) ? builtinIds : []);
  }, [builtinIds]);

  const selectedSet = useMemo(() => new Set(selectedIds || []), [selectedIds]);

  const hasCustom = useMemo(() => {
    if (builtinSet.size === 0) return false;
    return categories.some((c) => !builtinSet.has(c.id));
  }, [categories, builtinSet]);

  const builtinCount = useMemo(
    () => (builtinSet.size > 0 ? categories.filter((c) => builtinSet.has(c.id)).length : categories.length),
    [categories, builtinSet]
  );

  const customCount = useMemo(
    () => (builtinSet.size > 0 ? categories.filter((c) => !builtinSet.has(c.id)).length : 0),
    [categories, builtinSet]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories.filter((c) => {
      if (filter === 'builtin' && builtinSet.size > 0 && !builtinSet.has(c.id)) return false;
      if (filter === 'custom' && builtinSet.size > 0 && builtinSet.has(c.id)) return false;
      if (filter === 'selected' && !selectedSet.has(c.id)) return false;
      if (!q) return true;
      return [c.zh, c.en, c.ms, c.name, c.id]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [categories, query, filter, builtinSet, selectedSet]);

  const filterTabs = [
    { id: 'all', label: `${t('catFilterAll')} (${categories.length})` },
    ...(hasCustom
      ? [
          { id: 'builtin', label: `${t('catFilterBuiltin')} (${builtinCount})` },
          { id: 'custom', label: `${t('catFilterCustom')} (${customCount})` },
        ]
      : []),
    ...(multi ? [{ id: 'selected', label: `${t('catFilterSelected')} (${selectedSet.size})` }] : []),
  ];

  return (
    <div
      className="modal-backdrop cat-picker-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          e.stopPropagation();
          onClose?.();
        }
      }}
    >
      <div className="modal-sheet cat-picker-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="cat-picker-handle-wrap" aria-hidden="true">
          <div className="cat-picker-handle" />
        </div>

        <div className="cat-picker-header">
          <h3 className="cat-picker-title">{title}</h3>
          <button
            type="button"
            className="cat-picker-close-btn"
            onClick={onClose}
            aria-label={t('close')}
          >
            <X size={16} />
          </button>
        </div>

        <div className="cat-picker-controls">
          <div className="cat-picker-search-wrap">
            <Search size={15} className="cat-picker-search-icon" />
            <input
              ref={searchRef}
              type="text"
              className="cat-picker-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('catSearchPh')}
              autoComplete="off"
            />
            {query && (
              <button
                type="button"
                className="cat-picker-search-clear"
                onClick={() => {
                  setQuery('');
                  searchRef.current?.focus();
                }}
                aria-label={t('catClearBtn')}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {filterTabs.length > 1 && (
            <div className="cat-picker-filter-row" role="tablist">
              {filterTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  className={`cat-picker-filter-pill ${filter === tab.id ? 'active' : ''}`}
                  onClick={() => setFilter(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="cat-picker-list">
          {filtered.length === 0 ? (
            <div className="cat-picker-empty">{t('catSearchEmpty')}</div>
          ) : (
            filtered.map((c) => {
              const active = selectedSet.has(c.id);
              const isCustom = builtinSet.size > 0 && !builtinSet.has(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`cat-picker-item ${active ? 'active' : ''}`}
                  onClick={() => {
                    if (multi) {
                      onToggle?.(c.id);
                    } else {
                      onSelectSingle?.(c.id);
                      onClose?.();
                    }
                  }}
                >
                  <span
                    className="cat-picker-dot"
                    style={{ background: c.color || 'var(--accent)' }}
                  />
                  <span className="cat-picker-item-label">{getCatLabel(c, lang)}</span>
                  {isCustom && <span className="cat-picker-custom-badge">{t('catCustomTag')}</span>}
                  <span className={`cat-picker-check ${multi ? 'square' : 'circle'} ${active ? 'on' : ''}`}>
                    {active && <Check size={13} strokeWidth={3} />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {multi && (
          <div className="cat-picker-footer">
            <span className="cat-picker-selected-count num">
              {t('catSelectedCount').replace('{n}', String(selectedSet.size))}
            </span>
            <button
              type="button"
              id="cat-picker-confirm-btn"
              className="btn btn-primary cat-picker-confirm-btn"
              onClick={onClose}
            >
              {t('catConfirmBtn')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

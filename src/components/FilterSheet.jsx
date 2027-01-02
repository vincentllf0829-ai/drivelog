import { useState } from 'react';
import { X, Paperclip } from 'lucide-react';
import { DEFAULT_FILTER_STATE, formatShortDayLabel, getLatestMondayIso } from '../utils/calculations';
import DatePickerField from './DatePickerField';

export default function FilterSheet(props) {
  if (!props.open) return null;
  return <FilterSheetContent {...props} />;
}

function FilterSheetContent({
  value,
  onConfirm,
  onClose,
  defaultState = DEFAULT_FILTER_STATE,
  showCategory = true,
  showReceiptToggle = true,
  lang = 'zh',
  t,
}) {
  const [draft, setDraft] = useState(() => ({ ...defaultState, ...(value || {}) }));
  const [dateError, setDateError] = useState('');
  const [shaking, setShaking] = useState(false);

  const isEn = lang === 'en';
  const mondayLabel = formatShortDayLabel(getLatestMondayIso(), lang);

  const periodOptions = [
    { id: 'all', label: t('filterAllTime') },
    { id: 'this_week', label: `${t('filterThisWeek')} (${mondayLabel}~)` },
    { id: 'last_week', label: t('filterLastWeek') },
    { id: 'this_month', label: t('filterThisMonth') },
    { id: 'last_month', label: t('filterLastMonth') },
    { id: '3m', label: t('filter3M') },
    { id: 'this_year', label: t('filterThisYear') },
  ];

  const categoryOptions = [
    { id: 'all', label: t('filterAll') },
    { id: 'income', label: t('typeIncome') },
    { id: 'spend', label: t('filterSpend') },
    { id: 'refuel', label: t('typeRefuel') },
    { id: 'service', label: t('typeService') },
    { id: 'expense', label: t('typeExpense') },
  ];

  const hasCustomDates = Boolean(draft.customStart || draft.customEnd);

  const triggerShake = () => {
    setShaking(false);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(60); } catch {}
    }
    requestAnimationFrame(() => setShaking(true));
  };

  const patchDraft = (patch) => {
    if ('customStart' in patch || 'customEnd' in patch || 'period' in patch) {
      setDateError('');
    }
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleResetDraft = () => {
    setDateError('');
    setDraft({ ...defaultState });
  };

  const handleConfirm = () => {
    const start = draft.customStart || '';
    const end = draft.customEnd || '';
    if (start && end && end < start) {
      setDateError(t('filterDateRangeError'));
      triggerShake();
      return;
    }
    setDateError('');
    onConfirm({
      ...defaultState,
      ...draft,
      customStart: start,
      customEnd: end,
      period: start || end ? 'all' : draft.period || defaultState.period,
    });
  };

  return (
    <div
      className="modal-backdrop modal-center"
      style={{ zIndex: 90 }}
      onClick={onClose}
    >
      <div
        className={`modal-sheet modal-center-sheet ${shaking ? 'modal-shake' : ''}`}
        id="shared-filter-sheet"
        onAnimationEnd={() => setShaking(false)}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">{t('filterTitle')}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={t('close')}
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body" style={{ gap: 18 }}>
          <div className="field">
            <label className="field-label">{t('filterPeriod')}</label>
            <div className="pill-grid">
              {periodOptions.map((opt) => {
                const active = !hasCustomDates && draft.period === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    id={`filter-period-${opt.id}`}
                    className={`choice-pill ${active ? 'active' : ''}`}
                    onClick={() => patchDraft({ period: opt.id, customStart: '', customEnd: '' })}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field">
            <label className="field-label">{t('filterCustomRange')}</label>
            <div className="field-grid-2">
              <div className="field">
                <label className="field-label" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {t('filterStartDate')}
                </label>
                <DatePickerField
                  id="filter-start-date-picker"
                  value={draft.customStart || ''}
                  lang={lang}
                  allowClear
                  hasError={Boolean(dateError)}
                  placeholder={isEn ? 'Start date' : lang === 'ms' ? 'Pilih tarikh mula' : '选择开始日期'}
                  onChange={(next) => patchDraft({ customStart: next, period: 'all' })}
                />
              </div>
              <div className="field">
                <label className="field-label" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {t('filterEndDate')}
                </label>
                <DatePickerField
                  id="filter-end-date-picker"
                  value={draft.customEnd || ''}
                  lang={lang}
                  allowClear
                  hasError={Boolean(dateError)}
                  placeholder={isEn ? 'End date' : lang === 'ms' ? 'Pilih tarikh tamat' : '选择结束日期'}
                  onChange={(next) => patchDraft({ customEnd: next, period: 'all' })}
                />
              </div>
            </div>
            {dateError && (
              <span className="field-error-text" id="filter-date-range-error">
                {dateError}
              </span>
            )}
          </div>

          {showCategory && (
            <div className="field">
              <label className="field-label">{t('category')}</label>
              <div className="pill-grid">
                {categoryOptions.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`choice-pill ${draft.type === f.id ? 'active' : ''}`}
                    onClick={() => patchDraft({ type: f.id })}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {showReceiptToggle && (
            <button
              type="button"
              className={`toggle-row ${draft.hasReceipt ? 'active' : ''}`}
              onClick={() => patchDraft({ hasReceipt: !draft.hasReceipt })}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                padding: '12px 14px',
                borderRadius: 12,
                border: `1px solid ${draft.hasReceipt ? 'var(--accent)' : 'var(--border)'}`,
                background: draft.hasReceipt ? 'var(--accent-soft)' : 'var(--surface-2)',
                color: 'var(--text)',
                fontWeight: 600,
                fontSize: 13.5,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Paperclip size={15} color={draft.hasReceipt ? 'var(--accent)' : 'var(--text-muted)'} />
                {t('filterReceiptOnly')}
              </span>
              <span
                style={{
                  width: 38,
                  height: 22,
                  borderRadius: 999,
                  background: draft.hasReceipt ? 'var(--accent)' : 'var(--border-strong)',
                  position: 'relative',
                  transition: 'background 0.2s',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    top: 2,
                    left: draft.hasReceipt ? 18 : 2,
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    background: '#fff',
                    transition: 'left 0.2s',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                  }}
                />
              </span>
            </button>
          )}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            id="filter-reset-btn"
            className="btn btn-secondary"
            style={{ flex: 1 }}
            onClick={handleResetDraft}
          >
            {t('filterReset')}
          </button>
          <button
            type="button"
            id="filter-confirm-btn"
            className="btn btn-primary"
            style={{ flex: 1.4 }}
            onClick={handleConfirm}
          >
            {t('filterConfirm')}
          </button>
        </div>
      </div>
    </div>
  );
}

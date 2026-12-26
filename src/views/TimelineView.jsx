import { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Fuel,
  Receipt,
  Wrench,
  TrendingUp,
  Paperclip,
  SlidersHorizontal,
  X,
  ArrowUp,
} from 'lucide-react';
import {
  formatEconomy,
  formatMoney,
  formatNumber,
  formatDuration,
  getEconomyUnitLabel,
  monthKey,
  formatMonthLabel,
} from '../utils/calculations';
import { getCategoryMeta, getFuelTagClass, getIncomeRecordTitle, getIncomeBreakdownEntries, isNonTripIncomePlatform } from '../constants';
import StationLogo from '../components/StationLogo';

const PAGE_SIZE = 50;

const DEFAULT_FILTER = {
  type: 'all',
  period: 'all',
  month: '',
  hasReceipt: false,
};

function getCurrentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getLastMonthKey() {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function getMonthsAgoStartIso(months) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setMonth(d.getMonth() - months);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatRowDateParts(dateStr, lang = 'zh') {
  if (!dateStr || dateStr.length < 10) return { day: '—', sub: '' };
  const day = dateStr.slice(8, 10);
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return { day, sub: '' };
  const weekdaysZh = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const weekdaysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const sub = lang === 'en' ? weekdaysEn[d.getDay()] : weekdaysZh[d.getDay()];
  return { day, sub };
}

export default function TimelineView({
  refuels,
  refuelStats,
  expenses,
  incomes,
  receipts,
  query = '',
  filterState,
  onChangeFilterState,
  settings,
  lang,
  t,
  onEditRecord,
}) {
  const [localFilter, setLocalFilter] = useState(DEFAULT_FILTER);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [showTopBtn, setShowTopBtn] = useState(false);

  const activeFilter = filterState || localFilter;
  const setFilterState = onChangeFilterState || setLocalFilter;

  const updateFilter = (patch) => {
    setFilterState((prev) => ({ ...(prev || DEFAULT_FILTER), ...patch }));
  };

  const resetAllFilters = () => {
    setFilterState({ ...DEFAULT_FILTER });
  };

  const filter = activeFilter.type || 'all';
  const period = activeFilter.period || 'all';
  const selectedMonth = activeFilter.month || '';
  const hasReceiptOnly = Boolean(activeFilter.hasReceipt);

  // Reset pagination when filters or search change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filter, period, selectedMonth, hasReceiptOnly, query]);

  // Show floating TOP button after scrolling down or near the bottom
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const docH = document.documentElement.scrollHeight || 0;
      const winH = window.innerHeight || 0;
      const nearBottom = docH > winH + 120 && y + winH >= docH - 220;
      setShowTopBtn(y > 320 || nearBottom);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const currency = settings.currency || 'RM';
  const fuelUnit = settings.fuelUnit || 'km_l';
  const unitLabel = getEconomyUnitLabel(fuelUnit);
  const customCategories = settings.categories || null;

  const receiptMap = useMemo(() => {
    const m = {};
    receipts.forEach((r) => {
      m[r.id] = r;
    });
    return m;
  }, [receipts]);

  const allItems = useMemo(() => {
    return [
      ...refuels.map((r) => {
        const en = refuelStats.enrichedMap[r.id] || r;
        return {
          kind: 'refuel',
          id: r.id,
          date: r.date,
          sortKey: `${r.date}T${r.time || '00:00'}`,
          spend: Number(r.totalCost) || 0,
          income: 0,
          searchText: `${r.station || ''} ${r.fuelType || ''} ${r.notes || ''} ${r.totalCost} ${r.odometer}`.toLowerCase(),
          raw: en,
        };
      }),
      ...expenses.map((e) => {
        const kind = e.type === 'service' ? 'service' : 'expense';
        const cat = getCategoryMeta(e.category, kind, lang, customCategories, e.customLabel);
        return {
          kind,
          id: e.id,
          date: e.date,
          sortKey: `${e.date}T12:00`,
          spend: Number(e.amount) || 0,
          income: 0,
          searchText: `${cat.label} ${e.customLabel || ''} ${e.vendor || ''} ${e.notes || ''} ${e.amount} ${e.odometer || ''}`.toLowerCase(),
          raw: e,
        };
      }),
      ...incomes.map((i) => {
        const title = getIncomeRecordTitle(i, lang, customCategories);
        const breakdownText = getIncomeBreakdownEntries(i, lang, customCategories)
          .map((e) => `${e.displayLabel} ${e.label || ''}`)
          .join(' ');
        return {
          kind: 'income',
          id: i.id,
          date: i.date,
          sortKey: `${i.date}T23:00`,
          spend: 0,
          income: Number(i.netAmount) || 0,
          searchText: `${title} ${breakdownText} ${i.customLabel || ''} ${i.notes || ''} ${i.netAmount} ${i.grossAmount}`.toLowerCase(),
          raw: i,
        };
      }),
    ];
  }, [refuels, refuelStats, expenses, incomes, lang, customCategories]);

  const availableMonths = useMemo(() => {
    const set = new Set([getCurrentMonthKey()]);
    allItems.forEach((it) => {
      const mk = monthKey(it.date);
      if (mk && mk !== 'Unknown') set.add(mk);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [allItems]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const curMk = getCurrentMonthKey();
    const lastMk = getLastMonthKey();
    const curYear = String(new Date().getFullYear());
    const start3M = getMonthsAgoStartIso(3);
    const start6M = getMonthsAgoStartIso(6);

    return allItems
      .filter((it) => {
        if (filter === 'all') return true;
        if (filter === 'spend') return it.kind === 'refuel' || it.kind === 'expense' || it.kind === 'service';
        return it.kind === filter;
      })
      .filter((it) => {
        if (selectedMonth) return monthKey(it.date) === selectedMonth;
        if (period === 'this_month') return monthKey(it.date) === curMk;
        if (period === 'last_month') return monthKey(it.date) === lastMk;
        if (period === '3m') return (it.date || '') >= start3M;
        if (period === '6m') return (it.date || '') >= start6M;
        if (period === 'this_year') return (it.date || '').startsWith(`${curYear}-`);
        return true;
      })
      .filter((it) => {
        if (!hasReceiptOnly) return true;
        return (it.raw.receiptIds || []).some((id) => Boolean(receiptMap[id]));
      })
      .filter((it) => (!q ? true : it.searchText.includes(q)))
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [allItems, filter, period, selectedMonth, hasReceiptOnly, receiptMap, query]);

  const visibleItems = useMemo(
    () => items.slice(0, visibleCount),
    [items, visibleCount]
  );

  const hasMore = items.length > visibleItems.length;
  const remainingCount = Math.max(0, items.length - visibleItems.length);

  const groups = useMemo(() => {
    const map = new Map();
    visibleItems.forEach((it) => {
      const mk = monthKey(it.date);
      if (!map.has(mk)) map.set(mk, { mk, rows: [], spend: 0, income: 0 });
      const g = map.get(mk);
      g.rows.push(it);
      g.spend += it.spend;
      g.income += it.income;
    });
    return Array.from(map.values());
  }, [visibleItems]);

  const filters = [
    { id: 'all', label: t('filterAll') },
    { id: 'spend', label: t('filterSpend') },
    { id: 'refuel', label: t('typeRefuel') },
    { id: 'expense', label: t('typeExpense') },
    { id: 'service', label: t('typeService') },
    { id: 'income', label: t('typeIncome') },
  ];

  const periodOptions = [
    { id: 'all', label: t('filterAllTime') },
    { id: 'this_month', label: t('filterThisMonth') },
    { id: 'last_month', label: t('filterLastMonth') },
    { id: '3m', label: t('filter3M') },
    { id: '6m', label: t('filter6M') },
    { id: 'this_year', label: t('filterThisYear') },
  ];

  const advancedFilterCount =
    (period !== 'all' || selectedMonth ? 1 : 0) + (hasReceiptOnly ? 1 : 0);

  const periodLabel = selectedMonth
    ? formatMonthLabel(selectedMonth, lang)
    : period !== 'all'
    ? periodOptions.find((o) => o.id === period)?.label || period
    : '';

  return (
    <div className="page-content">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div className="chip-row" style={{ flex: 1 }}>
          {filters.map((f) => (
            <button
              key={f.id}
              className={`chip ${filter === f.id ? 'active' : ''}`}
              onClick={() => updateFilter({ type: f.id })}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          id="timeline-filter-btn"
          className={`log-filter-btn ${advancedFilterCount > 0 ? 'active' : ''}`}
          onClick={() => setFilterModalOpen(true)}
          aria-label={t('filterBtn')}
          title={t('filterTitle')}
        >
          <SlidersHorizontal size={15} />
          {advancedFilterCount > 0 && (
            <span className="log-filter-badge num">{advancedFilterCount}</span>
          )}
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: -4 }}>
        <div className="log-active-filters">
          {periodLabel && (
            <button
              type="button"
              className="log-filter-pill"
              onClick={() => updateFilter({ period: 'all', month: '' })}
            >
              <span>{periodLabel}</span>
              <X size={12} />
            </button>
          )}
          {hasReceiptOnly && (
            <button
              type="button"
              className="log-filter-pill"
              onClick={() => updateFilter({ hasReceipt: false })}
            >
              <span>{t('receiptAttached')}</span>
              <X size={12} />
            </button>
          )}
          {(periodLabel || hasReceiptOnly || filter !== 'all') && (
            <button
              type="button"
              id="timeline-clear-filters-btn"
              className="log-filter-clear"
              onClick={resetAllFilters}
            >
              {t('filterClearAll')}
            </button>
          )}
        </div>
        <span style={{ fontSize: 12, color: 'var(--text-muted)', flexShrink: 0 }} className="num">
          {hasMore ? `${visibleItems.length} / ${items.length}` : items.length} {t('resultsCount')}
        </span>
      </div>

      {groups.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">
              <Search size={24} />
            </div>
            <div className="empty-title">{t('noMatch')}</div>
          </div>
        </div>
      ) : (
        groups.map((group) => (
          <div key={group.mk}>
            <div className="month-group-header month-group-header-nice">
              <span className="month-group-title">{formatMonthLabel(group.mk, lang)}</span>
              <span className="num month-group-totals">
                {group.income > 0 && (
                  <span className="month-total-pill income">+{formatMoney(group.income, currency, 0)}</span>
                )}
                {group.spend > 0 && (
                  <span className="month-total-pill spend">-{formatMoney(group.spend, currency, 0)}</span>
                )}
              </span>
            </div>
            <div className="card timeline-group-card">
              <div className="record-list">
                {group.rows.map((item) => {
                  const r = item.raw;
                  const dp = formatRowDateParts(r.date, lang);
                  const thumbs = (r.receiptIds || [])
                    .map((id) => receiptMap[id])
                    .filter(Boolean);

                  if (item.kind === 'refuel') {
                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        className="record-row record-row-nice record-row-aligned"
                        onClick={() => onEditRecord('refuel', r)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onEditRecord('refuel', r); }}
                      >
                        <div className="record-date-col num">
                          <span className="record-date-day">{dp.day}</span>
                          <span className="record-date-sub">{dp.sub}</span>
                        </div>
                        <StationLogo name={r.station} size={38} />
                        <div className="record-main">
                          <div className="record-title">
                            <span>{r.station || t('typeRefuel')}</span>
                            {thumbs.length > 0 && <Paperclip size={13} color="var(--text-muted)" />}
                          </div>
                          <div className="record-meta num" style={{ gap: 5 }}>
                            <span className={`tag fuel compact-tag ${getFuelTagClass(r.fuelType)}`.trim()}>{r.fuelType}</span>
                            {r.fullTank === false && <span className="tag compact-tag">{t('partialFill')}</span>}
                            {r.missedPrevious && <span className="tag warn compact-tag">{t('missedPrev')}</span>}
                          </div>
                          <div className="record-meta num" style={{ fontSize: 11, whiteSpace: 'nowrap' }}>
                            <span>{`${Math.round(Number(r.odometer) || 0)}km · ${Number(r.liters).toFixed(1)}L · @${Number(r.pricePerLiter).toFixed(2)}`}</span>
                          </div>
                        </div>
                        <div className="record-right">
                          <div className="record-amount num">-{formatMoney(r.totalCost, currency)}</div>
                          <div className={`record-sub num ${r.kmPerL ? 'good' : ''}`}>
                            {r.kmPerL ? `${formatEconomy(r.kmPerL, fuelUnit)} ${unitLabel}` : '—'}
                          </div>
                        </div>
                      </div>
                    );
                  }

                  if (item.kind === 'expense' || item.kind === 'service') {
                    const isSrv = item.kind === 'service';
                    const cat = getCategoryMeta(r.category, item.kind, lang, customCategories, r.customLabel);
                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        className="record-row record-row-nice record-row-aligned"
                        onClick={() => onEditRecord(item.kind, r)}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onEditRecord(item.kind, r); }}
                      >
                        <div className="record-date-col num">
                          <span className="record-date-day">{dp.day}</span>
                          <span className="record-date-sub">{dp.sub}</span>
                        </div>
                        <span
                          className="record-icon"
                          style={{
                            width: 38,
                            height: 38,
                            background: 'var(--accent-soft)',
                            color: 'var(--accent)',
                          }}
                        >
                          {isSrv ? <Wrench size={17} /> : <Receipt size={17} />}
                        </span>
                        <div className="record-main">
                          <div className="record-title">
                            <span>{cat.label}</span>
                            {thumbs.length > 0 && <Paperclip size={13} color="var(--text-muted)" />}
                          </div>
                          {r.vendor && (
                            <div className="record-meta">
                              <span>{r.vendor}</span>
                            </div>
                          )}
                          {r.notes && (
                            <div className="record-meta record-note-text">{r.notes}</div>
                          )}
                        </div>
                        <div className="record-right">
                          <div className="record-amount num">-{formatMoney(r.amount, currency)}</div>
                          {r.odometer ? (
                            <div className="record-sub num">{formatNumber(r.odometer)} km</div>
                          ) : null}
                        </div>
                      </div>
                    );
                  }

                  const incomeTitle = getIncomeRecordTitle(r, lang, customCategories);
                  const breakdownEntries = getIncomeBreakdownEntries(r, lang, customCategories);
                  const isCombined = breakdownEntries.length > 1;
                  const isNonTrip = !isCombined && isNonTripIncomePlatform(r.platform);
                  const hasTrips = !isNonTrip && Number(r.trips) > 0;
                  const durLabel = !isNonTrip ? formatDuration(r.hours) : '';
                  const hasDist = Number(r.distance) > 0;
                  return (
                    <button
                      key={item.id}
                      className="record-row record-row-nice record-row-aligned"
                      onClick={() => onEditRecord('income', r)}
                    >
                      <div className="record-date-col num">
                        <span className="record-date-day">{dp.day}</span>
                        <span className="record-date-sub">{dp.sub}</span>
                      </div>
                      <span
                        className="record-icon"
                        style={{
                          width: 38,
                          height: 38,
                          background: 'var(--accent-soft)',
                          color: 'var(--accent)',
                        }}
                      >
                        <TrendingUp size={17} />
                      </span>
                      <div className="record-main">
                        <div className="record-title">
                          <span>{incomeTitle}</span>
                          {isCombined && (
                            <span className="tag accent compact-tag">{breakdownEntries.length}</span>
                          )}
                          {thumbs.length > 0 && <Paperclip size={13} color="var(--text-muted)" />}
                        </div>
                        {(hasTrips || durLabel || hasDist) && (
                          <div className="record-meta num" style={{ gap: 5 }}>
                            {hasTrips && <span className="tag accent compact-tag">{r.trips} trips</span>}
                            {durLabel && <span className="tag danger compact-tag">{durLabel}</span>}
                            {hasDist && <span className="record-hours-pill num">{formatNumber(r.distance)} km</span>}
                          </div>
                        )}
                        {r.notes && (
                          <div className="record-meta record-note-text">{r.notes}</div>
                        )}
                        {isCombined && (
                          <div className="record-income-breakdown num" style={{ marginTop: 4 }}>
                            {breakdownEntries.map((b, idx) => (
                              <span key={`${b.platform}-${idx}`} className="income-mini-chip">
                                {b.displayLabel} {Number(b.amount).toFixed(0)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="record-right">
                        <div className="record-amount income num">+{formatMoney(r.netAmount, currency)}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))
      )}

      {hasMore && (
        <div className="timeline-load-more-wrap">
          <button
            type="button"
            id="timeline-load-more-btn"
            className="timeline-load-more-btn num"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          >
            {lang === 'en'
              ? `Load more (${remainingCount} left)`
              : `继续载入更多（剩余 ${remainingCount} 条）`}
          </button>
        </div>
      )}

      {showTopBtn && (
        <button
          type="button"
          id="timeline-top-btn"
          className="timeline-top-btn"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={lang === 'en' ? 'Back to top' : '返回顶部'}
          title={lang === 'en' ? 'Back to top' : '返回顶部'}
        >
          <ArrowUp size={15} strokeWidth={2.6} />
          <span>TOP</span>
        </button>
      )}

      {filterModalOpen && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 90 }}
          onClick={() => setFilterModalOpen(false)}
        >
          <div
            className="modal-sheet"
            id="timeline-filter-sheet"
            style={{ maxHeight: '82vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2 className="modal-title">{t('filterTitle')}</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setFilterModalOpen(false)}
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
                    const active = !selectedMonth && period === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={`choice-pill ${active ? 'active' : ''}`}
                        onClick={() => updateFilter({ period: opt.id, month: '' })}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {availableMonths.length > 0 && (
                <div className="field">
                  <label className="field-label">{t('filterByMonth')}</label>
                  <div className="pill-grid">
                    {availableMonths.map((mk) => (
                      <button
                        key={mk}
                        type="button"
                        className={`choice-pill num ${selectedMonth === mk ? 'active' : ''}`}
                        onClick={() =>
                          updateFilter({
                            month: selectedMonth === mk ? '' : mk,
                            period: selectedMonth === mk ? period : 'all',
                          })
                        }
                      >
                        {formatMonthLabel(mk, lang)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="field">
                <label className="field-label">{t('category')}</label>
                <div className="pill-grid">
                  {filters.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`choice-pill ${filter === f.id ? 'active' : ''}`}
                      onClick={() => updateFilter({ type: f.id })}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                className={`toggle-row ${hasReceiptOnly ? 'active' : ''}`}
                onClick={() => updateFilter({ hasReceipt: !hasReceiptOnly })}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: `1px solid ${hasReceiptOnly ? 'var(--accent)' : 'var(--border)'}`,
                  background: hasReceiptOnly ? 'var(--accent-soft)' : 'var(--surface-2)',
                  color: 'var(--text)',
                  fontWeight: 600,
                  fontSize: 13.5,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Paperclip size={15} color={hasReceiptOnly ? 'var(--accent)' : 'var(--text-muted)'} />
                  {t('filterReceiptOnly')}
                </span>
                <span
                  style={{
                    width: 38,
                    height: 22,
                    borderRadius: 999,
                    background: hasReceiptOnly ? 'var(--accent)' : 'var(--border-strong)',
                    position: 'relative',
                    transition: 'background 0.2s',
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: 2,
                      left: hasReceiptOnly ? 18 : 2,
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
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1 }}
                onClick={resetAllFilters}
              >
                {t('filterReset')}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1.4 }}
                onClick={() => setFilterModalOpen(false)}
              >
                {t('filterDone')} ({items.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

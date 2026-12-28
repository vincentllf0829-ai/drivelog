import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  Receipt,
  Wrench,
  TrendingUp,
  Paperclip,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  DEFAULT_FILTER_STATE,
  formatEconomy,
  formatMoney,
  formatDuration,
  formatShortDayLabel,
  getEconomyUnitLabel,
  getFilterDateBounds,
  monthKey,
  formatMonthLabel,
} from '../utils/calculations';
import {
  getCategoryMeta,
  getFuelTagClass,
  getIncomeRecordTitle,
  getIncomeBreakdownEntries,
  getServiceRecordTitle,
  getServiceBreakdownEntries,
  isNonTripIncomePlatform,
} from '../constants';
import StationLogo from '../components/StationLogo';
import FilterSheet from '../components/FilterSheet';
import BackToTopButton from '../components/BackToTopButton';

const INITIAL_PAGE_SIZE = 40;
const LOAD_MORE_STEP = 20;

function formatRowDateParts(dateStr, lang = 'zh') {
  if (!dateStr || dateStr.length < 10) return { day: '—', sub: '' };
  const day = dateStr.slice(8, 10);
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return { day, sub: '' };
  const weekdaysZh = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const weekdaysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekdaysMs = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
  const sub =
    lang === 'en'
      ? weekdaysEn[d.getDay()]
      : lang === 'ms'
        ? weekdaysMs[d.getDay()]
        : weekdaysZh[d.getDay()];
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
  const [localFilter, setLocalFilter] = useState(DEFAULT_FILTER_STATE);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [pagination, setPagination] = useState({ key: '', count: INITIAL_PAGE_SIZE });
  const sentinelRef = useRef(null);

  const activeFilter = filterState || localFilter;
  const setFilterState = onChangeFilterState || setLocalFilter;

  const updateFilter = (patch) => {
    setFilterState((prev) => ({ ...(prev || DEFAULT_FILTER_STATE), ...patch }));
  };

  const resetAllFilters = () => {
    setFilterState({ ...DEFAULT_FILTER_STATE });
  };

  const filter = activeFilter.type || 'all';
  const period = activeFilter.period || 'all';
  const customStart = activeFilter.customStart || '';
  const customEnd = activeFilter.customEnd || '';
  const hasReceiptOnly = Boolean(activeFilter.hasReceipt);
  const filterKey = `${filter}|${period}|${customStart}|${customEnd}|${hasReceiptOnly}|${query}`;
  const visibleCount = pagination.key === filterKey ? pagination.count : INITIAL_PAGE_SIZE;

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
        const srvText =
          kind === 'service'
            ? getServiceBreakdownEntries(e, lang, customCategories)
                .map((it) => `${it.displayLabel} ${it.label || ''}`)
                .join(' ')
            : '';
        return {
          kind,
          id: e.id,
          date: e.date,
          sortKey: `${e.date}T12:00`,
          spend: Number(e.amount) || 0,
          income: 0,
          searchText: `${cat.label} ${srvText} ${e.customLabel || ''} ${e.vendor || ''} ${e.notes || ''} ${e.amount} ${e.odometer || ''}`.toLowerCase(),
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

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const { start, end } = getFilterDateBounds(activeFilter);

    return allItems
      .filter((it) => {
        if (filter === 'all') return true;
        if (filter === 'spend') return it.kind === 'refuel' || it.kind === 'expense' || it.kind === 'service';
        return it.kind === filter;
      })
      .filter((it) => {
        if (start && (it.date || '') < start) return false;
        if (end && (it.date || '') > end) return false;
        return true;
      })
      .filter((it) => {
        if (!hasReceiptOnly) return true;
        return (it.raw.receiptIds || []).some((id) => Boolean(receiptMap[id]));
      })
      .filter((it) => (!q ? true : it.searchText.includes(q)))
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [allItems, activeFilter, filter, hasReceiptOnly, receiptMap, query]);

  const visibleItems = useMemo(
    () => items.slice(0, visibleCount),
    [items, visibleCount]
  );

  const hasMore = items.length > visibleItems.length;

  // Auto-load +20 more records when scrolling near the bottom
  useEffect(() => {
    if (!hasMore) return undefined;
    const loadMore = () => {
      setPagination((prev) => {
        const cur = prev.key === filterKey ? prev.count : INITIAL_PAGE_SIZE;
        return { key: filterKey, count: Math.min(items.length, cur + LOAD_MORE_STEP) };
      });
    };
    const node = sentinelRef.current;
    let observer = null;
    if (node && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            loadMore();
          }
        },
        { rootMargin: '160px 0px' }
      );
      observer.observe(node);
    }
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const winH = window.innerHeight || 0;
      const docH = document.documentElement.scrollHeight || 0;
      if (docH > winH && y + winH >= docH - 180) {
        loadMore();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, [filterKey, hasMore, items.length]);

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

  const filterOrder = useMemo(
    () => ['all', 'income', 'spend', 'refuel', 'service', 'expense'],
    []
  );
  const filters = [
    { id: 'all', label: t('filterAll') },
    { id: 'income', label: t('typeIncome') },
    { id: 'spend', label: t('filterSpend') },
    { id: 'refuel', label: t('typeRefuel') },
    { id: 'service', label: t('typeService') },
    { id: 'expense', label: t('typeExpense') },
  ];

  const chipRefs = useRef({});
  const chipRowRef = useRef(null);
  const timelinePageRef = useRef(null);
  const swipeStartRef = useRef(null);
  const suppressSwipeClickRef = useRef(false);
  const filterRef = useRef(filter);
  const switchCategoryRef = useRef(null);
  const [slideAnim, setSlideAnim] = useState({ seq: 0, dir: '' });

  const switchCategory = (nextId, dirHint = '') => {
    if (!nextId || nextId === filterRef.current) return;
    const prevIdx = filterOrder.indexOf(filterRef.current);
    const nextIdx = filterOrder.indexOf(nextId);
    const dir = dirHint || (nextIdx >= prevIdx ? 'left' : 'right');
    setSlideAnim((prev) => ({ seq: prev.seq + 1, dir }));
    updateFilter({ type: nextId });
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    filterRef.current = filter;
    switchCategoryRef.current = switchCategory;
  });

  useEffect(() => {
    const el = chipRefs.current[filter];
    const row = chipRowRef.current;
    if (el && row) {
      const targetLeft = el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2;
      row.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }, [filter]);

  useEffect(() => {
    const container = timelinePageRef.current;
    if (!container) return;

    const onTouchStart = (e) => {
      if (e.touches?.length !== 1) {
        swipeStartRef.current = null;
        return;
      }
      if (e.target?.closest?.('.timeline-sticky-bar, .chip-row, .modal-backdrop, input, textarea, select')) {
        swipeStartRef.current = null;
        return;
      }
      const t0 = e.touches[0];
      swipeStartRef.current = {
        x: t0.clientX,
        y: t0.clientY,
        lastX: t0.clientX,
        lastY: t0.clientY,
        time: Date.now(),
        lockedHorizontal: false,
        canceledVertical: false,
      };
    };

    const onTouchMove = (e) => {
      const start = swipeStartRef.current;
      if (!start || start.canceledVertical) return;
      const t1 = e.touches?.[0];
      if (!t1) return;
      start.lastX = t1.clientX;
      start.lastY = t1.clientY;
      const dx = t1.clientX - start.x;
      const dy = t1.clientY - start.y;

      if (!start.lockedHorizontal) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          start.lockedHorizontal = true;
        } else {
          start.canceledVertical = true;
          return;
        }
      }
      // Lock horizontal swipe so mid-list scrolling cannot cancel the gesture
      if (start.lockedHorizontal && e.cancelable) {
        e.preventDefault();
      }
    };

    const finishSwipe = (tEnd) => {
      const start = swipeStartRef.current;
      swipeStartRef.current = null;
      if (!start || start.canceledVertical) return;
      const endX = tEnd ? tEnd.clientX : start.lastX;
      const endY = tEnd ? tEnd.clientY : start.lastY;
      const dx = endX - start.x;
      const dy = endY - start.y;
      const dt = Date.now() - start.time;
      const valid = start.lockedHorizontal
        ? Math.abs(dx) >= 42 && dt <= 1000
        : dt <= 900 && Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.2;
      if (!valid) return;

      suppressSwipeClickRef.current = true;
      setTimeout(() => {
        suppressSwipeClickRef.current = false;
      }, 260);

      const curFilter = filterRef.current;
      const idx = filterOrder.indexOf(curFilter);
      if (idx < 0) return;
      if (dx < 0 && idx < filterOrder.length - 1) {
        switchCategoryRef.current?.(filterOrder[idx + 1], 'left');
      } else if (dx > 0 && idx > 0) {
        switchCategoryRef.current?.(filterOrder[idx - 1], 'right');
      }
    };

    const onTouchEnd = (e) => finishSwipe(e.changedTouches?.[0]);
    const onTouchCancel = (e) => {
      if (swipeStartRef.current?.lockedHorizontal) {
        finishSwipe(e.changedTouches?.[0]);
      } else {
        swipeStartRef.current = null;
      }
    };
    const onClickCapture = (e) => {
      if (suppressSwipeClickRef.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd, { passive: true });
    container.addEventListener('touchcancel', onTouchCancel, { passive: true });
    container.addEventListener('click', onClickCapture, true);
    return () => {
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', onTouchCancel);
      container.removeEventListener('click', onClickCapture, true);
    };
  }, [filterOrder]);

  const periodLabels = {
    this_week: t('filterThisWeek'),
    last_week: t('filterLastWeek'),
    this_month: t('filterThisMonth'),
    last_month: t('filterLastMonth'),
    '3m': t('filter3M'),
    this_year: t('filterThisYear'),
  };

  const hasCustomDates = Boolean(customStart || customEnd);
  const periodLabel = hasCustomDates
    ? `${customStart ? formatShortDayLabel(customStart, lang) : '…'} ~ ${customEnd ? formatShortDayLabel(customEnd, lang) : '…'}`
    : period !== 'all'
    ? periodLabels[period] || period
    : '';

  const isNonDefaultPeriod = hasCustomDates || period !== DEFAULT_FILTER_STATE.period;
  const advancedFilterCount =
    (isNonDefaultPeriod ? 1 : 0) + (hasReceiptOnly ? 1 : 0);

  return (
    <div
      className="page-content timeline-page"
      id="timeline-page-container"
      ref={timelinePageRef}
    >
      <div className="timeline-sticky-bar">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div className="chip-row" ref={chipRowRef} style={{ flex: 1 }}>
            {filters.map((f) => (
              <button
                key={f.id}
                ref={(node) => {
                  chipRefs.current[f.id] = node;
                }}
                id={`timeline-chip-${f.id}`}
                className={`chip ${filter === f.id ? 'active' : ''}`}
                onClick={() => switchCategory(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            id="timeline-filter-btn"
            className={`log-filter-btn prominent ${advancedFilterCount > 0 ? 'active' : ''}`}
            onClick={() => setFilterModalOpen(true)}
            aria-label={t('filterBtn')}
            title={t('filterTitle')}
          >
            <SlidersHorizontal size={14} strokeWidth={2.4} />
            <span>{t('filterBtn')}</span>
            {advancedFilterCount > 0 && (
              <span className="log-filter-badge num">{advancedFilterCount}</span>
            )}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: -2 }}>
        <div className="log-active-filters">
          {periodLabel && (
            <button
              type="button"
              className="log-filter-pill"
              onClick={() => updateFilter({ period: 'all', customStart: '', customEnd: '' })}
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
          {(isNonDefaultPeriod || hasReceiptOnly || filter !== 'all') && (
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
          {items.length} {t('resultsCount')}
        </span>
      </div>

      <div className="timeline-swipe-area" id="timeline-swipe-area">
        <div
          key={`${filter}-${slideAnim.seq}`}
          className={
            slideAnim.dir === 'left'
              ? 'timeline-slide-left'
              : slideAnim.dir === 'right'
                ? 'timeline-slide-right'
                : ''
          }
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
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
                    const srvEntries = isSrv ? getServiceBreakdownEntries(r, lang, customCategories) : [];
                    const isSrvCombined = isSrv && srvEntries.length > 1;
                    const rowTitle = isSrv ? getServiceRecordTitle(r, lang, customCategories) : cat.label;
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
                            <span>{rowTitle}</span>
                            {isSrvCombined && (
                              <span className="tag accent compact-tag">{srvEntries.length}</span>
                            )}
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
                          {isSrvCombined && (
                            <div className="record-income-breakdown num" style={{ marginTop: 4 }}>
                              {srvEntries.map((b, idx) => (
                                <span key={`${b.category}-${idx}`} className="income-mini-chip">
                                  {b.displayLabel} {Number(b.amount).toFixed(0)}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="record-right">
                          <div className="record-amount num">-{formatMoney(r.amount, currency)}</div>
                          {r.odometer ? (
                            <div className="record-sub num">{Math.round(Number(r.odometer))}km</div>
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
                            {hasTrips && (
                              <span className="tag accent compact-tag">
                                {r.trips} {t('jobsShort')}
                              </span>
                            )}
                            {durLabel && <span className="tag danger compact-tag">{durLabel}</span>}
                            {hasDist && (
                              <span className="record-hours-pill num">{Math.round(Number(r.distance))}km</span>
                            )}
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
        </div>
      </div>

      {hasMore && (
        <div ref={sentinelRef} className="timeline-sentinel" id="timeline-scroll-sentinel">
          <span>
            {lang === 'en'
              ? 'Loading more…'
              : lang === 'ms'
                ? 'Memuatkan lagi…'
                : '滑动继续加载更多…'}
          </span>
        </div>
      )}

      <BackToTopButton id="timeline-top-btn" lang={lang} />

      <FilterSheet
        open={filterModalOpen}
        value={activeFilter}
        showCategory
        showReceiptToggle
        lang={lang}
        t={t}
        onConfirm={(next) => {
          setFilterState(next);
          setFilterModalOpen(false);
        }}
        onClose={() => setFilterModalOpen(false)}
      />
    </div>
  );
}

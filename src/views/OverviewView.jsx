import { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import {
  Fuel,
  Receipt,
  Wrench,
  TrendingUp,
  AlertTriangle,
  ChevronRight,
  Gauge,
  Wallet,
  Paperclip,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  formatEconomy,
  formatMoney,
  formatNumber,
  formatPlateNumber,
  formatDuration,
  formatMonthLabel,
  formatShortDayLabel,
  getEconomyUnitLabel,
  getLatestMondayIso,
  getLocalIso,
  monthKey,
  evaluateReminder,
} from '../utils/calculations';
import { getCategoryMeta, getFuelTagClass, getIncomeRecordTitle, getIncomeBreakdownEntries, getServiceRecordTitle, getServiceBreakdownEntries } from '../constants';
import { getBrandHeroGradient, formatVehicleDisplayName } from '../data/carBrands';
import MapsLink from '../components/MapsLink';
import BrandLogo from '../components/BrandLogo';
import StationLogo from '../components/StationLogo';

export default function OverviewView({
  activeVehicle,
  vehicles,
  vehicleStatsMap = {},
  refuels,
  refuelStats,
  expenses,
  incomes,
  reminders,
  currentOdo,
  receipts,
  settings,
  lang,
  t,
  onNavigate,
  onOpenFilteredLog,
  onEditRecord,
  onSelectVehicle,
  onEditVehicle,
  onAddVehicle,
  onClearSample,
}) {
  const currency = settings.currency || 'RM';
  const fuelUnit = settings.fuelUnit || 'km_l';
  const unitLabel = getEconomyUnitLabel(fuelUnit);

  const carouselRef = useRef(null);
  const rafRef = useRef(null);
  const programmaticUntilRef = useRef(0);
  const lastScrollSelectedRef = useRef(null);
  const hasMountedRef = useRef(false);

  const activeIdx = Math.max(
    0,
    vehicles.findIndex((v) => v.id === activeVehicle?.id)
  );
  const [visibleSlideIdx, setVisibleSlideIdx] = useState(activeIdx);

  const scrollToSlide = useCallback((idx, behavior = 'smooth') => {
    const el = carouselRef.current;
    if (!el) return;
    const slides = el.querySelectorAll('.hero-carousel-slide');
    const target = slides[idx];
    if (!target) return;
    const targetLeft = el.scrollLeft + (target.getBoundingClientRect().left - el.getBoundingClientRect().left);
    programmaticUntilRef.current = Date.now() + (behavior === 'smooth' ? 520 : 80);
    el.scrollTo({ left: targetLeft, behavior });
    setVisibleSlideIdx(idx);
  }, []);

  // Position carousel on mount (instant, no swoosh) and sync only on external vehicle changes
  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    const slides = el.querySelectorAll('.hero-carousel-slide');
    const target = slides[activeIdx];
    if (!target) return;

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      const targetLeft = el.scrollLeft + (target.getBoundingClientRect().left - el.getBoundingClientRect().left);
      programmaticUntilRef.current = Date.now() + 80;
      el.scrollTo({ left: targetLeft, behavior: 'auto' });
      setVisibleSlideIdx(activeIdx);
      return;
    }

    // If this activeVehicle change came from the user's own swipe, never yank scroll back!
    if (lastScrollSelectedRef.current === activeVehicle?.id) {
      lastScrollSelectedRef.current = null;
      return;
    }

    const targetLeft = el.scrollLeft + (target.getBoundingClientRect().left - el.getBoundingClientRect().left);
    if (Math.abs(el.scrollLeft - targetLeft) > 8) {
      programmaticUntilRef.current = Date.now() + 450;
      el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
    setVisibleSlideIdx(activeIdx);
  }, [activeIdx, activeVehicle?.id, vehicles.length]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleCarouselScroll = () => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const el = carouselRef.current;
      if (!el) return;
      if (Date.now() < programmaticUntilRef.current) return;
      const slides = Array.from(el.querySelectorAll('.hero-carousel-slide'));
      if (!slides.length) return;
      const elCenter = el.getBoundingClientRect().left + el.clientWidth / 2;
      let nearestIdx = 0;
      let minDist = Infinity;
      slides.forEach((s, i) => {
        const rect = s.getBoundingClientRect();
        const slideCenter = rect.left + rect.width / 2;
        const dist = Math.abs(slideCenter - elCenter);
        if (dist < minDist) {
          minDist = dist;
          nearestIdx = i;
        }
      });
      setVisibleSlideIdx((prev) => (prev === nearestIdx ? prev : nearestIdx));
      if (nearestIdx < vehicles.length) {
        const targetVeh = vehicles[nearestIdx];
        if (targetVeh && targetVeh.id !== activeVehicle?.id && onSelectVehicle) {
          lastScrollSelectedRef.current = targetVeh.id;
          onSelectVehicle(targetVeh.id);
        }
      }
    });
  };

  const cashflowRef = useRef(null);
  const cashflowRafRef = useRef(null);
  const cashflowProgrammaticUntilRef = useRef(0);
  const [cashflowPeriod, setCashflowPeriod] = useState('month'); // 'month' | 'week'

  const scrollCashflowTo = useCallback((period) => {
    setCashflowPeriod(period);
    const el = cashflowRef.current;
    if (!el) return;
    const slides = el.querySelectorAll('.cashflow-slide');
    const target = slides[period === 'week' ? 1 : 0];
    if (!target) return;
    const left = el.scrollLeft + (target.getBoundingClientRect().left - el.getBoundingClientRect().left);
    // Lock scroll-listener updates during button-triggered smooth scroll to prevent pill flicker
    cashflowProgrammaticUntilRef.current = Date.now() + 480;
    el.scrollTo({ left, behavior: 'smooth' });
  }, []);

  const handleCashflowScroll = () => {
    if (cashflowRafRef.current) return;
    cashflowRafRef.current = requestAnimationFrame(() => {
      cashflowRafRef.current = null;
      const el = cashflowRef.current;
      if (!el) return;
      if (Date.now() < cashflowProgrammaticUntilRef.current) return;
      const idx = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
      setCashflowPeriod((prev) => {
        const next = idx >= 1 ? 'week' : 'month';
        return prev === next ? prev : next;
      });
    });
  };

  useEffect(() => {
    return () => {
      if (cashflowRafRef.current) cancelAnimationFrame(cashflowRafRef.current);
    };
  }, []);

  const [curMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  const curWeekRange = useMemo(() => {
    const start = getLatestMondayIso();
    const end = getLocalIso();
    return { start, end };
  }, []);

  const computePeriodStats = useCallback(
    (refuelList, expenseList, incomeList) => {
      const fuelSpend = refuelList.reduce((s, r) => s + (Number(r.totalCost) || 0), 0);
      const serviceSpend = expenseList
        .filter((e) => e.type === 'service')
        .reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const otherExpSpend = expenseList
        .filter((e) => e.type !== 'service')
        .reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const expSpend = serviceSpend + otherExpSpend;
      const incNet = incomeList.reduce((s, i) => s + (Number(i.netAmount) || 0), 0);
      const incHours = incomeList.reduce((s, i) => s + (Number(i.hours) || 0), 0);
      const incJobs = incomeList.reduce((s, i) => s + (Number(i.trips) || 0), 0);
      const totalSpend = fuelSpend + expSpend;

      const odos = [...refuelList, ...expenseList]
        .map((x) => Number(x.odometer))
        .filter((n) => isFinite(n) && n > 0);
      let periodDistance = 0;
      if (odos.length >= 2) {
        const span = Math.max(...odos) - Math.min(...odos);
        if (span > 0) periodDistance = span;
      }
      if (periodDistance <= 0) {
        const refuelIntervalSum = refuelList.reduce(
          (s, r) => s + (Number(refuelStats.enrichedMap?.[r.id]?.distance) || 0),
          0
        );
        if (refuelIntervalSum > 0) {
          periodDistance = refuelIntervalSum;
        } else {
          periodDistance = incomeList.reduce((s, i) => s + (Number(i.distance) || 0), 0);
        }
      }

      const validTanks = refuelList
        .map((r) => refuelStats.enrichedMap?.[r.id] || r)
        .filter((r) => r.kmPerL && r.kmPerL > 1 && r.kmPerL < 80);
      let wDist = 0;
      let wLiters = 0;
      validTanks.forEach((r) => {
        const dist = Number(r.distance) || 0;
        const liters = dist > 0 ? dist / r.kmPerL : Number(r.liters) || 0;
        if (dist > 0 && liters > 0) {
          wDist += dist;
          wLiters += liters;
        }
      });
      const periodAvgKmPerL = wLiters > 0 ? wDist / wLiters : null;
      const hasPeriodEconomy = validTanks.length > 0 && periodAvgKmPerL !== null;
      const isEconomyFallback = !hasPeriodEconomy && refuelStats.avgKmPerL !== null;

      return {
        fuelSpend,
        serviceSpend,
        otherExpSpend,
        expSpend,
        totalSpend,
        incNet,
        incHours,
        incJobs,
        periodDistance,
        net: incNet - totalSpend,
        avgKmPerL: hasPeriodEconomy ? periodAvgKmPerL : refuelStats.avgKmPerL,
        worstKmPerL: hasPeriodEconomy
          ? Math.min(...validTanks.map((r) => r.kmPerL))
          : refuelStats.worstKmPerL,
        bestKmPerL: hasPeriodEconomy
          ? Math.max(...validTanks.map((r) => r.kmPerL))
          : refuelStats.bestKmPerL,
        isEconomyFallback,
      };
    },
    [refuelStats]
  );

  const monthStats = useMemo(
    () =>
      computePeriodStats(
        refuels.filter((r) => monthKey(r.date) === curMonth),
        expenses.filter((e) => monthKey(e.date) === curMonth),
        incomes.filter((i) => monthKey(i.date) === curMonth)
      ),
    [refuels, expenses, incomes, curMonth, computePeriodStats]
  );

  const weekStats = useMemo(
    () =>
      computePeriodStats(
        refuels.filter((r) => (r.date || '') >= curWeekRange.start && (r.date || '') <= curWeekRange.end),
        expenses.filter((e) => (e.date || '') >= curWeekRange.start && (e.date || '') <= curWeekRange.end),
        incomes.filter((i) => (i.date || '') >= curWeekRange.start && (i.date || '') <= curWeekRange.end)
      ),
    [refuels, expenses, incomes, curWeekRange, computePeriodStats]
  );

  const monthRangeLabel = formatMonthLabel(curMonth, lang);
  const weekRangeLabel = `${formatShortDayLabel(curWeekRange.start, lang)} – ${formatShortDayLabel(curWeekRange.end, lang)}`;

  const reminderAlert = useMemo(() => {
    let overdue = 0;
    let soon = 0;
    const order = { overdue: 0, soon: 1 };
    const items = [];
    reminders.forEach((r) => {
      const ev = evaluateReminder(r, currentOdo);
      if (ev.status === 'overdue') {
        overdue++;
        items.push({ ...r, eval: ev });
      } else if (ev.status === 'soon') {
        soon++;
        items.push({ ...r, eval: ev });
      }
    });
    items.sort((a, b) => {
      const d = (order[a.eval.status] ?? 9) - (order[b.eval.status] ?? 9);
      if (d !== 0) return d;
      if (a.eval.daysLeft !== null && b.eval.daysLeft !== null && a.eval.daysLeft !== b.eval.daysLeft) {
        return a.eval.daysLeft - b.eval.daysLeft;
      }
      return (a.eval.kmLeft ?? 999999) - (b.eval.kmLeft ?? 999999);
    });
    const parts = items.map((r) => {
      const ev = r.eval;
      const prefix = ev.status === 'overdue' ? `[${t('remStatusOverdue')}]` : `[${t('remStatusSoon')}]`;
      const due = [];
      if (ev.daysLeft !== null) {
        if (ev.daysLeft === 0) due.push(t('remDueToday'));
        else if (ev.daysLeft > 0) due.push(`${ev.daysLeft} ${t('remDaysLeft')}`);
        else due.push(`${Math.abs(ev.daysLeft)} ${t('remDaysOver')}`);
      }
      if (ev.kmLeft !== null) {
        if (ev.kmLeft >= 0) due.push(`${formatNumber(ev.kmLeft)} ${t('remKmLeft')}`);
        else due.push(`${formatNumber(Math.abs(ev.kmLeft))} ${t('remKmOver')}`);
      }
      return due.length > 0 ? `${prefix} ${r.title} (${due.join(' · ')})` : `${prefix} ${r.title}`;
    });
    const marqueeText = parts.join('   ·   ');
    return { overdue, soon, items, marqueeText, textLen: marqueeText.length };
  }, [reminders, currentOdo, t]);

  const recentFeed = useMemo(() => {
    const all = [
      ...refuels.map((r) => ({
        kind: 'refuel',
        id: r.id,
        date: r.date,
        sortKey: `${r.date}T${r.time || '00:00'}`,
        raw: refuelStats.enrichedMap[r.id] || r,
      })),
      ...expenses.map((e) => ({
        kind: e.type === 'service' ? 'service' : 'expense',
        id: e.id,
        date: e.date,
        sortKey: `${e.date}T12:00`,
        raw: e,
      })),
      ...incomes.map((i) => ({
        kind: 'income',
        id: i.id,
        date: i.date,
        sortKey: `${i.date}T23:00`,
        raw: i,
      })),
    ];
    return all.sort((a, b) => b.sortKey.localeCompare(a.sortKey)).slice(0, 5);
  }, [refuels, refuelStats, expenses, incomes]);

  const receiptSet = useMemo(() => new Set(receipts.map((r) => r.id)), [receipts]);

  return (
    <div className="page-content">
      {settings.isSampleData && (
        <div className="sample-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sparkles size={18} color="var(--accent)" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{t('sampleBannerTitle')}</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                {t('sampleBannerSub')}
              </div>
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onClearSample} style={{ flexShrink: 0 }}>
            {t('clearSampleBtn')}
          </button>
        </div>
      )}

      {/* Swipeable Vehicle Hero Carousel + Add Vehicle tail card */}
      <div className="hero-carousel-wrap">
        <div
          className="hero-carousel"
          id="hero-vehicle-carousel"
          ref={carouselRef}
          onScroll={handleCarouselScroll}
        >
          {vehicles.map((v) => {
            const vStats = vehicleStatsMap[v.id] || {};
            const vOdo = Math.max(0, Math.round(Number(vStats.odo ?? v.initialOdometer ?? 0) || 0));
            const vOdoDigits = String(vOdo).padStart(6, '0').split('');
            const vCostPerKm = vStats.fuelServiceCostPerKm ?? vStats.avgFuelCostPerKm ?? null;
            const baseName = formatVehicleDisplayName(v);
            const yearStr = v.year ? String(v.year).trim() : '';
            const showYear = Boolean(yearStr && !baseName.endsWith(yearStr));
            const heroTitle = showYear ? `${baseName} ${yearStr}` : baseName;
            const roadTaxLabel = vStats.roadTaxDueDate
              ? `${lang === 'en' ? 'Road Tax' : lang === 'ms' ? 'Cukai Jalan' : '路税'} ${vStats.roadTaxDueDate}`
              : '';
            const tankLabel = v.tankCapacity
              ? `${v.tankCapacity}${v.fuelType === 'EV' ? ' kWh' : 'L'}`
              : '';
            return (
              <div
                key={v.id}
                role="button"
                tabIndex={0}
                className="hero-carousel-slide vehicle-hero hero-clickable"
                data-vehicle-id={v.id}
                aria-label={`${t('editVehicle')}: ${heroTitle}`}
                onClick={() => onEditVehicle?.(v)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onEditVehicle?.(v);
                  }
                }}
                style={{
                  background: getBrandHeroGradient(v.brand || v.name),
                  cursor: 'pointer',
                }}
              >
                <BrandLogo brand={v.brand || v.name} size={84} heroIcon />
                <div className="vehicle-hero-top" style={{ paddingRight: 88 }}>
                  <div style={{ minWidth: 0 }}>
                    {v.plate && <div className="plate-badge">{formatPlateNumber(v.plate)}</div>}
                    <h1 className="hero-vehicle-name">
                      {baseName}
                      {showYear && <span className="hero-vehicle-year"> {yearStr}</span>}
                    </h1>
                    <div className="hero-vehicle-meta">
                      {[roadTaxLabel, v.fuelType, tankLabel].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                </div>

                {/* Classic Car Dashboard Mechanical Drum Odometer */}
                <div className="hero-odo-box">
                  <div>
                    <div className="hero-odo-label">{t('currentOdo')}</div>
                    <div className="hero-odo-drum-row">
                      <div
                        className="hero-odo-drum"
                        aria-label={`${formatNumber(vOdo)} km`}
                      >
                        {vOdoDigits.map((digit, idx) => (
                          <span
                            key={`${idx}-${digit}`}
                            className={`hero-odo-cell ${idx === vOdoDigits.length - 1 ? 'last' : ''}`}
                          >
                            {digit}
                          </span>
                        ))}
                      </div>
                      <span className="hero-odo-unit">km</span>
                    </div>
                  </div>
                  {vCostPerKm && (
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div className="hero-odo-label">{t('costPerKm')}</div>
                      <div className="num" style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>
                        {formatMoney(vCostPerKm, currency, 2)}/km
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Add Vehicle tail card */}
          <button
            type="button"
            id="hero-add-vehicle-card"
            className="hero-carousel-slide vehicle-hero-add"
            onClick={onAddVehicle}
          >
            <div className="vehicle-hero-add-icon">
              <Plus size={24} strokeWidth={2.4} />
            </div>
            <div className="vehicle-hero-add-title">{t('addVehicle')}</div>
            <div className="vehicle-hero-add-sub">{t('addVehicleCardSub')}</div>
          </button>
        </div>

        {/* Pagination dots */}
        <div className="hero-carousel-dots" role="tablist" aria-label={t('switchVehicle')}>
          {vehicles.map((v, i) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={visibleSlideIdx === i}
              aria-label={v.name}
              className={`hero-dot ${visibleSlideIdx === i ? 'active' : ''}`}
              onClick={() => {
                if (v.id !== activeVehicle?.id && onSelectVehicle) {
                  lastScrollSelectedRef.current = v.id;
                  onSelectVehicle(v.id);
                }
                scrollToSlide(i, 'smooth');
              }}
            />
          ))}
          <button
            type="button"
            role="tab"
            aria-selected={visibleSlideIdx === vehicles.length}
            aria-label={t('addVehicle')}
            className={`hero-dot add ${visibleSlideIdx === vehicles.length ? 'active' : ''}`}
            onClick={() => scrollToSlide(vehicles.length, 'smooth')}
          >
            <Plus size={9} strokeWidth={3} />
          </button>
        </div>
      </div>

      {/* Overdue / Due Soon Marquee Banner (Current Vehicle, below Hero Card) */}
      {reminderAlert.items.length > 0 && (
        <button
          type="button"
          id="hero-reminder-marquee"
          className={`rem-marquee-banner ${reminderAlert.overdue > 0 ? 'overdue' : 'soon'}`}
          onClick={() => onNavigate('reminders')}
          aria-label={t('navReminders')}
        >
          <span className="rem-marquee-icon">
            <AlertTriangle size={16} />
          </span>
          <div className="rem-marquee-viewport">
            <div className="rem-marquee-track" style={{ animationDuration: `${Math.max(12, reminderAlert.textLen * 0.24)}s` }}>
              <span className="rem-marquee-segment">{reminderAlert.marqueeText}</span>
              <span className="rem-marquee-sep" aria-hidden="true">•</span>
              <span className="rem-marquee-segment" aria-hidden="true">{reminderAlert.marqueeText}</span>
              <span className="rem-marquee-sep" aria-hidden="true">•</span>
            </div>
          </div>
          <ChevronRight size={16} className="rem-marquee-arrow" />
        </button>
      )}

      {/* KPI Summary Cards Section: Sliding Toggle + 2x2 Swipeable Carousel */}
      <div className="kpi-section-sync" key={activeVehicle?.id}>
        <div className="cashflow-period-bar">
          <span className="cashflow-range-label num">
            {cashflowPeriod === 'week' ? weekRangeLabel : monthRangeLabel}
          </span>
          <div
            className="cashflow-toggle"
            role="tablist"
            aria-label={lang === 'en' ? 'Period' : lang === 'ms' ? 'Tempoh' : '时间范围'}
          >
            <span
              className="cashflow-toggle-thumb"
              style={{
                transform: cashflowPeriod === 'week' ? 'translateX(100%)' : 'translateX(0%)',
              }}
              aria-hidden="true"
            />
            <button
              type="button"
              id="cashflow-toggle-month"
              role="tab"
              aria-selected={cashflowPeriod === 'month'}
              className={`cashflow-toggle-btn ${cashflowPeriod === 'month' ? 'active' : ''}`}
              onClick={() => scrollCashflowTo('month')}
            >
              {t('thisMonthTab')}
            </button>
            <button
              type="button"
              id="cashflow-toggle-week"
              role="tab"
              aria-selected={cashflowPeriod === 'week'}
              className={`cashflow-toggle-btn ${cashflowPeriod === 'week' ? 'active' : ''}`}
              onClick={() => scrollCashflowTo('week')}
            >
              {t('thisWeekTab')}
            </button>
          </div>
        </div>

        {/* 2-Slide Swipeable 2x2 KPI Summary Carousel */}
        <div
          className="cashflow-carousel"
          id="overview-cashflow-carousel"
          ref={cashflowRef}
          onScroll={handleCashflowScroll}
        >
          {[
            {
              key: 'month',
              filterPeriod: 'this_month',
              stats: monthStats,
              idPrefix: 'kpi-month',
              expLabel: t('monthExpense'),
              incLabel: t('monthIncome'),
              netLabel: t('monthNet'),
            },
            {
              key: 'week',
              filterPeriod: 'this_week',
              stats: weekStats,
              idPrefix: 'kpi-week',
              expLabel: t('weekExpense'),
              incLabel: t('weekIncome'),
              netLabel: t('weekNet'),
            },
          ].map((slide) => {
            const formattedHours = formatDuration(slide.stats.incHours) || '0h';
            const netMargin =
              slide.stats.incNet > 0
                ? `${Math.round((slide.stats.net / slide.stats.incNet) * 100)}%`
                : '—';
            return (
              <div key={slide.key} className="cashflow-slide" data-period={slide.key}>
                <div className="kpi-grid-2x2">
                  {/* 1. Avg Economy Card */}
                  <button
                    type="button"
                    id={slide.key === 'month' ? 'kpi-avg-economy-card' : 'kpi-week-economy-card'}
                    className="kpi-card kpi-card-btn kpi-card-quad"
                    onClick={() =>
                      onOpenFilteredLog?.({
                        type: 'refuel',
                        period: slide.filterPeriod,
                        customStart: '',
                        customEnd: '',
                        hasReceipt: false,
                      })
                    }
                  >
                    <div className="kpi-top">
                      <span className="kpi-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                        <span>{t('avgEconomy')}</span>
                        {slide.stats.isEconomyFallback && (
                          <span
                            className="kpi-alltime-badge"
                            style={{
                              fontSize: 9.5,
                              fontWeight: 700,
                              padding: '1px 5px',
                              borderRadius: 999,
                              background: 'var(--surface-2)',
                              color: 'var(--text-muted)',
                              border: '1px solid var(--border)',
                              lineHeight: 1.35,
                              flexShrink: 0,
                            }}
                          >
                            {t('allTimeMini')}
                          </span>
                        )}
                      </span>
                      <span className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                        <Gauge size={14} />
                      </span>
                    </div>
                    <div className="kpi-value kpi-quad-value num">
                      {formatEconomy(slide.stats.avgKmPerL, fuelUnit)}{' '}
                      <span className="kpi-quad-unit">{unitLabel}</span>
                    </div>
                    <div className="kpi-quad-sub num">
                      <div className="kpi-3-stat left">
                        <span className="kpi-3-stat-label">
                          {fuelUnit === 'l_100km' ? t('worstEconomy') : t('minEconomy')}
                        </span>
                        <span className="kpi-3-stat-val kpi-eco-min">
                          {formatEconomy(slide.stats.worstKmPerL, fuelUnit, 1)}
                        </span>
                      </div>
                      <div className="kpi-3-stat right">
                        <span className="kpi-3-stat-label">
                          {fuelUnit === 'l_100km' ? t('bestEconomy') : t('maxEconomy')}
                        </span>
                        <span className="kpi-3-stat-val kpi-eco-max">
                          {formatEconomy(slide.stats.bestKmPerL, fuelUnit, 1)}
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* 2. Expense Card */}
                  <button
                    type="button"
                    id={`${slide.idPrefix}-expense-card`}
                    className="kpi-card kpi-card-btn kpi-card-quad"
                    onClick={() =>
                      onOpenFilteredLog?.({
                        type: 'spend',
                        period: slide.filterPeriod,
                        customStart: '',
                        customEnd: '',
                        hasReceipt: false,
                      })
                    }
                  >
                    <div className="kpi-top">
                      <span className="kpi-label">{slide.expLabel}</span>
                      <span className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                        <Fuel size={14} />
                      </span>
                    </div>
                    <div className="kpi-value kpi-quad-value num">
                      {formatMoney(slide.stats.totalSpend, currency, 0)}
                    </div>
                    <div className="kpi-quad-sub num">
                      <div className="kpi-3-stat left">
                        <span className="kpi-3-stat-label">{t('fuelShort')}</span>
                        <span className="kpi-3-stat-val">{formatMoney(slide.stats.fuelSpend, currency, 0)}</span>
                      </div>
                      <div className="kpi-3-stat right">
                        <span className="kpi-3-stat-label">{t('serviceShort')}</span>
                        <span className="kpi-3-stat-val">{formatMoney(slide.stats.serviceSpend, currency, 0)}</span>
                      </div>
                    </div>
                  </button>

                  {/* 3. Income Card */}
                  <button
                    type="button"
                    id={`${slide.idPrefix}-income-card`}
                    className="kpi-card kpi-card-btn kpi-card-quad"
                    onClick={() =>
                      onOpenFilteredLog?.({
                        type: 'income',
                        period: slide.filterPeriod,
                        customStart: '',
                        customEnd: '',
                        hasReceipt: false,
                      })
                    }
                  >
                    <div className="kpi-top">
                      <span className="kpi-label">{slide.incLabel}</span>
                      <span className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                        <TrendingUp size={14} />
                      </span>
                    </div>
                    <div
                      className="kpi-value kpi-quad-value num"
                      style={{ color: slide.stats.incNet > 0 ? 'var(--income)' : 'var(--text)' }}
                    >
                      {formatMoney(slide.stats.incNet, currency, 0)}
                    </div>
                    <div className="kpi-quad-sub num">
                      <div className="kpi-3-stat left">
                        <span className="kpi-3-stat-label">{t('jobsLabel')}</span>
                        <span className="kpi-3-stat-val">{slide.stats.incJobs}</span>
                      </div>
                      <div className="kpi-3-stat right">
                        <span className="kpi-3-stat-label">{t('hoursMini')}</span>
                        <span className="kpi-3-stat-val">{formattedHours}</span>
                      </div>
                    </div>
                  </button>

                  {/* 4. Net Profit Card */}
                  <button
                    type="button"
                    id={`${slide.idPrefix}-net-card`}
                    className="kpi-card kpi-card-btn kpi-card-quad"
                    onClick={() =>
                      onOpenFilteredLog?.({
                        type: 'all',
                        period: slide.filterPeriod,
                        customStart: '',
                        customEnd: '',
                        hasReceipt: false,
                      })
                    }
                  >
                    <div className="kpi-top">
                      <span className="kpi-label">{slide.netLabel}</span>
                      <span className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                        <Wallet size={14} />
                      </span>
                    </div>
                    <div
                      className="kpi-value kpi-quad-value num"
                      style={{ color: slide.stats.net >= 0 ? 'var(--income)' : 'var(--danger)' }}
                    >
                      {slide.stats.net > 0 ? '+' : ''}
                      {formatMoney(slide.stats.net, currency, 0)}
                    </div>
                    <div className="kpi-quad-sub num">
                      <div className="kpi-3-stat left">
                        <span className="kpi-3-stat-label">{t('distShort')}</span>
                        <span className="kpi-3-stat-val">{formatNumber(slide.stats.periodDistance)} km</span>
                      </div>
                      <div className="kpi-3-stat right">
                        <span className="kpi-3-stat-label">{t('marginShort')}</span>
                        <span className="kpi-3-stat-val">{netMargin}</span>
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="cashflow-dots" aria-hidden="true">
          <span className={`hero-dot ${cashflowPeriod === 'month' ? 'active' : ''}`} />
          <span className={`hero-dot ${cashflowPeriod === 'week' ? 'active' : ''}`} />
        </div>
      </div>

      {/* Recent Activity Card */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">{t('recentActivity')}</h2>
          {recentFeed.length > 0 && (
            <button className="card-link" onClick={() => onNavigate('log')}>
              {t('viewAll')}
              <ChevronRight size={15} />
            </button>
          )}
        </div>

        {recentFeed.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <Fuel size={24} />
            </div>
            <div className="empty-title">{t('noRecordsYet')}</div>
            <div className="empty-sub">{t('noRecordsSub')}</div>
          </div>
        ) : (
          <div className="record-list">
            {recentFeed.map((item) => {
              const r = item.raw;
              const hasReceipt = (r.receiptIds || []).some((id) => receiptSet.has(id));

              if (item.kind === 'refuel') {
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    className="record-row"
                    style={{ cursor: 'pointer' }}
                    onClick={() => onEditRecord('refuel', r)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onEditRecord('refuel', r); }}
                  >
                    <StationLogo name={r.station} size={40} />
                    <div className="record-main">
                      <div className="record-title">
                        <span>{r.station || t('typeRefuel')}</span>
                        {r.station && (
                          <MapsLink query={r.station} lat={r.lat} lng={r.lng} mapsUrl={r.mapsUrl} compact title={t('openInMaps')} />
                        )}
                        {hasReceipt && <Paperclip size={13} color="var(--text-muted)" />}
                      </div>
                      <div className="record-meta num" style={{ gap: 5, marginTop: 2 }}>
                        <span className={`tag fuel compact-tag ${getFuelTagClass(r.fuelType)}`.trim()}>{r.fuelType}</span>
                        {r.fullTank === false && <span className="tag compact-tag">{t('partialFill')}</span>}
                      </div>
                      <div className="record-meta num">
                        <span>{r.date}</span>
                        <span>·</span>
                        <span>{`${Math.round(Number(r.odometer) || 0)}km · ${Number(r.liters).toFixed(1)}L`}</span>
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
                const cat = getCategoryMeta(r.category, item.kind, lang, settings.categories, r.customLabel);
                const srvBreakdownCount = isSrv
                  ? getServiceBreakdownEntries(r, lang, settings.categories).length
                  : 0;
                const rowTitle = isSrv
                  ? getServiceRecordTitle(r, lang, settings.categories)
                  : cat.label;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    className="record-row"
                    style={{ cursor: 'pointer' }}
                    onClick={() => onEditRecord(item.kind, r)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onEditRecord(item.kind, r); }}
                  >
                    <span
                      className="record-icon"
                      style={{
                        background: 'var(--accent-soft)',
                        color: 'var(--accent)',
                      }}
                    >
                      {isSrv ? <Wrench size={18} /> : <Receipt size={18} />}
                    </span>
                    <div className="record-main">
                      <div className="record-title">
                        <span>{rowTitle}</span>
                        {isSrv && srvBreakdownCount > 1 && (
                          <span className="tag accent compact-tag">{srvBreakdownCount}</span>
                        )}
                        {hasReceipt && <Paperclip size={13} color="var(--text-muted)" />}
                      </div>
                      <div className="record-meta">
                        <span className="num">{r.date}</span>
                        {r.vendor && (
                          <>
                            <span>·</span>
                            <span>{r.vendor}</span>
                            <MapsLink query={r.vendor} lat={r.lat} lng={r.lng} mapsUrl={r.mapsUrl} compact title={t('openInMaps')} />
                          </>
                        )}
                      </div>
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

              const incomeTitle = getIncomeRecordTitle(r, lang, settings.categories);
              const breakdownCount = getIncomeBreakdownEntries(r, lang, settings.categories).length;
              return (
                <button
                  key={item.id}
                  className="record-row"
                  onClick={() => onEditRecord('income', r)}
                >
                  <span
                    className="record-icon"
                    style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <TrendingUp size={18} />
                  </span>
                  <div className="record-main">
                    <div className="record-title">
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{incomeTitle}</span>
                      {breakdownCount > 1 && (
                        <span className="tag income compact-tag">{breakdownCount}</span>
                      )}
                      {hasReceipt && <Paperclip size={13} color="var(--text-muted)" />}
                    </div>
                    <div className="record-meta num">
                      <span>{r.date}</span>
                      {Number(r.trips) > 0 ? (
                        <>
                          <span>·</span>
                          <span>{r.trips} {t('jobsShort')}</span>
                        </>
                      ) : null}
                      {Number(r.hours) > 0 ? (
                        <>
                          <span>·</span>
                          <span>{formatDuration(r.hours)}</span>
                        </>
                      ) : null}
                      {Number(r.distance) > 0 ? (
                        <>
                          <span>·</span>
                          <span>{formatNumber(r.distance)} km</span>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <div className="record-right">
                    <div className="record-amount income num">+{formatMoney(r.netAmount, currency)}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

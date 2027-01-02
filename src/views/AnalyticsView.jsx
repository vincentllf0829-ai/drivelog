import { useState, useMemo, useEffect, useRef } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LabelList,
  ReferenceLine,
} from 'recharts';
import { SlidersHorizontal, X, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import {
  DEFAULT_STATS_FILTER_STATE,
  formatMoney,
  formatNumber,
  formatDuration,
  formatShortDayLabel,
  convertEconomyNumber,
  getCurrencySymbol,
  getEconomyUnitLabel,
  getFilterDateBounds,
  getLocalIso,
  monthKey,
  formatShortMonth,
} from '../utils/calculations';
import {
  getCategoryMeta,
  getFuelTagClass,
  getIncomeBreakdownEntries,
  getServiceBreakdownEntries,
} from '../constants';
import { detectStationBrand, splitStationBrandAndArea } from '../data/fuelStations';
import StationLogo from '../components/StationLogo';
import ExpenseDonutChart from '../components/ExpenseDonutChart';
import FilterSheet from '../components/FilterSheet';
import BackToTopButton from '../components/BackToTopButton';

function formatCompactKpiMoney(value, currency, lang) {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  const sym = getCurrencySymbol(currency);
  if (abs >= 10000) {
    if (lang === 'zh') {
      const wan = Number((abs / 10000).toFixed(2));
      return `${sign}${sym} ${wan}万`;
    }
    const k = Number((abs / 1000).toFixed(1));
    return `${sign}${sym} ${k}K`;
  }
  return formatMoney(num, currency, 0);
}

const CHART_COLORS = [
  '#D97706',
  '#2563EB',
  '#0B7A75',
  '#475569',
  '#0EA5E9',
  '#E11D48',
  '#059669',
  '#64748B',
];

function makeBarGradient(color) {
  if (typeof color !== 'string') return color;
  const m = color.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) {
    return color;
  }
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const mix = (c, target, t) => Math.round(c + (target - c) * t);
  const cStart = `rgb(${mix(r, 15, 0.14)}, ${mix(g, 23, 0.14)}, ${mix(b, 42, 0.14)})`;
  const cEnd = `rgb(${mix(r, 255, 0.32)}, ${mix(g, 255, 0.32)}, ${mix(b, 255, 0.32)})`;
  return `linear-gradient(90deg, ${cStart} 0%, ${cEnd} 100%)`;
}

export default function AnalyticsView({
  refuelStats,
  expenses,
  incomes,
  receipts = [],
  filterState: filterStateProp,
  onChangeFilterState,
  settings,
  lang,
  t,
}) {
  const [localFilter, setLocalFilter] = useState({ ...DEFAULT_STATS_FILTER_STATE });
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [showAllStations, setShowAllStations] = useState(false);
  const [stationSort, setStationSort] = useState('spend'); // 'spend' | 'price'
  const [expandedStationKeys, setExpandedStationKeys] = useState(() => new Set());
  const [donutHiddenIds, setDonutHiddenIds] = useState(() => new Set());
  const [cashflowGran, setCashflowGran] = useState('year');
  const [fuelGran, setFuelGran] = useState('year');
  const cashflowScrollRef = useRef(null);
  const fuelScrollRef = useRef(null);

  const toggleStationKey = (key) => {
    setExpandedStationKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const filterState = filterStateProp || localFilter;
  const setFilterState = onChangeFilterState || setLocalFilter;

  const currency = settings.currency || 'RM';
  const fuelUnit = settings.fuelUnit || 'km_l';
  const unitLabel = getEconomyUnitLabel(fuelUnit);

  const receiptSet = useMemo(() => new Set((receipts || []).map((r) => r.id)), [receipts]);

  const { start, end } = useMemo(() => getFilterDateBounds(filterState), [filterState]);
  const fType = filterState.type || 'all';
  const hasReceiptOnly = Boolean(filterState.hasReceipt);

  const matchCommon = (rec, kind) => {
    if (fType !== 'all') {
      if (fType === 'spend') {
        if (kind !== 'refuel' && kind !== 'expense' && kind !== 'service') return false;
      } else if (fType !== kind) {
        return false;
      }
    }
    if (start && (rec.date || '') < start) return false;
    if (end && (rec.date || '') > end) return false;
    if (hasReceiptOnly && !(rec.receiptIds || []).some((id) => receiptSet.has(id))) return false;
    return true;
  };

  const fRefuels = useMemo(
    () => refuelStats.enrichedSorted.filter((r) => matchCommon(r, 'refuel')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refuelStats, fType, start, end, hasReceiptOnly, receiptSet]
  );
  const fExpenses = useMemo(
    () => expenses.filter((e) => matchCommon(e, e.type === 'service' ? 'service' : 'expense')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [expenses, fType, start, end, hasReceiptOnly, receiptSet]
  );
  const fIncomes = useMemo(
    () => incomes.filter((i) => matchCommon(i, 'income')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [incomes, fType, start, end, hasReceiptOnly, receiptSet]
  );

  const summary = useMemo(() => {
    const fuelSpend = fRefuels.reduce((s, r) => s + (Number(r.totalCost) || 0), 0);
    const totalLiters = fRefuels.reduce((s, r) => s + (Number(r.liters) || 0), 0);
    const expenseOnlySpend = fExpenses
      .filter((e) => e.type !== 'service')
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const serviceOnlySpend = fExpenses
      .filter((e) => e.type === 'service')
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const otherSpend = expenseOnlySpend + serviceOnlySpend;
    const totalSpend = fuelSpend + otherSpend;
    const totalIncome = fIncomes.reduce((s, i) => s + (Number(i.netAmount) || 0), 0);
    const netProfit = totalIncome - totalSpend;
    const totalTrips = fIncomes.reduce((s, i) => s + (Number(i.trips) || 0), 0);
    const totalHours = fIncomes.reduce((s, i) => s + (Number(i.hours) || 0), 0);
    const odos = [
      ...fRefuels.map((r) => Number(r.odometer) || 0),
      ...fExpenses.map((e) => Number(e.odometer) || 0),
    ].filter((x) => x > 0);
    const distance = odos.length >= 2 ? Math.max(...odos) - Math.min(...odos) : 0;
    const costPerKm = distance > 0 ? totalSpend / distance : null;
    const profitPerKm = distance > 0 && totalIncome > 0 ? netProfit / distance : null;
    const avgPriceL = totalLiters > 0 ? fuelSpend / totalLiters : null;

    return {
      fuelSpend,
      totalLiters,
      expenseOnlySpend,
      serviceOnlySpend,
      otherSpend,
      totalSpend,
      totalIncome,
      netProfit,
      totalTrips,
      totalHours,
      distance,
      costPerKm,
      profitPerKm,
      avgPriceL,
    };
  }, [fRefuels, fExpenses, fIncomes]);

  // Monthly cashflow chart data (+ yearly rollup when spanning > 12 months)
  const cashflowMonthlyData = useMemo(() => {
    const map = new Map();
    const ensure = (mk) => {
      if (!map.has(mk)) {
        const mNum = Number(mk.slice(5)) || 0;
        const fullLabel = formatShortMonth(mk, lang);
        map.set(mk, {
          mk,
          year: mk.slice(0, 4),
          monthNum: mNum,
          label: fullLabel,
          axisLabel: formatShortMonth(mk, lang, true),
          fuel: 0,
          expense: 0,
          service: 0,
          income: 0,
        });
      }
      return map.get(mk);
    };
    fRefuels.forEach((r) => {
      ensure(monthKey(r.date)).fuel += Number(r.totalCost) || 0;
    });
    fExpenses.forEach((e) => {
      const bucket = ensure(monthKey(e.date));
      if (e.type === 'service') bucket.service += Number(e.amount) || 0;
      else bucket.expense += Number(e.amount) || 0;
    });
    fIncomes.forEach((i) => {
      ensure(monthKey(i.date)).income += Number(i.netAmount) || 0;
    });
    return Array.from(map.values())
      .sort((a, b) => a.mk.localeCompare(b.mk))
      .map((d) => ({
        ...d,
        fuel: Number(d.fuel.toFixed(0)),
        expense: Number(d.expense.toFixed(0)),
        service: Number(d.service.toFixed(0)),
        income: Number(d.income.toFixed(0)),
      }));
  }, [fRefuels, fExpenses, fIncomes, lang]);

  const cashflowYearlyData = useMemo(() => {
    const yMap = new Map();
    cashflowMonthlyData.forEach((d) => {
      const yr = d.year;
      if (!yr) return;
      if (!yMap.has(yr)) {
        yMap.set(yr, {
          mk: yr,
          year: yr,
          label: lang === 'zh' ? `${yr} 年` : yr,
          axisLabel: yr,
          fuel: 0,
          expense: 0,
          service: 0,
          income: 0,
        });
      }
      const b = yMap.get(yr);
      b.fuel += d.fuel;
      b.expense += d.expense;
      b.service += d.service;
      b.income += d.income;
    });
    return Array.from(yMap.values()).sort((a, b) => a.year.localeCompare(b.year));
  }, [cashflowMonthlyData, lang]);

  const hasCustomDates = Boolean(filterState.customStart || filterState.customEnd);
  const cashflowRangeKind = useMemo(() => {
    if (hasCustomDates) return 'month_year';
    const p = filterState.period || DEFAULT_STATS_FILTER_STATE.period;
    if (p === 'this_week' || p === 'last_week') return 'week';
    if (p === 'this_month' || p === 'last_month') return 'day';
    return 'month_year';
  }, [hasCustomDates, filterState.period]);

  const cashflowWeeklyData = useMemo(() => {
    if (cashflowRangeKind !== 'week' || !start) return [];
    const weekdayShort =
      lang === 'en'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : lang === 'ms'
          ? ['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd']
          : ['一', '二', '三', '四', '五', '六', '日'];
    const weekdayFull =
      lang === 'en'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : lang === 'ms'
          ? ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu', 'Ahad']
          : ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    const [sy, sm, sd] = start.split('-').map(Number);
    const map = new Map();
    const list = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sy, sm - 1, sd + i);
      const iso = getLocalIso(d);
      const item = {
        mk: iso,
        label: `${weekdayFull[i]} ${iso.slice(5)}`,
        axisLabel: weekdayShort[i],
        fuel: 0,
        expense: 0,
        service: 0,
        income: 0,
      };
      map.set(iso, item);
      list.push(item);
    }
    fRefuels.forEach((r) => {
      const b = map.get(r.date);
      if (b) b.fuel += Number(r.totalCost) || 0;
    });
    fExpenses.forEach((e) => {
      const b = map.get(e.date);
      if (!b) return;
      if (e.type === 'service') b.service += Number(e.amount) || 0;
      else b.expense += Number(e.amount) || 0;
    });
    fIncomes.forEach((i) => {
      const b = map.get(i.date);
      if (b) b.income += Number(i.netAmount) || 0;
    });
    return list.map((d) => ({
      ...d,
      fuel: Number(d.fuel.toFixed(0)),
      expense: Number(d.expense.toFixed(0)),
      service: Number(d.service.toFixed(0)),
      income: Number(d.income.toFixed(0)),
    }));
  }, [cashflowRangeKind, start, fRefuels, fExpenses, fIncomes, lang]);

  const cashflowDailyData = useMemo(() => {
    if (cashflowRangeKind !== 'day' || !start || !end) return [];
    const [sy, sm, sd] = start.split('-').map(Number);
    const [ey, em, ed] = end.split('-').map(Number);
    const endDate = new Date(ey, em - 1, ed);
    const map = new Map();
    const list = [];
    for (let i = 0; i < 32; i++) {
      const d = new Date(sy, sm - 1, sd + i);
      if (d > endDate) break;
      const iso = getLocalIso(d);
      const dayNum = d.getDate();
      const mNum = d.getMonth() + 1;
      const item = {
        mk: iso,
        label: lang === 'zh' ? `${mNum}月${dayNum}日` : `${dayNum}/${mNum}`,
        axisLabel: String(dayNum),
        fuel: 0,
        expense: 0,
        service: 0,
        income: 0,
      };
      map.set(iso, item);
      list.push(item);
    }
    fRefuels.forEach((r) => {
      const b = map.get(r.date);
      if (b) b.fuel += Number(r.totalCost) || 0;
    });
    fExpenses.forEach((e) => {
      const b = map.get(e.date);
      if (!b) return;
      if (e.type === 'service') b.service += Number(e.amount) || 0;
      else b.expense += Number(e.amount) || 0;
    });
    fIncomes.forEach((i) => {
      const b = map.get(i.date);
      if (b) b.income += Number(i.netAmount) || 0;
    });
    return list.map((d) => ({
      ...d,
      fuel: Number(d.fuel.toFixed(0)),
      expense: Number(d.expense.toFixed(0)),
      service: Number(d.service.toFixed(0)),
      income: Number(d.income.toFixed(0)),
    }));
  }, [cashflowRangeKind, start, end, fRefuels, fExpenses, fIncomes, lang]);

  const cashflowShowToggle =
    cashflowRangeKind === 'month_year' &&
    cashflowMonthlyData.length > 12 &&
    cashflowYearlyData.length >= 2;
  const cashflowEffectiveGran =
    cashflowRangeKind === 'week'
      ? 'week'
      : cashflowRangeKind === 'day'
        ? 'day'
        : cashflowShowToggle
          ? cashflowGran
          : 'month';
  const cashflowIsScroll =
    cashflowEffectiveGran === 'day' ||
    (cashflowShowToggle && cashflowEffectiveGran === 'month');
  const cashflowData =
    cashflowEffectiveGran === 'week'
      ? cashflowWeeklyData
      : cashflowEffectiveGran === 'day'
        ? cashflowDailyData
        : cashflowEffectiveGran === 'year'
          ? cashflowYearlyData
          : cashflowMonthlyData;
  const cashflowJanKeys = useMemo(
    () =>
      cashflowEffectiveGran === 'month'
        ? cashflowMonthlyData
            .filter((d, idx) => idx > 0 && d.monthNum === 1)
            .map((d) => d.mk)
        : [],
    [cashflowEffectiveGran, cashflowMonthlyData]
  );

  useEffect(() => {
    if (!cashflowIsScroll || !cashflowScrollRef.current) return undefined;
    const el = cashflowScrollRef.current;
    const scrollToLatest = () => {
      if (!cashflowScrollRef.current) return;
      if (cashflowEffectiveGran === 'day' && cashflowData.length > 0) {
        let lastActiveIdx = -1;
        for (let i = cashflowData.length - 1; i >= 0; i -= 1) {
          const row = cashflowData[i];
          if ((row.income || 0) > 0 || (row.fuel || 0) > 0 || (row.expense || 0) > 0 || (row.service || 0) > 0) {
            lastActiveIdx = i;
            break;
          }
        }
        if (lastActiveIdx === -1) {
          const todayKey = getLocalIso(new Date());
          lastActiveIdx = cashflowData.findIndex((row) => row.mk === todayKey);
        }
        if (lastActiveIdx >= 0) {
          const slotWidth = el.scrollWidth / cashflowData.length;
          const targetRight = (lastActiveIdx + 1) * slotWidth + 16;
          el.scrollLeft = Math.max(0, targetRight - el.clientWidth);
          return;
        }
      }
      el.scrollLeft = el.scrollWidth;
    };
    const raf = requestAnimationFrame(scrollToLatest);
    const timer = setTimeout(scrollToLatest, 90);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [cashflowIsScroll, cashflowEffectiveGran, cashflowData, filterState.period, start, end]);

  const cashflowYMax = useMemo(() => {
    const maxRaw = cashflowData.reduce(
      (m, d) => Math.max(m, d.income, d.fuel + d.expense + d.service),
      0
    );
    if (maxRaw <= 0) return 500;
    if (maxRaw < 600) return Math.ceil((maxRaw * 1.15) / 100) * 100;
    if (maxRaw < 1000) return Math.ceil((maxRaw * 1.15) / 200) * 200;
    if (maxRaw <= 3000) return Math.ceil((maxRaw * 1.12) / 500) * 500;
    if (maxRaw <= 15000) return Math.ceil((maxRaw * 1.12) / 1000) * 1000;
    return Math.ceil((maxRaw * 1.12) / 5000) * 5000;
  }, [cashflowData]);

  const formatCashflowYTick = (v) => {
    if (v <= 0) return '0';
    if (v >= 1000) return `${Number((v / 1000).toFixed(1))}k`;
    return String(v);
  };

  // Determine whether fuel economy trend should aggregate by weighted monthly average
  const useMonthlyEconomy = useMemo(() => {
    const hasCustom = Boolean(filterState.customStart || filterState.customEnd);
    if (hasCustom) {
      if (filterState.customStart && filterState.customEnd) {
        const ms = new Date(filterState.customEnd).getTime() - new Date(filterState.customStart).getTime();
        return ms >= 365 * 24 * 60 * 60 * 1000;
      }
      return true;
    }
    const p = filterState.period || DEFAULT_STATS_FILTER_STATE.period;
    return p === 'this_year' || p === 'all';
  }, [filterState]);

  // Fuel economy trend data (weighted monthly/yearly average for year / all / >=365d ranges)
  const economyMonthlyData = useMemo(() => {
    if (!useMonthlyEconomy) return [];
    const valid = fRefuels.filter((r) => r.kmPerL && r.kmPerL > 1 && r.kmPerL < 80);
    const mMap = new Map();
    for (const r of valid) {
      const mk = monthKey(r.date);
      if (!mk) continue;
      const dist = Number(r.distance) || 0;
      const liters = dist > 0 ? dist / r.kmPerL : Number(r.liters) || 0;
      if (dist <= 0 || liters <= 0) continue;
      if (!mMap.has(mk)) mMap.set(mk, { mk, dist: 0, liters: 0 });
      const b = mMap.get(mk);
      b.dist += dist;
      b.liters += liters;
    }
    return Array.from(mMap.values())
      .sort((a, b) => a.mk.localeCompare(b.mk))
      .map((b) => ({
        mk: b.mk,
        year: b.mk.slice(0, 4),
        monthNum: Number(b.mk.slice(5)) || 0,
        date: formatShortMonth(b.mk, lang, true),
        value: convertEconomyNumber(b.dist / b.liters, fuelUnit),
        dist: b.dist,
        liters: b.liters,
      }));
  }, [fRefuels, fuelUnit, useMonthlyEconomy, lang]);

  const economyYearlyData = useMemo(() => {
    if (!useMonthlyEconomy) return [];
    const yMap = new Map();
    for (const b of economyMonthlyData) {
      if (!yMap.has(b.year)) yMap.set(b.year, { year: b.year, dist: 0, liters: 0 });
      const y = yMap.get(b.year);
      y.dist += b.dist;
      y.liters += b.liters;
    }
    return Array.from(yMap.values())
      .sort((a, b) => a.year.localeCompare(b.year))
      .map((y) => ({
        mk: y.year,
        date: y.year,
        value: convertEconomyNumber(y.dist / y.liters, fuelUnit),
      }));
  }, [economyMonthlyData, fuelUnit, useMonthlyEconomy]);

  const economyShowToggle =
    useMonthlyEconomy && economyMonthlyData.length > 12 && economyYearlyData.length >= 2;
  const economyEffectiveGran = economyShowToggle ? fuelGran : 'month';
  const economyIsScroll = economyShowToggle && economyEffectiveGran === 'month';
  const economyJanKeys = useMemo(
    () =>
      economyMonthlyData
        .filter((d, idx) => idx > 0 && d.monthNum === 1)
        .map((d) => d.mk),
    [economyMonthlyData]
  );

  useEffect(() => {
    if (!economyIsScroll || !fuelScrollRef.current) return;
    const el = fuelScrollRef.current;
    const raf = requestAnimationFrame(() => {
      el.scrollLeft = el.scrollWidth;
    });
    return () => cancelAnimationFrame(raf);
  }, [economyIsScroll, economyMonthlyData.length]);

  const economyData = useMemo(() => {
    if (economyEffectiveGran === 'year' && economyYearlyData.length >= 2) {
      return economyYearlyData.map((d) => ({ ...d, xKey: d.mk || d.date }));
    }
    if (useMonthlyEconomy && economyMonthlyData.length >= 2) {
      return economyMonthlyData.map((d) => ({ ...d, xKey: d.mk || d.date }));
    }
    const valid = fRefuels.filter((r) => r.kmPerL && r.kmPerL > 1 && r.kmPerL < 80);
    return valid.map((r, idx) => ({
      xKey: `${r.id || r.date || 'pt'}_${idx}`,
      date: r.date.slice(5),
      value: convertEconomyNumber(r.kmPerL, fuelUnit),
      station: r.station || '',
      odo: r.odometer,
    }));
  }, [
    fRefuels,
    fuelUnit,
    useMonthlyEconomy,
    economyEffectiveGran,
    economyYearlyData,
    economyMonthlyData,
  ]);

  const economyLabelMap = useMemo(() => {
    const map = new Map();
    economyData.forEach((d) => {
      map.set(d.xKey, d.date);
    });
    return map;
  }, [economyData]);

  // Evenly distributed X-axis ticks when > 12 points are fitted into a single screen (e.g. 3 months)
  const economyEvenTicks = useMemo(() => {
    const n = economyData.length;
    if (economyIsScroll || n <= 12) return undefined;
    const target = Math.min(6, n);
    const idxs = new Set();
    for (let i = 0; i < target; i++) {
      idxs.add(Math.round((i * (n - 1)) / (target - 1)));
    }
    return Array.from(idxs)
      .sort((a, b) => a - b)
      .map((i) => economyData[i].xKey);
  }, [economyData, economyIsScroll]);

  // Tight Y-axis domain so peaks/valleys fill the card nicely with zero bloated top margin
  const economyYDomain = useMemo(() => {
    const vals = economyData.map((d) => Number(d.value)).filter((v) => Number.isFinite(v) && v > 0);
    if (vals.length === 0) return ['auto', 'auto'];
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const span = Math.max(0.5, rawMax - rawMin);
    const padBottom = Math.max(0.25, span * 0.08);
    const padTop =
      economyEffectiveGran === 'year'
        ? Math.max(0.45, span * 0.24)
        : Math.max(0.35, span * 0.12);
    const min = Math.max(0, Math.floor((rawMin - padBottom) * 2) / 2);
    const max = Math.ceil((rawMax + padTop) * 2) / 2;
    return [min, Math.max(min + 1, max)];
  }, [economyData, economyEffectiveGran]);

  const economyShowDotsNormal = economyData.length <= 15;

  // Expense breakdown donut chart (group by normalized display name so edited/legacy entries merge cleanly)
  const breakdownData = useMemo(() => {
    const map = new Map();
    const NEUTRAL_COLORS = new Set(['#64748b', '#475569']);
    const addSlice = (kind, displayLabel, amount, color, fallbackName) => {
      const amt = Number(amount) || 0;
      if (amt <= 0) return;
      const cleanName = String(displayLabel || '').trim() || fallbackName;
      const key = `${kind}_${cleanName.toLowerCase()}`;
      if (!map.has(key)) {
        map.set(key, {
          id: key,
          name: cleanName,
          value: amt,
          color: color || '#475569',
        });
      } else {
        const existing = map.get(key);
        existing.value += amt;
        const curColor = String(existing.color || '').toLowerCase();
        const nextColor = String(color || '').toLowerCase();
        if (NEUTRAL_COLORS.has(curColor) && nextColor && !NEUTRAL_COLORS.has(nextColor)) {
          existing.color = color;
        }
      }
    };

    if (summary.fuelSpend > 0) {
      map.set('fuel', { id: 'fuel', name: t('typeRefuel'), value: Number(summary.fuelSpend.toFixed(2)), color: '#D97706' });
    }
    fExpenses.forEach((e) => {
      const kind = e.type === 'service' ? 'service' : 'expense';
      if (kind === 'service') {
        const entries = getServiceBreakdownEntries(e, lang, settings.categories);
        entries.forEach((entry) => {
          addSlice('service', entry.displayLabel, entry.amount, entry.color, t('typeService'));
        });
      } else {
        const cat = getCategoryMeta(e.category, kind, lang, settings.categories, e.customLabel);
        addSlice('expense', cat.label, e.amount, cat.color, t('typeExpense'));
      }
    });
    return Array.from(map.values())
      .map((d) => ({ ...d, value: Number(d.value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);
  }, [summary.fuelSpend, fExpenses, lang, t, settings.categories]);

  // Platform income breakdown
  const platformStats = useMemo(() => {
    const map = new Map();
    fIncomes.forEach((i) => {
      const entries = getIncomeBreakdownEntries(i, lang, settings.categories);
      entries.forEach((entry) => {
        const key = entry.label ? `${entry.platform}_${entry.label}` : entry.platform;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            label: entry.displayLabel,
            color: entry.color,
            net: 0,
            gross: 0,
            trips: 0,
            hours: 0,
          });
        }
        const p = map.get(key);
        p.net += Number(entry.amount) || 0;
        p.gross += Number(entry.amount) || 0;
        p.trips += Number(entry.trips) || 0;
        p.hours += Number(entry.hours) || 0;
      });
    });
    return Array.from(map.values()).sort((a, b) => b.net - a.net);
  }, [fIncomes, lang, settings.categories]);

  // Station stats (merged by brand, split by fuel grade, with sub-station drilldown)
  const stationStats = useMemo(() => {
    const map = new Map();
    const unknownLabel = lang === 'en' ? 'Unknown' : lang === 'ms' ? 'Tidak diketahui' : '未填写';
    fRefuels.forEach((r) => {
      const rawName = (r.station || '').trim();
      const detected = rawName ? detectStationBrand(rawName) : null;
      const splitParts = rawName ? splitStationBrandAndArea(rawName) : { brand: '', area: '' };
      const brand = detected
        ? detected.name
        : splitParts.brand || rawName || unknownLabel;
      const fuelType = String(r.fuelType || 'Other').trim();
      const key = `${brand.toLowerCase()}__${fuelType.toLowerCase()}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          brand,
          fuelType,
          color: detected?.color || '#0B7A75',
          spend: 0,
          liters: 0,
          count: 0,
          subMap: new Map(),
        });
      }
      const s = map.get(key);
      const cost = Number(r.totalCost) || 0;
      const liters = Number(r.liters) || 0;
      s.spend += cost;
      s.liters += liters;
      s.count += 1;

      const subLabel = rawName
        ? (splitParts.area || rawName)
        : unknownLabel;
      const subKey = subLabel.toLowerCase();
      if (!s.subMap.has(subKey)) {
        s.subMap.set(subKey, {
          key: subKey,
          name: subLabel,
          rawName: rawName || unknownLabel,
          spend: 0,
          liters: 0,
          count: 0,
        });
      }
      const sub = s.subMap.get(subKey);
      sub.spend += cost;
      sub.liters += liters;
      sub.count += 1;
    });
    return Array.from(map.values())
      .map(({ subMap, ...rest }) => ({
        ...rest,
        subStations: Array.from(subMap.values()).sort((a, b) => b.spend - a.spend),
      }))
      .sort((a, b) => b.spend - a.spend);
  }, [fRefuels, lang]);

  const periodLabels = {
    this_week: t('filterThisWeek'),
    last_week: t('filterLastWeek'),
    this_month: t('filterThisMonth'),
    last_month: t('filterLastMonth'),
    '3m': t('filter3M'),
    this_year: t('filterThisYear'),
  };
  const typeLabels = {
    spend: t('filterSpend'),
    refuel: t('typeRefuel'),
    expense: t('typeExpense'),
    service: t('typeService'),
    income: t('typeIncome'),
  };

  const periodLabel = hasCustomDates
    ? `${filterState.customStart ? formatShortDayLabel(filterState.customStart, lang) : '…'} ~ ${filterState.customEnd ? formatShortDayLabel(filterState.customEnd, lang) : '…'}`
    : filterState.period && filterState.period !== 'all'
    ? periodLabels[filterState.period] || filterState.period
    : '';

  const isNonDefaultPeriod = hasCustomDates || filterState.period !== DEFAULT_STATS_FILTER_STATE.period;
  const activeFilterCount =
    (isNonDefaultPeriod ? 1 : 0) + (fType !== 'all' ? 1 : 0) + (hasReceiptOnly ? 1 : 0);
  const showFilterRow = Boolean(periodLabel || fType !== 'all' || hasReceiptOnly);

  // Dynamic top-corner radius for stacked spend bars (whichever segment is topmost gets rounded top corners)
  const renderIncomeBarShape = (props) => {
    const { x, y, width, height, fill } = props;
    if (!width || !height || height <= 0) return null;
    const r = Math.min(5, width / 2, height);
    const d = `M${x},${y + height} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + width - r},${y} Q${x + width},${y} ${x + width},${y + r} L${x + width},${y + height} Z`;
    return (
      <g>
        <path d={d} fill={fill} />
        <path d={d} fill="url(#barGradVert)" pointerEvents="none" />
      </g>
    );
  };

  const renderSpendBarShape = (key) => (props) => {
    const { x, y, width, height, fill, payload } = props;
    if (!width || !height || height <= 0) return null;
    const hasService = (payload?.service || 0) > 0;
    const hasExpense = (payload?.expense || 0) > 0;
    const isTop =
      (key === 'service' && hasService) ||
      (key === 'expense' && !hasService && hasExpense) ||
      (key === 'fuel' && !hasService && !hasExpense);
    if (!isTop) {
      return (
        <g>
          <rect x={x} y={y} width={width} height={height} fill={fill} />
          <rect x={x} y={y} width={width} height={height} fill="url(#barGradVert)" pointerEvents="none" />
        </g>
      );
    }
    const r = Math.min(5, width / 2, height);
    const d = `M${x},${y + height} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + width - r},${y} Q${x + width},${y} ${x + width},${y + r} L${x + width},${y + height} Z`;
    return (
      <g>
        <path d={d} fill={fill} />
        <path d={d} fill="url(#barGradVert)" pointerEvents="none" />
      </g>
    );
  };

  const donutHiddenCount = useMemo(() => {
    if (donutHiddenIds.size === 0) return 0;
    const valid = new Set(breakdownData.map((entry, idx) => entry.id || `${entry.name}_${idx}`));
    let count = 0;
    donutHiddenIds.forEach((id) => {
      if (valid.has(id)) count += 1;
    });
    return count;
  }, [donutHiddenIds, breakdownData]);

  const renderScrollMonthTick = ({ x, y, payload }) => {
    const mk = String(payload?.value || '');
    const mNum = Number(mk.slice(5)) || 0;
    const isJan = mNum === 1;
    const text = isJan ? `${mk.slice(2, 4)}/1` : String(mNum || mk);
    return (
      <text
        x={x}
        y={y + 12}
        textAnchor="middle"
        fontSize={11}
        fontWeight={isJan ? 700 : 500}
        fill={isJan ? 'var(--text)' : 'var(--text-muted)'}
      >
        {text}
      </text>
    );
  };

  const renderCashflowTooltip = ({ active, payload }) => {
    if (!active || !payload || payload.length === 0) return null;
    const row = payload[0]?.payload;
    if (!row) return null;
    const items = [
      { key: 'income', label: t('legendIncome'), value: Number(row.income) || 0, color: 'var(--income)' },
      { key: 'fuel', label: t('legendFuel'), value: Number(row.fuel) || 0, color: 'var(--fuel)' },
      { key: 'expense', label: t('legendExpense'), value: Number(row.expense) || 0, color: 'var(--expense)' },
      { key: 'service', label: t('legendService'), value: Number(row.service) || 0, color: 'var(--service)' },
    ];
    const shownItems = items.filter((it) => it.key === 'income' || it.value > 0);
    const spendTotal = items[1].value + items[2].value + items[3].value;
    const net = items[0].value - spendTotal;
    return (
      <div className="cashflow-tooltip">
        <div className="cashflow-tooltip-title">{row.label}</div>
        {shownItems.map((it) => (
          <div key={it.key} className="cashflow-tooltip-row">
            <span className="cashflow-tooltip-label">
              <span className="cashflow-tooltip-dot" style={{ background: it.color }} />
              {it.label}
            </span>
            <span className="cashflow-tooltip-val num">{formatMoney(it.value, currency, 0)}</span>
          </div>
        ))}
        <div className="cashflow-tooltip-row cashflow-tooltip-net">
          <span className="cashflow-tooltip-label">{t('netProfit')}</span>
          <span
            className="cashflow-tooltip-val num"
            style={{ color: net >= 0 ? 'var(--income)' : 'var(--danger)' }}
          >
            {net > 0 ? '+' : ''}
            {formatMoney(net, currency, 0)}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="page-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
          {t('navStats')}
        </h1>
        <button
          type="button"
          id="stats-filter-btn"
          className={`log-filter-btn prominent ${activeFilterCount > 0 ? 'active' : ''}`}
          onClick={() => setFilterModalOpen(true)}
          aria-label={t('filterBtn')}
          title={t('filterTitle')}
        >
          <SlidersHorizontal size={14} strokeWidth={2.4} />
          <span>{t('filterBtn')}</span>
          {activeFilterCount > 0 && (
            <span className="log-filter-badge num">{activeFilterCount}</span>
          )}
        </button>
      </div>

      {showFilterRow && (
        <div className="log-active-filters" style={{ marginTop: -4 }}>
          {periodLabel && (
            <button
              type="button"
              className="log-filter-pill"
              onClick={() =>
                setFilterState((prev) => ({ ...prev, period: 'all', customStart: '', customEnd: '' }))
              }
            >
              <span>{periodLabel}</span>
              <X size={12} />
            </button>
          )}
          {fType !== 'all' && (
            <button
              type="button"
              className="log-filter-pill"
              onClick={() => setFilterState((prev) => ({ ...prev, type: 'all' }))}
            >
              <span>{typeLabels[fType] || fType}</span>
              <X size={12} />
            </button>
          )}
          {hasReceiptOnly && (
            <button
              type="button"
              className="log-filter-pill"
              onClick={() => setFilterState((prev) => ({ ...prev, hasReceipt: false }))}
            >
              <span>{t('receiptAttached')}</span>
              <X size={12} />
            </button>
          )}
          {activeFilterCount > 0 && (
            <button
              type="button"
              id="stats-clear-filters-btn"
              className="log-filter-clear"
              onClick={() => setFilterState({ ...DEFAULT_STATS_FILTER_STATE })}
            >
              {t('filterClearAll')}
            </button>
          )}
        </div>
      )}

      {/* Summary KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">{t('totalIncome')}</div>
          <div className="kpi-value num" style={{ color: 'var(--income)' }}>
            {formatMoney(summary.totalIncome, currency, 0)}
          </div>
          <div
            className="kpi-sub num"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 3, fontSize: 10, flexWrap: 'wrap' }}
          >
            <span style={{ whiteSpace: 'nowrap' }}>
              {summary.totalTrips} {t('jobsShort')}
            </span>
            <span style={{ whiteSpace: 'nowrap' }}>
              {t('onlineMini')} {formatDuration(summary.totalHours) || '0h'}
            </span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">{t('netProfit')}</div>
          <div
            className="kpi-value num"
            style={{ color: summary.netProfit >= 0 ? 'var(--income)' : 'var(--danger)' }}
          >
            {summary.netProfit > 0 ? '+' : ''}
            {formatMoney(summary.netProfit, currency, 0)}
          </div>
          <div className="kpi-sub num">
            {summary.profitPerKm !== null
              ? `${t('profitPerKm')}: ${formatMoney(summary.profitPerKm, currency, 2)}`
              : `${t('totalDistance')}: ${formatNumber(summary.distance)} km`}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">{t('totalExpense')}</div>
          <div className="kpi-value num">{formatMoney(summary.totalSpend, currency, 0)}</div>
          <div
            className="kpi-sub num"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4, fontSize: 10.5, flexWrap: 'wrap' }}
          >
            <span style={{ whiteSpace: 'nowrap' }}>
              {lang === 'en' ? 'Exp' : lang === 'ms' ? 'Bel.' : '费用'}{' '}
              {formatCompactKpiMoney(summary.expenseOnlySpend, currency, lang)}
            </span>
            <span style={{ whiteSpace: 'nowrap' }}>
              {lang === 'en' ? 'Svc' : lang === 'ms' ? 'Srv' : '保养'}{' '}
              {formatCompactKpiMoney(summary.serviceOnlySpend, currency, lang)}
            </span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">{t('totalLiters')}</div>
          <div className="kpi-value num">{formatNumber(summary.totalLiters, 1)} L</div>
          <div className="kpi-sub num">
            {t('totalFuel')}:{' '}
            {summary.fuelSpend >= 10000
              ? formatCompactKpiMoney(summary.fuelSpend, currency, lang)
              : formatMoney(summary.fuelSpend, currency, 2)}
          </div>
        </div>
      </div>

      {/* 1. Income Sources & 2. Expense Breakdown */}
      <div className="chart-grid two-col">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t('incomePlatforms')}</h2>
          </div>
          {platformStats.length === 0 ? (
            <div className="empty-state" style={{ padding: 20 }}>
              <div className="empty-sub">{t('noChartData')}</div>
            </div>
          ) : (
            <div>
              {platformStats.map((p) => {
                const pct = summary.totalIncome > 0 ? (p.net / summary.totalIncome) * 100 : 0;
                return (
                  <div key={p.id} style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 700 }}>
                      <span>{p.label}</span>
                      <span className="num" style={{ color: 'var(--income)' }}>
                        {formatMoney(p.net, currency, 0)} ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%`, background: makeBarGradient(p.color) }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }} className="num">
                      <span>{p.trips > 0 ? `${p.trips} ${t('jobsShort')}` : '—'}</span>
                      <span>
                        {p.trips > 0 ? `${t('earnPerTrip')}: ${formatMoney(p.net / p.trips, currency)}` : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card" id="stats-expense-breakdown-card">
          <div className="card-header">
            <h2 className="card-title">{t('expenseBreakdown')}</h2>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {donutHiddenCount > 0 && (
                <button
                  type="button"
                  id="expense-donut-reset-btn"
                  className="expense-donut-header-reset-btn"
                  onClick={() => setDonutHiddenIds(new Set())}
                >
                  <RotateCcw size={12} />
                  <span>{t('donutResetBtn')}</span>
                </button>
              )}
              {breakdownData.length > 0 && (
                <span className="num" style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                  {breakdownData.length}
                </span>
              )}
            </div>
          </div>
          {breakdownData.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              <div className="empty-sub">{t('noChartData')}</div>
            </div>
          ) : (
            <ExpenseDonutChart
              series={breakdownData.map((entry, idx) => ({
                id: entry.id || `${entry.name}_${idx}`,
                name: entry.name,
                value: entry.value,
                color: entry.color || CHART_COLORS[idx % CHART_COLORS.length],
              }))}
              center={{
                label: t('totalExpense'),
                visibleLabel: t('donutVisibleTotal'),
                emptyLabel: t('donutEmptyLabel'),
                value: (total) => formatMoney(total, currency, 0),
                hiddenLabel: (count) =>
                  t('donutHiddenPrefix')
                    ? `${t('donutHiddenPrefix')} ${count} ${t('donutHiddenSuffix')}`
                    : `${count} ${t('donutHiddenSuffix')}`,
              }}
              formatValue={(val) => formatMoney(val, currency, 0)}
              ariaLabel={t('expenseBreakdown')}
              showAllLabel={t('showAllStations')}
              collapseLabel={t('collapseCategories')}
              hiddenIds={donutHiddenIds}
              onChangeHiddenIds={setDonutHiddenIds}
            />
          )}
        </div>
      </div>

      {/* 3. Cashflow Chart (Daily / Weekly / Monthly / Yearly) */}
      <div className="card" id="stats-cashflow-card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 8 }}>
          <h2 className="card-title">
            {cashflowEffectiveGran === 'year'
              ? t('cashflowYearlyChart')
              : cashflowEffectiveGran === 'day'
                ? t('cashflowDailyChart')
                : cashflowEffectiveGran === 'week'
                  ? t('cashflowWeeklyChart')
                  : t('cashflowChart')}
          </h2>
          {cashflowShowToggle && (
            <div className="cashflow-toggle compact" role="tablist" aria-label={t('cashflowChart')}>
              <span
                className="cashflow-toggle-thumb"
                style={{
                  transform: cashflowGran === 'month' ? 'translateX(100%)' : 'translateX(0%)',
                }}
                aria-hidden="true"
              />
              <button
                type="button"
                id="cashflow-gran-year"
                role="tab"
                aria-selected={cashflowGran === 'year'}
                className={`cashflow-toggle-btn ${cashflowGran === 'year' ? 'active' : ''}`}
                onClick={() => setCashflowGran('year')}
              >
                {t('granYear')}
              </button>
              <button
                type="button"
                id="cashflow-gran-month"
                role="tab"
                aria-selected={cashflowGran === 'month'}
                className={`cashflow-toggle-btn ${cashflowGran === 'month' ? 'active' : ''}`}
                onClick={() => setCashflowGran('month')}
              >
                {t('granMonth')}
              </button>
            </div>
          )}
        </div>
        <div className="cashflow-legend" style={{ marginBottom: 8 }}>
          <span className="cashflow-legend-item">
            <span className="cashflow-legend-dot" style={{ background: 'var(--income)' }} />
            {t('legendIncome')}
          </span>
          <span className="cashflow-legend-item">
            <span className="cashflow-legend-dot" style={{ background: 'var(--fuel)' }} />
            {t('legendFuel')}
          </span>
          <span className="cashflow-legend-item">
            <span className="cashflow-legend-dot" style={{ background: 'var(--expense)' }} />
            {t('legendExpense')}
          </span>
          <span className="cashflow-legend-item">
            <span className="cashflow-legend-dot" style={{ background: 'var(--service)' }} />
            {t('legendService')}
          </span>
        </div>
        {cashflowIsScroll && (
          <div className="chart-scroll-hint">
            {cashflowEffectiveGran === 'day' ? t('chartScrollDayHint') : t('chartScrollHint')}
          </div>
        )}
        {cashflowData.length === 0 ? (
          <div className="empty-state" style={{ padding: 24 }}>
            <div className="empty-sub">{t('noChartData')}</div>
          </div>
        ) : cashflowIsScroll ? (
          <div className="chart-scroll-wrap" ref={cashflowScrollRef}>
            <BarChart
              key={`cf-scroll-${cashflowEffectiveGran}-${cashflowData.length}-${filterState.period || 'all'}`}
              data={cashflowData}
              width={Math.max(320, cashflowData.length * 40)}
              height={240}
              maxBarSize={20}
              barGap={3}
              accessibilityLayer={false}
              margin={{ top: 8, right: 12, left: -8, bottom: 0 }}
            >
              <defs>
                <linearGradient id="barGradVert" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.28} />
                  <stop offset="48%" stopColor="#FFFFFF" stopOpacity={0} />
                  <stop offset="100%" stopColor="#000000" stopOpacity={0.14} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              {cashflowJanKeys.map((jk) => (
                <ReferenceLine key={jk} x={jk} stroke="var(--border-strong)" strokeDasharray="3 3" strokeOpacity={0.7} />
              ))}
              {cashflowEffectiveGran === 'day' ? (
                <XAxis
                  dataKey="mk"
                  interval={0}
                  tickFormatter={(d) => String(Number(String(d).slice(8)) || d)}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
              ) : (
                <XAxis
                  dataKey="mk"
                  interval={0}
                  tick={renderScrollMonthTick}
                  axisLine={false}
                  tickLine={false}
                />
              )}
              <YAxis
                domain={[0, cashflowYMax]}
                width={42}
                tickFormatter={formatCashflowYTick}
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'var(--border)', stroke: 'none', radius: 6 }}
                content={renderCashflowTooltip}
              />
              <Bar
                dataKey="income"
                name={t('legendIncome')}
                fill="var(--income)"
                shape={renderIncomeBarShape}
                isAnimationActive
                animationDuration={650}
                animationEasing="ease-out"
                animationBegin={0}
              />
              <Bar
                dataKey="fuel"
                name={t('legendFuel')}
                stackId="spend"
                fill="var(--fuel)"
                shape={renderSpendBarShape('fuel')}
                isAnimationActive
                animationDuration={650}
                animationEasing="ease-out"
                animationBegin={40}
              />
              <Bar
                dataKey="expense"
                name={t('legendExpense')}
                stackId="spend"
                fill="var(--expense)"
                shape={renderSpendBarShape('expense')}
                isAnimationActive
                animationDuration={650}
                animationEasing="ease-out"
                animationBegin={80}
              />
              <Bar
                dataKey="service"
                name={t('legendService')}
                stackId="spend"
                fill="var(--service)"
                shape={renderSpendBarShape('service')}
                isAnimationActive
                animationDuration={650}
                animationEasing="ease-out"
                animationBegin={120}
              />
            </BarChart>
          </div>
        ) : (
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                key={`cf-${cashflowEffectiveGran}-${cashflowData.length}-${filterState.period || 'all'}`}
                data={cashflowData}
                maxBarSize={26}
                barGap={5}
                barCategoryGap="24%"
                accessibilityLayer={false}
                margin={{ top: 8, right: 6, left: -8, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="barGradVert" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.28} />
                    <stop offset="48%" stopColor="#FFFFFF" stopOpacity={0} />
                    <stop offset="100%" stopColor="#000000" stopOpacity={0.14} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="axisLabel"
                  interval={0}
                  tick={{
                    fill: 'var(--text-muted)',
                    fontSize:
                      cashflowEffectiveGran === 'year'
                        ? 12
                        : cashflowData.length > 8
                          ? lang === 'zh'
                            ? 11
                            : 9.5
                          : 12,
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, cashflowYMax]}
                  width={42}
                  tickFormatter={formatCashflowYTick}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--border)', stroke: 'none', radius: 6 }}
                  content={renderCashflowTooltip}
                />
                <Bar
                  dataKey="income"
                  name={t('legendIncome')}
                  fill="var(--income)"
                  shape={renderIncomeBarShape}
                  isAnimationActive
                  animationDuration={650}
                  animationEasing="ease-out"
                  animationBegin={0}
                />
                <Bar
                  dataKey="fuel"
                  name={t('legendFuel')}
                  stackId="spend"
                  fill="var(--fuel)"
                  shape={renderSpendBarShape('fuel')}
                  isAnimationActive
                  animationDuration={650}
                  animationEasing="ease-out"
                  animationBegin={40}
                />
                <Bar
                  dataKey="expense"
                  name={t('legendExpense')}
                  stackId="spend"
                  fill="var(--expense)"
                  shape={renderSpendBarShape('expense')}
                  isAnimationActive
                  animationDuration={650}
                  animationEasing="ease-out"
                  animationBegin={80}
                />
                <Bar
                  dataKey="service"
                  name={t('legendService')}
                  stackId="spend"
                  fill="var(--service)"
                  shape={renderSpendBarShape('service')}
                  isAnimationActive
                  animationDuration={650}
                  animationEasing="ease-out"
                  animationBegin={120}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 4. Fuel Trend & 5. Gas Station Stats */}
      <div className="chart-grid two-col">
        <div className="card">
          <div className="card-header" style={{ flexWrap: 'wrap', gap: 8 }}>
            <h2 className="card-title">
              {economyEffectiveGran === 'year' ? t('fuelTrendYearlyChart') : t('fuelTrendChart')}
            </h2>
            {economyShowToggle && (
              <div className="cashflow-toggle compact" role="tablist" aria-label={t('fuelTrendChart')}>
                <span
                  className="cashflow-toggle-thumb"
                  style={{
                    transform: fuelGran === 'month' ? 'translateX(100%)' : 'translateX(0%)',
                  }}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  id="fuel-gran-year"
                  role="tab"
                  aria-selected={fuelGran === 'year'}
                  className={`cashflow-toggle-btn ${fuelGran === 'year' ? 'active' : ''}`}
                  onClick={() => setFuelGran('year')}
                >
                  {t('granYear')}
                </button>
                <button
                  type="button"
                  id="fuel-gran-month"
                  role="tab"
                  aria-selected={fuelGran === 'month'}
                  className={`cashflow-toggle-btn ${fuelGran === 'month' ? 'active' : ''}`}
                  onClick={() => setFuelGran('month')}
                >
                  {t('granMonth')}
                </button>
              </div>
            )}
          </div>
          {economyIsScroll && (
            <div className="chart-scroll-hint">{t('chartScrollHint')}</div>
          )}
          {economyData.length < 2 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              <div className="empty-sub">{t('noChartData')}</div>
            </div>
          ) : economyIsScroll ? (
            <div className="chart-scroll-wrap" ref={fuelScrollRef}>
              <AreaChart
                key={`ft-scroll-${economyData.length}-${filterState.period || 'all'}`}
                data={economyData}
                width={Math.max(320, economyData.length * 40)}
                height={240}
                accessibilityLayer={false}
                margin={{ top: 12, right: 16, left: -14, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="fuelAreaGradScroll" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.34} />
                    <stop offset="68%" stopColor="var(--accent)" stopOpacity={0.09} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                {economyJanKeys.map((jk) => (
                  <ReferenceLine key={jk} x={jk} stroke="var(--border-strong)" strokeDasharray="3 3" strokeOpacity={0.7} />
                ))}
                <XAxis
                  dataKey="mk"
                  interval={0}
                  tick={renderScrollMonthTick}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={economyYDomain}
                  tickFormatter={(v) => (Number.isFinite(Number(v)) ? Number(v).toFixed(1) : v)}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface-elevated)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    fontSize: 12.5,
                  }}
                  formatter={(val) => [`${val} ${unitLabel}`, t('avgEconomy')]}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  baseValue={typeof economyYDomain[0] === 'number' ? economyYDomain[0] : 'dataMin'}
                  stroke="var(--accent)"
                  strokeWidth={2.5}
                  fill="url(#fuelAreaGradScroll)"
                  dot={{ r: 3.5, fill: 'var(--surface)', stroke: 'var(--accent)', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: 'var(--accent)', strokeWidth: 0 }}
                  isAnimationActive
                  animationDuration={600}
                  animationEasing="ease-out"
                />
              </AreaChart>
            </div>
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  key={`ft-${economyEffectiveGran}-${economyData.length}-${filterState.period || 'all'}`}
                  data={economyData}
                  accessibilityLayer={false}
                  margin={{
                    top: economyEffectiveGran === 'year' ? 26 : 10,
                    right: economyEffectiveGran === 'year' ? 20 : 14,
                    left: -14,
                    bottom: 0,
                  }}
                >
                  <defs>
                    <linearGradient id="fuelAreaGradNormal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.34} />
                      <stop offset="68%" stopColor="var(--accent)" stopOpacity={0.09} />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="xKey"
                    ticks={economyEvenTicks}
                    interval={0}
                    padding={{ left: 10, right: 12 }}
                    tickFormatter={(xk) => economyLabelMap.get(xk) || xk}
                    tick={{
                      fill: 'var(--text-muted)',
                      fontSize:
                        economyEffectiveGran === 'year'
                          ? 12
                          : economyData.length > 12
                            ? 10.5
                            : economyData.length > 8
                              ? lang === 'zh'
                                ? 11
                                : 9.5
                              : 11.5,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={economyYDomain}
                    tickFormatter={(v) => (Number.isFinite(Number(v)) ? Number(v).toFixed(1) : v)}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11.5 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--surface-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      fontSize: 12.5,
                    }}
                    labelFormatter={(xk) => economyLabelMap.get(xk) || xk}
                    formatter={(val) => [`${val} ${unitLabel}`, t('avgEconomy')]}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    baseValue={typeof economyYDomain[0] === 'number' ? economyYDomain[0] : 'dataMin'}
                    stroke="var(--accent)"
                    strokeWidth={economyData.length > 20 ? 2.2 : 2.6}
                    fill="url(#fuelAreaGradNormal)"
                    dot={
                      economyEffectiveGran === 'year'
                        ? { r: 4.5, fill: 'var(--surface)', stroke: 'var(--accent)', strokeWidth: 2.3 }
                        : economyShowDotsNormal
                          ? { r: 3.5, fill: 'var(--surface)', stroke: 'var(--accent)', strokeWidth: 2 }
                          : false
                    }
                    activeDot={{ r: 6, fill: 'var(--accent)', strokeWidth: 0 }}
                    isAnimationActive
                    animationDuration={600}
                    animationEasing="ease-out"
                  >
                    {economyEffectiveGran === 'year' && (
                      <LabelList
                        dataKey="value"
                        position="top"
                        offset={10}
                        fill="var(--text)"
                        fontSize={11.5}
                        fontWeight={700}
                        formatter={(v) => (typeof v === 'number' ? v.toFixed(1) : v)}
                      />
                    )}
                  </Area>
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card" id="stats-stations-card">
          <div className="card-header" style={{ flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <h2 className="card-title">{t('stationStats')}</h2>
              {stationStats.length > 0 && (
                <span className="num" style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                  {stationStats.length}
                </span>
              )}
            </div>
            {stationStats.length > 1 && (
              <div className="cashflow-toggle compact" role="tablist" aria-label={t('stationStats')}>
                <span
                  className="cashflow-toggle-thumb"
                  style={{
                    transform: stationSort === 'price' ? 'translateX(100%)' : 'translateX(0%)',
                  }}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  id="station-sort-spend"
                  role="tab"
                  aria-selected={stationSort === 'spend'}
                  className={`cashflow-toggle-btn ${stationSort === 'spend' ? 'active' : ''}`}
                  onClick={() => setStationSort('spend')}
                >
                  {t('stationSortSpend')}
                </button>
                <button
                  type="button"
                  id="station-sort-price"
                  role="tab"
                  aria-selected={stationSort === 'price'}
                  className={`cashflow-toggle-btn ${stationSort === 'price' ? 'active' : ''}`}
                  onClick={() => setStationSort('price')}
                >
                  {t('stationSortPrice')}
                </button>
              </div>
            )}
          </div>
          {stationStats.length === 0 ? (
            <div className="empty-state" style={{ padding: 20 }}>
              <div className="empty-sub">{t('noChartData')}</div>
            </div>
          ) : (
            <div>
              {(() => {
                const sorted = [...stationStats].sort((a, b) => {
                  if (stationSort === 'price') {
                    const pa = a.liters > 0 ? a.spend / a.liters : Number.POSITIVE_INFINITY;
                    const pb = b.liters > 0 ? b.spend / b.liters : Number.POSITIVE_INFINITY;
                    return pa - pb;
                  }
                  return b.spend - a.spend;
                });
                return showAllStations ? sorted : sorted.slice(0, 3);
              })().map((s) => {
                const pct = summary.fuelSpend > 0 ? (s.spend / summary.fuelSpend) * 100 : 0;
                const isEv = s.fuelType.toUpperCase() === 'EV';
                const unit = isEv ? 'kWh' : 'L';
                const fuelCls = getFuelTagClass(s.fuelType);
                const isExpanded = expandedStationKeys.has(s.key);
                const hasSubs = s.subStations && s.subStations.length > 0;
                const barGrad = makeBarGradient(s.color || '#0B7A75');
                return (
                  <div key={s.key} style={{ marginBottom: 12 }}>
                    <button
                      type="button"
                      className="station-expand-row"
                      aria-expanded={isExpanded}
                      onClick={() => hasSubs && toggleStationKey(s.key)}
                      style={{
                        width: '100%',
                        background: 'transparent',
                        border: 'none',
                        padding: '4px 2px',
                        cursor: hasSubs ? 'pointer' : 'default',
                        color: 'inherit',
                        font: 'inherit',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                          <StationLogo name={s.brand} size={34} />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 700, fontSize: 13.5 }}>{s.brand}</span>
                              <span className={`tag fuel compact-tag ${fuelCls}`.trim()}>
                                {s.fuelType}
                              </span>
                            </div>
                            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }} className="num">
                              {s.count}x · {s.liters.toFixed(1)} {unit}
                              {s.subStations.length > 1 ? ` · ${s.subStations.length} ${t('stationSubBranches')}` : ''}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                          <div style={{ textAlign: 'right' }} className="num">
                            <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                              {formatMoney(s.spend, currency)}{' '}
                              <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)' }}>
                                ({pct.toFixed(0)}%)
                              </span>
                            </div>
                            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                              {s.liters > 0 ? `${formatMoney(s.spend / s.liters, currency, 2)}/${unit}` : ''}
                            </div>
                          </div>
                          {hasSubs && (
                            <ChevronDown
                              size={16}
                              style={{
                                color: 'var(--text-muted)',
                                flexShrink: 0,
                                transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                                transition: 'transform 0.2s ease',
                              }}
                            />
                          )}
                        </div>
                      </div>
                      <div className="progress-track" style={{ marginTop: 7 }}>
                        <div
                          className="progress-fill"
                          style={{ width: `${Math.min(100, pct)}%`, background: barGrad }}
                        />
                      </div>
                    </button>

                    {isExpanded && hasSubs && (
                      <div
                        style={{
                          marginTop: 6,
                          marginLeft: 12,
                          paddingLeft: 12,
                          borderLeft: '2px solid var(--border)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        {s.subStations.map((sub) => {
                          const subPct = s.spend > 0 ? (sub.spend / s.spend) * 100 : 0;
                          return (
                            <div
                              key={sub.key}
                              style={{
                                padding: '7px 10px',
                                borderRadius: 10,
                                background: 'var(--surface-2)',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: 8,
                                }}
                              >
                                <div style={{ minWidth: 0, flex: 1 }}>
                                  <div
                                    style={{
                                      fontSize: 12.5,
                                      fontWeight: 600,
                                      color: 'var(--text)',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                  >
                                    {sub.name}
                                  </div>
                                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }} className="num">
                                    {sub.count}x · {sub.liters.toFixed(1)} {unit}
                                  </div>
                                </div>
                                <div style={{ textAlign: 'right', flexShrink: 0 }} className="num">
                                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                                    {formatMoney(sub.spend, currency)}{' '}
                                    <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)' }}>
                                      ({subPct.toFixed(0)}%)
                                    </span>
                                  </div>
                                  <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                                    {sub.liters > 0 ? `${formatMoney(sub.spend / sub.liters, currency, 2)}/${unit}` : ''}
                                  </div>
                                </div>
                              </div>
                              <div className="progress-track" style={{ height: 5, marginTop: 6 }}>
                                <div
                                  className="progress-fill"
                                  style={{ width: `${Math.min(100, subPct)}%`, background: barGrad }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {stationStats.length > 3 && (
                <button
                  type="button"
                  id="stats-stations-toggle-btn"
                  onClick={() => setShowAllStations((v) => !v)}
                  style={{
                    width: '100%',
                    marginTop: 4,
                    padding: '9px 12px',
                    borderRadius: 11,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-2)',
                    color: 'var(--text-secondary, var(--text-muted))',
                    fontSize: 12.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    cursor: 'pointer',
                  }}
                >
                  {showAllStations ? (
                    <>
                      <span>{t('collapseCategories')}</span>
                      <ChevronUp size={15} />
                    </>
                  ) : (
                    <>
                      <span>
                        {t('showAllStations')} ({stationStats.length})
                      </span>
                      <ChevronDown size={15} />
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <BackToTopButton id="stats-top-btn" lang={lang} />

      <FilterSheet
        open={filterModalOpen}
        value={filterState}
        defaultState={DEFAULT_STATS_FILTER_STATE}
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

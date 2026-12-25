import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  formatMoney,
  formatNumber,
  formatEconomy,
  convertEconomyNumber,
  getEconomyUnitLabel,
  getRangeStartDate,
  monthKey,
  formatShortMonth,
} from '../utils/calculations';
import { getCategoryMeta, getIncomeBreakdownEntries } from '../constants';
import MapsLink from '../components/MapsLink';
import StationLogo from '../components/StationLogo';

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

export default function AnalyticsView({
  refuels,
  refuelStats,
  expenses,
  incomes,
  settings,
  lang,
  t,
}) {
  const [range, setRange] = useState('6m');
  const currency = settings.currency || 'RM';
  const fuelUnit = settings.fuelUnit || 'km_l';
  const unitLabel = getEconomyUnitLabel(fuelUnit);

  const startDate = useMemo(() => getRangeStartDate(range), [range]);

  const fRefuels = useMemo(
    () =>
      refuelStats.enrichedSorted.filter((r) => (!startDate ? true : r.date >= startDate)),
    [refuelStats, startDate]
  );
  const fExpenses = useMemo(
    () => expenses.filter((e) => (!startDate ? true : e.date >= startDate)),
    [expenses, startDate]
  );
  const fIncomes = useMemo(
    () => incomes.filter((i) => (!startDate ? true : i.date >= startDate)),
    [incomes, startDate]
  );

  const summary = useMemo(() => {
    const fuelSpend = fRefuels.reduce((s, r) => s + (Number(r.totalCost) || 0), 0);
    const totalLiters = fRefuels.reduce((s, r) => s + (Number(r.liters) || 0), 0);
    const otherSpend = fExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const totalSpend = fuelSpend + otherSpend;
    const totalIncome = fIncomes.reduce((s, i) => s + (Number(i.netAmount) || 0), 0);
    const netProfit = totalIncome - totalSpend;
    const totalTrips = fIncomes.reduce((s, i) => s + (Number(i.trips) || 0), 0);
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
      otherSpend,
      totalSpend,
      totalIncome,
      netProfit,
      totalTrips,
      distance,
      costPerKm,
      profitPerKm,
      avgPriceL,
    };
  }, [fRefuels, fExpenses, fIncomes]);

  // Monthly cashflow chart data
  const cashflowData = useMemo(() => {
    const map = new Map();
    const ensure = (mk) => {
      if (!map.has(mk)) {
        map.set(mk, { mk, label: formatShortMonth(mk, lang), fuel: 0, expense: 0, service: 0, income: 0 });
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

  // Fuel economy trend data
  const economyData = useMemo(() => {
    return fRefuels
      .filter((r) => r.kmPerL && r.kmPerL > 1 && r.kmPerL < 80)
      .map((r) => ({
        date: r.date.slice(5),
        value: convertEconomyNumber(r.kmPerL, fuelUnit),
        station: r.station || '',
        odo: r.odometer,
      }));
  }, [fRefuels, fuelUnit]);

  // Expense breakdown pie chart
  const breakdownData = useMemo(() => {
    const map = new Map();
    if (summary.fuelSpend > 0) {
      map.set('fuel', { name: t('typeRefuel'), value: Number(summary.fuelSpend.toFixed(2)), color: '#D97706' });
    }
    fExpenses.forEach((e) => {
      const kind = e.type === 'service' ? 'service' : 'expense';
      const cat = getCategoryMeta(e.category, kind, lang, settings.categories, e.customLabel);
      const key = e.customLabel ? `${kind}_${e.category}_${e.customLabel}` : `${kind}_${e.category}`;
      if (!map.has(key)) {
        map.set(key, { name: cat.label, value: 0, color: cat.color });
      }
      map.get(key).value += Number(e.amount) || 0;
    });
    return Array.from(map.values())
      .map((d) => ({ ...d, value: Number(d.value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);
  }, [summary.fuelSpend, fExpenses, lang, t, settings.categories]);

  // Platform income breakdown (supports both single and combined multi-platform records)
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

  // Station stats
  const stationStats = useMemo(() => {
    const map = new Map();
    fRefuels.forEach((r) => {
      const hasName = Boolean(r.station && r.station.trim());
      const st = hasName ? r.station.trim() : (lang === 'en' ? 'Unknown' : '未填写');
      if (!map.has(st)) map.set(st, { station: st, hasName, lat: '', lng: '', mapsUrl: '', spend: 0, liters: 0, count: 0 });
      const s = map.get(st);
      s.spend += Number(r.totalCost) || 0;
      s.liters += Number(r.liters) || 0;
      s.count += 1;
      if (r.lat !== '' && r.lat !== undefined && r.lat !== null && r.lng !== '' && r.lng !== undefined && r.lng !== null) {
        s.lat = r.lat;
        s.lng = r.lng;
      }
      if (r.mapsUrl && r.mapsUrl.trim()) s.mapsUrl = r.mapsUrl.trim();
    });
    return Array.from(map.values()).sort((a, b) => b.spend - a.spend);
  }, [fRefuels, lang]);

  const ranges = [
    { id: '1m', label: t('range1M') },
    { id: '3m', label: t('range3M') },
    { id: '6m', label: t('range6M') },
    { id: '1y', label: t('range1Y') },
    { id: 'all', label: t('rangeAll') },
  ];

  return (
    <div className="page-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
          {t('navStats')}
        </h1>
        <div className="segmented">
          {ranges.map((r) => (
            <button
              key={r.id}
              className={`seg-btn ${range === r.id ? 'active' : ''}`}
              onClick={() => setRange(r.id)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">{t('totalExpense')}</div>
          <div className="kpi-value num">{formatMoney(summary.totalSpend, currency, 0)}</div>
          <div className="kpi-sub num">
            {summary.costPerKm ? `${formatMoney(summary.costPerKm, currency, 2)}/km` : `${formatNumber(summary.distance)} km`}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">{t('totalIncome')}</div>
          <div className="kpi-value num" style={{ color: 'var(--income)' }}>
            {formatMoney(summary.totalIncome, currency, 0)}
          </div>
          <div className="kpi-sub num">
            {summary.totalTrips > 0 ? `${summary.totalTrips} trips` : 'Grab / inDrive / AirAsia'}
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
          <div className="kpi-label">{t('totalLiters')}</div>
          <div className="kpi-value num">{formatNumber(summary.totalLiters, 1)} L</div>
          <div className="kpi-sub num">
            {t('avgPriceL')}: {summary.avgPriceL ? formatMoney(summary.avgPriceL, currency, 2) : '—'}
          </div>
        </div>
      </div>

      {/* Monthly Cashflow Chart */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">{t('cashflowChart')}</h2>
          <div style={{ display: 'flex', gap: 10, fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: '#059669' }} />
              {t('legendIncome')}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: '#D97706' }} />
              {t('legendFuel')}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: '#2563EB' }} />
              {t('legendExpense')}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: '#475569' }} />
              {t('legendService')}
            </span>
          </div>
        </div>
        {cashflowData.length === 0 ? (
          <div className="empty-state" style={{ padding: 24 }}>
            <div className="empty-sub">{t('noChartData')}</div>
          </div>
        ) : (
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cashflowData} margin={{ top: 8, right: 6, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface-elevated)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    fontSize: 12.5,
                  }}
                  formatter={(value) => formatMoney(value, currency, 0)}
                />
                <Bar dataKey="income" name={t('legendIncome')} fill="#059669" radius={[5, 5, 0, 0]} />
                <Bar dataKey="fuel" name={t('legendFuel')} stackId="spend" fill="#D97706" />
                <Bar dataKey="expense" name={t('legendExpense')} stackId="spend" fill="#2563EB" />
                <Bar dataKey="service" name={t('legendService')} stackId="spend" fill="#475569" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Two-Column Charts: Fuel Trend & Expense Breakdown */}
      <div className="chart-grid two-col">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t('fuelTrendChart')} ({unitLabel})</h2>
            <span className="tag accent num">
              Avg {formatEconomy(refuelStats.avgKmPerL, fuelUnit)}
            </span>
          </div>
          {economyData.length < 2 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              <div className="empty-sub">{t('noChartData')}</div>
            </div>
          ) : (
            <div className="chart-box">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={economyData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                  <YAxis domain={['auto', 'auto']} tick={{ fill: 'var(--text-muted)', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--surface-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      fontSize: 12.5,
                    }}
                    formatter={(val) => [`${val} ${unitLabel}`, t('avgEconomy')]}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#0B7A75"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#0B7A75', strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t('expenseBreakdown')}</h2>
            <span className="num" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)' }}>
              {formatMoney(summary.totalSpend, currency, 0)}
            </span>
          </div>
          {breakdownData.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>
              <div className="empty-sub">{t('noChartData')}</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ height: 170, width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdownData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={2}
                    >
                      {breakdownData.map((entry, idx) => (
                        <Cell key={entry.name} fill={entry.color || CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatMoney(val, currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {breakdownData.slice(0, 6).map((item, idx) => {
                  const pct = summary.totalSpend > 0 ? (item.value / summary.totalSpend) * 100 : 0;
                  return (
                    <div key={item.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12.5 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 3,
                            background: item.color || CHART_COLORS[idx % CHART_COLORS.length],
                          }}
                        />
                        <span style={{ fontWeight: 600 }}>{item.name}</span>
                      </span>
                      <span className="num" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                        {formatMoney(item.value, currency, 0)} ({pct.toFixed(0)}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Rideshare Platforms & Gas Stations */}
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
                      <div className="progress-fill" style={{ width: `${pct}%`, background: p.color }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }} className="num">
                      <span>{p.trips > 0 ? `${p.trips} trips` : '—'}</span>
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

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{t('stationStats')}</h2>
          </div>
          {stationStats.length === 0 ? (
            <div className="empty-state" style={{ padding: 20 }}>
              <div className="empty-sub">{t('noChartData')}</div>
            </div>
          ) : (
            <div>
              {stationStats.map((s) => (
                <div key={s.station} className="stat-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                    <StationLogo name={s.station} size={34} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: 13.5 }}>{s.station}</span>
                        {(s.hasName || s.mapsUrl || (s.lat !== '' && s.lat !== undefined)) && (
                          <MapsLink
                            query={s.hasName ? s.station : ''}
                            lat={s.lat}
                            lng={s.lng}
                            mapsUrl={s.mapsUrl}
                            compact
                            label={t('mapsShort')}
                            title={t('openInMaps')}
                          />
                        )}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }} className="num">
                        {s.count}x · {s.liters.toFixed(1)} L
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }} className="num">
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{formatMoney(s.spend, currency)}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {s.liters > 0 ? `${formatMoney(s.spend / s.liters, currency, 2)}/L` : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

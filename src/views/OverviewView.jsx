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
  getEconomyUnitLabel,
  monthKey,
  evaluateReminder,
} from '../utils/calculations';
import { getCategoryMeta, getPlatformMeta } from '../constants';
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
  onQuickAdd,
  onEditRecord,
  onSelectVehicle,
  onAddVehicle,
  onClearSample,
}) {
  const currency = settings.currency || 'RM';
  const fuelUnit = settings.fuelUnit || 'km_l';
  const unitLabel = getEconomyUnitLabel(fuelUnit);

  const carouselRef = useRef(null);
  const scrollTimerRef = useRef(null);
  const programmaticUntilRef = useRef(0);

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
    programmaticUntilRef.current = Date.now() + (behavior === 'smooth' ? 500 : 120);
    el.scrollTo({ left: target.offsetLeft - el.offsetLeft, behavior });
    setVisibleSlideIdx(idx);
  }, []);

  // Keep carousel synced whenever activeVehicle changes externally
  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    const slides = el.querySelectorAll('.hero-carousel-slide');
    const target = slides[activeIdx];
    if (!target) return;
    const targetLeft = target.offsetLeft - el.offsetLeft;
    if (Math.abs(el.scrollLeft - targetLeft) > 8) {
      programmaticUntilRef.current = Date.now() + 350;
      el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
    setVisibleSlideIdx(activeIdx);
  }, [activeIdx, vehicles.length]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, []);

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = setTimeout(() => {
      if (Date.now() < programmaticUntilRef.current) return;
      const slides = Array.from(el.querySelectorAll('.hero-carousel-slide'));
      if (!slides.length) return;
      const currentLeft = el.scrollLeft;
      let nearestIdx = 0;
      let minDist = Infinity;
      slides.forEach((s, i) => {
        const dist = Math.abs((s.offsetLeft - el.offsetLeft) - currentLeft);
        if (dist < minDist) {
          minDist = dist;
          nearestIdx = i;
        }
      });
      setVisibleSlideIdx(nearestIdx);
      if (nearestIdx < vehicles.length) {
        const targetVeh = vehicles[nearestIdx];
        if (targetVeh && targetVeh.id !== activeVehicle?.id && onSelectVehicle) {
          onSelectVehicle(targetVeh.id);
        }
      }
    }, 110);
  };

  const curMonth = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const monthStats = useMemo(() => {
    const fuelSpend = refuels
      .filter((r) => monthKey(r.date) === curMonth)
      .reduce((s, r) => s + (Number(r.totalCost) || 0), 0);
    const expSpend = expenses
      .filter((e) => monthKey(e.date) === curMonth)
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const incNet = incomes
      .filter((i) => monthKey(i.date) === curMonth)
      .reduce((s, i) => s + (Number(i.netAmount) || 0), 0);
    const totalSpend = fuelSpend + expSpend;
    return { fuelSpend, expSpend, totalSpend, incNet, net: incNet - totalSpend };
  }, [refuels, expenses, incomes, curMonth]);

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
    return all.sort((a, b) => b.sortKey.localeCompare(a.sortKey)).slice(0, 7);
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

      {/* Overdue / Due Soon Marquee Banner (Current Vehicle, above Hero Card) */}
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
            const vOdo = vStats.odo ?? v.initialOdometer ?? 0;
            const vCostPerKm = vStats.avgFuelCostPerKm ?? null;
            return (
              <div
                key={v.id}
                className="hero-carousel-slide vehicle-hero"
                data-vehicle-id={v.id}
                style={{
                  background: 'linear-gradient(135deg, #0B7A75 0%, #095C58 58%, #0F172A 150%)',
                }}
              >
                <div className="vehicle-hero-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 13, minWidth: 0 }}>
                    <BrandLogo brand={v.brand || v.name} size={46} />
                    <div style={{ minWidth: 0 }}>
                      {v.plate && <div className="plate-badge">{v.plate}</div>}
                      <h1 className="hero-vehicle-name">{v.name || 'My Vehicle'}</h1>
                      <div className="hero-vehicle-meta">
                        {[v.brand, v.year, v.fuelType].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="hero-odo-box">
                  <div>
                    <div className="hero-odo-label">{t('currentOdo')}</div>
                    <div className="hero-odo-val num">
                      {formatNumber(vOdo)}
                      <span className="hero-odo-unit">km</span>
                    </div>
                  </div>
                  {vCostPerKm && (
                    <div style={{ textAlign: 'right' }}>
                      <div className="hero-odo-label">{t('costPerKm')}</div>
                      <div className="num" style={{ fontSize: 16, fontWeight: 700 }}>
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
                scrollToSlide(i, 'smooth');
                if (v.id !== activeVehicle?.id && onSelectVehicle) onSelectVehicle(v.id);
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

      {/* 4 Key KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">{t('avgEconomy')}</span>
            <span className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
              <Gauge size={15} />
            </span>
          </div>
          <div className="kpi-value num">
            {formatEconomy(refuelStats.avgKmPerL, fuelUnit)}{' '}
            <span style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
              {unitLabel}
            </span>
          </div>
          <div className="kpi-sub num">
            {t('lastEconomy')}: {formatEconomy(refuelStats.lastTankKmPerL, fuelUnit)} {unitLabel}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">{t('monthExpense')}</span>
            <span className="kpi-icon" style={{ background: 'var(--fuel-soft)', color: 'var(--fuel)' }}>
              <Fuel size={15} />
            </span>
          </div>
          <div className="kpi-value num">{formatMoney(monthStats.totalSpend, currency, 0)}</div>
          <div className="kpi-sub num">
            {t('typeRefuel')}: {formatMoney(monthStats.fuelSpend, currency, 0)}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">{t('monthIncome')}</span>
            <span className="kpi-icon" style={{ background: 'var(--income-soft)', color: 'var(--income)' }}>
              <TrendingUp size={15} />
            </span>
          </div>
          <div className="kpi-value num" style={{ color: monthStats.incNet > 0 ? 'var(--income)' : 'var(--text)' }}>
            {formatMoney(monthStats.incNet, currency, 0)}
          </div>
          <div className="kpi-sub">Grab · inDrive · AirAsia</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">{t('monthNet')}</span>
            <span className="kpi-icon" style={{ background: 'var(--expense-soft)', color: 'var(--expense)' }}>
              <Wallet size={15} />
            </span>
          </div>
          <div
            className="kpi-value num"
            style={{ color: monthStats.net >= 0 ? 'var(--income)' : 'var(--danger)' }}
          >
            {monthStats.net > 0 ? '+' : ''}
            {formatMoney(monthStats.net, currency, 0)}
          </div>
          <div className="kpi-sub num">
            {formatNumber(refuelStats.totalMeasuredDistance)} km
          </div>
        </div>
      </div>

      {/* Quick Action Strip */}
      <div className="quick-strip">
        <button className="quick-tile" onClick={() => onQuickAdd('refuel')}>
          <span className="quick-tile-icon" style={{ background: 'var(--fuel-soft)', color: 'var(--fuel)' }}>
            <Fuel size={19} />
          </span>
          <span>{t('typeRefuel')}</span>
        </button>
        <button className="quick-tile" onClick={() => onQuickAdd('expense')}>
          <span className="quick-tile-icon" style={{ background: 'var(--expense-soft)', color: 'var(--expense)' }}>
            <Receipt size={19} />
          </span>
          <span>{t('typeExpense')}</span>
        </button>
        <button className="quick-tile" onClick={() => onQuickAdd('service')}>
          <span className="quick-tile-icon" style={{ background: 'var(--service-soft)', color: 'var(--service)' }}>
            <Wrench size={19} />
          </span>
          <span>{t('typeService')}</span>
        </button>
        <button className="quick-tile" onClick={() => onQuickAdd('income')}>
          <span className="quick-tile-icon" style={{ background: 'var(--income-soft)', color: 'var(--income)' }}>
            <TrendingUp size={19} />
          </span>
          <span>{t('typeIncome')}</span>
        </button>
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
                        <span className="tag fuel">{r.fuelType}</span>
                        {r.station && (
                          <MapsLink query={r.station} lat={r.lat} lng={r.lng} mapsUrl={r.mapsUrl} compact title={t('openInMaps')} />
                        )}
                        {r.fullTank === false && <span className="tag">{t('partialFill')}</span>}
                        {hasReceipt && <Paperclip size={13} color="var(--text-muted)" />}
                      </div>
                      <div className="record-meta num">
                        <span>{r.date}</span>
                        <span>·</span>
                        <span>{formatNumber(r.odometer)} km</span>
                        <span>·</span>
                        <span>{Number(r.liters).toFixed(1)} L</span>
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
                const cat = getCategoryMeta(r.category, item.kind, lang);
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
                        background: isSrv ? 'var(--service-soft)' : 'var(--expense-soft)',
                        color: isSrv ? 'var(--service)' : 'var(--expense)',
                      }}
                    >
                      {isSrv ? <Wrench size={18} /> : <Receipt size={18} />}
                    </span>
                    <div className="record-main">
                      <div className="record-title">
                        <span>{cat.label}</span>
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

              const plat = getPlatformMeta(r.platform, lang);
              return (
                <button
                  key={item.id}
                  className="record-row"
                  onClick={() => onEditRecord('income', r)}
                >
                  <span
                    className="record-icon"
                    style={{ background: plat.bg, color: plat.color }}
                  >
                    <TrendingUp size={18} />
                  </span>
                  <div className="record-main">
                    <div className="record-title">
                      <span>{plat.label}</span>
                      {hasReceipt && <Paperclip size={13} color="var(--text-muted)" />}
                    </div>
                    <div className="record-meta num">
                      <span>{r.date}</span>
                      {r.trips ? (
                        <>
                          <span>·</span>
                          <span>{r.trips} trips</span>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <div className="record-right">
                    <div className="record-amount income num">+{formatMoney(r.netAmount, currency)}</div>
                    {r.platformFee > 0 && (
                      <div className="record-sub num">
                        Gross {formatMoney(r.grossAmount, currency, 0)}
                      </div>
                    )}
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

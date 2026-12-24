import { useState, useMemo } from 'react';
import {
  Search,
  Fuel,
  Receipt,
  Wrench,
  TrendingUp,
  Paperclip,
  X,
} from 'lucide-react';
import {
  formatEconomy,
  formatMoney,
  formatNumber,
  getEconomyUnitLabel,
  monthKey,
  formatMonthLabel,
} from '../utils/calculations';
import { getCategoryMeta, getPlatformMeta } from '../constants';
import MapsLink from '../components/MapsLink';

export default function TimelineView({
  refuels,
  refuelStats,
  expenses,
  incomes,
  receipts,
  settings,
  lang,
  t,
  onEditRecord,
}) {
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const currency = settings.currency || 'RM';
  const fuelUnit = settings.fuelUnit || 'km_l';
  const unitLabel = getEconomyUnitLabel(fuelUnit);

  const receiptMap = useMemo(() => {
    const m = {};
    receipts.forEach((r) => {
      m[r.id] = r;
    });
    return m;
  }, [receipts]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [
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
        const cat = getCategoryMeta(e.category, kind, lang);
        return {
          kind,
          id: e.id,
          date: e.date,
          sortKey: `${e.date}T12:00`,
          spend: Number(e.amount) || 0,
          income: 0,
          searchText: `${cat.label} ${e.vendor || ''} ${e.notes || ''} ${e.amount} ${e.odometer || ''}`.toLowerCase(),
          raw: e,
        };
      }),
      ...incomes.map((i) => {
        const plat = getPlatformMeta(i.platform, lang);
        return {
          kind: 'income',
          id: i.id,
          date: i.date,
          sortKey: `${i.date}T23:00`,
          spend: 0,
          income: Number(i.netAmount) || 0,
          searchText: `${plat.label} ${i.notes || ''} ${i.netAmount} ${i.grossAmount}`.toLowerCase(),
          raw: i,
        };
      }),
    ];

    return list
      .filter((it) => (filter === 'all' ? true : it.kind === filter))
      .filter((it) => (!q ? true : it.searchText.includes(q)))
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [refuels, refuelStats, expenses, incomes, filter, query, lang]);

  const groups = useMemo(() => {
    const map = new Map();
    items.forEach((it) => {
      const mk = monthKey(it.date);
      if (!map.has(mk)) map.set(mk, { mk, rows: [], spend: 0, income: 0 });
      const g = map.get(mk);
      g.rows.push(it);
      g.spend += it.spend;
      g.income += it.income;
    });
    return Array.from(map.values());
  }, [items]);

  const filters = [
    { id: 'all', label: t('filterAll') },
    { id: 'refuel', label: t('typeRefuel') },
    { id: 'expense', label: t('typeExpense') },
    { id: 'service', label: t('typeService') },
    { id: 'income', label: t('typeIncome') },
  ];

  return (
    <div className="page-content">
      <div className="search-box">
        <Search size={18} color="var(--text-muted)" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('searchPlaceholder')}
        />
        {query && (
          <button onClick={() => setQuery('')} aria-label="Clear search">
            <X size={16} color="var(--text-muted)" />
          </button>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div className="chip-row" style={{ flex: 1 }}>
          {filters.map((f) => (
            <button
              key={f.id}
              className={`chip ${filter === f.id ? 'active' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span style={{ fontSize: 12, color: 'var(--text-muted)', flexShrink: 0 }} className="num">
          {items.length} {t('resultsCount')}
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
            <div className="month-group-header">
              <span>{formatMonthLabel(group.mk, lang)}</span>
              <span className="num" style={{ display: 'inline-flex', gap: 10 }}>
                {group.income > 0 && (
                  <span style={{ color: 'var(--income)' }}>+{formatMoney(group.income, currency, 0)}</span>
                )}
                {group.spend > 0 && <span>-{formatMoney(group.spend, currency, 0)}</span>}
              </span>
            </div>
            <div className="card" style={{ padding: '6px 12px' }}>
              <div className="record-list">
                {group.rows.map((item) => {
                  const r = item.raw;
                  const thumbs = (r.receiptIds || [])
                    .map((id) => receiptMap[id])
                    .filter(Boolean);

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
                        <span className="record-icon" style={{ background: 'var(--fuel-soft)', color: 'var(--fuel)' }}>
                          <Fuel size={19} />
                        </span>
                        <div className="record-main">
                          <div className="record-title">
                            <span>{r.station || t('typeRefuel')}</span>
                            <span className="tag fuel">{r.fuelType}</span>
                            {r.station && (
                              <MapsLink query={r.station} lat={r.lat} lng={r.lng} mapsUrl={r.mapsUrl} compact label={t('mapsShort')} title={t('openInMaps')} />
                            )}
                            {r.fullTank === false && <span className="tag">{t('partialFill')}</span>}
                            {r.missedPrevious && <span className="tag warn">{t('missedPrev')}</span>}
                          </div>
                          <div className="record-meta num">
                            <span>{r.date}</span>
                            <span>·</span>
                            <span>{formatNumber(r.odometer)} km</span>
                            <span>·</span>
                            <span>{Number(r.liters).toFixed(2)} L</span>
                            <span>@ {Number(r.pricePerLiter).toFixed(2)}</span>
                          </div>
                          {r.notes && (
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                              {r.notes}
                            </div>
                          )}
                          {thumbs.length > 0 && (
                            <div style={{ display: 'flex', gap: 5, marginTop: 6, alignItems: 'center' }}>
                              <Paperclip size={12} color="var(--text-muted)" />
                              {thumbs.slice(0, 3).map((ph) => (
                                <img
                                  key={ph.id}
                                  src={ph.thumbUrl || ph.dataUrl}
                                  alt=""
                                  style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover' }}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="record-right">
                          <div className="record-amount num">-{formatMoney(r.totalCost, currency)}</div>
                          <div className={`record-sub num ${r.kmPerL ? 'good' : ''}`}>
                            {r.kmPerL ? `${formatEconomy(r.kmPerL, fuelUnit)} ${unitLabel}` : '—'}
                          </div>
                          {r.distance ? (
                            <div className="record-sub num">+{formatNumber(r.distance)} km</div>
                          ) : null}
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
                            {isSrv && <span className="tag">{t('typeService')}</span>}
                          </div>
                          <div className="record-meta">
                            <span className="num">{r.date}</span>
                            {r.vendor && (
                              <>
                                <span>·</span>
                                <span>{r.vendor}</span>
                                <MapsLink query={r.vendor} lat={r.lat} lng={r.lng} mapsUrl={r.mapsUrl} compact label={t('mapsShort')} title={t('openInMaps')} />
                              </>
                            )}
                          </div>
                          {r.notes && (
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                              {r.notes}
                            </div>
                          )}
                          {thumbs.length > 0 && (
                            <div style={{ display: 'flex', gap: 5, marginTop: 6, alignItems: 'center' }}>
                              <Paperclip size={12} color="var(--text-muted)" />
                              {thumbs.slice(0, 3).map((ph) => (
                                <img
                                  key={ph.id}
                                  src={ph.thumbUrl || ph.dataUrl}
                                  alt=""
                                  style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover' }}
                                />
                              ))}
                            </div>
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

                  const plat = getPlatformMeta(r.platform, lang);
                  return (
                    <button
                      key={item.id}
                      className="record-row"
                      onClick={() => onEditRecord('income', r)}
                    >
                      <span className="record-icon" style={{ background: plat.bg, color: plat.color }}>
                        <TrendingUp size={18} />
                      </span>
                      <div className="record-main">
                        <div className="record-title">
                          <span>{plat.label}</span>
                          {r.trips ? <span className="tag income">{r.trips} trips</span> : null}
                        </div>
                        <div className="record-meta num">
                          <span>{r.date}</span>
                          {r.hours ? (
                            <>
                              <span>·</span>
                              <span>{r.hours}h</span>
                            </>
                          ) : null}
                        </div>
                        {r.notes && (
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                            {r.notes}
                          </div>
                        )}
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
            </div>
          </div>
        ))
      )}
    </div>
  );
}

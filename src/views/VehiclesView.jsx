import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, ArrowUp, ArrowDown, ArrowUpDown, Car } from 'lucide-react';
import { formatVehicleDisplayName } from '../data/carBrands';
import { getPaletteById } from '../data/themePalettes';
import {
  formatEconomy,
  formatMoney,
  formatNumber,
  formatPlateNumber,
  getEconomyUnitLabel,
} from '../utils/calculations';
import { getFuelTagClass } from '../constants';
import BrandLogo from '../components/BrandLogo';

export default function VehiclesView({
  vehicles = [],
  activeVehicleId,
  vehicleStatsMap = {},
  currency = 'RM',
  fuelUnit = 'km_l',
  lang = 'zh',
  t,
  onBack,
  onSelectVehicle,
  onAddVehicle,
  onEditVehicle,
  onMoveVehicle,
}) {
  const [sortMode, setSortMode] = useState(false);
  const tr = (zh, en, ms) => (lang === 'en' ? en : lang === 'ms' ? ms : zh);
  const unitLabel = getEconomyUnitLabel(fuelUnit);

  const getRoadTaxMeta = (dueDate) => {
    if (!dueDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(`${dueDate}T00:00:00`);
    if (Number.isNaN(due.getTime())) return { label: `${tr('路税', 'Road Tax', 'Cukai Jalan')} ${dueDate}`, cls: '' };
    const days = Math.round((due.getTime() - today.getTime()) / 86400000);
    if (days < 0) return { label: `${tr('路税已过期', 'Road tax overdue', 'Cukai jalan tamat')} ${dueDate}`, cls: 'overdue' };
    if (days <= 30) return { label: `${tr('路税剩', 'Road tax in', 'Cukai jalan')} ${days}${tr('天', 'd', 'h')}`, cls: 'soon' };
    return { label: `${tr('路税', 'Road Tax', 'Cukai Jalan')} ${dueDate}`, cls: '' };
  };

  return (
    <div className="page-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          {onBack && (
            <button
              type="button"
              id="vehicles-back-btn"
              className="icon-btn"
              onClick={onBack}
              aria-label={t('navProfile')}
              style={{ width: 34, height: 34 }}
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, letterSpacing: '-0.02em', display: 'inline-flex', alignItems: 'baseline', gap: 6 }}>
            <span>{t('vehicles')}</span>
            {vehicles.length > 0 && (
              <span className="num" style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 700 }}>
                {vehicles.length}
              </span>
            )}
          </h1>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {vehicles.length > 1 && onMoveVehicle && (
            <button
              type="button"
              id="vehicles-sort-toggle-btn"
              className={`vehicle-sort-toggle ${sortMode ? 'active' : ''}`}
              onClick={() => setSortMode((prev) => !prev)}
            >
              {!sortMode && <ArrowUpDown size={13} />}
              <span>{sortMode ? tr('完成', 'Done', 'Selesai') : tr('排序', 'Sort', 'Susun')}</span>
            </button>
          )}
          <button
            type="button"
            id="vehicles-page-add-btn"
            className="btn btn-primary btn-sm"
            onClick={onAddVehicle}
          >
            <Plus size={16} />
            <span>{tr('添加', 'Add', 'Tambah')}</span>
          </button>
        </div>
      </div>

      {vehicles.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">
              <Car size={24} />
            </div>
            <div className="empty-title">{t('vehicles')}</div>
            <div className="empty-sub">{t('addVehicleCardSub')}</div>
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: 8 }}
              onClick={onAddVehicle}
            >
              <Plus size={17} />
              <span>{t('addVehicle')}</span>
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {vehicles.map((v, idx) => {
            const isActive = v.id === activeVehicleId;
            const displayName = formatVehicleDisplayName(v);
            const vStats = vehicleStatsMap[v.id] || {};
            const vOdo = vStats.odo ?? v.initialOdometer ?? 0;
            const vCostPerKm = vStats.fuelServiceCostPerKm ?? vStats.avgFuelCostPerKm ?? null;
            const vAvgEco = vStats.avgKmPerL ?? null;
            const roadTaxMeta = getRoadTaxMeta(vStats.roadTaxDueDate);
            const hasNoRecords = vOdo === 0 && vCostPerKm === null && vAvgEco === null;
            const isFirst = idx === 0;
            const isLast = idx === vehicles.length - 1;

            return (
              <div
                key={v.id}
                data-vehicle-order-idx={idx}
                id={`vehicle-card-${v.id}`}
                className={`card vehicle-card-a ${isActive ? 'is-active' : ''}`}
                onClick={() => {
                  if (!sortMode) onEditVehicle(v);
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0, flex: 1 }}>
                    <BrandLogo brand={v.brand || v.name} size={42} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 15, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {displayName}
                        </span>
                        <span
                          className="vehicle-color-dot"
                          style={{ background: getPaletteById(v.color).dot }}
                          title={getPaletteById(v.color).labels[lang] || getPaletteById(v.color).labels.zh}
                          aria-hidden="true"
                        />
                        {isActive && (
                          <span className="tag accent compact-tag" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                            {t('activeBadge')}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }} className="num">
                        {v.plate && (
                          <span className="vehicle-plate-mini">{formatPlateNumber(v.plate)}</span>
                        )}
                        <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                          {v.year ? `${v.year}` : ''}
                          {v.year && v.fuelType ? ' · ' : ''}
                          {v.fuelType && (
                            <span className={`tl-fuel-inline ${getFuelTagClass(v.fuelType)}`.trim()}>
                              {v.fuelType}
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {sortMode && vehicles.length > 1 && onMoveVehicle ? (
                    <div
                      className="vehicle-reorder-btns"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        id={`vehicle-move-up-${idx}`}
                        className="vehicle-order-btn"
                        disabled={isFirst}
                        onClick={() => onMoveVehicle(idx, -1)}
                        aria-label={tr('上移', 'Move up', 'Naik')}
                        title={tr('上移', 'Move up', 'Naik')}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        id={`vehicle-move-down-${idx}`}
                        className="vehicle-order-btn"
                        disabled={isLast}
                        onClick={() => onMoveVehicle(idx, 1)}
                        aria-label={tr('下移', 'Move down', 'Turun')}
                        title={tr('下移', 'Move down', 'Turun')}
                      >
                        <ArrowDown size={13} />
                      </button>
                    </div>
                  ) : (
                    <span className="vehicle-edit-hint">
                      <span>{tr('编辑', 'Edit', 'Sunting')}</span>
                      <ChevronRight size={14} />
                    </span>
                  )}
                </div>

                <div className="vehicle-metrics-grid num">
                  <div className="vehicle-metric-cell">
                    <span className="vehicle-metric-lbl">{tr('当前里程', 'Odometer', 'Odometer')}</span>
                    <span className="vehicle-metric-val">{formatNumber(vOdo)} km</span>
                  </div>
                  <div className="vehicle-metric-cell">
                    <span className="vehicle-metric-lbl">{tr('每公里成本', 'Cost / km', 'Kos / km')}</span>
                    <span className={`vehicle-metric-val ${vCostPerKm === null ? 'muted' : ''}`}>
                      {vCostPerKm === null ? '—' : `${formatMoney(vCostPerKm, currency, 2)}/km`}
                    </span>
                  </div>
                  <div className="vehicle-metric-cell">
                    <span className="vehicle-metric-lbl">{tr('平均油耗', 'Avg Economy', 'Purata')}</span>
                    <span className={`vehicle-metric-val ${vAvgEco === null ? 'muted' : ''}`}>
                      {vAvgEco === null ? '—' : `${formatEconomy(vAvgEco, fuelUnit)} ${unitLabel}`}
                    </span>
                  </div>
                </div>

                {(roadTaxMeta || hasNoRecords || (!isActive && !sortMode)) && (
                  <div className="vehicle-card-foot" onClick={(e) => e.stopPropagation()}>
                    {roadTaxMeta ? (
                      <span className={`vehicle-status-chip num ${roadTaxMeta.cls}`}>
                        {roadTaxMeta.label}
                      </span>
                    ) : hasNoRecords ? (
                      <span className="vehicle-status-chip">
                        {tr('尚无加油/保养记录', 'No records yet', 'Tiada rekod lagi')}
                      </span>
                    ) : (
                      <span />
                    )}
                    {!isActive && !sortMode && (
                      <button
                        type="button"
                        id={`vehicle-set-active-${idx}`}
                        className="vehicle-set-active-pill"
                        onClick={() => onSelectVehicle(v.id)}
                      >
                        {tr('设为当前', 'Set Active', 'Aktifkan')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

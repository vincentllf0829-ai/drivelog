import { ChevronLeft, Plus, ArrowUp, ArrowDown, Gauge, Check, Car } from 'lucide-react';
import { formatVehicleDisplayName } from '../data/carBrands';
import { formatMoney, formatNumber, formatPlateNumber } from '../utils/calculations';
import BrandLogo from '../components/BrandLogo';

export default function VehiclesView({
  vehicles = [],
  activeVehicleId,
  vehicleStatsMap = {},
  currency = 'RM',
  t,
  onBack,
  onSelectVehicle,
  onAddVehicle,
  onEditVehicle,
  onMoveVehicle,
}) {
  return (
    <div className="page-content">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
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
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
            {t('vehicles')}
          </h1>
        </div>
        <button
          type="button"
          id="vehicles-page-add-btn"
          className="btn btn-primary btn-sm"
          onClick={onAddVehicle}
        >
          <Plus size={16} />
          <span>{t('addVehicle')}</span>
        </button>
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
            const isFirst = idx === 0;
            const isLast = idx === vehicles.length - 1;

            return (
              <div
                key={v.id}
                data-vehicle-order-idx={idx}
                id={`vehicle-card-${v.id}`}
                className="card"
                style={{
                  padding: 15,
                  cursor: 'pointer',
                  borderColor: isActive ? 'var(--accent)' : undefined,
                }}
                onClick={() => onEditVehicle(v)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0, flex: 1 }}>
                    <BrandLogo brand={v.brand || v.name} size={42} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 15.5, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {displayName}
                        </span>
                        {isActive && (
                          <span className="tag accent compact-tag" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                            {t('activeBadge')}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }} className="num">
                        {[v.plate ? formatPlateNumber(v.plate) : '', v.year, v.fuelType]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                  </div>

                  {vehicles.length > 1 && onMoveVehicle && (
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
                        aria-label="上移"
                        title="上移"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        id={`vehicle-move-down-${idx}`}
                        className="vehicle-order-btn"
                        disabled={isLast}
                        onClick={() => onMoveVehicle(idx, 1)}
                        aria-label="下移"
                        title="下移"
                      >
                        <ArrowDown size={13} />
                      </button>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 14,
                    marginTop: 12,
                    fontSize: 12.5,
                    color: 'var(--text-secondary)',
                  }}
                  className="num"
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Gauge size={14} color="var(--text-muted)" />
                    <span>
                      {t('currentOdo')}: <strong>{formatNumber(vOdo)} km</strong>
                    </span>
                  </span>
                  {vCostPerKm !== null && (
                    <span>
                      {t('costPerKm')}: <strong>{formatMoney(vCostPerKm, currency, 2)}/km</strong>
                    </span>
                  )}
                </div>

                {!isActive && (
                  <div
                    style={{ display: 'flex', gap: 8, marginTop: 13 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      id={`vehicle-set-active-${idx}`}
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, color: 'var(--accent)', borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}
                      onClick={() => onSelectVehicle(v.id)}
                    >
                      <Check size={15} />
                      <span>{t('setActiveVehicle')}</span>
                    </button>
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

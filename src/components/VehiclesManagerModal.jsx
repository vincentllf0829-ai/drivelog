import { Plus, Pencil, ChevronLeft, Check } from 'lucide-react';
import { formatVehicleDisplayName } from '../data/carBrands';
import BrandLogo from './BrandLogo';

export default function VehiclesManagerModal({
  vehicles = [],
  activeVehicleId,
  t,
  onSelectVehicle,
  onAddVehicle,
  onEditVehicle,
  onClose,
}) {
  return (
    <div className="entity-page-overlay" role="dialog" aria-modal="true" aria-label={t('vehicles')}>
      <header className="entity-page-header">
        <div className="entity-page-header-left">
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={t('close')}
            style={{ width: 36, height: 36 }}
          >
            <ChevronLeft size={22} />
          </button>
          <h2 className="entity-page-title">
            {t('vehicles')} ({vehicles.length})
          </h2>
        </div>
        <button
          type="button"
          id="vehicles-modal-add-btn"
          className="btn btn-primary btn-sm"
          onClick={onAddVehicle}
          style={{ borderRadius: 999, padding: '7px 14px', fontSize: 13 }}
        >
          <Plus size={15} />
          <span>{t('addVehicle')}</span>
        </button>
      </header>

      <div className="entity-page-body">
        <div className="entity-card-grid">
          {vehicles.map((v) => {
            const isActive = v.id === activeVehicleId;
            const displayName = formatVehicleDisplayName(v);
            return (
              <div
                key={v.id}
                role="button"
                tabIndex={0}
                className={`entity-card ${isActive ? 'active' : ''}`}
                onClick={() => onSelectVehicle(v.id)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelectVehicle(v.id); }}
              >
                <div className="entity-card-top">
                  <BrandLogo brand={v.brand || v.name} size={46} />
                  <button
                    type="button"
                    className="entity-card-action-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditVehicle(v);
                    }}
                    aria-label={t('editVehicle')}
                  >
                    <Pencil size={15} />
                  </button>
                </div>

                <div className="entity-card-body">
                  <div className="entity-card-title">{displayName}</div>
                  {v.plate && <div className="entity-card-plate num">{v.plate}</div>}
                  <div className="entity-card-meta num">
                    {[v.year, v.fuelType].filter(Boolean).join(' · ')}
                  </div>
                </div>

                <div className="entity-card-footer">
                  {isActive ? (
                    <span className="tag accent" style={{ fontSize: 11 }}>
                      <Check size={11} />
                      {t('activeBadge')}
                    </span>
                  ) : (
                    <span className="entity-card-hint">{t('switchVehicle')}</span>
                  )}
                </div>
              </div>
            );
          })}

          {/* Quick Add Vehicle Card */}
          <button
            type="button"
            className="entity-card entity-card-add"
            onClick={onAddVehicle}
          >
            <div className="entity-card-add-icon">
              <Plus size={22} strokeWidth={2.4} />
            </div>
            <span className="entity-card-add-label">{t('addVehicle')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

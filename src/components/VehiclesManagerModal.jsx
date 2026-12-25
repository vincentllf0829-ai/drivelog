import { Plus, Pencil, X } from 'lucide-react';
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
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {t('vehicles')} ({vehicles.length})
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              id="vehicles-modal-add-btn"
              className="btn btn-primary btn-sm"
              onClick={onAddVehicle}
              style={{ borderRadius: 999, padding: '6px 12px', fontSize: 12.5 }}
            >
              <Plus size={14} />
              <span>{t('addVehicle')}</span>
            </button>
            <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {vehicles.map((v) => {
              const isActive = v.id === activeVehicleId;
              const displayName = formatVehicleDisplayName(v);
              return (
                <div
                  key={v.id}
                  className={`profile-vehicle-row ${isActive ? 'active' : ''}`}
                  style={{
                    border: isActive ? '1px solid var(--accent)' : '1px solid var(--border)',
                    padding: '11px 12px',
                  }}
                  onClick={() => onSelectVehicle(v.id)}
                >
                  <BrandLogo brand={v.brand || v.name} size={42} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <span className="profile-vehicle-name">{displayName}</span>
                      {isActive && <span className="tag accent">{t('activeBadge')}</span>}
                    </div>
                    <div className="profile-vehicle-sub num">
                      {[v.plate, v.year, v.fuelType].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditVehicle(v);
                    }}
                    aria-label={t('editVehicle')}
                    style={{ width: 34, height: 34 }}
                  >
                    <Pencil size={16} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

import { Plus, Pencil, X, ArrowUp, ArrowDown } from 'lucide-react';
import { formatVehicleDisplayName } from '../data/carBrands';
import BrandLogo from './BrandLogo';

export default function VehiclesManagerModal({
  vehicles = [],
  activeVehicleId,
  t,
  onSelectVehicle,
  onAddVehicle,
  onEditVehicle,
  onMoveVehicle,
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
            {vehicles.map((v, idx) => {
              const isActive = v.id === activeVehicleId;
              const displayName = formatVehicleDisplayName(v);
              const isFirst = idx === 0;
              const isLast = idx === vehicles.length - 1;
              return (
                <div
                  key={v.id}
                  data-vehicle-order-idx={idx}
                  className={`profile-vehicle-row ${isActive ? 'active' : ''}`}
                  style={{
                    border: isActive ? '1px solid var(--accent)' : '1px solid var(--border)',
                    padding: '10px 10px',
                    gap: 9,
                  }}
                  onClick={() => onSelectVehicle(v.id)}
                >
                  <BrandLogo brand={v.brand || v.name} size={38} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <span
                        className="profile-vehicle-name"
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          minWidth: 0,
                        }}
                      >
                        {displayName}
                      </span>
                      {isActive && (
                        <span
                          className="tag accent compact-tag"
                          style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                        >
                          {t('activeBadge')}
                        </span>
                      )}
                    </div>
                    <div className="profile-vehicle-sub num">
                      {[v.plate, v.year, v.fuelType].filter(Boolean).join(' · ')}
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
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditVehicle(v);
                    }}
                    aria-label={t('editVehicle')}
                    style={{ width: 32, height: 32, flexShrink: 0 }}
                  >
                    <Pencil size={15} />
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

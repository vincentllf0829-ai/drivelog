import { useState } from 'react';
import { X, Trash2, ChevronRight } from 'lucide-react';
import { FUEL_TYPES, VEHICLE_COLORS } from '../constants';
import { findBrandByName } from '../data/carBrands';
import { uid } from '../db';
import BrandLogo from './BrandLogo';
import BrandPickerModal from './BrandPickerModal';
import ColorPicker256 from './ColorPicker256';

export default function VehicleModal({
  vehicle,
  canDelete,
  t,
  onSave,
  onDelete,
  onClose,
}) {
  const isEdit = Boolean(vehicle?.id);
  const initialBrand = vehicle?.brand || '';
  const [name, setName] = useState(vehicle?.name || '');
  const [plate, setPlate] = useState(vehicle?.plate || '');
  const [brand, setBrand] = useState(initialBrand);
  const [isCustomBrand, setIsCustomBrand] = useState(
    Boolean(initialBrand && !findBrandByName(initialBrand))
  );
  const [year, setYear] = useState(vehicle?.year || new Date().getFullYear());
  const [initialOdometer, setInitialOdometer] = useState(vehicle?.initialOdometer ?? 0);
  const [tankCapacity, setTankCapacity] = useState(vehicle?.tankCapacity ?? 40);
  const [fuelType, setFuelType] = useState(vehicle?.fuelType || 'RON95');
  const [color, setColor] = useState(vehicle?.color || VEHICLE_COLORS[0]);
  const [brandPickerOpen, setBrandPickerOpen] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: vehicle?.id || uid('veh'),
      name: name.trim(),
      plate: plate.trim().toUpperCase(),
      brand: brand.trim(),
      year: Number(year) || new Date().getFullYear(),
      initialOdometer: Number(initialOdometer) || 0,
      tankCapacity: Number(tankCapacity) || 40,
      fuelType,
      color,
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal-sheet" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? t('editVehicle') : t('addVehicle')}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="field">
            <label className="field-label">{t('vehicleName')} *</label>
            <input
              className="input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('vehicleNamePlaceholder')}
            />
          </div>

          <div className="field">
            <label className="field-label">{t('brand')}</label>
            <button
              type="button"
              id="vehicle-brand-picker-btn"
              className="brand-select-btn"
              onClick={() => setBrandPickerOpen(true)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <BrandLogo brand={isCustomBrand ? '' : brand} size={32} />
                <span
                  style={{
                    fontWeight: brand || isCustomBrand ? 700 : 500,
                    color: brand || isCustomBrand ? 'var(--text)' : 'var(--text-muted)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {isCustomBrand ? `${t('otherBrand')}${brand ? ` · ${brand}` : ''}` : brand || t('selectBrandPh')}
                </span>
              </span>
              <ChevronRight size={18} color="var(--text-muted)" />
            </button>

            {isCustomBrand && (
              <input
                id="vehicle-custom-brand-input"
                className="input"
                autoFocus
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder={t('customBrandPlaceholder')}
                style={{ marginTop: 4 }}
              />
            )}
          </div>

          <div className="field-grid-2">
            <div className="field">
              <label className="field-label">{t('plateNumber')}</label>
              <input
                className="input num"
                value={plate}
                onChange={(e) => setPlate(e.target.value)}
                placeholder={t('platePlaceholder')}
              />
            </div>
            <div className="field">
              <label className="field-label">{t('year')}</label>
              <input
                type="number"
                className="input num"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>
          </div>

          <div className="field-grid-2">
            <div className="field">
              <label className="field-label">{t('tankCapacity')}</label>
              <input
                type="number"
                step="1"
                className="input num"
                value={tankCapacity}
                onChange={(e) => setTankCapacity(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label">{t('defaultFuel')}</label>
              <select
                className="select"
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value)}
              >
                {FUEL_TYPES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label className="field-label">{t('initialOdo')}</label>
            <input
              type="number"
              className="input num"
              value={initialOdometer}
              onChange={(e) => setInitialOdometer(e.target.value)}
            />
          </div>

          <ColorPicker256 value={color} onChange={setColor} t={t} />
        </div>

        <div className="modal-footer">
          {isEdit && canDelete && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (window.confirm(t('deleteVehicleConfirm'))) onDelete(vehicle.id);
              }}
            >
              <Trash2 size={17} />
            </button>
          )}
          <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="submit" className="btn btn-primary" style={{ flex: 1.4 }}>
            {t('save')}
          </button>
        </div>
      </form>

      {brandPickerOpen && (
        <BrandPickerModal
          value={isCustomBrand ? '' : brand}
          t={t}
          onSelect={(selected) => {
            setBrand(selected);
            setIsCustomBrand(false);
            setBrandPickerOpen(false);
          }}
          onSelectOther={(prefill) => {
            setIsCustomBrand(true);
            setBrand(prefill || '');
            setBrandPickerOpen(false);
          }}
          onClose={() => setBrandPickerOpen(false)}
        />
      )}
    </div>
  );
}

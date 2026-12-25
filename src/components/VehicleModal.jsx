import { useState } from 'react';
import { X, Trash2, ChevronRight, Calendar } from 'lucide-react';
import { FUEL_TYPES } from '../constants';
import { findBrandByName } from '../data/carBrands';
import { uid } from '../db';
import BrandLogo from './BrandLogo';
import BrandPickerModal from './BrandPickerModal';
import CustomSelect from './CustomSelect';

export default function VehicleModal({
  vehicle,
  existingReminders = [],
  canDelete,
  t,
  onSave,
  onDelete,
  onClose,
}) {
  const isEdit = Boolean(vehicle?.id);
  const initialBrand = vehicle?.brand || '';

  const findDueDate = (type) => {
    const match = existingReminders.find((r) => !r.completed && r.type === type && r.dueDate);
    return match?.dueDate || '';
  };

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
  const [roadTaxDate, setRoadTaxDate] = useState(() => findDueDate('road_tax'));
  const [insuranceDate, setInsuranceDate] = useState(() => findDueDate('insurance'));
  const [inspectionDate, setInspectionDate] = useState(() => findDueDate('inspection'));
  const [brandPickerOpen, setBrandPickerOpen] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(
      {
        id: vehicle?.id || uid('veh'),
        name: name.trim(),
        plate: plate.trim().toUpperCase(),
        brand: brand.trim(),
        year: Number(year) || new Date().getFullYear(),
        initialOdometer: Number(initialOdometer) || 0,
        tankCapacity: Number(tankCapacity) || 40,
        fuelType,
        color: vehicle?.color || '',
      },
      {
        roadTaxDate: roadTaxDate.trim(),
        insuranceDate: insuranceDate.trim(),
        inspectionDate: inspectionDate.trim(),
      }
    );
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
          {/* Brand (left) & Model/Name (right) on the same row */}
          <div className="field-grid-brand-model">
            <div className="field">
              <label className="field-label">{t('brand')}</label>
              <button
                type="button"
                id="vehicle-brand-picker-btn"
                className="brand-select-btn compact"
                onClick={() => setBrandPickerOpen(true)}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                  <BrandLogo brand={isCustomBrand ? '' : brand} size={26} />
                  <span
                    style={{
                      fontWeight: brand || isCustomBrand ? 700 : 500,
                      fontSize: 13.5,
                      color: brand || isCustomBrand ? 'var(--text)' : 'var(--text-muted)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {isCustomBrand
                      ? brand || t('otherBrand')
                      : brand || t('selectBrandShort')}
                  </span>
                </span>
                <ChevronRight size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
              </button>
            </div>

            <div className="field">
              <label className="field-label">{t('vehicleName')} *</label>
              <input
                className="input"
                id="vehicle-name-input"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('vehicleNamePlaceholder')}
              />
            </div>
          </div>

          {isCustomBrand && (
            <div className="field" style={{ marginTop: -4 }}>
              <input
                id="vehicle-custom-brand-input"
                className="input"
                autoFocus
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder={t('customBrandPlaceholder')}
              />
            </div>
          )}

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
              <CustomSelect
                value={fuelType}
                title={t('defaultFuel')}
                options={FUEL_TYPES.map((f) => ({ value: f.id, label: f.label }))}
                onChange={setFuelType}
              />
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

          {/* Optional Renewal Dates (auto-create/sync annual reminders) */}
          <div className="vehicle-dates-box">
            <div className="vehicle-dates-header">
              <Calendar size={14} color="var(--accent)" />
              <span>{t('vehicleDatesSection')}</span>
            </div>
            <div className="vehicle-dates-grid">
              <div className="field">
                <label className="field-label">{t('roadTaxExpiry')}</label>
                <input
                  type="date"
                  id="vehicle-roadtax-date"
                  className="input num"
                  value={roadTaxDate}
                  onChange={(e) => setRoadTaxDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label className="field-label">{t('insuranceExpiry')}</label>
                <input
                  type="date"
                  id="vehicle-insurance-date"
                  className="input num"
                  value={insuranceDate}
                  onChange={(e) => setInsuranceDate(e.target.value)}
                />
              </div>
            </div>
            <div className="field" style={{ marginTop: 8 }}>
              <label className="field-label">{t('inspectionDate')}</label>
              <input
                type="date"
                id="vehicle-inspection-date"
                className="input num"
                value={inspectionDate}
                onChange={(e) => setInspectionDate(e.target.value)}
              />
            </div>
            <div className="vehicle-dates-hint">{t('vehicleDatesHint')}</div>
          </div>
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

import { useState, useRef } from 'react';
import { X, Trash2, ChevronRight, Calendar } from 'lucide-react';
import { FUEL_TYPES } from '../constants';
import { findBrandByName } from '../data/carBrands';
import { uid } from '../db';
import BrandLogo from './BrandLogo';
import BrandPickerModal from './BrandPickerModal';
import CustomSelect from './CustomSelect';
import ConfirmDialog from './ConfirmDialog';
import DatePickerField from './DatePickerField';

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
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [errors, setErrors] = useState({});
  const [shaking, setShaking] = useState(false);
  const modalBodyRef = useRef(null);

  const isEn = t('save') === 'Save';

  const triggerShake = () => {
    setShaking(false);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(60); } catch {}
    }
    requestAnimationFrame(() => setShaking(true));
  };

  const clearError = (key) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!name.trim()) {
      nextErrors.name = isEn ? 'Enter vehicle model / name' : '请填写车辆型号';
    }
    if (String(year).trim() !== '' && (Number(year) < 1900 || Number(year) > 2100)) {
      nextErrors.year = isEn ? 'Invalid year' : '年份无效';
    }
    if (Number(initialOdometer) < 0 || !isFinite(Number(initialOdometer))) {
      nextErrors.initialOdometer = isEn ? 'Invalid odometer' : '里程数无效';
    }
    if (Number(tankCapacity) <= 0 || !isFinite(Number(tankCapacity))) {
      nextErrors.tankCapacity = isEn ? 'Invalid tank capacity' : '油箱容量须大于 0';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (modalBodyRef.current) modalBodyRef.current.scrollTop = 0;
      triggerShake();
      return;
    }
    setErrors({});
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

  const errorList = Object.values(errors);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className={`modal-sheet ${shaking ? 'modal-shake' : ''}`}
        onAnimationEnd={() => setShaking(false)}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? t('editVehicle') : t('addVehicle')}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body" ref={modalBodyRef}>
          {errorList.length > 0 && (
            <div className="form-error-banner" id="vehicle-form-error-banner">
              {isEn
                ? `Please check the highlighted fields: ${errorList.join(', ')}`
                : `请检查红框标注的内容：${errorList.join('、')}`}
            </div>
          )}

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
                className={`input ${errors.name ? 'input-error' : ''}`}
                id="vehicle-name-input"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearError('name');
                }}
                placeholder={t('vehicleNamePlaceholder')}
              />
              {errors.name && <span className="field-error-text">{errors.name}</span>}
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
                className={`input num ${errors.year ? 'input-error' : ''}`}
                value={year}
                onChange={(e) => {
                  setYear(e.target.value);
                  clearError('year');
                }}
              />
              {errors.year && <span className="field-error-text">{errors.year}</span>}
            </div>
          </div>

          <div className="field-grid-2">
            <div className="field">
              <label className="field-label">{t('tankCapacity')}</label>
              <input
                type="number"
                step="1"
                className={`input num ${errors.tankCapacity ? 'input-error' : ''}`}
                value={tankCapacity}
                onChange={(e) => {
                  setTankCapacity(e.target.value);
                  clearError('tankCapacity');
                }}
              />
              {errors.tankCapacity && <span className="field-error-text">{errors.tankCapacity}</span>}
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
              className={`input num ${errors.initialOdometer ? 'input-error' : ''}`}
              value={initialOdometer}
              onChange={(e) => {
                setInitialOdometer(e.target.value);
                clearError('initialOdometer');
              }}
            />
            {errors.initialOdometer && <span className="field-error-text">{errors.initialOdometer}</span>}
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
                <DatePickerField
                  id="vehicle-roadtax-date"
                  value={roadTaxDate}
                  lang={t('cancel') === 'Cancel' ? 'en' : 'zh'}
                  allowClear
                  onChange={setRoadTaxDate}
                />
              </div>
              <div className="field">
                <label className="field-label">{t('insuranceExpiry')}</label>
                <DatePickerField
                  id="vehicle-insurance-date"
                  value={insuranceDate}
                  lang={t('cancel') === 'Cancel' ? 'en' : 'zh'}
                  allowClear
                  onChange={setInsuranceDate}
                />
              </div>
            </div>
            <div className="field" style={{ marginTop: 8 }}>
              <label className="field-label">{t('inspectionDate')}</label>
              <DatePickerField
                id="vehicle-inspection-date"
                value={inspectionDate}
                lang={t('cancel') === 'Cancel' ? 'en' : 'zh'}
                allowClear
                onChange={setInspectionDate}
              />
            </div>
            <div className="vehicle-dates-hint">{t('vehicleDatesHint')}</div>
          </div>
        </div>

        <div className="modal-footer">
          {isEdit && canDelete && (
            <button
              type="button"
              id="vehicle-delete-btn"
              className="btn btn-danger"
              onClick={() => setConfirmDeleteOpen(true)}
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

      <ConfirmDialog
        open={confirmDeleteOpen}
        title={t('delete')}
        message={t('deleteVehicleConfirm')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          onDelete(vehicle.id);
        }}
      />
    </div>
  );
}

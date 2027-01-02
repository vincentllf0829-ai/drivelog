import { useState, useRef } from 'react';
import { X, Trash2, ChevronRight, Calendar, Check } from 'lucide-react';
import { FUEL_TYPES } from '../constants';
import { findBrandByName } from '../data/carBrands';
import {
  THEME_PALETTES,
  normalizePaletteId,
  getPaletteLabel,
  getPaletteHeroStyle,
} from '../data/themePalettes';
import { formatNumber } from '../utils/calculations';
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
  lang = 'zh',
  theme = 'light',
  t,
  onPreviewPalette,
  onSave,
  onDelete,
  onClose,
}) {
  const isEdit = Boolean(vehicle?.id);
  const initialBrand = vehicle?.brand || '';
  const isEv = (fuel) => fuel === 'EV';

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
  const [year, setYear] = useState(() => (vehicle?.year ? String(vehicle.year) : ''));
  const [initialOdometer, setInitialOdometer] = useState(
    isEdit && vehicle?.initialOdometer !== '' && vehicle?.initialOdometer != null
      ? String(vehicle.initialOdometer)
      : ''
  );
  const [tankCapacity, setTankCapacity] = useState(
    isEdit && vehicle?.tankCapacity !== '' && vehicle?.tankCapacity != null
      ? String(vehicle.tankCapacity)
      : ''
  );
  const [fuelType, setFuelType] = useState(vehicle?.fuelType || 'RON95');
  const [themeColor, setThemeColor] = useState(() => normalizePaletteId(vehicle?.color));
  const [roadTaxDate, setRoadTaxDate] = useState(() => findDueDate('road_tax'));
  const [insuranceDate, setInsuranceDate] = useState(() => findDueDate('insurance'));
  const [inspectionDate, setInspectionDate] = useState(() => findDueDate('inspection'));
  const [brandPickerOpen, setBrandPickerOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [errors, setErrors] = useState({});
  const [shaking, setShaking] = useState(false);
  const modalBodyRef = useRef(null);

  const isEn = lang === 'en';
  const isMs = lang === 'ms';
  const tr = (zh, en, ms) => (isEn ? en : isMs ? ms : zh);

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
      nextErrors.name = tr('请填写车辆型号', 'Enter vehicle model / name', 'Sila masukkan nama / model kenderaan');
    }
    if (String(year).trim() !== '' && (Number(year) < 1900 || Number(year) > 2100)) {
      nextErrors.year = tr('年份无效', 'Invalid year', 'Tahun tidak sah');
    }
    const odoStr = String(initialOdometer ?? '').trim();
    if (odoStr === '') {
      nextErrors.initialOdometer = tr('请填写初始里程', 'Enter initial odometer', 'Sila isi odometer awal');
    } else if (Number(odoStr) < 0 || !isFinite(Number(odoStr))) {
      nextErrors.initialOdometer = tr('里程数无效', 'Invalid odometer', 'Bacaan odometer tidak sah');
    }
    const tankStr = String(tankCapacity ?? '').trim();
    if (tankStr === '') {
      nextErrors.tankCapacity = isEv(fuelType)
        ? tr('请填写电池容量', 'Enter battery capacity', 'Sila isi kapasiti bateri')
        : tr('请填写油箱容量', 'Enter tank capacity', 'Sila isi kapasiti tangki');
    } else if (Number(tankStr) <= 0 || !isFinite(Number(tankStr))) {
      nextErrors.tankCapacity = isEv(fuelType)
        ? tr('电池容量须大于 0', 'Battery capacity must be > 0', 'Kapasiti bateri mesti > 0')
        : tr('油箱容量须大于 0', 'Tank capacity must be > 0', 'Kapasiti tangki mesti > 0');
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
        year: String(year).trim() ? Number(year) : '',
        initialOdometer: Number(odoStr),
        tankCapacity: Number(tankStr),
        fuelType,
        color: themeColor,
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
              {tr(
                `请检查红框标注的内容：${errorList.join('、')}`,
                `Please check the highlighted fields: ${errorList.join(', ')}`,
                `Sila semak ruang bertanda merah: ${errorList.join(', ')}`
              )}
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
            </div>
          </div>

          {isCustomBrand && (
            <div className="field" style={{ marginTop: -4 }}>
              <input
                id="vehicle-custom-brand-input"
                className="input"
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
                inputMode="numeric"
                min="1900"
                max="2100"
                className={`input num ${errors.year ? 'input-error' : ''}`}
                id="vehicle-year-input"
                value={year}
                placeholder={t('yearPlaceholder')}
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
              <label className="field-label">
                {isEv(fuelType) ? t('batteryCapacity') : t('tankCapacity')} *
              </label>
              <input
                type="number"
                step="any"
                inputMode="decimal"
                id="vehicle-tank-input"
                className={`input num ${errors.tankCapacity ? 'input-error' : ''}`}
                value={tankCapacity}
                placeholder={isEv(fuelType) ? 'e.g. 60' : 'e.g. 40'}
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
            <label className="field-label">{t('initialOdo')} *</label>
            <input
              type="number"
              inputMode="numeric"
              id="vehicle-odo-input"
              className={`input num ${errors.initialOdometer ? 'input-error' : ''}`}
              value={initialOdometer}
              placeholder="e.g. 0 / 45000"
              onChange={(e) => {
                setInitialOdometer(e.target.value);
                clearError('initialOdometer');
              }}
            />
            {errors.initialOdometer && <span className="field-error-text">{errors.initialOdometer}</span>}
          </div>

          {/* Per-vehicle Theme Palette (linked whole-app theme on vehicle switch) */}
          <div className="vehicle-theme-box" id="vehicle-theme-picker">
            <div className="vehicle-theme-header">
              <div className="vehicle-theme-title-wrap">
                <span className="vehicle-theme-title">{t('vehicleThemeTitle')}</span>
                <span className="vehicle-theme-badge">{getPaletteLabel(themeColor, lang)}</span>
              </div>
              <span className="vehicle-theme-tag">{t('vehicleTheme3dTag')}</span>
            </div>

            <div
              className="vehicle-theme-mini-hero"
              style={getPaletteHeroStyle(themeColor, theme)}
            >
              <div style={{ minWidth: 0 }}>
                <div className="vehicle-theme-mini-plate">
                  {plate.trim() ? plate.trim().toUpperCase() : 'MYJALAN'}
                </div>
                <div className="vehicle-theme-mini-name">
                  {[brand.trim(), name.trim()].filter(Boolean).join(' ') || t('vehicleNamePlaceholder')}
                  {String(year).trim() ? ` ${String(year).trim()}` : ''}
                </div>
              </div>
              <div className="vehicle-theme-mini-right">
                <div className="vehicle-theme-mini-lbl">{t('vehicleThemePreview')}</div>
                <div className="vehicle-theme-mini-odo num">
                  {String(initialOdometer ?? '').trim() !== '' && isFinite(Number(initialOdometer))
                    ? `${formatNumber(Number(initialOdometer))} km`
                    : '— km'}
                </div>
              </div>
            </div>

            <div className="vehicle-theme-swatches" role="radiogroup" aria-label={t('vehicleThemeTitle')}>
              {THEME_PALETTES.map((p) => {
                const active = p.id === themeColor;
                const label = p.labels[lang] || p.labels.zh;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    id={`vehicle-theme-swatch-${p.id}`}
                    className={`vehicle-theme-swatch ${active ? 'active' : ''}`}
                    style={{ '--sw-ring': p.ring }}
                    onClick={() => {
                      setThemeColor(p.id);
                      onPreviewPalette?.(p.id);
                    }}
                  >
                    <span className="vehicle-theme-orb" style={{ background: p.dot }}>
                      {active && <Check size={14} strokeWidth={3} />}
                    </span>
                    <span className="vehicle-theme-name">{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="vehicle-theme-hint">{t('vehicleThemeHint')}</div>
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
                  lang={lang}
                  allowClear
                  onChange={setRoadTaxDate}
                />
              </div>
              <div className="field">
                <label className="field-label">{t('insuranceExpiry')}</label>
                <DatePickerField
                  id="vehicle-insurance-date"
                  value={insuranceDate}
                  lang={lang}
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
                lang={lang}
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
        countdownSeconds={10}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          onDelete(vehicle.id);
        }}
      />
    </div>
  );
}

import { useState, useMemo } from 'react';
import { X, Trash2, Gauge, MapPin } from 'lucide-react';
import {
  FUEL_TYPES,
  GAS_STATIONS,
  EXPENSE_CATEGORIES,
  SERVICE_CATEGORIES,
  INCOME_PLATFORMS,
  PAYMENT_METHODS,
  REMINDER_TYPES,
} from '../constants';
import { uid } from '../db';
import { todayIso, currentTimeStr, formatEconomy, getEconomyUnitLabel } from '../utils/calculations';
import { buildGoogleMapsUrl } from '../utils/maps';
import ReceiptPicker from './ReceiptGallery';

export default function RecordFormModal({
  recordType,
  initialRecord,
  activeVehicle,
  lastOdometer = 0,
  allReceipts = [],
  settings,
  lang,
  t,
  onSave,
  onDelete,
  onClose,
}) {
  const isEdit = Boolean(initialRecord?.id);
  const currency = settings.currency || 'RM';
  const fuelUnit = settings.fuelUnit || 'km_l';

  // Common fields
  const [date, setDate] = useState(initialRecord?.date || todayIso());
  const [time, setTime] = useState(initialRecord?.time || currentTimeStr());
  const [odometer, setOdometer] = useState(
    initialRecord?.odometer !== undefined && initialRecord?.odometer !== ''
      ? String(initialRecord.odometer)
      : ''
  );
  const [notes, setNotes] = useState(initialRecord?.notes || '');

  // Refuel fields
  const [liters, setLiters] = useState(initialRecord?.liters ? String(initialRecord.liters) : '');
  const [pricePerLiter, setPricePerLiter] = useState(
    initialRecord?.pricePerLiter
      ? String(initialRecord.pricePerLiter)
      : recordType === 'refuel'
      ? '2.05'
      : ''
  );
  const [totalCost, setTotalCost] = useState(
    initialRecord?.totalCost ? String(initialRecord.totalCost) : ''
  );
  const [fuelType, setFuelType] = useState(
    initialRecord?.fuelType || activeVehicle?.fuelType || 'RON95'
  );
  const [station, setStation] = useState(initialRecord?.station || 'Petronas');
  const [mapsUrl, setMapsUrl] = useState(initialRecord?.mapsUrl || '');
  const [fullTank, setFullTank] = useState(initialRecord?.fullTank !== false);
  const [missedPrevious, setMissedPrevious] = useState(Boolean(initialRecord?.missedPrevious));

  // Expense / Service fields
  const [category, setCategory] = useState(
    initialRecord?.category || (recordType === 'service' ? 'oil_change' : 'toll')
  );
  const [amount, setAmount] = useState(initialRecord?.amount ? String(initialRecord.amount) : '');
  const [vendor, setVendor] = useState(initialRecord?.vendor || '');
  const [paymentMethod, setPaymentMethod] = useState(
    initialRecord?.paymentMethod || (recordType === 'service' ? 'card' : 'tng')
  );

  // Income fields
  const [platform, setPlatform] = useState(initialRecord?.platform || 'grab');
  const [grossAmount, setGrossAmount] = useState(
    initialRecord?.grossAmount ? String(initialRecord.grossAmount) : ''
  );
  const [platformFee, setPlatformFee] = useState(
    initialRecord?.platformFee !== undefined ? String(initialRecord.platformFee) : ''
  );
  const [trips, setTrips] = useState(initialRecord?.trips ? String(initialRecord.trips) : '');
  const [hours, setHours] = useState(initialRecord?.hours ? String(initialRecord.hours) : '');

  // Reminder fields
  const [remTitle, setRemTitle] = useState(initialRecord?.title || '');
  const [remType, setRemType] = useState(initialRecord?.type || 'oil_change');
  const [dueDate, setDueDate] = useState(initialRecord?.dueDate || '');
  const [dueOdometer, setDueOdometer] = useState(
    initialRecord?.dueOdometer ? String(initialRecord.dueOdometer) : ''
  );
  const [repeatKm, setRepeatKm] = useState(
    initialRecord?.repeatKm ? String(initialRecord.repeatKm) : ''
  );
  const [repeatMonths, setRepeatMonths] = useState(
    initialRecord?.repeatMonths ? String(initialRecord.repeatMonths) : ''
  );

  // Receipts staged in modal
  const existingReceiptObjs = useMemo(() => {
    const ids = initialRecord?.receiptIds || [];
    return ids.map((id) => allReceipts.find((r) => r.id === id)).filter(Boolean);
  }, [initialRecord, allReceipts]);

  const [stagedReceipts, setStagedReceipts] = useState(existingReceiptObjs);
  const [removedReceiptIds, setRemovedReceiptIds] = useState([]);

  // Auto-calculate fuel fields
  const handleLitersChange = (val) => {
    setLiters(val);
    const l = parseFloat(val);
    const p = parseFloat(pricePerLiter);
    const tot = parseFloat(totalCost);
    if (l > 0 && p > 0) setTotalCost((l * p).toFixed(2));
    else if (l > 0 && tot > 0) setPricePerLiter((tot / l).toFixed(3));
  };

  const handlePriceChange = (val) => {
    setPricePerLiter(val);
    const p = parseFloat(val);
    const l = parseFloat(liters);
    const tot = parseFloat(totalCost);
    if (p > 0 && l > 0) setTotalCost((l * p).toFixed(2));
    else if (p > 0 && tot > 0) setLiters((tot / p).toFixed(2));
  };

  const handleTotalChange = (val) => {
    setTotalCost(val);
    const tot = parseFloat(val);
    const p = parseFloat(pricePerLiter);
    const l = parseFloat(liters);
    if (tot > 0 && p > 0) setLiters((tot / p).toFixed(2));
    else if (tot > 0 && l > 0) setPricePerLiter((tot / l).toFixed(3));
  };

  const netIncomePreview = useMemo(() => {
    const g = parseFloat(grossAmount) || 0;
    const f = parseFloat(platformFee) || 0;
    return Math.max(0, g - f);
  }, [grossAmount, platformFee]);

  // Quick preview of km/L when logging a new full refuel
  const previewEconomy = useMemo(() => {
    if (recordType !== 'refuel' || !fullTank || missedPrevious || isEdit) return null;
    const odo = parseFloat(odometer);
    const l = parseFloat(liters);
    if (!odo || !l || !lastOdometer || odo <= lastOdometer) return null;
    const dist = odo - lastOdometer;
    const kml = dist / l;
    if (kml <= 0 || kml > 80) return null;
    return { dist, kml };
  }, [recordType, fullTank, missedPrevious, isEdit, odometer, liters, lastOdometer]);

  const titleMap = {
    refuel: t('typeRefuel'),
    expense: t('typeExpense'),
    service: t('typeService'),
    income: t('typeIncome'),
    reminder: t('typeReminder'),
  };

  const handleAddReceipt = (photo) => {
    setStagedReceipts((prev) => [...prev, photo]);
  };

  const handleRemoveReceipt = (id) => {
    setStagedReceipts((prev) => prev.filter((r) => r.id !== id));
    if (existingReceiptObjs.some((r) => r.id === id)) {
      setRemovedReceiptIds((prev) => [...prev, id]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const vehicleId = initialRecord?.vehicleId || activeVehicle?.id;
    const receiptIds = stagedReceipts.map((r) => r.id);
    const newReceipts = stagedReceipts.filter(
      (r) => !existingReceiptObjs.some((ex) => ex.id === r.id)
    );

    let record = null;
    if (recordType === 'refuel') {
      const l = parseFloat(liters) || 0;
      const p = parseFloat(pricePerLiter) || 0;
      const tot = parseFloat(totalCost) || (l && p ? Number((l * p).toFixed(2)) : 0);
      if (!tot && !l) return;
      record = {
        id: initialRecord?.id || uid('ref'),
        vehicleId,
        date,
        time,
        odometer: parseFloat(odometer) || 0,
        liters: Number(l.toFixed(2)),
        pricePerLiter: Number(p.toFixed(3)),
        totalCost: Number(tot.toFixed(2)),
        fuelType,
        station: station.trim(),
        mapsUrl: mapsUrl.trim(),
        fullTank,
        missedPrevious,
        notes: notes.trim(),
        receiptIds,
      };
    } else if (recordType === 'expense' || recordType === 'service') {
      const amt = parseFloat(amount) || 0;
      if (!amt) return;
      record = {
        id: initialRecord?.id || uid(recordType === 'service' ? 'srv' : 'exp'),
        vehicleId,
        type: recordType,
        date,
        odometer: odometer ? parseFloat(odometer) : '',
        category,
        amount: Number(amt.toFixed(2)),
        vendor: vendor.trim(),
        mapsUrl: mapsUrl.trim(),
        paymentMethod,
        notes: notes.trim(),
        receiptIds,
      };
    } else if (recordType === 'income') {
      const g = parseFloat(grossAmount) || 0;
      const f = parseFloat(platformFee) || 0;
      if (!g) return;
      record = {
        id: initialRecord?.id || uid('inc'),
        vehicleId,
        date,
        platform,
        grossAmount: Number(g.toFixed(2)),
        platformFee: Number(f.toFixed(2)),
        netAmount: Number(Math.max(0, g - f).toFixed(2)),
        trips: trips ? Number(trips) : '',
        hours: hours ? Number(hours) : '',
        odometer: odometer ? parseFloat(odometer) : '',
        notes: notes.trim(),
        receiptIds,
      };
    } else if (recordType === 'reminder') {
      if (!remTitle.trim() && !remType) return;
      const typeLabel =
        REMINDER_TYPES.find((r) => r.id === remType)?.[lang === 'en' ? 'en' : 'zh'] || '';
      record = {
        id: initialRecord?.id || uid('rem'),
        vehicleId,
        title: remTitle.trim() || typeLabel,
        type: remType,
        dueDate: dueDate || '',
        dueOdometer: dueOdometer ? Number(dueOdometer) : '',
        repeatKm: repeatKm ? Number(repeatKm) : '',
        repeatMonths: repeatMonths ? Number(repeatMonths) : '',
        vendor: vendor.trim(),
        mapsUrl: mapsUrl.trim(),
        completed: Boolean(initialRecord?.completed),
        notes: notes.trim(),
      };
    }

    onSave(recordType, record, { newReceipts, removedReceiptIds });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal-sheet" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2 className="modal-title">
            {isEdit ? `${t('edit')} · ` : ''}
            {titleMap[recordType]}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {/* Date & Time (non-reminder) */}
          {recordType !== 'reminder' && (
            <div className={recordType === 'refuel' ? 'field-grid-2' : 'field-grid-2'}>
              <div className="field">
                <label className="field-label">{t('date')} *</label>
                <input
                  type="date"
                  className="input num"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              {recordType === 'refuel' ? (
                <div className="field">
                  <label className="field-label">{t('time')}</label>
                  <input
                    type="time"
                    className="input num"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              ) : (
                <div className="field">
                  <label className="field-label">{t('odometer')}</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    className="input num"
                    value={odometer}
                    onChange={(e) => setOdometer(e.target.value)}
                    placeholder={lastOdometer ? `${lastOdometer}` : '0'}
                  />
                </div>
              )}
            </div>
          )}

          {/* REFUEL FORM */}
          {recordType === 'refuel' && (
            <>
              <div className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <label className="field-label">{t('odometer')} *</label>
                  {lastOdometer > 0 && (
                    <span className="field-hint num">
                      {t('lastOdoHint')}: {lastOdometer.toLocaleString()} km
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  required
                  className="input num"
                  value={odometer}
                  onChange={(e) => setOdometer(e.target.value)}
                  placeholder={lastOdometer ? `> ${lastOdometer}` : '43800'}
                />
              </div>

              <div className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="field-label">{t('autoFillTip')}</span>
                </div>
                <div className="field-grid-3">
                  <div className="field">
                    <label className="field-label">{t('totalCost')} ({currency})</label>
                    <input
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      className="input num"
                      value={totalCost}
                      onChange={(e) => handleTotalChange(e.target.value)}
                      placeholder="65.00"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">{t('liters')}</label>
                    <input
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      className="input num"
                      value={liters}
                      onChange={(e) => handleLitersChange(e.target.value)}
                      placeholder="31.71"
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">{t('pricePerLiter')}</label>
                    <input
                      type="number"
                      step="0.001"
                      inputMode="decimal"
                      className="input num"
                      value={pricePerLiter}
                      onChange={(e) => handlePriceChange(e.target.value)}
                      placeholder="2.05"
                    />
                  </div>
                </div>
              </div>

              {previewEconomy && (
                <div className="economy-preview">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Gauge size={16} />
                    {t('computedEconomyPreview')} (+{previewEconomy.dist.toLocaleString()} km)
                  </span>
                  <span className="num">
                    {formatEconomy(previewEconomy.kml, fuelUnit)} {getEconomyUnitLabel(fuelUnit)}
                  </span>
                </div>
              )}

              <div className="field-grid-2">
                <div className="field">
                  <label className="field-label">{t('fuelType')}</label>
                  <select
                    className="select"
                    value={fuelType}
                    onChange={(e) => setFuelType(e.target.value)}
                  >
                    {FUEL_TYPES.map((f) => (
                      <option key={f.id} value={f.id}>
                        {lang === 'en' ? f.en : f.zh}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label">{t('station')}</label>
                  <div className="input-with-action">
                    <input
                      className="input"
                      list="station-list"
                      value={station}
                      onChange={(e) => setStation(e.target.value)}
                      placeholder={t('stationPlaceholder')}
                    />
                    <a
                      href={buildGoogleMapsUrl(station, mapsUrl) || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`maps-action-btn ${!buildGoogleMapsUrl(station, mapsUrl) ? 'disabled' : ''}`}
                      title={t('openInMaps')}
                      aria-label={t('openInMaps')}
                    >
                      <MapPin size={15} />
                    </a>
                  </div>
                  <datalist id="station-list">
                    {GAS_STATIONS.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="pill-grid">
                {GAS_STATIONS.filter((s) => s !== 'Other').map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`choice-pill ${station === s ? 'active' : ''}`}
                    onClick={() => setStation(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="field">
                <label className="field-label">{t('mapsLink')}</label>
                <input
                  type="url"
                  className="input"
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  placeholder={t('mapsLinkPlaceholder')}
                />
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={fullTank}
                  onChange={(e) => setFullTank(e.target.checked)}
                />
                <span>{t('fullTankLabel')}</span>
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={missedPrevious}
                  onChange={(e) => setMissedPrevious(e.target.checked)}
                />
                <span>{t('missedPrevLabel')}</span>
              </label>
            </>
          )}

          {/* EXPENSE / SERVICE FORM */}
          {(recordType === 'expense' || recordType === 'service') && (
            <>
              <div className="field">
                <label className="field-label">{t('category')}</label>
                <div className="pill-grid">
                  {(recordType === 'service' ? SERVICE_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`choice-pill ${category === c.id ? 'active' : ''}`}
                      onClick={() => setCategory(c.id)}
                    >
                      {lang === 'en' ? c.en : c.zh}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-grid-2">
                <div className="field">
                  <label className="field-label">
                    {t('totalCost')} ({currency}) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    inputMode="decimal"
                    required
                    className="input num"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="field">
                  <label className="field-label">{t('paymentMethod')}</label>
                  <select
                    className="select"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm.id} value={pm.id}>
                        {lang === 'en' ? pm.en : pm.zh}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label className="field-label">{t('vendor')}</label>
                <div className="input-with-action">
                  <input
                    className="input"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value)}
                    placeholder={t('vendorPlaceholder')}
                  />
                  <a
                    href={buildGoogleMapsUrl(vendor, mapsUrl) || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`maps-action-btn ${!buildGoogleMapsUrl(vendor, mapsUrl) ? 'disabled' : ''}`}
                    title={t('openInMaps')}
                    aria-label={t('openInMaps')}
                  >
                    <MapPin size={15} />
                    <span>{t('mapsShort')}</span>
                  </a>
                </div>
              </div>

              <div className="field">
                <label className="field-label">{t('mapsLink')}</label>
                <input
                  type="url"
                  className="input"
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  placeholder={t('mapsLinkPlaceholder')}
                />
              </div>
            </>
          )}

          {/* INCOME FORM */}
          {recordType === 'income' && (
            <>
              <div className="field">
                <label className="field-label">{t('platform')}</label>
                <div className="pill-grid">
                  {INCOME_PLATFORMS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`choice-pill ${platform === p.id ? 'active' : ''}`}
                      style={
                        platform === p.id
                          ? { borderColor: p.color, background: p.bg, color: p.color }
                          : undefined
                      }
                      onClick={() => setPlatform(p.id)}
                    >
                      {lang === 'en' ? p.en : p.zh}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-grid-2">
                <div className="field">
                  <label className="field-label">
                    {t('grossAmount')} ({currency}) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    inputMode="decimal"
                    required
                    className="input num"
                    value={grossAmount}
                    onChange={(e) => setGrossAmount(e.target.value)}
                    placeholder="250.00"
                  />
                </div>
                <div className="field">
                  <label className="field-label">
                    {t('platformFee')} ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    inputMode="decimal"
                    className="input num"
                    value={platformFee}
                    onChange={(e) => setPlatformFee(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="economy-preview" style={{ background: 'var(--income-soft)', color: 'var(--income)' }}>
                <span>{t('netAmount')}</span>
                <span className="num">
                  {currency} {netIncomePreview.toFixed(2)}
                </span>
              </div>

              <div className="field-grid-2">
                <div className="field">
                  <label className="field-label">{t('trips')}</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    className="input num"
                    value={trips}
                    onChange={(e) => setTrips(e.target.value)}
                    placeholder="12"
                  />
                </div>
                <div className="field">
                  <label className="field-label">{t('hours')}</label>
                  <input
                    type="number"
                    step="0.5"
                    inputMode="decimal"
                    className="input num"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    placeholder="6.5"
                  />
                </div>
              </div>
            </>
          )}

          {/* REMINDER FORM */}
          {recordType === 'reminder' && (
            <>
              <div className="field">
                <label className="field-label">{t('remType')}</label>
                <div className="pill-grid">
                  {REMINDER_TYPES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      className={`choice-pill ${remType === r.id ? 'active' : ''}`}
                      onClick={() => {
                        setRemType(r.id);
                        if (!remTitle) setRemTitle(lang === 'en' ? r.en : r.zh);
                      }}
                    >
                      {lang === 'en' ? r.en : r.zh}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label className="field-label">{t('remTitle')} *</label>
                <input
                  className="input"
                  required
                  value={remTitle}
                  onChange={(e) => setRemTitle(e.target.value)}
                  placeholder={t('remTitlePlaceholder')}
                />
              </div>

              <div className="field-grid-2">
                <div className="field">
                  <label className="field-label">{t('remDueDate')}</label>
                  <input
                    type="date"
                    className="input num"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label">{t('remDueOdo')}</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    className="input num"
                    value={dueOdometer}
                    onChange={(e) => setDueOdometer(e.target.value)}
                    placeholder={lastOdometer ? `${lastOdometer + 10000}` : '50000'}
                  />
                </div>
              </div>

              <div className="field-grid-2">
                <div className="field">
                  <label className="field-label">{t('remEveryKm')}</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    className="input num"
                    value={repeatKm}
                    onChange={(e) => setRepeatKm(e.target.value)}
                    placeholder="10000"
                  />
                </div>
                <div className="field">
                  <label className="field-label">{t('remEveryMonths')}</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    className="input num"
                    value={repeatMonths}
                    onChange={(e) => setRepeatMonths(e.target.value)}
                    placeholder="6"
                  />
                </div>
              </div>

              <div className="field">
                <label className="field-label">{t('vendor')}</label>
                <div className="input-with-action">
                  <input
                    className="input"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value)}
                    placeholder={t('vendorPlaceholder')}
                  />
                  <a
                    href={buildGoogleMapsUrl(vendor, mapsUrl) || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`maps-action-btn ${!buildGoogleMapsUrl(vendor, mapsUrl) ? 'disabled' : ''}`}
                    title={t('openInMaps')}
                    aria-label={t('openInMaps')}
                  >
                    <MapPin size={15} />
                    <span>{t('mapsShort')}</span>
                  </a>
                </div>
              </div>

              <div className="field">
                <label className="field-label">{t('mapsLink')}</label>
                <input
                  type="url"
                  className="input"
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  placeholder={t('mapsLinkPlaceholder')}
                />
              </div>
            </>
          )}

          {/* Notes */}
          <div className="field">
            <label className="field-label">{t('notes')}</label>
            <textarea
              className="textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('notesPlaceholder')}
            />
          </div>

          {/* Receipt Picker (all except reminders) */}
          {recordType !== 'reminder' && (
            <ReceiptPicker
              receipts={stagedReceipts}
              onAddReceipt={handleAddReceipt}
              onRemoveReceipt={handleRemoveReceipt}
              t={t}
            />
          )}
        </div>

        <div className="modal-footer">
          {isEdit && onDelete && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (window.confirm(t('confirmDelete'))) onDelete(recordType, initialRecord.id);
              }}
              aria-label={t('delete')}
            >
              <Trash2 size={18} />
            </button>
          )}
          <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="submit" className="btn btn-primary" style={{ flex: 1.5 }}>
            {t('save')}
          </button>
        </div>
      </form>
    </div>
  );
}

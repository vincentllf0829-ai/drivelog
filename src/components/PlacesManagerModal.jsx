import { useState, lazy, Suspense } from 'react';
import { X, Trash2, Map as MapIcon } from 'lucide-react';
import { uid } from '../db';
import { hasCoords } from '../utils/maps';
import LocationField from './LocationField';
import ConfirmDialog from './ConfirmDialog';
import { splitStationBrandAndArea } from '../data/fuelStations';

const MapPickerModal = lazy(() => import('./MapPickerModal'));

/**
 * Pure centered Add / Edit modal for Gas Stations and Vendors / Locations.
 * Used from PlacesView (Profile -> 加油站 / 商家/地点).
 */
export default function PlacesManagerModal({
  kind = 'station', // 'station' | 'location'
  places = [],
  initialEditing = null,
  lang,
  t,
  onSavePlace,
  onDeletePlace,
  onClose,
}) {
  const [editing, setEditing] = useState(
    () => initialEditing || { name: '', address: '', lat: '', lng: '', notes: '' }
  );
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [nameError, setNameError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [shaking, setShaking] = useState(false);

  const isStation = kind === 'station';
  const addTitle = isStation ? t('addStation') : t('addLocation');
  const editTitle = isStation ? t('editStation') : t('editLocation');

  const triggerShake = () => {
    setShaking(false);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(60); } catch {}
    }
    requestAnimationFrame(() => setShaking(true));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const rawName = (editing?.name || '').trim();
    if (!rawName || (isStation && !splitStationBrandAndArea(rawName).area)) {
      setNameError(
        isStation
          ? lang === 'en'
            ? 'Please enter the station area name'
            : lang === 'ms'
              ? 'Sila masukkan nama kawasan stesen'
              : '请输入油站区域名称'
          : lang === 'en'
            ? 'Please enter a place name'
            : lang === 'ms'
              ? 'Sila masukkan nama lokasi'
              : '请填写地点名称'
      );
      triggerShake();
      return;
    }
    setNameError('');
    const savedObj = {
      id: editing.id || uid('plc'),
      kind,
      name: rawName,
      address: (editing.address || '').trim(),
      lat: editing.lat !== '' && editing.lat !== undefined && editing.lat !== null ? Number(editing.lat) : '',
      lng: editing.lng !== '' && editing.lng !== undefined && editing.lng !== null ? Number(editing.lng) : '',
      notes: (editing.notes || '').trim(),
      createdAt: editing.createdAt || new Date().toISOString(),
    };
    await onSavePlace(savedObj);
    onClose();
  };

  return (
    <div className="modal-backdrop modal-center" style={{ zIndex: 96 }} onClick={onClose}>
      <div
        className={`modal-sheet modal-center-sheet ${shaking ? 'modal-shake' : ''}`}
        onAnimationEnd={() => setShaking(false)}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">{editing.id ? editTitle : addTitle}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div className="modal-body">
            {nameError && <div className="form-error-banner">{nameError}</div>}

            {/* Prominent Draggable Map Scan Button */}
            <button
              type="button"
              id="open-map-picker-btn"
              className="btn btn-secondary"
              style={{
                width: '100%',
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                border: '1.5px solid rgba(11, 122, 117, 0.25)',
              }}
              onClick={() => setMapPickerOpen(true)}
            >
              <MapIcon size={17} />
              <span>{isStation ? t('openMapPickerBtn') : t('openMapPickerLocationBtn')}</span>
            </button>

            <LocationField
              label={`${t('placeName')} *`}
              addressLabel={t('placeAddress')}
              kind={kind}
              value={editing.name}
              address={editing.address}
              coords={hasCoords(editing) ? { lat: editing.lat, lng: editing.lng } : null}
              placeholder={isStation ? t('placeNameStationPh') : t('placeNameLocationPh')}
              addressPlaceholder={t('placeAddressPh')}
              savedPlaces={places}
              hasError={Boolean(nameError)}
              errorMessage={nameError}
              t={t}
              lang={lang}
              onChange={({ name, lat, lng, address }) => {
                if (name && name.trim()) setNameError('');
                setEditing((prev) => ({
                  ...prev,
                  name,
                  lat,
                  lng,
                  address: address !== undefined ? address : prev.address,
                }));
              }}
              onAddressChange={(nextAddress) =>
                setEditing((prev) => ({ ...prev, address: nextAddress }))
              }
            />

            <div className="field">
              <label className="field-label">{t('notes')}</label>
              <textarea
                className="textarea"
                value={editing.notes}
                onChange={(e) => setEditing((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder={t('notesPlaceholder')}
              />
            </div>
          </div>

          <div className="modal-footer">
            {editing.id && (
              <button
                type="button"
                id="place-delete-btn"
                className="btn btn-danger"
                onClick={() => setConfirmDeleteOpen(true)}
                aria-label={t('delete')}
              >
                <Trash2 size={18} />
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1 }}
              onClick={onClose}
            >
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1.4 }}>
              {t('save')}
            </button>
          </div>
        </form>
      </div>

      {mapPickerOpen && (
        <Suspense fallback={null}>
          <MapPickerModal
            kind={kind}
            initialCoords={hasCoords(editing) ? { lat: editing.lat, lng: editing.lng } : null}
            savedStations={kind === 'station' ? places.filter((p) => p.kind === 'station') : []}
            lang={lang}
            t={t}
            onSelect={({ name, address, lat, lng }) => {
              setEditing((prev) => ({
                ...prev,
                name: isStation ? name || prev.name : prev.name || name,
                address: address || prev.address,
                lat,
                lng,
              }));
              setMapPickerOpen(false);
            }}
            onClose={() => setMapPickerOpen(false)}
          />
        </Suspense>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        title={t('delete')}
        message={t('confirmDelete')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          const targetId = editing?.id;
          setConfirmDeleteOpen(false);
          if (targetId) {
            onDeletePlace(targetId);
            onClose();
          }
        }}
      />
    </div>
  );
}

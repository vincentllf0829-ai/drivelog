import { useState, useMemo, lazy, Suspense } from 'react';
import { X, Plus, Search, Pencil, Trash2, RefreshCw, Store, Navigation, Map as MapIcon, Check, ChevronLeft } from 'lucide-react';
import { uid } from '../db';
import { hasCoords } from '../utils/maps';
import { comparePinnedPlaces } from '../constants';
import MapsLink from './MapsLink';
import LocationField from './LocationField';
import StationLogo from './StationLogo';
import ConfirmDialog from './ConfirmDialog';
import { splitStationBrandAndArea } from '../data/fuelStations';

const MapPickerModal = lazy(() => import('./MapPickerModal'));

export default function PlacesManagerModal({
  kind = 'station', // 'station' | 'location'
  places = [],
  historySuggestions = [], // [{ name, lat, lng }]
  pickerMode = false, // when true, tapping a row selects it and calls onPickPlace
  selectedName = '',
  initialEditing = null, // when passed with formOnly, opens directly into add/edit form
  formOnly = false,
  lang,
  t,
  onSavePlace,
  onDeletePlace,
  onSyncHistory,
  onPickPlace,
  onManagePlaces,
  onClose,
}) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(() => (formOnly ? initialEditing || { name: '', address: '', lat: '', lng: '', notes: '' } : null));
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [nameError, setNameError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const isStation = kind === 'station';
  const title = pickerMode
    ? isStation
      ? t('pickStationTitle')
      : t('pickStoreTitle')
    : isStation
    ? t('gasStations')
    : t('savedLocations');
  const addTitle = isStation ? t('addStation') : t('addLocation');
  const editTitle = isStation ? t('editStation') : t('editLocation');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return places
      .filter((p) => p.kind === kind)
      .filter((p) => {
        if (!q) return true;
        return `${p.name} ${p.address || ''} ${p.notes || ''}`.toLowerCase().includes(q);
      })
      .sort(comparePinnedPlaces);
  }, [places, kind, query]);

  const missingFromSaved = useMemo(() => {
    const existingSet = new Set(
      places.filter((p) => p.kind === kind).map((p) => p.name.trim().toLowerCase())
    );
    const seen = new Set();
    return historySuggestions.filter((item) => {
      const k = (item.name || '').trim().toLowerCase();
      if (!k || existingSet.has(k) || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [places, kind, historySuggestions]);

  const [shaking, setShaking] = useState(false);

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
    if (formOnly) {
      onClose();
      return;
    }
    setEditing(null);
    if (pickerMode && onPickPlace) {
      onPickPlace(savedObj);
    }
  };

  return (
    <div className="modal-backdrop modal-center" style={{ zIndex: pickerMode ? 96 : 85 }} onClick={onClose}>
      <div
        className={`modal-sheet modal-center-sheet ${shaking ? 'modal-shake' : ''}`}
        onAnimationEnd={() => setShaking(false)}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            {editing && !formOnly && (
              <button
                type="button"
                className="icon-btn"
                style={{ width: 32, height: 32, flexShrink: 0 }}
                onClick={() => {
                  setNameError('');
                  setEditing(null);
                }}
                aria-label={t('cancel')}
              >
                <ChevronLeft size={19} />
              </button>
            )}
            <h2 className="modal-title">
              {editing ? (editing.id ? editTitle : addTitle) : title}
            </h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {!editing && (
              <button
                type="button"
                id="places-add-btn"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  if (pickerMode && onManagePlaces) {
                    onManagePlaces(kind);
                    return;
                  }
                  setNameError('');
                  setEditing({ name: query.trim(), address: '', lat: '', lng: '', notes: '' });
                }}
              >
                <Plus size={15} />
                <span>{lang === 'en' ? 'Add' : lang === 'ms' ? 'Tambah' : '添加'}</span>
              </button>
            )}
            <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
              <X size={20} />
            </button>
          </div>
        </div>

        {editing ? (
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
                onClick={() => (formOnly ? onClose() : setEditing(null))}
              >
                {t('cancel')}
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1.4 }}>
                {t('save')}
              </button>
            </div>
          </form>
        ) : (
          <div className="modal-body">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div className="search-box" style={{ flex: 1, height: 42 }}>
                <Search size={16} color="var(--text-muted)" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('searchPlacesPh')}
                />
                {query && (
                  <button type="button" onClick={() => setQuery('')} aria-label="Clear">
                    <X size={15} color="var(--text-muted)" />
                  </button>
                )}
              </div>
              {missingFromSaved.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ height: 42, flexShrink: 0 }}
                  onClick={() => onSyncHistory(kind, missingFromSaved)}
                  title={t('syncFromHistory')}
                >
                  <RefreshCw size={14} />
                  <span>{missingFromSaved.length}</span>
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="empty-state" style={{ padding: '28px 16px' }}>
                <div className="empty-icon">
                  {isStation ? <StationLogo name="" size={42} /> : <Store size={24} />}
                </div>
                <div className="empty-title">
                  {isStation ? t('placeEmptyStations') : t('placeEmptyLocations')}
                </div>
                <div className="empty-sub">{t('placeEmptySub')}</div>
                {missingFromSaved.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: 8 }}
                    onClick={() => onSyncHistory(kind, missingFromSaved)}
                  >
                    <RefreshCw size={14} />
                    <span>
                      {t('syncFromHistory')} ({missingFromSaved.length})
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <div className="record-list">
                {filtered.map((p) => {
                  const isSelected =
                    pickerMode &&
                    selectedName &&
                    p.name.trim().toLowerCase() === selectedName.trim().toLowerCase();
                  return (
                    <div
                      key={p.id}
                      className="record-row"
                      style={{
                        cursor: 'pointer',
                        background: isSelected ? 'var(--accent-soft)' : undefined,
                      }}
                      onClick={() => {
                        if (pickerMode && onPickPlace) {
                          onPickPlace(p);
                        } else {
                          setEditing({ ...p });
                        }
                      }}
                    >
                      {isStation ? (
                        <StationLogo name={p.name} size={38} />
                      ) : (
                        <span
                          className="record-icon"
                          style={{
                            background: 'var(--accent-soft)',
                            color: 'var(--accent)',
                            width: 38,
                            height: 38,
                          }}
                        >
                          <Store size={18} />
                        </span>
                      )}
                      <div className="record-main">
                        <div className="record-title">
                          <span>{p.name}</span>
                          {hasCoords(p) && (
                            <span className="tag accent" style={{ fontSize: 10 }}>
                              <Navigation size={9} />
                              GPS
                            </span>
                          )}
                        </div>
                        {(p.address || p.notes) && (
                          <div
                            className="record-meta selectable-text"
                            style={{
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              display: 'block',
                            }}
                          >
                            {p.address || p.notes}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        {isSelected && <Check size={16} color="var(--accent)" />}
                        <MapsLink
                          query={p.name}
                          lat={p.lat}
                          lng={p.lng}
                          compact
                          label={t('mapsShort')}
                          title={t('openInMaps')}
                        />
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 32, height: 32 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditing({ ...p });
                          }}
                          aria-label={t('edit')}
                        >
                          <Pencil size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {mapPickerOpen && (
        <Suspense fallback={null}>
          <MapPickerModal
            kind={kind}
            initialCoords={editing && hasCoords(editing) ? { lat: editing.lat, lng: editing.lng } : null}
            savedStations={kind === 'station' ? places.filter((p) => p.kind === 'station') : []}
            lang={lang}
            t={t}
            onSelect={({ name, address, lat, lng }) => {
              setEditing((prev) => ({
                ...prev,
                name,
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
            if (formOnly) {
              onClose();
            } else {
              setEditing(null);
            }
          }
        }}
      />
    </div>
  );
}

import { useState, useMemo } from 'react';
import {
  X,
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  MapPin,
  Navigation,
  Map as MapIcon,
  Check,
  ChevronLeft,
} from 'lucide-react';
import { uid } from '../db';
import { hasCoords } from '../utils/maps';
import MapsLink from './MapsLink';
import LocationField from './LocationField';
import StationLogo from './StationLogo';
import MapPickerModal from './MapPickerModal';
import ConfirmDialog from './ConfirmDialog';
import { splitStationBrandAndArea } from '../data/fuelStations';

export default function PlacesManagerModal({
  kind = 'station', // 'station' | 'location'
  places = [],
  historySuggestions = [], // [{ name, lat, lng }]
  pickerMode = false, // when true, tapping a card selects it and calls onPickPlace
  selectedName = '',
  lang,
  t,
  onSavePlace,
  onDeletePlace,
  onSyncHistory,
  onPickPlace,
  onClose,
}) {
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // null | { id?, name, address, lat, lng, notes }
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [nameError, setNameError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [shaking, setShaking] = useState(false);

  const isStation = kind === 'station';
  const title = pickerMode
    ? isStation
      ? t('pickStationTitle')
      : t('savedLocations')
    : isStation
    ? t('gasStations')
    : t('savedLocations');
  const addTitle = isStation ? t('addStation') : t('addLocation');
  const editTitle = isStation ? t('editStation') : t('editLocation');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return places
      .filter((p) => p.kind === kind)
      .filter((p) => (!q ? true : `${p.name} ${p.address || ''} ${p.notes || ''}`.toLowerCase().includes(q)))
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [places, kind, query]);

  const missingFromSaved = useMemo(() => {
    const existingSet = new Set(
      places.filter((p) => p.kind === kind).map((p) => (p.name || '').trim().toLowerCase())
    );
    const seen = new Set();
    return historySuggestions.filter((item) => {
      const k = (item.name || '').trim().toLowerCase();
      if (!k || existingSet.has(k) || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [places, kind, historySuggestions]);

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
            : '请输入油站区域名称'
          : lang === 'en'
          ? 'Please enter a place name'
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
    setEditing(null);
    if (pickerMode && onPickPlace) {
      onPickPlace(savedObj);
    }
  };

  const openAddForm = () => {
    setNameError('');
    setEditing({ name: query.trim(), address: '', lat: '', lng: '', notes: '' });
  };

  const deleteDialog = (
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
          setEditing(null);
        }
      }}
    />
  );

  const mapPicker = mapPickerOpen && (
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
  );

  // Add / Edit form view (clean modal sheet with shake validation)
  if (editing) {
    return (
      <div className="modal-backdrop" style={{ zIndex: pickerMode ? 96 : 92 }} onClick={() => setEditing(null)}>
        <div
          className={`modal-sheet ${shaking ? 'modal-shake' : ''}`}
          onAnimationEnd={() => setShaking(false)}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-header">
            <h2 className="modal-title">{editing.id ? editTitle : addTitle}</h2>
            <button type="button" className="icon-btn" onClick={() => setEditing(null)} aria-label={t('close')}>
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <div className="modal-body">
              {nameError && <div className="form-error-banner">{nameError}</div>}

              <button
                type="button"
                id="open-map-picker-btn"
                className="btn btn-secondary"
                style={{
                  width: '100%',
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  border: '1.5px solid var(--accent)',
                }}
                onClick={() => setMapPickerOpen(true)}
              >
                <MapIcon size={17} />
                <span>{t('openMapPickerBtn')}</span>
              </button>

              <LocationField
                label={`${t('placeName')} *`}
                kind={kind}
                value={editing.name}
                coords={hasCoords(editing) ? { lat: editing.lat, lng: editing.lng } : null}
                placeholder={isStation ? t('placeNameStationPh') : t('placeNameLocationPh')}
                savedPlaces={places}
                listId="place-modal-list"
                showPills={false}
                hideMapsBtn={isStation}
                hasError={Boolean(nameError)}
                errorMessage={nameError}
                t={t}
                lang={lang}
                onChange={({ name, lat, lng, address }) => {
                  if (nameError) setNameError('');
                  setEditing((prev) => ({
                    ...prev,
                    name,
                    lat,
                    lng,
                    address: address || prev.address,
                  }));
                }}
              />

              <div className="field">
                <label className="field-label">{t('placeAddress')}</label>
                <input
                  className="input"
                  value={editing.address}
                  onChange={(e) => setEditing((prev) => ({ ...prev, address: e.target.value }))}
                  placeholder={t('placeAddressPh')}
                />
              </div>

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
                onClick={() => setEditing(null)}
              >
                {t('cancel')}
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1.4 }}>
                {t('save')}
              </button>
            </div>
          </form>
        </div>

        {mapPicker}
        {deleteDialog}
      </div>
    );
  }

  // Full-page Card Grid View (browse & manage all stations / locations)
  return (
    <div
      className="entity-page-overlay"
      style={{ zIndex: pickerMode ? 96 : 88 }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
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
            {title} ({filtered.length})
          </h2>
        </div>
        <button
          type="button"
          id="places-add-btn"
          className="btn btn-primary btn-sm"
          onClick={openAddForm}
          style={{ borderRadius: 999, padding: '7px 14px', fontSize: 13 }}
        >
          <Plus size={15} />
          <span>{lang === 'en' ? 'Add' : '添加'}</span>
        </button>
      </header>

      <div className="entity-page-body">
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
          <div className="card">
            <div className="empty-state" style={{ padding: '28px 16px' }}>
              <div className="empty-icon">
                {isStation ? <StationLogo name="" size={42} /> : <MapPin size={24} />}
              </div>
              <div className="empty-title">
                {isStation ? t('placeEmptyStations') : t('placeEmptyLocations')}
              </div>
              <div className="empty-sub">{t('placeEmptySub')}</div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ marginTop: 10 }}
                onClick={openAddForm}
              >
                <Plus size={15} />
                <span>{addTitle}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="entity-card-grid">
            {filtered.map((p) => {
              const isSelected =
                pickerMode &&
                selectedName &&
                p.name.trim().toLowerCase() === selectedName.trim().toLowerCase();
              return (
                <div
                  key={p.id}
                  role="button"
                  tabIndex={0}
                  className={`entity-card ${isSelected ? 'active' : ''}`}
                  onClick={() => {
                    if (pickerMode && onPickPlace) {
                      onPickPlace(p);
                    } else {
                      setEditing({ ...p });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      if (pickerMode && onPickPlace) onPickPlace(p);
                      else setEditing({ ...p });
                    }
                  }}
                >
                  <div className="entity-card-top">
                    {isStation ? (
                      <StationLogo name={p.name} size={42} />
                    ) : (
                      <span
                        className="record-icon"
                        style={{
                          background: 'var(--accent-soft)',
                          color: 'var(--accent)',
                          width: 42,
                          height: 42,
                          borderRadius: 12,
                        }}
                      >
                        <MapPin size={20} />
                      </span>
                    )}
                    <button
                      type="button"
                      className="entity-card-action-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditing({ ...p });
                      }}
                      aria-label={t('edit')}
                    >
                      <Pencil size={14} />
                    </button>
                  </div>

                  <div className="entity-card-body">
                    <div className="entity-card-title">{p.name}</div>
                    {(p.address || p.notes) && (
                      <div className="entity-card-meta">{p.address || p.notes}</div>
                    )}
                  </div>

                  <div className="entity-card-footer">
                    {hasCoords(p) ? (
                      <span className="tag accent" style={{ fontSize: 10 }}>
                        <Navigation size={9} />
                        GPS
                      </span>
                    ) : isSelected ? (
                      <span className="tag accent" style={{ fontSize: 10 }}>
                        <Check size={10} />
                      </span>
                    ) : (
                      <span />
                    )}
                    <MapsLink
                      query={p.name}
                      lat={p.lat}
                      lng={p.lng}
                      compact
                      label={t('mapsShort')}
                      title={t('openInMaps')}
                    />
                  </div>
                </div>
              );
            })}

            {/* Quick Add Place Card */}
            <button
              type="button"
              className="entity-card entity-card-add"
              onClick={openAddForm}
            >
              <div className="entity-card-add-icon">
                <Plus size={22} strokeWidth={2.4} />
              </div>
              <span className="entity-card-add-label">{addTitle}</span>
            </button>
          </div>
        )}
      </div>

      {mapPicker}
      {deleteDialog}
    </div>
  );
}

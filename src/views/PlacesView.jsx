import { useState, useMemo, useEffect } from 'react';
import { ChevronLeft, Plus, Search, X, RefreshCw, Store, Navigation, Pin, Check, Pencil } from 'lucide-react';
import { hasCoords } from '../utils/maps';
import { comparePinnedPlaces } from '../constants';
import MapsLink from '../components/MapsLink';
import StationLogo from '../components/StationLogo';
import SwipeActionRow from '../components/SwipeActionRow';
import ConfirmDialog from '../components/ConfirmDialog';

export default function PlacesView({
  kind = 'station', // 'station' | 'location'
  places = [],
  historySuggestions = [],
  pickerMode = false,
  selectedName = '',
  t,
  onBack,
  onAddPlace,
  onEditPlace,
  onPickPlace,
  onTogglePinPlace,
  onDeletePlace,
  onSyncHistory,
}) {
  const [query, setQuery] = useState('');
  const [openSwipe, setOpenSwipe] = useState(null); // { id, side: 'pin' | 'delete' } | null
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    const close = () => setOpenSwipe(null);
    window.addEventListener('scroll', close, { passive: true });
    return () => window.removeEventListener('scroll', close);
  }, []);

  const isStation = kind === 'station';
  const title = isStation ? t('gasStations') : t('savedLocations');
  const addLabel = isStation ? t('addStation') : t('addLocation');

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

  return (
    <div className="page-content" onClick={() => openSwipe && setOpenSwipe(null)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onBack && (
            <button
              type="button"
              id="places-back-btn"
              className="icon-btn"
              onClick={onBack}
              aria-label={t('navProfile')}
              style={{ width: 34, height: 34 }}
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
            {title}
          </h1>
        </div>
        <button
          type="button"
          id="places-page-add-btn"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setOpenSwipe(null);
            onAddPlace(query.trim());
          }}
        >
          <Plus size={16} />
          <span>{addLabel}</span>
        </button>
      </div>

      {/* Search & Sync History Row */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <div className="search-box" style={{ flex: 1, height: 42 }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            id="places-page-search-input"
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
            id="places-page-sync-btn"
            className="btn btn-secondary btn-sm"
            style={{ height: 42, flexShrink: 0 }}
            onClick={() => {
              setOpenSwipe(null);
              onSyncHistory(kind, missingFromSaved);
            }}
            title={t('syncFromHistory')}
          >
            <RefreshCw size={14} />
            <span>{missingFromSaved.length}</span>
          </button>
        )}
      </div>

      {filtered.length > 0 && (
        <div className="cat-swipe-hint">{t('placeSwipeHint')}</div>
      )}

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">
              {isStation ? <StationLogo name="" size={42} /> : <Store size={24} />}
            </div>
            <div className="empty-title">
              {isStation ? t('placeEmptyStations') : t('placeEmptyLocations')}
            </div>
            <div className="empty-sub">{t('placeEmptySub')}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onAddPlace(query.trim())}
              >
                <Plus size={15} />
                <span>{addLabel}</span>
              </button>
              {missingFromSaved.length > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onSyncHistory(kind, missingFromSaved)}
                >
                  <RefreshCw size={14} />
                  <span>
                    {t('syncFromHistory')} ({missingFromSaved.length})
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((p) => {
            const isPinned = Boolean(p.pinned || p.pinnedAt);
            const isSelected =
              pickerMode &&
              selectedName &&
              p.name.trim().toLowerCase() === selectedName.trim().toLowerCase();
            return (
              <SwipeActionRow
                key={p.id}
                id={`place-row-${p.id}`}
                pinBtnId={`place-pin-btn-${p.id}`}
                deleteBtnId={`place-delete-btn-${p.id}`}
                openSide={openSwipe?.id === p.id ? openSwipe.side : null}
                hasOtherOpen={Boolean(openSwipe && openSwipe.id !== p.id)}
                onOpenChange={(side) => setOpenSwipe(side ? { id: p.id, side } : null)}
                onCloseAll={() => setOpenSwipe(null)}
                pinned={isPinned}
                pinLabel={t('pinToTop')}
                unpinLabel={t('unpin')}
                deleteLabel={t('delete')}
                onPin={() => onTogglePinPlace?.(p)}
                onDelete={() => setConfirmDelete(p)}
                onClick={() => (pickerMode && onPickPlace ? onPickPlace(p) : onEditPlace(p))}
                foregroundStyle={{
                  padding: 15,
                  alignItems: 'flex-start',
                  background: isSelected ? 'var(--accent-soft)' : undefined,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0, flex: 1 }}>
                  {isStation ? (
                    <StationLogo name={p.name} size={40} />
                  ) : (
                    <span
                      className="record-icon"
                      style={{
                        background: 'var(--accent-soft)',
                        color: 'var(--accent)',
                        width: 40,
                        height: 40,
                        flexShrink: 0,
                      }}
                    >
                      <Store size={19} />
                    </span>
                  )}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 15, fontWeight: 700, wordBreak: 'break-word' }}>
                        {p.name}
                      </span>
                      {isPinned && (
                        <span className="cat-pinned-badge" aria-label={t('pinToTop')}>
                          <Pin size={11} />
                        </span>
                      )}
                      {hasCoords(p) && (
                        <span className="tag accent compact-tag" style={{ fontSize: 10 }}>
                          <Navigation size={9} />
                          GPS
                        </span>
                      )}
                    </div>
                    {(p.address || p.notes) && (
                      <div
                        className="selectable-text"
                        style={{
                          fontSize: 12,
                          color: 'var(--text-muted)',
                          marginTop: 4,
                          lineHeight: 1.4,
                          wordBreak: 'break-word',
                        }}
                      >
                        {p.address || p.notes}
                      </div>
                    )}
                    {p.address && p.notes && (
                      <div
                        className="selectable-text"
                        style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3, opacity: 0.85 }}
                      >
                        {p.notes}
                      </div>
                    )}
                  </div>
                </div>

                <div
                  style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {isSelected && <Check size={16} color="var(--accent)" />}
                  <MapsLink
                    query={p.name}
                    lat={p.lat}
                    lng={p.lng}
                    compact
                    label={t('mapsShort')}
                    title={t('openInMaps')}
                  />
                  {pickerMode && (
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 32, height: 32 }}
                      onClick={() => onEditPlace(p)}
                      aria-label={t('edit')}
                    >
                      <Pencil size={15} />
                    </button>
                  )}
                </div>
              </SwipeActionRow>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={t('delete')}
        message={t('confirmDelete')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          const target = confirmDelete;
          setConfirmDelete(null);
          if (target) onDeletePlace?.(target.id);
        }}
      />
    </div>
  );
}

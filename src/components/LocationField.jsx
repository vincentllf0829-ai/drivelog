import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { LocateFixed, MapPin, Loader2, X, Navigation, ChevronDown, Check, Map as MapIcon } from 'lucide-react';
import {
  buildGoogleMapsUrl,
  detectCurrentPosition,
  hasCoords,
  reverseGeocode,
} from '../utils/maps';
import { comparePinnedPlaces } from '../constants';
import {
  joinStationBrandAndArea,
  QUICK_STATION_PREFIXES,
  splitStationBrandAndArea,
} from '../data/fuelStations';
import StationLogo from './StationLogo';

export default function LocationField({
  label,
  addressLabel = '',
  kind = 'location', // 'station' | 'location'
  value,
  address = '',
  coords, // { lat, lng } or null
  mapsUrl = '',
  placeholder,
  addressPlaceholder = '',
  savedPlaces = [],
  onOpenMapPicker = null,
  hasError = false,
  errorMessage = '',
  t,
  lang = 'zh',
  onChange, // ({ name, lat, lng, address })
  onAddressChange, // (nextAddress) => void
}) {
  const isStation = kind === 'station';
  const inputRef = useRef(null);
  const brandPickerRef = useRef(null);
  const brandDropdownRef = useRef(null);
  const [brandMenuOpen, setBrandMenuOpen] = useState(false);
  const [brandMenuPos, setBrandMenuPos] = useState({ top: 0, left: 16 });
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const parsedStation = useMemo(
    () => (isStation ? splitStationBrandAndArea(value) : { brand: '', area: value || '' }),
    [isStation, value]
  );

  const computeBrandMenuPos = useCallback(() => {
    const el = brandPickerRef.current;
    if (!el || typeof window === 'undefined') return { top: 0, left: 16 };
    const rect = el.getBoundingClientRect();
    const menuW = Math.min(296, window.innerWidth - 32);
    const estH = 290;
    const left = Math.max(16, Math.min(rect.left, window.innerWidth - menuW - 16));
    const spaceBelow = window.innerHeight - rect.bottom - 16;
    const top =
      spaceBelow >= estH || rect.top < estH
        ? Math.min(rect.bottom + 6, Math.max(16, window.innerHeight - estH - 16))
        : Math.max(16, rect.top - estH - 6);
    return { top, left };
  }, []);

  useEffect(() => {
    if (!brandMenuOpen) return;
    const onDocClick = (ev) => {
      const inTrigger = brandPickerRef.current && brandPickerRef.current.contains(ev.target);
      const inMenu = brandDropdownRef.current && brandDropdownRef.current.contains(ev.target);
      if (!inTrigger && !inMenu) {
        setBrandMenuOpen(false);
      }
    };
    const onViewportChange = () => {
      setBrandMenuPos(computeBrandMenuPos());
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('touchstart', onDocClick);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('touchstart', onDocClick);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [brandMenuOpen, computeBrandMenuPos]);

  const matchingSaved = useMemo(
    () => savedPlaces.filter((p) => p.kind === kind).sort(comparePinnedPlaces),
    [savedPlaces, kind]
  );

  const mapsHref = buildGoogleMapsUrl(address || value, {
    lat: coords?.lat,
    lng: coords?.lng,
    mapsUrl,
  });

  const pinned = hasCoords(coords);

  // Locate updates ONLY address & GPS coordinates — never overwrites the typed shop/station name.
  const handleLocateAddress = async () => {
    setGeoError('');
    setLocating(true);
    try {
      const pos = await detectCurrentPosition();
      const currentAddr = await reverseGeocode(pos.lat, pos.lng, lang);
      const nextAddr = currentAddr.address || currentAddr.name || `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`;
      onChange({
        name: value,
        lat: pos.lat,
        lng: pos.lng,
        address: nextAddr,
      });
    } catch (err) {
      if (err.message === 'PERMISSION_DENIED') setGeoError(t('geoPermissionDenied'));
      else if (err.message === 'TIMEOUT') setGeoError(t('geoTimeout'));
      else if (err.message === 'UNSUPPORTED') setGeoError(t('geoUnsupported'));
      else setGeoError(t('geoUnavailable'));
    } finally {
      setLocating(false);
    }
  };

  const handleSelectBrand = (brandName) => {
    const nextCombined = joinStationBrandAndArea(brandName, parsedStation.area);
    onChange({
      name: nextCombined,
      lat: coords?.lat ?? '',
      lng: coords?.lng ?? '',
      address,
    });
    requestAnimationFrame(() => {
      if (inputRef.current) inputRef.current.focus();
    });
  };

  const handleInputChange = (e) => {
    const raw = e.target.value;
    if (isStation) {
      const savedMatch = matchingSaved.find(
        (p) => p.name.trim().toLowerCase() === raw.trim().toLowerCase()
      );
      if (savedMatch && hasCoords(savedMatch)) {
        onChange({
          name: savedMatch.name,
          lat: Number(savedMatch.lat),
          lng: Number(savedMatch.lng),
          address: savedMatch.address || address,
        });
        return;
      }
      const nextCombined = parsedStation.brand
        ? joinStationBrandAndArea(parsedStation.brand, raw)
        : raw;
      onChange({
        name: nextCombined,
        lat: coords?.lat ?? '',
        lng: coords?.lng ?? '',
        address,
      });
      return;
    }

    const matched = matchingSaved.find(
      (p) => p.name.trim().toLowerCase() === raw.trim().toLowerCase()
    );
    if (matched && hasCoords(matched)) {
      onChange({
        name: matched.name,
        lat: Number(matched.lat),
        lng: Number(matched.lng),
        address: matched.address || address,
      });
    } else {
      onChange({
        name: raw,
        lat: coords?.lat ?? '',
        lng: coords?.lng ?? '',
        address,
      });
    }
  };

  return (
    <>
      <div className="field">
        <label className="field-label">{label}</label>
        <div className="input-with-action">
          {isStation && (
            <div className="station-brand-picker" ref={brandPickerRef}>
              <button
                type="button"
                id="station-brand-dropdown-btn"
                className={`station-brand-trigger ${brandMenuOpen ? 'open' : ''} ${!parsedStation.brand ? 'placeholder' : ''}`}
                onClick={() => {
                  if (!brandMenuOpen) {
                    setBrandMenuPos(computeBrandMenuPos());
                    setBrandMenuOpen(true);
                  } else {
                    setBrandMenuOpen(false);
                  }
                }}
                aria-label={
                  lang === 'en'
                    ? 'Choose gas station brand'
                    : lang === 'ms'
                      ? 'Pilih jenama stesen minyak'
                      : '选择油站品牌'
                }
                aria-expanded={brandMenuOpen}
              >
                <StationLogo name={parsedStation.brand} size={26} />
                <span className="station-brand-label">
                  {parsedStation.brand ||
                    (lang === 'en' ? 'Brand' : lang === 'ms' ? 'Jenama' : '选择品牌')}
                </span>
                <ChevronDown size={14} style={{ flexShrink: 0 }} />
              </button>

              {brandMenuOpen && typeof document !== 'undefined' && createPortal(
                <div
                  ref={brandDropdownRef}
                  className="station-brand-dropdown"
                  role="listbox"
                  style={{ top: brandMenuPos.top, left: brandMenuPos.left }}
                >
                  <div className="station-brand-grid">
                    {QUICK_STATION_PREFIXES.map((brand) => {
                      const active = parsedStation.brand.toLowerCase() === brand.toLowerCase();
                      return (
                        <button
                          key={brand}
                          type="button"
                          role="option"
                          aria-selected={active}
                          className={`station-brand-option ${active ? 'active' : ''}`}
                          onClick={() => {
                            setBrandMenuOpen(false);
                            handleSelectBrand(brand);
                          }}
                        >
                          <StationLogo name={brand} size={24} />
                          <span className="station-brand-option-name">{brand}</span>
                          {active && <Check size={14} style={{ flexShrink: 0 }} />}
                        </button>
                      );
                    })}
                    <div className="station-brand-divider" />
                    <button
                      type="button"
                      role="option"
                      aria-selected={!parsedStation.brand}
                      className={`station-brand-option full-row ${!parsedStation.brand ? 'active' : ''}`}
                      onClick={() => {
                        setBrandMenuOpen(false);
                        handleSelectBrand('');
                      }}
                    >
                      <StationLogo name="" size={24} />
                      <span className="station-brand-option-name">
                        {lang === 'en'
                          ? 'Other / Custom'
                          : lang === 'ms'
                            ? 'Lain-lain / Tersuai'
                            : '其他 / 自定义'}
                      </span>
                      {!parsedStation.brand && <Check size={14} style={{ flexShrink: 0 }} />}
                    </button>
                  </div>
                </div>,
                document.body
              )}
            </div>
          )}
          <input
            ref={inputRef}
            className={`input ${hasError ? 'input-error' : ''}`}
            value={isStation ? parsedStation.area : value}
            onChange={handleInputChange}
            placeholder={placeholder}
            autoComplete="off"
          />
          {onOpenMapPicker && (
            <button
              type="button"
              className="locate-btn"
              onClick={onOpenMapPicker}
              title={t('pickOnMapBtn')}
              aria-label={t('pickOnMapBtn')}
            >
              <MapIcon size={17} />
            </button>
          )}
        </div>
        {hasError && errorMessage && <div className="field-error-text">{errorMessage}</div>}
      </div>

      {/* Address (optional) with integrated GPS Locate & Google Maps buttons */}
      <div className="field">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <label className="field-label">{addressLabel || t('placeAddress')}</label>
          {pinned && (
            <span className="coords-pill num">
              <Navigation size={10} />
              <span>
                {t('locatedBadge')} · {Number(coords.lat).toFixed(4)}, {Number(coords.lng).toFixed(4)}
              </span>
              <button
                type="button"
                onClick={() => {
                  onChange({ name: value, lat: '', lng: '', address: '' });
                }}
                aria-label={t('clearCoords')}
                style={{ display: 'inline-flex', alignItems: 'center', color: 'inherit', marginLeft: 2 }}
              >
                <X size={11} />
              </button>
            </span>
          )}
        </div>

        <div className="input-with-action">
          <input
            className="input"
            value={address}
            onChange={(e) => {
              if (onAddressChange) onAddressChange(e.target.value);
              else onChange({ name: value, lat: coords?.lat ?? '', lng: coords?.lng ?? '', address: e.target.value });
            }}
            placeholder={addressPlaceholder || t('placeAddressPh')}
            autoComplete="off"
          />
          <button
            type="button"
            className="locate-btn"
            id="place-address-locate-btn"
            onClick={handleLocateAddress}
            disabled={locating}
            title={t('locateMe')}
            aria-label={t('locateMe')}
          >
            {locating ? <Loader2 size={17} className="spin" /> : <LocateFixed size={17} />}
          </button>
          <a
            href={mapsHref || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className={`maps-action-btn icon-only ${!mapsHref ? 'disabled' : ''}`}
            title={t('openInMaps')}
            aria-label={t('openInMaps')}
            onClick={(e) => {
              if (!mapsHref) e.preventDefault();
            }}
          >
            <MapPin size={16} />
          </a>
        </div>
        {geoError && <div className="geo-error">{geoError}</div>}
      </div>
    </>
  );
}

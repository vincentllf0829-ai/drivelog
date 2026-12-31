import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { LocateFixed, MapPin, Loader2, X, Bookmark, Navigation, ChevronDown, Check, Map as MapIcon } from 'lucide-react';
import {
  buildGoogleMapsUrl,
  detectCurrentPosition,
  distanceMeters,
  findNearbyFuelStations,
  formatDistance,
  formatStationDisplayName,
  hasCoords,
  reverseGeocode,
} from '../utils/maps';
import { comparePinnedPlaces } from '../constants';
import {
  isGenericStationName,
  joinStationBrandAndArea,
  QUICK_STATION_PREFIXES,
  splitStationBrandAndArea,
} from '../data/fuelStations';
import StationLogo from './StationLogo';

export default function LocationField({
  label,
  kind = 'location', // 'station' | 'location'
  value,
  coords, // { lat, lng } or null
  mapsUrl = '',
  placeholder,
  savedPlaces = [],
  presetOptions = [],
  showPills = true,
  hideMapsBtn = false,
  onOpenMapPicker = null,
  hasError = false,
  errorMessage = '',
  t,
  lang = 'zh',
  onChange, // ({ name, lat, lng, address })
}) {
  const isStation = kind === 'station';
  const inputRef = useRef(null);
  const brandPickerRef = useRef(null);
  const brandDropdownRef = useRef(null);
  const [brandMenuOpen, setBrandMenuOpen] = useState(false);
  const [brandMenuPos, setBrandMenuPos] = useState({ top: 0, left: 16 });
  const [inputFocused, setInputFocused] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [candidates, setCandidates] = useState(null); // null = hidden, [] = empty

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

  // Deduplicated quick-select pills: user's saved places first, then presets
  const quickPills = useMemo(() => {
    const seen = new Set();
    const list = [];
    matchingSaved.forEach((p) => {
      const k = p.name.trim().toLowerCase();
      if (!k || seen.has(k)) return;
      seen.add(k);
      list.push({
        key: p.id,
        name: p.name,
        lat: p.lat,
        lng: p.lng,
        address: p.address || '',
        isSaved: true,
      });
    });
    presetOptions.forEach((name) => {
      const k = name.trim().toLowerCase();
      if (!k || seen.has(k)) return;
      seen.add(k);
      list.push({
        key: `preset_${name}`,
        name,
        lat: '',
        lng: '',
        address: '',
        isSaved: false,
      });
    });
    return list;
  }, [matchingSaved, presetOptions]);

  const filteredSuggestions = useMemo(() => {
    const selectedBrand = isStation ? parsedStation.brand.trim().toLowerCase() : '';
    const basePool = selectedBrand
      ? quickPills.filter(
          (p) => splitStationBrandAndArea(p.name).brand.trim().toLowerCase() === selectedBrand
        )
      : quickPills;
    const q = (isStation ? parsedStation.area : value || '').trim().toLowerCase();
    if (!q) return basePool.slice(0, 6);
    const starts = basePool.filter((p) => {
      const area = isStation ? splitStationBrandAndArea(p.name).area : p.name;
      return area.toLowerCase().startsWith(q) || p.name.toLowerCase().startsWith(q);
    });
    const includes = basePool.filter(
      (p) => !starts.includes(p) && `${p.name} ${p.address || ''}`.toLowerCase().includes(q)
    );
    return [...starts, ...includes].slice(0, 8);
  }, [quickPills, isStation, parsedStation.brand, parsedStation.area, value]);

  const mapsHref = buildGoogleMapsUrl(value, {
    lat: coords?.lat,
    lng: coords?.lng,
    mapsUrl,
  });

  const pinned = hasCoords(coords);

  const handleLocate = async () => {
    setGeoError('');
    setLocating(true);
    try {
      const pos = await detectCurrentPosition();

      // 1. Saved places with coordinates, sorted by distance
      const savedNearby = matchingSaved
        .filter((p) => hasCoords(p))
        .map((p) => ({
          id: p.id,
          name: p.name,
          address: p.address || '',
          lat: Number(p.lat),
          lng: Number(p.lng),
          dist: distanceMeters(pos.lat, pos.lng, Number(p.lat), Number(p.lng)),
          source: 'saved',
        }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 5);

      // 2. Query nearby OSM fuel stations within 5km + reverse geocode current spot in parallel
      const [rawOsmStations, currentAddr] = await Promise.all([
        isStation ? findNearbyFuelStations(pos.lat, pos.lng, 5000, lang) : Promise.resolve([]),
        reverseGeocode(pos.lat, pos.lng, lang),
      ]);

      // Enrich nearby OSM stations that lack addr:street with the detected road name
      // so e.g. bare "Shell" displays as "Shell - Jalan Persisiran Perling"
      const osmStations = rawOsmStations.map((st) => {
        const road = st.road || (st.dist <= 600 ? currentAddr.road : '');
        const address = st.address || (st.dist <= 600 ? currentAddr.address : '');
        const displayName = formatStationDisplayName(st.rawName || st.name, st.brand, road);
        return {
          ...st,
          road,
          name: displayName,
          address,
        };
      });

      const merged = [
        ...savedNearby,
        ...osmStations,
        {
          id: 'current_gps',
          name: currentAddr.name || `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`,
          address: currentAddr.address || '',
          lat: pos.lat,
          lng: pos.lng,
          dist: 0,
          source: 'current',
        },
      ];

      setCandidates(merged);

      // Auto-select closest station/address when empty or holding a generic default brand (e.g. "Petronas")
      const genericOrEmpty = isStation ? isGenericStationName(value) : !value.trim();
      const closestSaved = savedNearby.find((p) => p.dist <= 300);
      const closestOsm = osmStations[0];

      if (closestSaved) {
        onChange({
          name: closestSaved.name,
          lat: closestSaved.lat,
          lng: closestSaved.lng,
          address: closestSaved.address || currentAddr.address || '',
        });
      } else if (closestOsm && (closestOsm.dist <= 350 || genericOrEmpty)) {
        onChange({
          name: closestOsm.name,
          lat: closestOsm.lat,
          lng: closestOsm.lng,
          address: closestOsm.address || currentAddr.address || '',
        });
      } else if (genericOrEmpty) {
        onChange({
          name: isStation && currentAddr.road && value.trim()
            ? formatStationDisplayName(value.trim(), '', currentAddr.road)
            : currentAddr.name,
          lat: pos.lat,
          lng: pos.lng,
          address: currentAddr.address || '',
        });
      } else if (!pinned) {
        onChange({
          name: value,
          lat: pos.lat,
          lng: pos.lng,
          address: currentAddr.address || '',
        });
      }
    } catch (err) {
      if (err.message === 'PERMISSION_DENIED') setGeoError(t('geoPermissionDenied'));
      else if (err.message === 'TIMEOUT') setGeoError(t('geoTimeout'));
      else if (err.message === 'UNSUPPORTED') setGeoError(t('geoUnsupported'));
      else setGeoError(t('geoUnavailable'));
    } finally {
      setLocating(false);
    }
  };

  const handleSelectCandidate = (cand) => {
    onChange({
      name: cand.name,
      lat: cand.lat,
      lng: cand.lng,
      address: cand.address || '',
    });
    setCandidates(null);
    setGeoError('');
  };

  const handlePickPill = (pill) => {
    onChange({
      name: pill.name,
      lat: hasCoords(pill) ? Number(pill.lat) : '',
      lng: hasCoords(pill) ? Number(pill.lng) : '',
      address: pill.address || '',
    });
    setGeoError('');
  };

  const handleSelectBrand = (brandName) => {
    const nextCombined = joinStationBrandAndArea(brandName, parsedStation.area);
    onChange({
      name: nextCombined,
      lat: coords?.lat ?? '',
      lng: coords?.lng ?? '',
      address: '',
    });
    requestAnimationFrame(() => {
      if (inputRef.current) inputRef.current.focus();
    });
  };

  const handleInputChange = (e) => {
    const raw = e.target.value;
    if (isStation) {
      // If user picked a saved full name from datalist (e.g. "Shell - Perling"), split cleanly
      const savedMatch = matchingSaved.find(
        (p) => p.name.trim().toLowerCase() === raw.trim().toLowerCase()
      );
      if (savedMatch && hasCoords(savedMatch)) {
        onChange({
          name: savedMatch.name,
          lat: Number(savedMatch.lat),
          lng: Number(savedMatch.lng),
          address: savedMatch.address || '',
        });
        return;
      }
      // Keep brand separately in dropdown; input stores only the area name
      const nextCombined = parsedStation.brand
        ? joinStationBrandAndArea(parsedStation.brand, raw)
        : raw;
      onChange({
        name: nextCombined,
        lat: coords?.lat ?? '',
        lng: coords?.lng ?? '',
        address: '',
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
        address: matched.address || '',
      });
    } else {
      onChange({
        name: raw,
        lat: coords?.lat ?? '',
        lng: coords?.lng ?? '',
        address: '',
      });
    }
  };

  return (
    <div className="field">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <label className="field-label">{label}</label>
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
          onFocus={() => setInputFocused(true)}
          onBlur={() => setTimeout(() => setInputFocused(false), 160)}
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
        <button
          type="button"
          className="locate-btn"
          onClick={handleLocate}
          disabled={locating}
          title={t('locateMe')}
          aria-label={t('locateMe')}
        >
          {locating ? <Loader2 size={17} className="spin" /> : <LocateFixed size={17} />}
        </button>
        {!hideMapsBtn && (
          <a
            href={mapsHref || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className={`maps-action-btn icon-only ${!mapsHref ? 'disabled' : ''}`}
            title={t('openInMaps')}
            aria-label={t('openInMaps')}
          >
            <MapPin size={16} />
          </a>
        )}
      </div>

      {hasError && errorMessage && <div className="field-error-text">{errorMessage}</div>}

      {inputFocused && !candidates && filteredSuggestions.length > 0 && (
        <div className="location-suggest-box" role="listbox">
          <div className="location-suggest-header">
            <Bookmark size={12} />
            <span>{isStation ? t('commonStationsHint') : t('commonLocationsHint')}</span>
          </div>
          {filteredSuggestions.map((p) => (
            <button
              key={p.key}
              type="button"
              role="option"
              className="nearby-item"
              onMouseDown={(e) => {
                e.preventDefault();
                handlePickPill(p);
                setInputFocused(false);
              }}
            >
              {isStation ? (
                <StationLogo name={p.name} size={28} />
              ) : (
                <MapPin size={15} color="var(--accent)" style={{ flexShrink: 0 }} />
              )}
              <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                <div className="nearby-name">{p.name}</div>
                {p.address && <div className="nearby-addr">{p.address}</div>}
              </div>
            </button>
          ))}
        </div>
      )}

      {geoError && <div className="geo-error">{geoError}</div>}

      {candidates && (
        <div className="nearby-panel">
          <div className="nearby-header">
            <span>{isStation ? t('nearbyStations') : t('nearbyResults')}</span>
            <button
              type="button"
              onClick={() => setCandidates(null)}
              aria-label={t('close')}
              style={{ color: 'var(--text-muted)', display: 'inline-flex' }}
            >
              <X size={15} />
            </button>
          </div>
          {candidates.length === 0 ? (
            <div style={{ padding: '10px 12px', fontSize: 12, color: 'var(--text-muted)' }}>
              {t('noNearbyFound')}
            </div>
          ) : (
            <div className="nearby-list">
              {candidates.map((cand) => (
                <button
                  key={cand.id}
                  type="button"
                  className="nearby-item"
                  onClick={() => handleSelectCandidate(cand)}
                >
                  {isStation ? (
                    <StationLogo name={cand.name} size={32} />
                  ) : (
                    <span
                      className="station-logo-box"
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 9,
                        background: 'var(--accent-soft)',
                        color: 'var(--accent)',
                      }}
                    >
                      <MapPin size={15} />
                    </span>
                  )}
                  <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="nearby-name">{cand.name}</span>
                      {cand.source === 'saved' && (
                        <span className="tag accent" style={{ padding: '1px 6px', fontSize: 10 }}>
                          <Bookmark size={9} />
                          {t('savedMatch')}
                        </span>
                      )}
                      {cand.source === 'current' && (
                        <span className="tag" style={{ padding: '1px 6px', fontSize: 10 }}>
                          {t('currentLocation')}
                        </span>
                      )}
                    </div>
                    {cand.address && <div className="nearby-addr">{cand.address}</div>}
                  </div>
                  {cand.dist > 0 && (
                    <span className="num" style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 700, flexShrink: 0 }}>
                      {formatDistance(cand.dist)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {showPills && quickPills.length > 0 && (
        <div className="pill-grid">
          {quickPills.slice(0, 12).map((pill) => (
            <button
              key={pill.key}
              type="button"
              className={`choice-pill ${value === pill.name ? 'active' : ''}`}
              onClick={() => handlePickPill(pill)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                paddingLeft: isStation ? 6 : 12,
              }}
            >
              {isStation ? (
                <StationLogo name={pill.name} size={20} />
              ) : pill.isSaved ? (
                <MapPin size={11} />
              ) : null}
              <span>{pill.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

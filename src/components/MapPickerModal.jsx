import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Search, LocateFixed, MapPin, Loader2, Car } from 'lucide-react';
import {
  detectCurrentPosition,
  findNearbyFuelStations,
  formatDistance,
  formatStationDisplayName,
  hasCoords,
  reverseGeocode,
  searchPlacesOnline,
} from '../utils/maps';
import { detectStationBrand } from '../data/fuelStations';
import StationLogo from './StationLogo';

const DEFAULT_CENTER = { lat: 1.4927, lng: 103.7414 }; // Johor Bahru default fallback
const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

let leafletPromise = null;
function loadLeaflet() {
  if (typeof window !== 'undefined' && window.L) return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = LEAFLET_CSS;
      document.head.appendChild(link);
    }
    const existing = document.querySelector(`script[src="${LEAFLET_JS}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.L));
      existing.addEventListener('error', () => reject(new Error('MAP_LOAD_FAILED')));
      return;
    }
    const script = document.createElement('script');
    script.src = LEAFLET_JS;
    script.async = true;
    script.onload = () => resolve(window.L);
    script.onerror = () => {
      leafletPromise = null;
      reject(new Error('MAP_LOAD_FAILED'));
    };
    document.head.appendChild(script);
  });
  return leafletPromise;
}

export default function MapPickerModal({
  kind = 'station', // 'station' | 'location'
  initialCoords = null,
  lang = 'zh',
  t,
  onSelect, // ({ name, address, lat, lng })
  onClose,
}) {
  const isStation = kind === 'station';
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const scanTimerRef = useRef(null);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [locating, setLocating] = useState(false);
  const [centerCoords, setCenterCoords] = useState(
    hasCoords(initialCoords)
      ? { lat: Number(initialCoords.lat), lng: Number(initialCoords.lng) }
      : DEFAULT_CENTER
  );
  const [currentAddr, setCurrentAddr] = useState({ name: '', road: '', address: '' });
  const [nearbyStations, setNearbyStations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState(null);

  const scanAtCenter = useCallback(
    async (lat, lng) => {
      setScanning(true);
      try {
        const [addr, rawStations] = await Promise.all([
          reverseGeocode(lat, lng, lang),
          isStation ? findNearbyFuelStations(lat, lng, 1800) : Promise.resolve([]),
        ]);
        setCurrentAddr(addr);

        const enriched = rawStations.map((st) => {
          const road = st.road || (st.dist <= 650 ? addr.road : '');
          const address = st.address || (st.dist <= 650 ? addr.address : '');
          return {
            ...st,
            road,
            name: formatStationDisplayName(st.rawName || st.name, st.brand, road),
            address,
          };
        });
        setNearbyStations(enriched);

        // Plot clickable station pins on the interactive map
        const L = window.L;
        const layer = markersLayerRef.current;
        if (L && layer) {
          layer.clearLayers();
          enriched.forEach((st) => {
            const brand = detectStationBrand(st.name);
            const dotColor = brand?.color || '#D97706';
            const marker = L.circleMarker([st.lat, st.lng], {
              radius: 9,
              fillColor: dotColor,
              color: '#ffffff',
              weight: 2.5,
              opacity: 1,
              fillOpacity: 0.95,
            });
            marker.bindTooltip(st.name, { direction: 'top', offset: [0, -8] });
            marker.on('click', () => {
              onSelect({
                name: st.name,
                address: st.address || '',
                lat: st.lat,
                lng: st.lng,
              });
            });
            marker.addTo(layer);
          });
        }
      } finally {
        setScanning(false);
      }
    },
    [isStation, lang, onSelect]
  );

  // Initialize draggable Leaflet map
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let startCenter = hasCoords(initialCoords)
        ? { lat: Number(initialCoords.lat), lng: Number(initialCoords.lng) }
        : DEFAULT_CENTER;

      // Try centering on device GPS if no initial pin was given
      if (!hasCoords(initialCoords)) {
        try {
          const pos = await detectCurrentPosition(5000);
          if (!cancelled) startCenter = { lat: pos.lat, lng: pos.lng };
        } catch {
          // keep default center
        }
      }

      if (cancelled) return;
      setCenterCoords(startCenter);

      try {
        const L = await loadLeaflet();
        if (cancelled || !mapElRef.current) return;

        const map = L.map(mapElRef.current, {
          center: [startCenter.lat, startCenter.lng],
          zoom: 16,
          zoomControl: false,
          attributionControl: false,
        });

        // Clean light street map tiles (Voyager matches Google Maps visual clarity)
        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
          maxZoom: 19,
          subdomains: 'abcd',
        }).addTo(map);

        const layer = L.layerGroup().addTo(map);
        mapRef.current = map;
        markersLayerRef.current = layer;
        setMapReady(true);

        map.on('movestart', () => {
          setDragging(true);
        });
        map.on('moveend', () => {
          setDragging(false);
          const c = map.getCenter();
          const lat = Number(c.lat.toFixed(6));
          const lng = Number(c.lng.toFixed(6));
          setCenterCoords({ lat, lng });
          clearTimeout(scanTimerRef.current);
          scanTimerRef.current = setTimeout(() => {
            scanAtCenter(lat, lng);
          }, 550);
        });

        // Initial scan at center
        scanAtCenter(startCenter.lat, startCenter.lng);
      } catch {
        if (!cancelled) {
          setMapError(t('mapUnavailableOffline'));
          scanAtCenter(startCenter.lat, startCenter.lng);
        }
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(scanTimerRef.current);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRecenterGps = async () => {
    setLocating(true);
    try {
      const pos = await detectCurrentPosition(8000);
      setCenterCoords({ lat: pos.lat, lng: pos.lng });
      if (mapRef.current) {
        mapRef.current.setView([pos.lat, pos.lng], 17, { animate: true });
      } else {
        scanAtCenter(pos.lat, pos.lng);
      }
    } catch (err) {
      setMapError(
        err.message === 'PERMISSION_DENIED' ? t('geoPermissionDenied') : t('geoUnavailable')
      );
    } finally {
      setLocating(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    setSearching(true);
    try {
      const results = await searchPlacesOnline(q, centerCoords, lang);
      setSearchResults(results);
      if (results.length > 0 && mapRef.current) {
        mapRef.current.setView([results[0].lat, results[0].lng], 16, { animate: true });
      }
    } finally {
      setSearching(false);
    }
  };

  const handleJumpSearchResult = (res) => {
    setSearchResults(null);
    setCenterCoords({ lat: res.lat, lng: res.lng });
    if (mapRef.current) {
      mapRef.current.setView([res.lat, res.lng], 17, { animate: true });
    } else {
      onSelect({ name: res.name, address: res.address, lat: res.lat, lng: res.lng });
    }
  };

  const pickCenter = () => {
    onSelect({
      name: currentAddr.name || `${centerCoords.lat.toFixed(5)}, ${centerCoords.lng.toFixed(5)}`,
      address: currentAddr.address || '',
      lat: centerCoords.lat,
      lng: centerCoords.lng,
    });
  };

  return (
    <div className="modal-backdrop" style={{ zIndex: 105 }} onClick={onClose}>
      <div className="modal-sheet map-picker-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{t('pickLocationTitle')}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>

        {/* Interactive Draggable Map Area */}
        <div className="map-stage">
          <form className="map-search-float" onSubmit={handleSearch}>
            <Search size={16} color="var(--text-muted)" />
            <input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!e.target.value.trim()) setSearchResults(null);
              }}
              placeholder={t('mapSearchPh')}
            />
            {searching ? (
              <Loader2 size={16} className="spin" color="var(--accent)" />
            ) : searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults(null);
                }}
              >
                <X size={15} color="var(--text-muted)" />
              </button>
            ) : null}
          </form>

          {searchResults && searchResults.length > 0 && (
            <div className="map-search-dropdown">
              {searchResults.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  className="nearby-item"
                  onClick={() => handleJumpSearchResult(res)}
                >
                  <MapPin size={15} color="var(--accent)" style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                    <div className="nearby-name">{res.name}</div>
                    <div className="nearby-addr">{res.address}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          <div ref={mapElRef} className="map-canvas" />

          {!mapReady && (
            <div className="map-fallback-overlay">
              {mapError ? (
                <>
                  <MapPin size={26} color="var(--text-muted)" />
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{mapError}</div>
                  <div className="num" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {centerCoords.lat.toFixed(5)}, {centerCoords.lng.toFixed(5)}
                  </div>
                </>
              ) : (
                <>
                  <Loader2 size={24} className="spin" color="var(--accent)" />
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{t('mapLoading')}</div>
                </>
              )}
            </div>
          )}

          {/* Fixed Center Pin (moves smoothly as map is dragged) */}
          {mapReady && (
            <div className={`map-center-pin ${dragging ? 'dragging' : ''}`} aria-hidden="true">
              <div className="map-pin-bubble">
                <Car size={16} />
              </div>
              <div className="map-pin-stem" />
              <div className="map-pin-shadow" />
            </div>
          )}

          {/* Floating GPS Recenter Button */}
          <button
            type="button"
            className="map-gps-float"
            onClick={handleRecenterGps}
            disabled={locating}
            title={t('locateMe')}
            aria-label={t('locateMe')}
          >
            {locating ? <Loader2 size={20} className="spin" /> : <LocateFixed size={20} />}
          </button>

          {/* Subtle Coordinates Badge */}
          <div className="map-coords-chip num">
            {scanning && <Loader2 size={11} className="spin" />}
            <span>
              {centerCoords.lat.toFixed(5)}, {centerCoords.lng.toFixed(5)}
            </span>
          </div>
        </div>

        {/* Bottom Results Panel (Pick This Location + Nearby Stations) */}
        <div className="map-results-panel">
          <button
            type="button"
            id="map-pick-center-btn"
            className="nearby-item"
            onClick={pickCenter}
            style={{ background: 'var(--surface)' }}
          >
            <span
              className="station-logo-box"
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
            >
              <MapPin size={19} />
            </span>
            <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
              <div className="nearby-name" style={{ color: 'var(--accent)' }}>
                {t('pickThisLocation')}
              </div>
              <div className="nearby-addr">
                {scanning && !currentAddr.address
                  ? t('mapScanning')
                  : currentAddr.address || `${centerCoords.lat.toFixed(5)}, ${centerCoords.lng.toFixed(5)}`}
              </div>
            </div>
          </button>

          {nearbyStations.map((st) => (
            <button
              key={st.id}
              type="button"
              className="nearby-item"
              onClick={() =>
                onSelect({
                  name: st.name,
                  address: st.address || '',
                  lat: st.lat,
                  lng: st.lng,
                })
              }
            >
              <StationLogo name={st.name} size={36} />
              <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                <div className="nearby-name">{st.name}</div>
                <div className="nearby-addr">{st.address || `${st.lat.toFixed(5)}, ${st.lng.toFixed(5)}`}</div>
              </div>
              {st.dist > 0 && (
                <span className="num" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent)', flexShrink: 0 }}>
                  {formatDistance(st.dist)}
                </span>
              )}
            </button>
          ))}

          {isStation && !scanning && nearbyStations.length === 0 && (
            <div style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
              {t('dragToScanStations')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

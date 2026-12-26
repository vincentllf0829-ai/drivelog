import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Search, LocateFixed, MapPin, Loader2, Car, Layers, RefreshCw } from 'lucide-react';
import {
  detectCurrentPosition,
  distanceMeters,
  formatDistance,
  formatStationDisplayName,
  hasCoords,
  reverseGeocode,
  scanNearbyFuelStationsWithMeta,
  searchPlacesOnline,
} from '../utils/maps';
import StationLogo from './StationLogo';
import { getStationLogoSvgHtml } from '../utils/stationLogoHtml';
import MapsLink from './MapsLink';

const DEFAULT_CENTER = { lat: 1.4927, lng: 103.7414 }; // Johor Bahru default fallback

const LEAFLET_CDNS = [
  {
    js: 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js',
    css: 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css',
  },
  {
    js: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
    css: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  },
  {
    js: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js',
    css: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css',
  },
];

// Free HTTPS tile servers with no API key required; default directly to OSM
const TILE_PROVIDERS = [
  {
    id: 'osm',
    label: 'OSM',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    options: { maxZoom: 19 },
  },
  {
    id: 'carto',
    label: 'Carto',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
    options: { maxZoom: 19, subdomains: 'abcd' },
  },
  {
    id: 'esri',
    label: 'Esri',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    options: { maxZoom: 19 },
  },
];

function loadCssWithTimeout(href, timeoutMs = 4000) {
  return new Promise((resolve) => {
    const existing = document.querySelector(`link[href="${href}"]`);
    if (existing) {
      resolve(true);
      return;
    }
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    const timer = setTimeout(() => resolve(false), timeoutMs);
    link.onload = () => {
      clearTimeout(timer);
      resolve(true);
    };
    link.onerror = () => {
      clearTimeout(timer);
      link.remove();
      resolve(false);
    };
    document.head.appendChild(link);
  });
}

function loadScriptWithTimeout(src, timeoutMs = 5500) {
  return new Promise((resolve, reject) => {
    if (typeof window !== 'undefined' && window.L) {
      resolve(window.L);
      return;
    }
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      const timer = setTimeout(() => reject(new Error('SCRIPT_TIMEOUT')), timeoutMs);
      existing.addEventListener(
        'load',
        () => {
          clearTimeout(timer);
          if (window.L) resolve(window.L);
          else reject(new Error('LEAFLET_MISSING'));
        },
        { once: true }
      );
      existing.addEventListener(
        'error',
        () => {
          clearTimeout(timer);
          reject(new Error('SCRIPT_ERROR'));
        },
        { once: true }
      );
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    const timer = setTimeout(() => {
      script.remove();
      reject(new Error('SCRIPT_TIMEOUT'));
    }, timeoutMs);
    script.onload = () => {
      clearTimeout(timer);
      if (window.L) resolve(window.L);
      else reject(new Error('LEAFLET_MISSING'));
    };
    script.onerror = () => {
      clearTimeout(timer);
      script.remove();
      reject(new Error('SCRIPT_ERROR'));
    };
    document.head.appendChild(script);
  });
}

let leafletPromise = null;
function loadLeaflet() {
  if (typeof window !== 'undefined' && window.L) return Promise.resolve(window.L);
  if (leafletPromise) return leafletPromise;
  leafletPromise = (async () => {
    for (const cdn of LEAFLET_CDNS) {
      try {
        const [, L] = await Promise.all([
          loadCssWithTimeout(cdn.css, 4000),
          loadScriptWithTimeout(cdn.js, 5500),
        ]);
        if (L) return L;
      } catch {
        // try next CDN mirror
      }
    }
    leafletPromise = null;
    throw new Error('MAP_LOAD_FAILED');
  })();
  return leafletPromise;
}

export default function MapPickerModal({
  kind = 'station', // 'station' | 'location'
  initialCoords = null,
  savedStations = [],
  lang = 'zh',
  t,
  onSelect, // ({ name, address, lat, lng })
  onClose,
}) {
  const isStation = kind === 'station';
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const scanTimerRef = useRef(null);
  const tileWatchTimerRef = useRef(null);
  const userMovedRef = useRef(false);
  const noticeTimerRef = useRef(null);
  const scanReqIdRef = useRef(0);

  const [reloadTick, setReloadTick] = useState(0);
  const [providerIdx, setProviderIdx] = useState(0);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');
  const [notice, setNotice] = useState('');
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
  const [scanMeta, setScanMeta] = useState({ scanned: false, anyOk: true, source: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState(null);

  const showNotice = useCallback((msg, duration = 2600) => {
    clearTimeout(noticeTimerRef.current);
    setNotice(msg);
    if (duration > 0) {
      noticeTimerRef.current = setTimeout(() => setNotice(''), duration);
    }
  }, []);

  const tr = useCallback(
    (zh, en, ms) => (lang === 'en' ? en : lang === 'ms' ? ms : zh),
    [lang]
  );

  const attachTileLayerRef = useRef(null);

  const attachTileLayer = useCallback(
    (idx, allowAutoFallback = true) => {
      const L = window.L;
      const map = mapRef.current;
      if (!L || !map) return;

      clearTimeout(tileWatchTimerRef.current);
      if (tileLayerRef.current) {
        map.removeLayer(tileLayerRef.current);
        tileLayerRef.current = null;
      }

      const provider = TILE_PROVIDERS[idx % TILE_PROVIDERS.length];
      let loadedCount = 0;
      let errorCount = 0;
      let fellBack = false;

      const triggerFallback = () => {
        if (fellBack || !allowAutoFallback) return;
        const nextIdx = idx + 1;
        if (nextIdx >= TILE_PROVIDERS.length) {
          showNotice(
            tr(
              '地图底图加载较慢，可点右侧切换图源',
              'Map tiles blocked or slow — try switching layer',
              'Peta lambat dimuatkan — cuba tukar lapisan'
            ),
            4000
          );
          return;
        }
        fellBack = true;
        showNotice(
          tr(
            `正在切换备用地图 (${TILE_PROVIDERS[nextIdx].label})...`,
            `Switching map to ${TILE_PROVIDERS[nextIdx].label}...`,
            `Menukar peta ke ${TILE_PROVIDERS[nextIdx].label}...`
          ),
          2200
        );
        setProviderIdx(nextIdx);
        attachTileLayerRef.current?.(nextIdx, true);
      };

      const layer = L.tileLayer(provider.url, provider.options);
      layer.on('tileload', () => {
        loadedCount += 1;
        clearTimeout(tileWatchTimerRef.current);
      });
      layer.on('tileerror', () => {
        errorCount += 1;
        if (loadedCount === 0 && errorCount >= 2) {
          triggerFallback();
        }
      });
      layer.addTo(map);
      tileLayerRef.current = layer;

      // If no tile loads within 4.5s, automatically try the next free tile provider
      if (allowAutoFallback && idx < TILE_PROVIDERS.length - 1) {
        tileWatchTimerRef.current = setTimeout(() => {
          if (loadedCount === 0 && mapRef.current === map) {
            triggerFallback();
          }
        }, 4500);
      }
    },
    [showNotice, tr]
  );

  useEffect(() => {
    attachTileLayerRef.current = attachTileLayer;
  }, [attachTileLayer]);

  const scanAtCenter = useCallback(
    async (lat, lng) => {
      const reqId = ++scanReqIdRef.current;
      setScanning(true);
      try {
        const [addr, scanRes] = await Promise.all([
          reverseGeocode(lat, lng, lang),
          isStation
            ? scanNearbyFuelStationsWithMeta(lat, lng, 5000, lang)
            : Promise.resolve({ stations: [], source: '', anyOk: true }),
        ]);
        if (reqId !== scanReqIdRef.current) return;

        setCurrentAddr(addr);

        const localSaved = isStation
          ? savedStations
              .filter((p) => hasCoords(p))
              .map((p) => ({
                id: `saved_${p.id}`,
                rawName: p.name,
                name: p.name,
                address: p.address || '',
                lat: Number(p.lat),
                lng: Number(p.lng),
                dist: distanceMeters(lat, lng, Number(p.lat), Number(p.lng)),
                isSaved: true,
              }))
              .filter((p) => p.dist <= 5000)
          : [];

        const onlineStations = (scanRes.stations || []).map((st) => {
          const road = st.road || (st.dist <= 650 ? addr.road : '');
          const address = st.address || (st.dist <= 650 ? addr.address : '');
          return {
            ...st,
            road,
            name: formatStationDisplayName(st.rawName || st.name, st.brand, road),
            address,
          };
        });

        const seen = new Set();
        const enriched = [...localSaved, ...onlineStations]
          .filter((st) => {
            const key = `${st.name.toLowerCase().trim()}_${Math.round(st.lat * 1000)}_${Math.round(st.lng * 1000)}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          })
          .sort((a, b) => a.dist - b.dist)
          .slice(0, 25);

        setNearbyStations(enriched);
        setScanMeta({
          scanned: true,
          anyOk: scanRes.anyOk || localSaved.length > 0,
          source: scanRes.source || '',
        });

        // Plot clickable station pins on the interactive map
        const L = window.L;
        const layer = markersLayerRef.current;
        if (L && layer) {
          layer.clearLayers();
          enriched.forEach((st) => {
            const size = st.isSaved ? 30 : 28;
            const icon = L.divIcon({
              className: 'map-station-logo-pin',
              html: getStationLogoSvgHtml(st.name, size),
              iconSize: [size, size],
              iconAnchor: [size / 2, size / 2],
            });
            const marker = L.marker([st.lat, st.lng], { icon });
            marker.bindTooltip(st.name, { direction: 'top', offset: [0, -Math.round(size / 2) - 2] });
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
        if (reqId === scanReqIdRef.current) setScanning(false);
      }
    },
    [isStation, lang, onSelect, savedStations]
  );

  // Initialize draggable Leaflet map immediately while GPS resolves in parallel
  useEffect(() => {
    let cancelled = false;
    let resizeObs = null;
    const timers = [];
    userMovedRef.current = false;
    const startCenter = hasCoords(initialCoords)
      ? { lat: Number(initialCoords.lat), lng: Number(initialCoords.lng) }
      : DEFAULT_CENTER;

    queueMicrotask(() => {
      if (cancelled) return;
      setMapError('');
      setMapReady(false);
      setCenterCoords(startCenter);
    });

    // Kick off GPS in parallel so it never delays map rendering
    if (!hasCoords(initialCoords)) {
      queueMicrotask(() => {
        if (cancelled) return;
        setLocating(true);
        showNotice(tr('正在自动定位所在地...', 'Locating your position...', 'Mengesan lokasi semasa...'), 4000);
      });
      detectCurrentPosition(10000)
        .then((pos) => {
          if (cancelled || userMovedRef.current) return;
          const next = { lat: pos.lat, lng: pos.lng };
          setCenterCoords(next);
          showNotice(tr('已定位到当前所在地', 'Centered on your location', 'Dipusatkan ke lokasi anda'), 1800);
          if (mapRef.current) {
            mapRef.current.setView([next.lat, next.lng], 17, { animate: true });
            mapRef.current.invalidateSize();
          } else {
            scanAtCenter(next.lat, next.lng);
          }
        })
        .catch((err) => {
          if (cancelled) return;
          if (err?.message === 'PERMISSION_DENIED') {
            showNotice(t('geoPermissionDenied'), 3500);
          } else {
            showNotice(
              tr(
                '暂时无法自动定位，可点右下角定位图标重试',
                'Could not auto-locate — tap GPS button to retry',
                'Gagal kesan automatik — tekan butang GPS untuk cuba lagi'
              ),
              3200
            );
          }
        })
        .finally(() => {
          if (!cancelled) setLocating(false);
        });
    }

    (async () => {
      try {
        const L = await loadLeaflet();
        if (cancelled || !mapElRef.current) return;

        const map = L.map(mapElRef.current, {
          center: [startCenter.lat, startCenter.lng],
          zoom: 16,
          zoomControl: false,
          attributionControl: false,
        });

        const layer = L.layerGroup().addTo(map);
        mapRef.current = map;
        markersLayerRef.current = layer;

        attachTileLayer(0, true);
        setMapReady(true);

        // Force Leaflet to recompute container size after sheet slide-up animation
        timers.push(setTimeout(() => mapRef.current?.invalidateSize(), 60));
        timers.push(setTimeout(() => mapRef.current?.invalidateSize(), 260));
        timers.push(setTimeout(() => mapRef.current?.invalidateSize(), 600));

        if (typeof ResizeObserver !== 'undefined' && mapElRef.current) {
          resizeObs = new ResizeObserver(() => {
            mapRef.current?.invalidateSize();
          });
          resizeObs.observe(mapElRef.current);
        }

        map.on('movestart', () => {
          setDragging(true);
        });
        map.on('dragstart', () => {
          userMovedRef.current = true;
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
      timers.forEach(clearTimeout);
      clearTimeout(scanTimerRef.current);
      clearTimeout(tileWatchTimerRef.current);
      clearTimeout(noticeTimerRef.current);
      if (resizeObs) resizeObs.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      tileLayerRef.current = null;
      markersLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadTick]);

  const handleCycleLayer = () => {
    const nextIdx = (providerIdx + 1) % TILE_PROVIDERS.length;
    setProviderIdx(nextIdx);
    attachTileLayer(nextIdx, false);
    showNotice(
      tr(
        `已切换图源：${TILE_PROVIDERS[nextIdx].label}`,
        `Map layer: ${TILE_PROVIDERS[nextIdx].label}`,
        `Lapisan peta: ${TILE_PROVIDERS[nextIdx].label}`
      ),
      1800
    );
  };

  const handleRecenterGps = async () => {
    setLocating(true);
    try {
      const pos = await detectCurrentPosition(8000);
      userMovedRef.current = true;
      setCenterCoords({ lat: pos.lat, lng: pos.lng });
      if (mapRef.current) {
        mapRef.current.setView([pos.lat, pos.lng], 17, { animate: true });
      } else {
        scanAtCenter(pos.lat, pos.lng);
      }
    } catch (err) {
      showNotice(
        err.message === 'PERMISSION_DENIED' ? t('geoPermissionDenied') : t('geoUnavailable'),
        3000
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
        userMovedRef.current = true;
        mapRef.current.setView([results[0].lat, results[0].lng], 16, { animate: true });
      }
    } finally {
      setSearching(false);
    }
  };

  const handleJumpSearchResult = (res) => {
    userMovedRef.current = true;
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

  const currentProvider = TILE_PROVIDERS[providerIdx % TILE_PROVIDERS.length];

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

          {notice && <div className="map-notice-chip">{notice}</div>}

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
                  <button
                    type="button"
                    id="map-retry-btn"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      leafletPromise = null;
                      setProviderIdx(0);
                      setReloadTick((n) => n + 1);
                    }}
                  >
                    <RefreshCw size={14} />
                    <span>{tr('重试加载地图', 'Retry', 'Cuba lagi')}</span>
                  </button>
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

          {/* Floating Tile Layer Switcher */}
          {mapReady && (
            <button
              type="button"
              id="map-layer-switch-btn"
              className="map-layer-float"
              onClick={handleCycleLayer}
              title={tr('切换图源', 'Switch map tiles', 'Tukar lapisan peta')}
            >
              <Layers size={13} />
              <span>{currentProvider.label}</span>
            </button>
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

          {isStation && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '7px 14px',
                background: 'var(--bg)',
                borderBottom: '1px solid var(--border)',
                fontSize: 11.5,
                color: 'var(--text-muted)',
              }}
            >
              <span>
                {scanning
                  ? t('mapScanning')
                  : nearbyStations.length > 0
                  ? tr(
                      `已扫描到 ${nearbyStations.length} 个油站${scanMeta.source ? ` · ${scanMeta.source}` : ''}`,
                      `${nearbyStations.length} stations found${scanMeta.source ? ` · ${scanMeta.source}` : ''}`,
                      `${nearbyStations.length} stesen ditemui${scanMeta.source ? ` · ${scanMeta.source}` : ''}`
                    )
                  : scanMeta.scanned && !scanMeta.anyOk
                  ? tr(
                      '油站扫描服务暂时无响应，可点右侧重试',
                      'Scan service unavailable or timed out',
                      'Perkhidmatan imbasan tidak bertindak balas'
                    )
                  : t('dragToScanStations')}
              </span>
              <button
                type="button"
                id="map-rescan-btn"
                onClick={() => scanAtCenter(centerCoords.lat, centerCoords.lng)}
                disabled={scanning}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: 'var(--accent)',
                  background: 'transparent',
                  border: 'none',
                  padding: '2px 4px',
                  flexShrink: 0,
                  cursor: 'pointer',
                }}
              >
                <RefreshCw size={12} className={scanning ? 'spin' : ''} />
                <span>{tr('重新扫描', 'Rescan', 'Imbas semula')}</span>
              </button>
            </div>
          )}

          {nearbyStations.map((st) => (
            <div
              key={st.id}
              role="button"
              tabIndex={0}
              className="map-station-row"
              onClick={() =>
                onSelect({
                  name: st.name,
                  address: st.address || '',
                  lat: st.lat,
                  lng: st.lng,
                })
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect({
                    name: st.name,
                    address: st.address || '',
                    lat: st.lat,
                    lng: st.lng,
                  });
                }
              }}
            >
              <StationLogo name={st.name} size={36} />
              <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
                <div className="nearby-name" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {st.name}
                  </span>
                  {st.isSaved && (
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        color: 'var(--accent)',
                        background: 'var(--accent-soft)',
                        padding: '1px 6px',
                        borderRadius: 999,
                        flexShrink: 0,
                      }}
                    >
                      {tr('已保存', 'Saved', 'Disimpan')}
                    </span>
                  )}
                </div>
                <div className="nearby-addr">{st.address || `${st.lat.toFixed(5)}, ${st.lng.toFixed(5)}`}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                {st.dist > 0 && (
                  <span className="num" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent)' }}>
                    {formatDistance(st.dist)}
                  </span>
                )}
                <MapsLink
                  query={st.name}
                  lat={st.lat}
                  lng={st.lng}
                  compact
                  label={tr('导航', 'Nav', 'Pandu')}
                  title={t('openInMaps')}
                />
              </div>
            </div>
          ))}

          {isStation && !scanning && scanMeta.scanned && nearbyStations.length === 0 && (
            <div style={{ padding: '14px 16px', fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.5 }}>
              {scanMeta.anyOk
                ? tr(
                    '5 公里内暂未在 OSM 收录到油站，可拖动地图、点「重新扫描」或手动添加。',
                    'No stations found within 5 km on OSM. Drag the map or enter manually.',
                    'Tiada stesen dalam 5 km pada OSM. Seret peta atau masukkan manual.'
                  )
                : tr(
                    '暂时连不上免费油站扫描接口，可点「重新扫描」或手动输入油站名。',
                    'Could not reach OSM station APIs. Tap Rescan or add manually.',
                    'Tidak dapat capai API imbasan stesen. Tekan Imbas semula atau tambah manual.'
                  )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

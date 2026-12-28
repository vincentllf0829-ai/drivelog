/**
 * Build a Google Maps URL prioritizing exact GPS coordinates (lat/lng),
 * then legacy saved custom URL, then free-text place / vendor / station name.
 */
export function buildGoogleMapsUrl(query = '', options = '') {
  let lat = null;
  let lng = null;
  let customUrl = '';

  if (options && typeof options === 'object') {
    lat = options.lat;
    lng = options.lng;
    customUrl = options.mapsUrl || '';
  } else {
    customUrl = options || '';
  }

  const latNum = Number(lat);
  const lngNum = Number(lng);
  if (
    lat !== null &&
    lat !== undefined &&
    lat !== '' &&
    lng !== null &&
    lng !== undefined &&
    lng !== '' &&
    isFinite(latNum) &&
    isFinite(lngNum) &&
    Math.abs(latNum) <= 90 &&
    Math.abs(lngNum) <= 180
  ) {
    return `https://www.google.com/maps/search/?api=1&query=${latNum},${lngNum}`;
  }

  const url = String(customUrl || '').trim();
  if (url && /^https?:\/\//i.test(url)) {
    return url;
  }

  const q = String(query || '').trim();
  if (!q) return '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/**
 * Haversine distance in meters between two WGS84 coordinates.
 */
export function distanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(meters) {
  const m = Number(meters);
  if (!isFinite(m)) return '';
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

export function hasCoords(obj) {
  return (
    obj &&
    obj.lat !== null &&
    obj.lat !== undefined &&
    obj.lat !== '' &&
    obj.lng !== null &&
    obj.lng !== undefined &&
    obj.lng !== '' &&
    isFinite(Number(obj.lat)) &&
    isFinite(Number(obj.lng))
  );
}

/**
 * Request the device's current GPS position.
 */
export function detectCurrentPosition(timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('UNSUPPORTED'));
      return;
    }

    const onSuccess = (pos) => {
      resolve({
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
        accuracy: Math.round(pos.coords.accuracy || 0),
      });
    };

    const fail = (err) => {
      if (err.code === 1) reject(new Error('PERMISSION_DENIED'));
      else if (err.code === 3) reject(new Error('TIMEOUT'));
      else reject(new Error('UNAVAILABLE'));
    };

    const highTimeout = Math.min(Math.max(Math.round(timeoutMs * 0.6), 4500), 7000);
    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err) => {
        if (err.code === 1) {
          reject(new Error('PERMISSION_DENIED'));
          return;
        }
        // Fallback to faster network/Wi-Fi/cached location if high-accuracy GPS times out indoors
        navigator.geolocation.getCurrentPosition(
          onSuccess,
          fail,
          {
            enableHighAccuracy: false,
            timeout: Math.max(timeoutMs, 8000),
            maximumAge: 120000,
          }
        );
      },
      {
        enableHighAccuracy: true,
        timeout: highTimeout,
        maximumAge: 30000,
      }
    );
  });
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function formatStationDisplayName(name = '', brand = '', roadOrSuburb = '') {
  const base = String(name || brand || '').trim();
  const road = String(roadOrSuburb || '').trim();
  if (!base) return road;
  if (!road) return base;
  const baseLow = base.toLowerCase();
  const roadLow = road.toLowerCase();
  if (baseLow.includes(roadLow) || roadLow.includes(baseLow)) return base;
  return `${base} - ${road}`;
}

let lastNominatimAt = 0;
async function waitNominatimSlot() {
  const elapsed = Date.now() - lastNominatimAt;
  if (elapsed < 1050) {
    await new Promise((r) => setTimeout(r, 1050 - elapsed));
  }
  lastNominatimAt = Date.now();
}

/**
 * Reverse geocode coordinates using OpenStreetMap Nominatim, with Photon fallback (no API key required).
 */
export async function reverseGeocode(lat, lng, lang = 'en') {
  const acceptLang = lang === 'zh' ? 'zh-CN,en' : 'en,ms';
  try {
    await waitNominatimSlot();
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=${encodeURIComponent(acceptLang)}`;
    const data = await fetchWithTimeout(url, {}, 5500);
    const addr = data.address || {};
    const road = addr.road || addr.pedestrian || addr.residential || '';
    const area = addr.suburb || addr.neighbourhood || addr.city_district || addr.town || addr.city || '';
    const primary = data.name || addr.amenity || addr.shop || road || area || '';
    const secondary = [road && road !== primary ? road : '', area, addr.state || '']
      .filter(Boolean)
      .filter((v, idx, arr) => arr.indexOf(v) === idx)
      .join(', ');

    return {
      name: primary || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      road: road || area || '',
      address: secondary || data.display_name || '',
      lat,
      lng,
    };
  } catch {
    // Fallback to Komoot Photon reverse geocoder (CORS-friendly OSM index)
    try {
      const pUrl = `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&limit=1`;
      const pData = await fetchWithTimeout(pUrl, {}, 4500);
      const props = pData?.features?.[0]?.properties || {};
      const road = props.street || props.name || '';
      const area = props.district || props.city || props.county || '';
      const secondary = [road, area, props.state || '']
        .filter(Boolean)
        .filter((v, idx, arr) => arr.indexOf(v) === idx)
        .join(', ');
      return {
        name: props.name || road || area || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        road: road || area || '',
        address: secondary,
        lat,
        lng,
      };
    } catch {
      return {
        name: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        road: '',
        address: '',
        lat,
        lng,
      };
    }
  }
}

function dedupeAndSortStations(items, lat, lng, maxDist, limit = 15) {
  const seen = new Set();
  const out = [];
  for (const st of items) {
    if (!st || !isFinite(st.lat) || !isFinite(st.lng)) continue;
    const dist = distanceMeters(lat, lng, st.lat, st.lng);
    if (dist > maxDist) continue;
    const baseName = (st.rawName || st.name || 'fuel').toLowerCase().trim();
    const key = `${baseName.replace(/\s+/g, '')}_${Math.round(st.lat * 1000)}_${Math.round(st.lng * 1000)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...st, dist });
  }
  return out.sort((a, b) => a.dist - b.dist).slice(0, limit);
}

const OVERPASS_MIRROR_COOLDOWN_MS = 5 * 60 * 1000;
const OVERPASS_TIMEOUT_MS = 5500;
const overpassMirrorFailedAt = new Map();

function shouldCooldownOverpassError(err) {
  if (!err) return true;
  if (err.name === 'AbortError') return true;
  if (err.status === 429 || err.status === 504 || (err.status >= 500 && err.status < 600)) {
    return true;
  }
  return err.status === undefined;
}

async function queryOverpassFuel(lat, lng, radius) {
  const query = `[out:json][timeout:6];(node["amenity"="fuel"](around:${radius},${lat},${lng});way["amenity"="fuel"](around:${radius},${lat},${lng}););out center tags 40;`;
  const body = `data=${encodeURIComponent(query)}`;
  const mirrors = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
  ];
  let anyResponded = false;
  for (const endpoint of mirrors) {
    const failedAt = overpassMirrorFailedAt.get(endpoint);
    if (failedAt && Date.now() - failedAt < OVERPASS_MIRROR_COOLDOWN_MS) {
      continue;
    }
    try {
      const data = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
          body,
        },
        OVERPASS_TIMEOUT_MS
      );
      if (Array.isArray(data?.elements)) {
        overpassMirrorFailedAt.delete(endpoint);
        anyResponded = true;
        const parsed = [];
        for (const el of data.elements) {
          const eLat = el.lat ?? el.center?.lat;
          const eLng = el.lon ?? el.center?.lon;
          if (!isFinite(eLat) || !isFinite(eLng)) continue;
          const tags = el.tags || {};
          const brand = tags.brand || tags.operator || '';
          const rawName = tags.name || brand || 'Fuel Station';
          const road = tags['addr:street'] || tags['addr:suburb'] || tags['addr:neighbourhood'] || '';
          const area = tags['addr:suburb'] || tags['addr:city'] || tags['addr:town'] || '';
          const street = [tags['addr:street'], area]
            .filter(Boolean)
            .filter((v, idx, arr) => arr.indexOf(v) === idx)
            .join(', ');
          parsed.push({
            id: `osm_${el.type}_${el.id}`,
            rawName,
            name: formatStationDisplayName(rawName, brand, road),
            brand,
            road,
            address: street,
            lat: Number(eLat.toFixed(6)),
            lng: Number(eLng.toFixed(6)),
            source: 'overpass',
          });
        }
        if (parsed.length > 0) return { stations: parsed, ok: true, source: 'Overpass' };
      } else {
        overpassMirrorFailedAt.set(endpoint, Date.now());
      }
    } catch (err) {
      if (shouldCooldownOverpassError(err)) {
        overpassMirrorFailedAt.set(endpoint, Date.now());
      }
      // try next mirror
    }
  }
  return { stations: [], ok: anyResponded, source: 'Overpass' };
}

async function queryPhotonFuel(lat, lng, radius) {
  const latDeg = Math.max(radius / 111000, 0.02);
  const lngDeg = Math.max(radius / (111000 * Math.max(Math.cos((lat * Math.PI) / 180), 0.2)), 0.02);
  const bbox = `${(lng - lngDeg).toFixed(5)},${(lat - latDeg).toFixed(5)},${(lng + lngDeg).toFixed(5)},${(lat + latDeg).toFixed(5)}`;
  const url = `https://photon.komoot.io/api/?q=fuel&osm_tag=amenity:fuel&lat=${lat}&lon=${lng}&bbox=${bbox}&limit=30`;
  try {
    const data = await fetchWithTimeout(url, {}, 5500);
    const features = Array.isArray(data?.features) ? data.features : [];
    const parsed = features
      .map((f) => {
        const coords = f?.geometry?.coordinates;
        if (!Array.isArray(coords) || coords.length < 2) return null;
        const pLng = Number(coords[0]);
        const pLat = Number(coords[1]);
        if (!isFinite(pLat) || !isFinite(pLng)) return null;
        const props = f.properties || {};
        const rawName = props.name || 'Fuel Station';
        const road = props.street || props.district || '';
        const area = props.district || props.city || props.county || '';
        const address = [props.street, area]
          .filter(Boolean)
          .filter((v, idx, arr) => arr.indexOf(v) === idx)
          .join(', ');
        return {
          id: `pho_${props.osm_type || 'x'}_${props.osm_id || `${pLat}_${pLng}`}`,
          rawName,
          name: formatStationDisplayName(rawName, '', road),
          brand: '',
          road,
          address,
          lat: Number(pLat.toFixed(6)),
          lng: Number(pLng.toFixed(6)),
          source: 'photon',
        };
      })
      .filter(Boolean);
    return { stations: parsed, ok: true, source: 'Photon' };
  } catch {
    return { stations: [], ok: false, source: 'Photon' };
  }
}

async function queryNominatimFuel(lat, lng, radius, lang = 'en') {
  const latDeg = Math.max(radius / 111000, 0.02);
  const lngDeg = Math.max(radius / (111000 * Math.max(Math.cos((lat * Math.PI) / 180), 0.2)), 0.02);
  const viewbox = `${(lng - lngDeg).toFixed(5)},${(lat + latDeg).toFixed(5)},${(lng + lngDeg).toFixed(5)},${(lat - latDeg).toFixed(5)}`;
  const acceptLang = lang === 'zh' ? 'zh-CN,en' : 'en,ms';
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=%5Bfuel%5D&bounded=1&viewbox=${viewbox}&limit=30&addressdetails=1&extratags=1&accept-language=${encodeURIComponent(acceptLang)}`;
  try {
    await waitNominatimSlot();
    const data = await fetchWithTimeout(url, {}, 6500);
    if (!Array.isArray(data)) return { stations: [], ok: false, source: 'Nominatim' };
    const parsed = data
      .map((item) => {
        const nLat = Number(parseFloat(item.lat).toFixed(6));
        const nLng = Number(parseFloat(item.lon).toFixed(6));
        if (!isFinite(nLat) || !isFinite(nLng)) return null;
        const addr = item.address || {};
        const extra = item.extratags || {};
        const brand = extra.brand || extra.operator || '';
        const rawName = item.name || brand || (item.display_name || '').split(',')[0].trim() || 'Fuel Station';
        const road = addr.road || addr.pedestrian || addr.suburb || '';
        const area = addr.suburb || addr.neighbourhood || addr.city || addr.town || '';
        const street = [addr.road, area]
          .filter(Boolean)
          .filter((v, idx, arr) => arr.indexOf(v) === idx)
          .join(', ');
        return {
          id: `nom_fuel_${item.place_id}`,
          rawName,
          name: formatStationDisplayName(rawName, brand, road),
          brand,
          road,
          address: street || item.display_name || '',
          lat: nLat,
          lng: nLng,
          source: 'nominatim',
        };
      })
      .filter(Boolean);
    return { stations: parsed, ok: true, source: 'Nominatim' };
  } catch {
    return { stations: [], ok: false, source: 'Nominatim' };
  }
}

/**
 * Multi-source OpenStreetMap fuel station scan (Overpass POST mirrors + Photon + Nominatim [fuel]).
 * Returns { stations, source, anyOk }.
 */
export async function scanNearbyFuelStationsWithMeta(lat, lng, radius = 5000, lang = 'en') {
  const maxDist = radius * 1.1;

  // Query Overpass and Photon in parallel (different hosts, no Nominatim collision)
  const [ovRes, phRes] = await Promise.all([
    queryOverpassFuel(lat, lng, radius),
    queryPhotonFuel(lat, lng, radius),
  ]);

  let combined = [...ovRes.stations, ...phRes.stations];
  let sources = [];
  if (ovRes.stations.length > 0) sources.push('Overpass');
  if (phRes.stations.length > 0) sources.push('Photon');
  let anyOk = ovRes.ok || phRes.ok;

  // Fallback to Nominatim [fuel] bounded search if both returned empty
  if (combined.length === 0) {
    const nomRes = await queryNominatimFuel(lat, lng, radius, lang);
    anyOk = anyOk || nomRes.ok;
    if (nomRes.stations.length > 0) {
      combined = nomRes.stations;
      sources.push('Nominatim');
    }
  }

  return {
    stations: dedupeAndSortStations(combined, lat, lng, maxDist, 25),
    source: sources.join(' + ') || 'OSM',
    anyOk,
  };
}

/**
 * Search nearby fuel stations via OpenStreetMap (multi-source fallback).
 * Gracefully returns [] if blocked/slow/offline.
 */
export async function findNearbyFuelStations(lat, lng, radius = 5000, lang = 'en') {
  try {
    const res = await scanNearbyFuelStationsWithMeta(lat, lng, radius, lang);
    return res.stations;
  } catch {
    return [];
  }
}

/**
 * Search places/vendors/workshops via Nominatim text search (with Photon fallback).
 */
export async function searchPlacesOnline(text, nearCoords = null, lang = 'en') {
  const q = String(text || '').trim();
  if (!q) return [];
  const acceptLang = lang === 'zh' ? 'zh-CN,en' : 'en,ms';
  try {
    await waitNominatimSlot();
    let url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&limit=6&addressdetails=1&accept-language=${encodeURIComponent(acceptLang)}`;
    if (nearCoords && hasCoords(nearCoords)) {
      const d = 0.25;
      const viewbox = `${nearCoords.lng - d},${nearCoords.lat + d},${nearCoords.lng + d},${nearCoords.lat - d}`;
      url += `&viewbox=${viewbox}`;
    }
    const data = await fetchWithTimeout(url, {}, 6000);
    if (!Array.isArray(data)) return [];
    return data.map((item) => {
      const lat = Number(parseFloat(item.lat).toFixed(6));
      const lng = Number(parseFloat(item.lon).toFixed(6));
      const dist = nearCoords && hasCoords(nearCoords)
        ? distanceMeters(nearCoords.lat, nearCoords.lng, lat, lng)
        : null;
      return {
        id: `nom_${item.place_id}`,
        name: item.name || (item.display_name || '').split(',')[0].trim(),
        address: item.display_name || '',
        lat,
        lng,
        dist,
        source: 'osm',
      };
    });
  } catch {
    // Fallback to Photon text search
    try {
      let url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6`;
      if (nearCoords && hasCoords(nearCoords)) {
        url += `&lat=${nearCoords.lat}&lon=${nearCoords.lng}`;
      }
      const data = await fetchWithTimeout(url, {}, 5000);
      const features = Array.isArray(data?.features) ? data.features : [];
      return features.map((f) => {
        const coords = f.geometry?.coordinates || [0, 0];
        const lng = Number(parseFloat(coords[0]).toFixed(6));
        const lat = Number(parseFloat(coords[1]).toFixed(6));
        const props = f.properties || {};
        const dist = nearCoords && hasCoords(nearCoords)
          ? distanceMeters(nearCoords.lat, nearCoords.lng, lat, lng)
          : null;
        return {
          id: `pho_${props.osm_id || `${lat}_${lng}`}`,
          name: props.name || props.street || q,
          address: [props.street, props.district, props.city, props.state].filter(Boolean).join(', '),
          lat,
          lng,
          dist,
          source: 'osm',
        };
      });
    } catch {
      return [];
    }
  }
}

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
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy || 0),
        });
      },
      (err) => {
        if (err.code === 1) reject(new Error('PERMISSION_DENIED'));
        else if (err.code === 3) reject(new Error('TIMEOUT'));
        else reject(new Error('UNAVAILABLE'));
      },
      {
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 15000,
      }
    );
  });
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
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

/**
 * Reverse geocode coordinates using OpenStreetMap Nominatim (no API key required).
 */
export async function reverseGeocode(lat, lng, lang = 'en') {
  try {
    const acceptLang = lang === 'zh' ? 'zh-CN,en;q=0.8' : 'en,ms;q=0.8';
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
    const data = await fetchWithTimeout(url, {
      headers: { 'Accept-Language': acceptLang },
    });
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
    return {
      name: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      road: '',
      address: '',
      lat,
      lng,
    };
  }
}

/**
 * Search nearby fuel stations via OpenStreetMap Overpass API.
 * Gracefully returns [] if blocked/slow/offline.
 */
export async function findNearbyFuelStations(lat, lng, radius = 2500) {
  try {
    const query = `[out:json][timeout:6];(node["amenity"="fuel"](around:${radius},${lat},${lng});way["amenity"="fuel"](around:${radius},${lat},${lng}););out center 15;`;
    const encoded = encodeURIComponent(query);
    const mirrors = [
      `https://overpass-api.de/api/interpreter?data=${encoded}`,
      `https://overpass.kumi.systems/api/interpreter?data=${encoded}`,
    ];
    let data = null;
    for (const url of mirrors) {
      try {
        data = await fetchWithTimeout(url, {}, 5500);
        if (Array.isArray(data?.elements)) break;
      } catch {
        // try next mirror
      }
    }
    const elements = Array.isArray(data?.elements) ? data.elements : [];
    const seen = new Set();
    const results = [];

    for (const el of elements) {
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
      const dist = distanceMeters(lat, lng, eLat, eLng);
      const dedupeKey = `${rawName.toLowerCase()}_${Math.round(eLat * 1000)}_${Math.round(eLng * 1000)}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      results.push({
        id: `osm_${el.type}_${el.id}`,
        rawName,
        name: formatStationDisplayName(rawName, brand, road),
        brand,
        road,
        address: street,
        lat: Number(eLat.toFixed(6)),
        lng: Number(eLng.toFixed(6)),
        dist,
        source: 'osm',
      });
    }

    return results.sort((a, b) => a.dist - b.dist).slice(0, 8);
  } catch {
    return [];
  }
}

/**
 * Search nearby places/vendors/workshops via Nominatim text search.
 */
export async function searchPlacesOnline(text, nearCoords = null, lang = 'en') {
  const q = String(text || '').trim();
  if (!q) return [];
  try {
    let url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&limit=6&addressdetails=1`;
    if (nearCoords && hasCoords(nearCoords)) {
      const d = 0.25;
      const viewbox = `${nearCoords.lng - d},${nearCoords.lat + d},${nearCoords.lng + d},${nearCoords.lat - d}`;
      url += `&viewbox=${viewbox}`;
    }
    const acceptLang = lang === 'zh' ? 'zh-CN,en;q=0.8' : 'en,ms;q=0.8';
    const data = await fetchWithTimeout(url, { headers: { 'Accept-Language': acceptLang } }, 6000);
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
    return [];
  }
}

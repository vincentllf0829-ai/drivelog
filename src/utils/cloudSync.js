import { loadAllData, putMany, saveSetting } from '../db';

const DEFAULT_CLOUD = {
  enabled: false,
  provider: 'firebase', // 'firebase' | 'supabase'
  endpoint: '',
  apiKey: '',
  syncId: 'default',
  autoSync: false,
  lastSyncedAt: '',
};

export function normalizeCloudConfig(raw) {
  return { ...DEFAULT_CLOUD, ...(raw || {}) };
}

function buildFirebaseUrl(cfg) {
  const base = String(cfg.endpoint || '').trim().replace(/\/+$/, '');
  const id = encodeURIComponent(String(cfg.syncId || 'default').trim() || 'default');
  if (!base) throw new Error('Missing Firebase Database URL');
  const suffix = cfg.apiKey?.trim() ? `?auth=${encodeURIComponent(cfg.apiKey.trim())}` : '';
  return `${base}/drivelog/${id}.json${suffix}`;
}

function buildSupabaseUrl(cfg) {
  const base = String(cfg.endpoint || '').trim().replace(/\/+$/, '');
  const id = encodeURIComponent(String(cfg.syncId || 'default').trim() || 'default');
  if (!base) throw new Error('Missing Supabase Project URL');
  if (!cfg.apiKey?.trim()) throw new Error('Missing Supabase Anon Key');
  return {
    upsert: `${base}/rest/v1/drivelog_sync?on_conflict=id`,
    select: `${base}/rest/v1/drivelog_sync?id=eq.${id}&select=payload,updated_at`,
    headers: {
      apikey: cfg.apiKey.trim(),
      Authorization: `Bearer ${cfg.apiKey.trim()}`,
      'Content-Type': 'application/json',
    },
    id: String(cfg.syncId || 'default').trim() || 'default',
  };
}

/**
 * Push local vehicles, refuels, expenses, incomes, reminders, and places to cloud.
 * Excludes bulky receipt base64 images so sync stays fast and lightweight.
 */
export async function pushToCloud(rawConfig) {
  const cfg = normalizeCloudConfig(rawConfig);
  const data = await loadAllData();
  const now = new Date().toISOString();

  const payload = {
    app: 'MyJalan',
    version: 2,
    updatedAt: now,
    vehicles: data.vehicles,
    refuels: data.refuels,
    expenses: data.expenses,
    incomes: data.incomes,
    reminders: data.reminders,
    places: data.places,
    settings: {
      lang: data.settings.lang,
      currency: data.settings.currency,
      fuelUnit: data.settings.fuelUnit,
      theme: data.settings.theme,
      activeVehicleId: data.settings.activeVehicleId,
      hiddenIncomePlatforms: data.settings.hiddenIncomePlatforms,
      categories: data.settings.categories,
      incomePlatformsResetV2: data.settings.incomePlatformsResetV2,
    },
  };

  if (cfg.provider === 'supabase') {
    const sb = buildSupabaseUrl(cfg);
    const res = await fetch(sb.upsert, {
      method: 'POST',
      headers: { ...sb.headers, Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify([{ id: sb.id, payload, updated_at: now }]),
    });
    if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
  } else {
    const url = buildFirebaseUrl(cfg);
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Firebase HTTP ${res.status}`);
  }

  return { updatedAt: now };
}

/**
 * Pull cloud backup snapshot and merge into local IndexedDB (never wipes receipt photos).
 */
export async function pullFromCloud(rawConfig) {
  const cfg = normalizeCloudConfig(rawConfig);
  let payload = null;

  if (cfg.provider === 'supabase') {
    const sb = buildSupabaseUrl(cfg);
    const res = await fetch(sb.select, { headers: sb.headers });
    if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
    const rows = await res.json();
    payload = rows?.[0]?.payload || null;
  } else {
    const url = buildFirebaseUrl(cfg);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Firebase HTTP ${res.status}`);
    payload = await res.json();
  }

  if (!payload || typeof payload !== 'object') {
    throw new Error('EMPTY_CLOUD');
  }

  await Promise.all([
    Array.isArray(payload.vehicles) ? putMany('vehicles', payload.vehicles) : Promise.resolve(),
    Array.isArray(payload.refuels) ? putMany('refuels', payload.refuels) : Promise.resolve(),
    Array.isArray(payload.expenses) ? putMany('expenses', payload.expenses) : Promise.resolve(),
    Array.isArray(payload.incomes) ? putMany('incomes', payload.incomes) : Promise.resolve(),
    Array.isArray(payload.reminders) ? putMany('reminders', payload.reminders) : Promise.resolve(),
    Array.isArray(payload.places) ? putMany('places', payload.places) : Promise.resolve(),
  ]);

  if (payload.settings) {
    for (const [k, v] of Object.entries(payload.settings)) {
      if (v !== undefined) await saveSetting(k, v);
    }
  }
  await saveSetting('isSampleData', false);
  await saveSetting('initialized', true);

  return {
    updatedAt: payload.updatedAt || new Date().toISOString(),
    placesCount: Array.isArray(payload.places) ? payload.places.length : 0,
    refuelsCount: Array.isArray(payload.refuels) ? payload.refuels.length : 0,
  };
}

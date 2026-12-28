import { parseMyJalanCsv } from './utils/csvImport.js';

const DB_NAME = 'drivelog_db';
const DB_VERSION = 2;

const STORES = [
  'vehicles',
  'refuels',
  'expenses',
  'incomes',
  'reminders',
  'places',
  'receipts',
  'settings',
];

let dbPromise = null;

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      STORES.forEach((name) => {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: 'id' });
        }
      });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export function uid(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function getAll(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function putItem(storeName, item) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve(item);
    tx.onerror = () => reject(tx.error);
  });
}

export async function putMany(storeName, items) {
  if (!items || items.length === 0) return;
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    items.forEach((item) => store.put(item));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteItem(storeName, id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearStore(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAllData() {
  const [vehicles, refuels, expenses, incomes, reminders, places, receipts, settingsArr] =
    await Promise.all([
      getAll('vehicles'),
      getAll('refuels'),
      getAll('expenses'),
      getAll('incomes'),
      getAll('reminders'),
      getAll('places'),
      getAll('receipts'),
      getAll('settings'),
    ]);
  const settingsMap = {};
  settingsArr.forEach((s) => {
    settingsMap[s.id] = s.value;
  });
  const sortedVehicles = [...vehicles].sort((a, b) => {
    const oa = typeof a.sortOrder === 'number' ? a.sortOrder : Number.MAX_SAFE_INTEGER;
    const ob = typeof b.sortOrder === 'number' ? b.sortOrder : Number.MAX_SAFE_INTEGER;
    if (oa !== ob) return oa - ob;
    return 0;
  });
  return {
    vehicles: sortedVehicles,
    refuels,
    expenses,
    incomes,
    reminders,
    places,
    receipts,
    settings: {
      lang: settingsMap.lang || 'zh',
      currency: settingsMap.currency || 'RM',
      fuelUnit: settingsMap.fuelUnit || 'km_l',
      theme: settingsMap.theme || 'light',
      activeVehicleId: settingsMap.activeVehicleId || null,
      cloudConfig: settingsMap.cloudConfig || null,
      isSampleData: Boolean(settingsMap.isSampleData),
      initialized: Boolean(settingsMap.initialized),
    },
  };
}

export async function saveSetting(key, value) {
  return putItem('settings', { id: key, value });
}

export async function clearAllStores() {
  await Promise.all(
    ['vehicles', 'refuels', 'expenses', 'incomes', 'reminders', 'places', 'receipts'].map((s) =>
      clearStore(s)
    )
  );
  await saveSetting('isSampleData', false);
}

/**
 * Compress receipt image file client-side to keep IndexedDB fast and lightweight.
 */
export async function compressImageFile(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Image load failed'));
    el.src = dataUrl;
  });

  const resize = (maxSide, quality) => {
    const canvas = document.createElement('canvas');
    let { width, height } = img;
    if (width > maxSide || height > maxSide) {
      if (width >= height) {
        height = Math.round((height * maxSide) / width);
        width = maxSide;
      } else {
        width = Math.round((width * maxSide) / height);
        height = maxSide;
      }
    }
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', quality);
  };

  const fullDataUrl = resize(1280, 0.78);
  const thumbUrl = resize(280, 0.68);
  return {
    id: uid('rcp'),
    name: file.name || 'receipt.jpg',
    mimeType: 'image/jpeg',
    dataUrl: fullDataUrl,
    thumbUrl,
    sizeApprox: Math.round((fullDataUrl.length * 3) / 4),
    createdAt: new Date().toISOString(),
  };
}

export async function buildBackupJson(includePhotos = true) {
  const data = await loadAllData();
  const payload = {
    app: 'MyJalan',
    version: 2,
    exportedAt: new Date().toISOString(),
    vehicles: data.vehicles,
    refuels: data.refuels,
    expenses: data.expenses,
    incomes: data.incomes,
    reminders: data.reminders,
    places: data.places,
    receipts: includePhotos ? data.receipts : [],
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
  return JSON.stringify(payload, null, 2);
}

export async function restoreFromBackupJson(jsonText, mode = 'merge') {
  const parsed = JSON.parse(jsonText);
  if (!parsed || (!Array.isArray(parsed.vehicles) && !Array.isArray(parsed.refuels))) {
    throw new Error('Invalid MyJalan backup file');
  }
  if (mode === 'replace') {
    await clearAllStores();
  }
  if (Array.isArray(parsed.vehicles)) await putMany('vehicles', parsed.vehicles);
  if (Array.isArray(parsed.refuels)) await putMany('refuels', parsed.refuels);
  if (Array.isArray(parsed.expenses)) await putMany('expenses', parsed.expenses);
  if (Array.isArray(parsed.incomes)) await putMany('incomes', parsed.incomes);
  if (Array.isArray(parsed.reminders)) await putMany('reminders', parsed.reminders);
  if (Array.isArray(parsed.places)) await putMany('places', parsed.places);
  if (Array.isArray(parsed.receipts) && parsed.receipts.length > 0) {
    await putMany('receipts', parsed.receipts);
  }
  if (parsed.settings) {
    for (const [k, v] of Object.entries(parsed.settings)) {
      if (v !== undefined) await saveSetting(k, v);
    }
  }
  await saveSetting('isSampleData', false);
  await saveSetting('initialized', true);
}

function csvEscape(v) {
  const s = v === null || v === undefined ? '' : String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function exportAllToCsv({ vehicles, refuels, expenses, incomes, reminders, places = [] }) {
  const vMap = Object.fromEntries(vehicles.map((v) => [v.id, v]));
  const lines = [];

  lines.push('##Vehicle');
  lines.push('Name,Plate,Brand,Year,FuelType,InitialOdometer,TankCapacity');
  vehicles.forEach((v) => {
    lines.push(
      [v.name, v.plate, v.brand, v.year, v.fuelType, v.initialOdometer, v.tankCapacity]
        .map(csvEscape)
        .join(',')
    );
  });

  if (places.length > 0) {
    lines.push('');
    lines.push('##Place');
    lines.push('Kind,Name,Address,Lat,Lng,Notes');
    places.forEach((p) => {
      lines.push(
        [p.kind, p.name, p.address || '', p.lat ?? '', p.lng ?? '', p.notes || '']
          .map(csvEscape)
          .join(',')
      );
    });
  }

  lines.push('');
  lines.push('##Refuelling');
  lines.push('Vehicle,Date,Time,Odometer,FuelType,Liters,PricePerLiter,TotalCost,FullTank,MissedPrevious,Station,Lat,Lng,Notes');
  refuels.forEach((r) => {
    lines.push(
      [
        vMap[r.vehicleId]?.name || '',
        r.date,
        r.time || '09:00',
        r.odometer,
        r.fuelType,
        r.liters,
        r.pricePerLiter,
        r.totalCost,
        r.fullTank ? 1 : 0,
        r.missedPrevious ? 1 : 0,
        r.station || '',
        r.lat ?? '',
        r.lng ?? '',
        r.notes || '',
      ]
        .map(csvEscape)
        .join(',')
    );
  });

  lines.push('');
  lines.push('##Expense');
  lines.push('Vehicle,Date,Odometer,Category,Amount,Vendor,Lat,Lng,Payment,Notes');
  expenses
    .filter((e) => e.type !== 'service')
    .forEach((e) => {
      lines.push(
        [
          vMap[e.vehicleId]?.name || '',
          e.date,
          e.odometer || '',
          e.category,
          e.amount,
          e.vendor || '',
          e.lat ?? '',
          e.lng ?? '',
          e.paymentMethod || '',
          e.notes || '',
        ]
          .map(csvEscape)
          .join(',')
      );
    });

  lines.push('');
  lines.push('##Service');
  lines.push('Vehicle,Date,Odometer,Category,Amount,Vendor,Lat,Lng,Payment,Notes');
  expenses
    .filter((e) => e.type === 'service')
    .forEach((e) => {
      const items =
        Array.isArray(e.breakdown) && e.breakdown.length > 0
          ? e.breakdown.filter((b) => b && Number(b.amount) > 0)
          : [];
      if (items.length > 0) {
        items.forEach((item) => {
          lines.push(
            [
              vMap[e.vehicleId]?.name || '',
              e.date,
              e.odometer || '',
              item.label || item.category || 'other_service',
              Number(item.amount).toFixed(2),
              e.vendor || '',
              e.lat ?? '',
              e.lng ?? '',
              e.paymentMethod || '',
              e.notes || '',
            ]
              .map(csvEscape)
              .join(',')
          );
        });
      } else {
        lines.push(
          [
            vMap[e.vehicleId]?.name || '',
            e.date,
            e.odometer || '',
            e.customLabel || e.category,
            e.amount,
            e.vendor || '',
            e.lat ?? '',
            e.lng ?? '',
            e.paymentMethod || '',
            e.notes || '',
          ]
            .map(csvEscape)
            .join(',')
        );
      }
    });

  lines.push('');
  lines.push('##Income');
  lines.push('Vehicle,Date,Platform,GrossAmount,PlatformFee,NetAmount,Trips,Hours,Odometer,Notes');
  incomes.forEach((i) => {
    const platformCol =
      Array.isArray(i.breakdown) && i.breakdown.length > 1
        ? i.breakdown
            .filter((b) => Number(b.amount) > 0)
            .map((b) => `${b.label || b.platform}:${Number(b.amount).toFixed(2)}`)
            .join(' | ')
        : i.platform;
    lines.push(
      [
        vMap[i.vehicleId]?.name || '',
        i.date,
        platformCol,
        i.grossAmount,
        i.platformFee || 0,
        i.netAmount,
        i.trips || '',
        i.hours || '',
        i.odometer || '',
        i.notes || '',
      ]
        .map(csvEscape)
        .join(',')
    );
  });

  lines.push('');
  lines.push('##Reminder');
  lines.push('Vehicle,Title,Type,DueDate,DueOdometer,RepeatKm,RepeatMonths,Vendor,Lat,Lng,Completed,Notes');
  reminders.forEach((rm) => {
    lines.push(
      [
        vMap[rm.vehicleId]?.name || '',
        rm.title,
        rm.type,
        rm.dueDate || '',
        rm.dueOdometer || '',
        rm.repeatKm || '',
        rm.repeatMonths || '',
        rm.vendor || '',
        rm.lat ?? '',
        rm.lng ?? '',
        rm.completed ? 1 : 0,
        rm.notes || '',
      ]
        .map(csvEscape)
        .join(',')
    );
  });

  return '\uFEFF' + lines.join('\n');
}

export async function restoreFromBackupCsv(csvText, mode = 'merge') {
  const existing = await loadAllData();
  const isReplace = mode === 'replace';

  // Parse strictly BEFORE clearing any store so an invalid file never wipes data
  const parsed = parseMyJalanCsv(csvText, {
    existingVehicles: isReplace ? [] : existing.vehicles,
    customCategories: existing.settings?.categories || null,
    idFactory: uid,
  });

  if (isReplace) {
    const keepSettings = {
      lang: existing.settings?.lang,
      currency: existing.settings?.currency,
      fuelUnit: existing.settings?.fuelUnit,
      theme: existing.settings?.theme,
      categories: existing.settings?.categories,
      hiddenIncomePlatforms: existing.settings?.hiddenIncomePlatforms,
      cloudConfig: existing.settings?.cloudConfig,
      incomePlatformsResetV2: existing.settings?.incomePlatformsResetV2,
    };
    await clearAllStores();
    for (const [k, v] of Object.entries(keepSettings)) {
      if (v !== undefined) await saveSetting(k, v);
    }
  }

  let skipped = 0;
  const dedupe = (items, existingItems, keyFn) => {
    if (isReplace || !Array.isArray(existingItems) || existingItems.length === 0) {
      return items;
    }
    const seen = new Set(existingItems.map(keyFn));
    const kept = [];
    for (const item of items) {
      const k = keyFn(item);
      if (seen.has(k)) {
        skipped += 1;
        continue;
      }
      seen.add(k);
      kept.push(item);
    }
    return kept;
  };

  const placesToAdd = dedupe(
    parsed.places,
    existing.places,
    (p) => `${p.kind}||${String(p.name || '').toLowerCase()}||${p.lat ?? ''}||${p.lng ?? ''}`
  );
  const refuelsToAdd = dedupe(
    parsed.refuels,
    existing.refuels,
    (r) => `${r.vehicleId}||${r.date}||${r.time || ''}||${r.odometer}||${r.liters}||${r.totalCost}`
  );
  const expensesToAdd = dedupe(
    parsed.expenses,
    existing.expenses,
    (e) => `${e.vehicleId}||${e.type}||${e.date}||${e.odometer ?? ''}||${e.category}||${e.amount}||${String(e.vendor || '').toLowerCase()}`
  );
  const incomesToAdd = dedupe(
    parsed.incomes,
    existing.incomes,
    (i) => `${i.vehicleId}||${i.date}||${i.platform}||${i.netAmount}||${i.trips ?? ''}||${i.hours ?? ''}`
  );
  const remindersToAdd = dedupe(
    parsed.reminders,
    existing.reminders,
    (rm) => `${rm.vehicleId}||${String(rm.title || '').toLowerCase()}||${rm.type}||${rm.dueDate || ''}||${rm.dueOdometer ?? ''}`
  );

  if (parsed.vehicles.length > 0) await putMany('vehicles', parsed.vehicles);
  if (placesToAdd.length > 0) await putMany('places', placesToAdd);
  if (refuelsToAdd.length > 0) await putMany('refuels', refuelsToAdd);
  if (expensesToAdd.length > 0) await putMany('expenses', expensesToAdd);
  if (incomesToAdd.length > 0) await putMany('incomes', incomesToAdd);
  if (remindersToAdd.length > 0) await putMany('reminders', remindersToAdd);

  if (isReplace || !existing.settings?.activeVehicleId) {
    const firstVeh = parsed.vehicles[0] || existing.vehicles[0];
    if (firstVeh?.id) await saveSetting('activeVehicleId', firstVeh.id);
  }
  await saveSetting('isSampleData', false);
  await saveSetting('initialized', true);

  return {
    vehicles: parsed.vehicles.length,
    places: placesToAdd.length,
    refuels: refuelsToAdd.length,
    expenses: expensesToAdd.length,
    incomes: incomesToAdd.length,
    reminders: remindersToAdd.length,
    totalRecords:
      refuelsToAdd.length + expensesToAdd.length + incomesToAdd.length + remindersToAdd.length,
    skipped,
  };
}

export function triggerDownload(content, filename, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

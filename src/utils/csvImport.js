import {
  getCategoryList,
  getOtherCategoryId,
} from '../constants.js';

const SECTION_NAMES = new Set([
  '##vehicle',
  '##place',
  '##refuelling',
  '##expense',
  '##service',
  '##income',
  '##reminder',
]);

/**
 * RFC-4180 CSV parser supporting UTF-8 BOM, CRLF/LF/CR, quoted commas,
 * escaped double quotes (""), and embedded newlines.
 */
export function parseCsvRows(input) {
  const text = String(input || '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      if (text[i + 1] === '\n') i += 1;
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function toNum(val, fallback = 0) {
  const s = String(val ?? '').trim();
  if (s === '') return fallback;
  const n = Number(s);
  return Number.isFinite(n) ? n : fallback;
}

function toOptNum(val) {
  const s = String(val ?? '').trim();
  if (s === '') return '';
  const n = Number(s);
  return Number.isFinite(n) ? n : '';
}

function toBool(val) {
  const s = String(val ?? '').trim().toLowerCase();
  return s === '1' || s === 'true' || s === 'yes';
}

function rowToObject(headers, values) {
  const obj = {};
  for (let i = 0; i < headers.length; i += 1) {
    const key = headers[i];
    if (key) obj[key] = values[i] ?? '';
  }
  return obj;
}

function matchCategory(rawValue, type, customCategories) {
  const raw = String(rawValue || '').trim();
  const otherId = getOtherCategoryId(type);
  if (!raw) return { id: otherId, label: '', custom: false };

  const needle = raw.toLowerCase();
  const list = getCategoryList(type, customCategories);
  const hit = list.find((c) => {
    const vals = [c.id, c.name, c.zh, c.en, c.ms];
    return vals.some((v) => v && String(v).trim().toLowerCase() === needle);
  });
  if (hit) {
    return {
      id: hit.id,
      label: hit.zh || hit.en || hit.name || hit.id,
      custom: false,
    };
  }
  return {
    id: otherId,
    label: raw,
    custom: true,
  };
}

function parseIncomeBreakdown(platformCell, customCategories) {
  const raw = String(platformCell || '').trim();
  if (!raw) {
    return { platform: 'other_income', customLabel: '', breakdown: [] };
  }
  const hasBreakdown = raw.includes('|') || raw.includes(':');
  if (!hasBreakdown) {
    const matched = matchCategory(raw, 'income', customCategories);
    return {
      platform: matched.id,
      customLabel: matched.custom ? matched.label : '',
      breakdown: [],
    };
  }

  const parts = raw.split('|').map((p) => p.trim()).filter(Boolean);
  const breakdown = [];
  for (const part of parts) {
    const sepIdx = part.lastIndexOf(':');
    if (sepIdx <= 0) continue;
    const labelPart = part.slice(0, sepIdx).trim();
    const amountPart = Number(part.slice(sepIdx + 1).trim());
    if (!Number.isFinite(amountPart) || amountPart <= 0) continue;
    const matched = matchCategory(labelPart, 'income', customCategories);
    breakdown.push({
      platform: matched.id,
      label: matched.custom ? matched.label : labelPart,
      amount: Number(amountPart.toFixed(2)),
    });
  }

  if (breakdown.length === 0) {
    const matched = matchCategory(raw, 'income', customCategories);
    return {
      platform: matched.id,
      customLabel: matched.custom ? matched.label : '',
      breakdown: [],
    };
  }

  if (breakdown.length > 1) {
    return {
      platform: 'combined',
      customLabel: '',
      breakdown,
    };
  }
  const single = breakdown[0];
  return {
    platform: single.platform,
    customLabel: single.platform === 'other_income' ? single.label : '',
    breakdown,
  };
}

function buildDefaultUid() {
  let seq = 0;
  return (prefix = 'id') => {
    seq += 1;
    return `${prefix}_${Date.now().toString(36)}_${seq.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  };
}

/**
 * Parses a MyJalan exported CSV string into store-ready arrays.
 * Supports ##Vehicle, ##Place, ##Refuelling, ##Expense, ##Service, ##Income, ##Reminder.
 * Automatically groups multi-row ##Service entries sharing the same
 * (vehicle, date, odometer, vendor, notes) back into a single multi-item service record.
 */
export function parseMyJalanCsv(csvText, options = {}) {
  const {
    existingVehicles = [],
    customCategories = null,
    idFactory = buildDefaultUid(),
  } = options;

  const rows = parseCsvRows(csvText);
  const sections = {
    '##vehicle': [],
    '##place': [],
    '##refuelling': [],
    '##expense': [],
    '##service': [],
    '##income': [],
    '##reminder': [],
  };

  let currentSection = null;
  let headers = null;
  let foundAnySection = false;

  for (const r of rows) {
    const nonEmpty = r.some((cell) => String(cell || '').trim() !== '');
    if (!nonEmpty) {
      headers = null;
      continue;
    }
    const first = String(r[0] || '').trim().toLowerCase();
    if (SECTION_NAMES.has(first)) {
      currentSection = first;
      headers = null;
      foundAnySection = true;
      continue;
    }
    if (!currentSection) continue;
    if (!headers) {
      headers = r.map((h) => String(h || '').trim().toLowerCase());
      continue;
    }
    sections[currentSection].push(rowToObject(headers, r));
  }

  if (!foundAnySection) {
    throw new Error('Invalid MyJalan CSV file');
  }

  const nowIso = new Date().toISOString();
  const vehicleByName = new Map();
  for (const v of existingVehicles) {
    const key = String(v?.name || '').trim().toLowerCase();
    if (key) vehicleByName.set(key, v);
  }

  const vehicles = [];

  for (const row of sections['##vehicle']) {
    const name = String(row.name || '').trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (vehicleByName.has(key)) {
      continue;
    }
    const veh = {
      id: idFactory('veh'),
      name,
      plate: String(row.plate || '').trim().toUpperCase(),
      brand: String(row.brand || '').trim(),
      year: toOptNum(row.year),
      fuelType: String(row.fueltype || 'RON95').trim() || 'RON95',
      initialOdometer: toNum(row.initialodometer, 0),
      tankCapacity: toOptNum(row.tankcapacity),
      color: '',
      createdAt: nowIso,
    };
    vehicles.push(veh);
    vehicleByName.set(key, veh);
  }

  const resolveVehicleId = (rawName) => {
    const name = String(rawName || '').trim();
    if (!name) {
      const firstExisting = existingVehicles[0] || vehicles[0];
      return firstExisting?.id || '';
    }
    const key = name.toLowerCase();
    if (vehicleByName.has(key)) return vehicleByName.get(key).id;
    const veh = {
      id: idFactory('veh'),
      name,
      plate: '',
      brand: '',
      year: '',
      fuelType: 'RON95',
      initialOdometer: 0,
      tankCapacity: '',
      color: '',
      createdAt: nowIso,
    };
    vehicles.push(veh);
    vehicleByName.set(key, veh);
    return veh.id;
  };

  const places = sections['##place']
    .map((row) => {
      const name = String(row.name || '').trim();
      if (!name) return null;
      const kind = String(row.kind || '').trim().toLowerCase() === 'location' ? 'location' : 'station';
      return {
        id: idFactory('plc'),
        kind,
        name,
        address: String(row.address || '').trim(),
        lat: toOptNum(row.lat),
        lng: toOptNum(row.lng),
        notes: String(row.notes || ''),
        createdAt: nowIso,
      };
    })
    .filter(Boolean);

  const refuels = sections['##refuelling']
    .map((row) => {
      const date = String(row.date || '').trim();
      if (!date) return null;
      const vehicleId = resolveVehicleId(row.vehicle);
      if (!vehicleId) return null;
      return {
        id: idFactory('ref'),
        vehicleId,
        date,
        time: String(row.time || '09:00').trim() || '09:00',
        odometer: toNum(row.odometer, 0),
        fuelType: String(row.fueltype || 'RON95').trim() || 'RON95',
        liters: toNum(row.liters, 0),
        pricePerLiter: toNum(row.priceperliter, 0),
        totalCost: toNum(row.totalcost, 0),
        fullTank: toBool(row.fulltank),
        missedPrevious: toBool(row.missedprevious),
        station: String(row.station || '').trim(),
        lat: toOptNum(row.lat),
        lng: toOptNum(row.lng),
        notes: String(row.notes || ''),
        createdAt: nowIso,
      };
    })
    .filter(Boolean);

  const expenses = [];
  for (const row of sections['##expense']) {
    const date = String(row.date || '').trim();
    if (!date) continue;
    const vehicleId = resolveVehicleId(row.vehicle);
    if (!vehicleId) continue;
    const cat = matchCategory(row.category, 'expense', customCategories);
    expenses.push({
      id: idFactory('exp'),
      vehicleId,
      type: 'expense',
      date,
      odometer: toOptNum(row.odometer),
      category: cat.id,
      customLabel: cat.custom ? cat.label : '',
      amount: toNum(row.amount, 0),
      vendor: String(row.vendor || '').trim(),
      lat: toOptNum(row.lat),
      lng: toOptNum(row.lng),
      notes: String(row.notes || ''),
      createdAt: nowIso,
    });
  }

  // Group multi-row ##Service records sharing (vehicleId, date, odometer, vendor, notes)
  const serviceGroups = new Map();
  for (const row of sections['##service']) {
    const date = String(row.date || '').trim();
    if (!date) continue;
    const vehicleId = resolveVehicleId(row.vehicle);
    if (!vehicleId) continue;
    const odometer = toOptNum(row.odometer);
    const vendor = String(row.vendor || '').trim();
    const notes = String(row.notes || '');
    const groupKey = `${vehicleId}||${date}||${odometer}||${vendor}||${notes}`;
    const cat = matchCategory(row.category, 'service', customCategories);
    const amt = toNum(row.amount, 0);
    const item = {
      category: cat.id,
      label: cat.label,
      amount: Number(amt.toFixed(2)),
      custom: cat.custom,
    };

    if (!serviceGroups.has(groupKey)) {
      serviceGroups.set(groupKey, {
        vehicleId,
        date,
        odometer,
        vendor,
        lat: toOptNum(row.lat),
        lng: toOptNum(row.lng),
        notes,
        items: [item],
      });
    } else {
      const grp = serviceGroups.get(groupKey);
      grp.items.push(item);
      if (grp.lat === '' && toOptNum(row.lat) !== '') grp.lat = toOptNum(row.lat);
      if (grp.lng === '' && toOptNum(row.lng) !== '') grp.lng = toOptNum(row.lng);
    }
  }

  for (const grp of serviceGroups.values()) {
    const total = grp.items.reduce((s, it) => s + (Number(it.amount) || 0), 0);
    const first = grp.items[0];
    expenses.push({
      id: idFactory('srv'),
      vehicleId: grp.vehicleId,
      type: 'service',
      date: grp.date,
      odometer: grp.odometer,
      category: first.category,
      customLabel: first.custom ? first.label : '',
      amount: Number(total.toFixed(2)),
      vendor: grp.vendor,
      lat: grp.lat,
      lng: grp.lng,
      notes: grp.notes,
      breakdown: grp.items,
      createdAt: nowIso,
    });
  }

  const incomes = sections['##income']
    .map((row) => {
      const date = String(row.date || '').trim();
      if (!date) return null;
      const vehicleId = resolveVehicleId(row.vehicle);
      if (!vehicleId) return null;
      const parsedPlat = parseIncomeBreakdown(row.platform, customCategories);
      const netAmount = toNum(row.netamount, 0);
      const grossAmount = toNum(row.grossamount, netAmount);
      const distance = toOptNum(row.todaydistance !== undefined && row.todaydistance !== '' ? row.todaydistance : row.distance);
      const rec = {
        id: idFactory('inc'),
        vehicleId,
        date,
        platform: parsedPlat.platform,
        customLabel: parsedPlat.customLabel,
        grossAmount,
        platformFee: toNum(row.platformfee, 0),
        netAmount,
        trips: toOptNum(row.trips),
        hours: toOptNum(row.hours),
        distance,
        odometer: toOptNum(row.odometer),
        notes: String(row.notes || ''),
        createdAt: nowIso,
      };
      if (parsedPlat.breakdown.length > 0) {
        rec.breakdown = parsedPlat.breakdown;
      }
      return rec;
    })
    .filter(Boolean);

  const reminders = sections['##reminder']
    .map((row) => {
      const title = String(row.title || '').trim();
      if (!title) return null;
      const vehicleId = resolveVehicleId(row.vehicle);
      if (!vehicleId) return null;
      return {
        id: idFactory('rem'),
        vehicleId,
        title,
        type: String(row.type || 'custom').trim() || 'custom',
        dueDate: String(row.duedate || '').trim(),
        dueOdometer: toOptNum(row.dueodometer),
        repeatKm: toOptNum(row.repeatkm),
        repeatMonths: toOptNum(row.repeatmonths),
        vendor: String(row.vendor || '').trim(),
        lat: toOptNum(row.lat),
        lng: toOptNum(row.lng),
        completed: toBool(row.completed),
        notes: String(row.notes || ''),
        createdAt: nowIso,
      };
    })
    .filter(Boolean);

  return {
    vehicles,
    places,
    refuels,
    expenses,
    incomes,
    reminders,
  };
}

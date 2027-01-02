/**
 * Convert km/L into the user's selected consumption unit.
 */
export function formatEconomy(kmPerL, unit = 'km_l', digits = 2) {
  if (!kmPerL || !isFinite(kmPerL) || kmPerL <= 0) return '—';
  switch (unit) {
    case 'l_100km':
      return (100 / kmPerL).toFixed(digits);
    case 'mpg_us':
      return (kmPerL * 2.35214583).toFixed(digits);
    case 'mpg_uk':
      return (kmPerL * 2.82480936).toFixed(digits);
    case 'km_l':
    default:
      return kmPerL.toFixed(digits);
  }
}

export function convertEconomyNumber(kmPerL, unit = 'km_l') {
  if (!kmPerL || !isFinite(kmPerL) || kmPerL <= 0) return null;
  switch (unit) {
    case 'l_100km':
      return Number((100 / kmPerL).toFixed(2));
    case 'mpg_us':
      return Number((kmPerL * 2.35214583).toFixed(2));
    case 'mpg_uk':
      return Number((kmPerL * 2.82480936).toFixed(2));
    case 'km_l':
    default:
      return Number(kmPerL.toFixed(2));
  }
}

export function getEconomyUnitLabel(unit = 'km_l') {
  switch (unit) {
    case 'l_100km':
      return 'L/100km';
    case 'mpg_us':
      return 'MPG (US)';
    case 'mpg_uk':
      return 'MPG (UK)';
    case 'km_l':
    default:
      return 'km/L';
  }
}

export function getCurrencySymbol(currency = 'RM') {
  if (currency === 'SGD') return '$';
  return currency || 'RM';
}

export function formatMoney(amount, currency = 'RM', digits = 2) {
  const num = Number(amount) || 0;
  const sym = getCurrencySymbol(currency);
  const formatted = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  const sep = sym === '$' ? '' : ' ';
  return num < 0 ? `-${sym}${sep}${formatted}` : `${sym}${sep}${formatted}`;
}

export function formatNumber(n, digits = 0) {
  const num = Number(n);
  if (!isFinite(num)) return '0';
  return num.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/**
 * Inserts a single space between adjacent letters and digits on license plates
 * e.g. "VAB1234" -> "VAB 1234", "W1234X" -> "W 1234 X".
 */
export function formatPlateNumber(plate) {
  const clean = String(plate || '').trim().toUpperCase();
  if (!clean) return '';
  return clean
    .replace(/([A-Z])(\d)/g, '$1 $2')
    .replace(/(\d)([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ');
}

export function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function currentTimeStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Compute full-to-full tank fuel economy for a vehicle's refuels.
 * Handles partial fills and missedPrevious reset flags accurately.
 */
export function computeRefuelStats(refuels = []) {
  const sorted = [...refuels].sort((a, b) => {
    const odoDiff = (Number(a.odometer) || 0) - (Number(b.odometer) || 0);
    if (odoDiff !== 0) return odoDiff;
    const dateA = `${a.date || ''}T${a.time || '00:00'}`;
    const dateB = `${b.date || ''}T${b.time || '00:00'}`;
    return dateA.localeCompare(dateB);
  });

  const enrichedMap = {};
  let lastFullOdo = null;
  let accumLiters = 0;
  let accumCost = 0;
  let weightedDist = 0;
  let weightedLiters = 0;
  let weightedCost = 0;

  for (const r of sorted) {
    const odo = Number(r.odometer) || 0;
    const liters = Number(r.liters) || 0;
    const cost = Number(r.totalCost) || 0;
    const isFull = r.fullTank !== false;
    const missed = Boolean(r.missedPrevious);

    let kmPerL = null;
    let distance = null;
    let costPerKm = null;

    if (missed) {
      lastFullOdo = isFull ? odo : null;
      accumLiters = 0;
      accumCost = 0;
    } else if (!isFull) {
      if (lastFullOdo !== null) {
        accumLiters += liters;
        accumCost += cost;
      }
    } else {
      if (lastFullOdo !== null && odo > lastFullOdo && liters > 0) {
        const dist = odo - lastFullOdo;
        const totalL = accumLiters + liters;
        const totalC = accumCost + cost;
        kmPerL = dist / totalL;
        distance = dist;
        costPerKm = totalC / dist;
        // Sanity guard against extreme outlier typos in average
        if (kmPerL > 1 && kmPerL < 80) {
          weightedDist += dist;
          weightedLiters += totalL;
          weightedCost += totalC;
        }
      }
      lastFullOdo = odo;
      accumLiters = 0;
      accumCost = 0;
    }

    enrichedMap[r.id] = {
      ...r,
      kmPerL,
      distance,
      costPerKm,
    };
  }

  const enrichedSorted = sorted.map((r) => enrichedMap[r.id]);
  const validTanks = enrichedSorted.filter((r) => r.kmPerL && r.kmPerL > 1 && r.kmPerL < 80);
  const avgKmPerL = weightedLiters > 0 ? weightedDist / weightedLiters : null;
  const lastTankKmPerL = validTanks.length > 0 ? validTanks[validTanks.length - 1].kmPerL : null;
  const bestKmPerL = validTanks.length > 0 ? Math.max(...validTanks.map((r) => r.kmPerL)) : null;
  const worstKmPerL = validTanks.length > 0 ? Math.min(...validTanks.map((r) => r.kmPerL)) : null;
  const avgFuelCostPerKm = weightedDist > 0 ? weightedCost / weightedDist : null;

  return {
    enrichedMap,
    enrichedSorted,
    avgKmPerL,
    lastTankKmPerL,
    bestKmPerL,
    worstKmPerL,
    avgFuelCostPerKm,
    totalMeasuredDistance: weightedDist,
  };
}

/**
 * Determine current highest known odometer for a vehicle across all records.
 */
export function getCurrentOdometer(vehicle, refuels = [], expenses = [], incomes = []) {
  const candidates = [Number(vehicle?.initialOdometer) || 0];
  refuels.forEach((r) => candidates.push(Number(r.odometer) || 0));
  expenses.forEach((e) => candidates.push(Number(e.odometer) || 0));
  incomes.forEach((i) => candidates.push(Number(i.odometer) || 0));
  return Math.max(...candidates, 0);
}

/**
 * Evaluate reminder status: 'done' | 'overdue' | 'soon' | 'upcoming'
 */
export function evaluateReminder(reminder, currentOdo = 0) {
  if (reminder.completed) {
    return { status: 'done', daysLeft: null, kmLeft: null };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let daysLeft = null;
  if (reminder.dueDate) {
    const due = new Date(`${reminder.dueDate}T00:00:00`);
    daysLeft = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  }

  let kmLeft = null;
  if (reminder.dueOdometer && Number(reminder.dueOdometer) > 0) {
    kmLeft = Number(reminder.dueOdometer) - Number(currentOdo || 0);
  }

  const dateOver = daysLeft !== null && daysLeft < 0;
  const kmOver = kmLeft !== null && kmLeft < 0;
  const dateSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 14;
  const kmSoon = kmLeft !== null && kmLeft >= 0 && kmLeft <= 1000;

  let status = 'upcoming';
  if (dateOver || kmOver) status = 'overdue';
  else if (dateSoon || kmSoon) status = 'soon';

  return { status, daysLeft, kmLeft };
}

export function monthKey(dateStr) {
  if (!dateStr || dateStr.length < 7) return 'Unknown';
  return dateStr.slice(0, 7);
}

export function formatMonthLabel(mk, lang = 'zh') {
  if (!mk || mk === 'Unknown') return mk;
  const [y, m] = mk.split('-');
  const mNum = Number(m);
  if (lang === 'en') {
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${names[mNum - 1] || m} ${y}`;
  }
  if (lang === 'ms') {
    const names = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
    return `${names[mNum - 1] || m} ${y}`;
  }
  return `${y}年${mNum}月`;
}

export function formatShortMonth(mk, lang = 'zh', compact = false) {
  if (!mk || mk.length < 7) return mk;
  const [y, m] = mk.split('-');
  const mNum = Number(m);
  if (lang === 'en') {
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const name = names[mNum - 1] || m;
    return compact ? name : `${name}'${y.slice(2)}`;
  }
  if (lang === 'ms') {
    const names = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
    const name = names[mNum - 1] || m;
    return compact ? name : `${name}'${y.slice(2)}`;
  }
  return compact ? String(mNum) : `${mNum}月`;
}

export function addMonthsIso(dateStr, months) {
  const base = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
  base.setMonth(base.getMonth() + Number(months || 0));
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDuration(hoursVal) {
  const num = Number(hoursVal);
  if (!Number.isFinite(num) || num <= 0) return '';
  const totalMins = Math.round(num * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

export function getLocalIso(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Returns the ISO date string (YYYY-MM-DD) for the most recent Monday (week starts Monday).
 */
export function getLatestMondayIso(baseDate = new Date()) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const dow = d.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMon = dow === 0 ? -6 : 1 - dow;
  d.setDate(d.getDate() + diffToMon);
  return getLocalIso(d);
}

export function formatShortDayLabel(iso, lang = 'zh') {
  if (!iso || iso.length < 10) return iso || '';
  const [, m, day] = iso.split('-');
  return lang === 'en' ? `${Number(m)}/${Number(day)}` : `${Number(m)}/${Number(day)}`;
}

export const DEFAULT_FILTER_STATE = {
  type: 'all',
  period: 'all',
  customStart: '',
  customEnd: '',
  hasReceipt: false,
};

export const DEFAULT_STATS_FILTER_STATE = {
  ...DEFAULT_FILTER_STATE,
  period: 'this_year',
};

/**
 * Computes inclusive [startIso, endIso] bounds for a filter state object.
 */
export function getFilterDateBounds(filterState = DEFAULT_FILTER_STATE) {
  const period = filterState?.period || DEFAULT_FILTER_STATE.period;
  const customStart = filterState?.customStart || '';
  const customEnd = filterState?.customEnd || '';
  if (customStart || customEnd) {
    return { start: customStart || '', end: customEnd || '' };
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  if (period === 'this_week') {
    return { start: getLatestMondayIso(now), end: getLocalIso(now) };
  }
  if (period === 'last_week') {
    const thisMondayIso = getLatestMondayIso(now);
    const [my, mm, md] = thisMondayIso.split('-').map(Number);
    const prevMonday = new Date(my, mm - 1, md - 7);
    const prevSunday = new Date(my, mm - 1, md - 1);
    return { start: getLocalIso(prevMonday), end: getLocalIso(prevSunday) };
  }
  if (period === 'this_month') {
    return {
      start: `${y}-${String(m + 1).padStart(2, '0')}-01`,
      end: getLocalIso(new Date(y, m + 1, 0)),
    };
  }
  if (period === 'last_month') {
    const first = new Date(y, m - 1, 1);
    const last = new Date(y, m, 0);
    return { start: getLocalIso(first), end: getLocalIso(last) };
  }
  if (period === '3m') {
    const d = new Date(y, m - 3, now.getDate());
    return { start: getLocalIso(d), end: '' };
  }
  if (period === 'this_year') {
    return { start: `${y}-01-01`, end: `${y}-12-31` };
  }
  return { start: '', end: '' };
}

export function normalizeTimeKey(timeStr = '00:00') {
  const match = String(timeStr || '').match(/^(\d{1,2}):(\d{1,2})/);
  if (!match) return '00:00';
  return `${String(Number(match[1]) || 0).padStart(2, '0')}:${String(Number(match[2]) || 0).padStart(2, '0')}`;
}



import { uid } from '../db';
import { VEHICLE_COLORS } from '../constants';

/**
 * Parse a single CSV line safely handling quoted commas & escaped quotes.
 */
function parseCsvLine(line) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function parseNumber(val) {
  if (val === null || val === undefined || val === '') return 0;
  let s = String(val).replace(/[^\d.,-]/g, '').trim();
  // Handle European decimal comma (e.g. "42,50") vs thousands comma ("1,234.50")
  if (s.includes(',') && s.includes('.')) {
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (s.includes(',') && !s.includes('.')) {
    const parts = s.split(',');
    if (parts[parts.length - 1].length <= 2) {
      s = s.replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  }
  const n = parseFloat(s);
  return isFinite(n) ? n : 0;
}

function normalizeDate(raw) {
  if (!raw) return new Date().toISOString().slice(0, 10);
  const s = String(raw).trim().split(' ')[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  // DD/MM/YYYY or MM/DD/YYYY -> Drivvo commonly exports YYYY-MM-DD or DD/MM/YYYY
  const m1 = s.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
  if (m1) {
    let [, a, b, y] = m1;
    let d = Number(a);
    let mo = Number(b);
    if (mo > 12 && d <= 12) {
      // swap
      const tmp = d;
      d = mo;
      mo = tmp;
    }
    return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  const m2 = s.match(/^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/);
  if (m2) {
    return `${m2[1]}-${String(Number(m2[2])).padStart(2, '0')}-${String(Number(m2[3])).padStart(2, '0')}`;
  }
  const parsed = new Date(raw);
  if (!isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return new Date().toISOString().slice(0, 10);
}

function normalizeTime(raw) {
  if (!raw) return '09:00';
  const s = String(raw).trim();
  const m = s.match(/(\d{1,2}):(\d{2})/);
  if (m) return `${String(Number(m[1])).padStart(2, '0')}:${m[2]}`;
  return '09:00';
}

function pickCol(headers, row, keywords) {
  const lower = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, ''));
  for (const kw of keywords) {
    const k = kw.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, '');
    const idx = lower.findIndex((h) => h === k || h.includes(k));
    if (idx !== -1 && row[idx] !== undefined && row[idx] !== '') {
      return row[idx];
    }
  }
  return '';
}

function mapExpenseCategory(raw) {
  const s = String(raw || '').toLowerCase();
  if (/toll|tng|过路|高速|pedágio/.test(s)) return 'toll';
  if (/park|停车|estacionamento/.test(s)) return 'parking';
  if (/wash|clean|洗车|lavagem/.test(s)) return 'car_wash';
  if (/insur|保险|seguro/.test(s)) return 'insurance';
  if (/road\s*tax|tax|路税|ipva/.test(s)) return 'road_tax';
  if (/fine|summon|ticket|罚款|multa/.test(s)) return 'summons';
  if (/accessor|配件|tint|mat/.test(s)) return 'accessories';
  if (/loan|financ|月供|车贷|financiamento/.test(s)) return 'financing';
  return 'other_expense';
}

function mapServiceCategory(raw) {
  const s = String(raw || '').toLowerCase();
  if (/oil|机油|óleo/.test(s)) return 'oil_change';
  if (/tire|tyre|轮胎|pneu/.test(s)) return 'tires';
  if (/align|balanc|定位|动平衡/.test(s)) return 'alignment';
  if (/brake|刹车|freio/.test(s)) return 'brake';
  if (/batt|电瓶|蓄电池|bateria/.test(s)) return 'battery';
  if (/air\s*con|ac|空调/.test(s)) return 'aircond';
  if (/filter|滤|filtro/.test(s)) return 'filter';
  if (/wiper|bulb|lamp|雨刷|灯/.test(s)) return 'wipers';
  if (/inspect|puspakom|验车|年检/.test(s)) return 'inspection';
  if (/repair|fix|维修/.test(s)) return 'repair';
  return 'general_service';
}

function mapPlatform(raw) {
  const s = String(raw || '').toLowerCase();
  if (/grab/.test(s)) return 'grab';
  if (/indriv|in\s*drive/.test(s)) return 'indrive';
  if (/airasia|air\s*asia|move/.test(s)) return 'airasia';
  if (/bonus|tip|奖励|小费/.test(s)) return 'bonus';
  return 'other_income';
}

function mapFuelType(raw) {
  const s = String(raw || '').toUpperCase();
  if (s.includes('97')) return 'RON97';
  if (s.includes('100')) return 'RON100';
  if (s.includes('B20')) return 'Diesel B20';
  if (s.includes('B7')) return 'Diesel B7';
  if (s.includes('DIESEL') || s.includes('B10') || s.includes('柴油')) return 'Diesel B10';
  if (s.includes('EV') || s.includes('ELEC') || s.includes('电')) return 'EV';
  return 'RON95';
}

/**
 * Parse a Drivvo multi-section CSV (##Refuelling, ##Expense, ##Service, ##Income, ##Reminder, ##Vehicle)
 * or a plain single-table CSV file.
 */
export function parseDrivvoCsv(text) {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = clean.split('\n');

  const hasSections = lines.some((l) => l.trim().startsWith('##'));
  const sections = {};

  if (hasSections) {
    let current = null;
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (line.startsWith('##')) {
        current = line.slice(2).trim().toLowerCase();
        if (!sections[current]) sections[current] = [];
      } else if (current) {
        sections[current].push(parseCsvLine(line));
      }
    }
  } else {
    const nonEmpty = lines.map((l) => l.trim()).filter(Boolean).map(parseCsvLine);
    if (nonEmpty.length >= 2) {
      const hdr = nonEmpty[0].join(' ').toLowerCase();
      if (/liter|litre|fuel|gas|volume|油|加油|combust/.test(hdr)) {
        sections.refuelling = nonEmpty;
      } else if (/platform|grab|indrive|income|receita|收入/.test(hdr)) {
        sections.income = nonEmpty;
      } else if (/service|manut|保养|维修/.test(hdr)) {
        sections.service = nonEmpty;
      } else {
        sections.expense = nonEmpty;
      }
    }
  }

  const parsed = {
    vehicles: [],
    refuels: [],
    expenses: [],
    services: [],
    incomes: [],
    reminders: [],
  };

  const getRows = (keys) => {
    for (const [k, rows] of Object.entries(sections)) {
      if (keys.some((t) => k.includes(t)) && rows.length >= 2) {
        return { headers: rows[0], rows: rows.slice(1) };
      }
    }
    return null;
  };

  // Vehicles
  const vehSec = getRows(['vehicle', 'veiculo', 'veículo', '车辆']);
  if (vehSec) {
    vehSec.rows.forEach((row, i) => {
      const name = pickCol(vehSec.headers, row, ['name', 'model', 'nome', '车辆']) || `Imported Car ${i + 1}`;
      const plate = pickCol(vehSec.headers, row, ['plate', 'placa', '车牌']);
      const brand = pickCol(vehSec.headers, row, ['brand', 'make', 'marca', 'manufacturer', '品牌']);
      const year = parseNumber(pickCol(vehSec.headers, row, ['year', 'ano', '年份'])) || new Date().getFullYear();
      const fuelType = mapFuelType(pickCol(vehSec.headers, row, ['fuel', 'combust', '油号']));
      const initialOdometer = parseNumber(pickCol(vehSec.headers, row, ['odometer', 'initial', 'km', '里程']));
      const tankCapacity = parseNumber(pickCol(vehSec.headers, row, ['tank', 'capacity', 'tanque', '油箱'])) || 40;
      parsed.vehicles.push({
        id: uid('veh'),
        name,
        plate,
        brand,
        year,
        fuelType,
        initialOdometer,
        tankCapacity,
        color: VEHICLE_COLORS[i % VEHICLE_COLORS.length],
      });
    });
  }

  // Refuels
  const refSec = getRows(['refuel', 'abastec', 'fuel', '加油']);
  if (refSec) {
    refSec.rows.forEach((row) => {
      const dateRaw = pickCol(refSec.headers, row, ['date', 'data', '日期']);
      const timeRaw = pickCol(refSec.headers, row, ['time', 'hora', '时间']) || dateRaw;
      const odo = parseNumber(pickCol(refSec.headers, row, ['odometer', 'odômetro', 'km', 'mileage', '里程']));
      let liters = parseNumber(pickCol(refSec.headers, row, ['volume', 'liter', 'litre', 'litros', 'amountfuel', '升', '油量']));
      let ppl = parseNumber(pickCol(refSec.headers, row, ['price', 'unit', 'preço', 'valorlitro', '单价']));
      let total = parseNumber(pickCol(refSec.headers, row, ['total', 'cost', 'value', 'valor', '总金额', '金额']));
      if (!total && liters && ppl) total = Number((liters * ppl).toFixed(2));
      if (!ppl && liters && total) ppl = Number((total / liters).toFixed(3));
      if (!liters && ppl && total) liters = Number((total / ppl).toFixed(2));
      if (!odo && !total && !liters) return;

      const fullRaw = String(pickCol(refSec.headers, row, ['full', 'tanquecheio', '加满'])).toLowerCase();
      const missedRaw = String(pickCol(refSec.headers, row, ['miss', '漏'])).toLowerCase();
      const fullTank = fullRaw === '' ? true : !['0', 'false', 'no', 'não', 'nao', '否'].includes(fullRaw);
      const missedPrevious = ['1', 'true', 'yes', 'sim', '是'].includes(missedRaw);
      const fuelType = mapFuelType(pickCol(refSec.headers, row, ['fuel', 'combust', 'type', '油号']));
      const station = pickCol(refSec.headers, row, ['station', 'gasstation', 'posto', 'location', '油站']);
      const latRaw = pickCol(refSec.headers, row, ['lat', 'latitude', '纬度']);
      const lngRaw = pickCol(refSec.headers, row, ['lng', 'lon', 'longitude', '经度']);
      const mapsUrl = pickCol(refSec.headers, row, ['mapsurl', 'mapurl', 'googlemaps', '地图']);
      const notes = pickCol(refSec.headers, row, ['note', 'obs', '备注']);
      const vehicleHint = pickCol(refSec.headers, row, ['vehicle', 'car', '车辆']);

      parsed.refuels.push({
        id: uid('ref'),
        vehicleHint,
        date: normalizeDate(dateRaw),
        time: normalizeTime(timeRaw),
        odometer: odo,
        liters: Number(liters.toFixed(2)),
        pricePerLiter: Number(ppl.toFixed(3)),
        totalCost: Number(total.toFixed(2)),
        fuelType,
        fullTank,
        missedPrevious,
        station,
        lat: latRaw !== '' ? parseNumber(latRaw) : '',
        lng: lngRaw !== '' ? parseNumber(lngRaw) : '',
        mapsUrl,
        notes,
        receiptIds: [],
      });
    });
  }

  // Expenses
  const expSec = getRows(['expense', 'despesa', '费用']);
  if (expSec) {
    expSec.rows.forEach((row) => {
      const dateRaw = pickCol(expSec.headers, row, ['date', 'data', '日期']);
      const odo = parseNumber(pickCol(expSec.headers, row, ['odometer', 'km', '里程']));
      const amount = parseNumber(pickCol(expSec.headers, row, ['amount', 'value', 'total', 'valor', 'cost', '金额']));
      if (!amount) return;
      const catRaw = pickCol(expSec.headers, row, ['category', 'type', 'reason', 'title', 'tipo', '分类', '类型']);
      const vendor = pickCol(expSec.headers, row, ['location', 'vendor', 'place', 'local', '商家', '地点']);
      const latRaw = pickCol(expSec.headers, row, ['lat', 'latitude', '纬度']);
      const lngRaw = pickCol(expSec.headers, row, ['lng', 'lon', 'longitude', '经度']);
      const mapsUrl = pickCol(expSec.headers, row, ['mapsurl', 'mapurl', 'googlemaps', '地图']);
      const payment = pickCol(expSec.headers, row, ['payment', 'pay', '支付']);
      const notes = pickCol(expSec.headers, row, ['note', 'obs', '备注']);
      const vehicleHint = pickCol(expSec.headers, row, ['vehicle', 'car', '车辆']);

      parsed.expenses.push({
        id: uid('exp'),
        vehicleHint,
        type: 'expense',
        date: normalizeDate(dateRaw),
        odometer: odo || '',
        category: mapExpenseCategory(catRaw),
        amount: Number(amount.toFixed(2)),
        vendor,
        lat: latRaw !== '' ? parseNumber(latRaw) : '',
        lng: lngRaw !== '' ? parseNumber(lngRaw) : '',
        mapsUrl,
        paymentMethod: payment || 'tng',
        notes: [notes, catRaw && mapExpenseCategory(catRaw) === 'other_expense' ? catRaw : '']
          .filter(Boolean)
          .join(' · '),
        receiptIds: [],
      });
    });
  }

  // Services
  const srvSec = getRows(['service', 'manut', '保养', '维修']);
  if (srvSec) {
    srvSec.rows.forEach((row) => {
      const dateRaw = pickCol(srvSec.headers, row, ['date', 'data', '日期']);
      const odo = parseNumber(pickCol(srvSec.headers, row, ['odometer', 'km', '里程']));
      const amount = parseNumber(pickCol(srvSec.headers, row, ['amount', 'value', 'total', 'valor', 'cost', '金额']));
      if (!amount && !odo) return;
      const catRaw = pickCol(srvSec.headers, row, ['category', 'type', 'service', 'title', 'tipo', '分类', '项目']);
      const vendor = pickCol(srvSec.headers, row, ['location', 'vendor', 'workshop', 'local', '商家', '修理厂']);
      const latRaw = pickCol(srvSec.headers, row, ['lat', 'latitude', '纬度']);
      const lngRaw = pickCol(srvSec.headers, row, ['lng', 'lon', 'longitude', '经度']);
      const mapsUrl = pickCol(srvSec.headers, row, ['mapsurl', 'mapurl', 'googlemaps', '地图']);
      const payment = pickCol(srvSec.headers, row, ['payment', 'pay', '支付']);
      const notes = pickCol(srvSec.headers, row, ['note', 'obs', '备注']);
      const vehicleHint = pickCol(srvSec.headers, row, ['vehicle', 'car', '车辆']);

      parsed.services.push({
        id: uid('srv'),
        vehicleHint,
        type: 'service',
        date: normalizeDate(dateRaw),
        odometer: odo || '',
        category: mapServiceCategory(catRaw),
        amount: Number(amount.toFixed(2)),
        vendor,
        lat: latRaw !== '' ? parseNumber(latRaw) : '',
        lng: lngRaw !== '' ? parseNumber(lngRaw) : '',
        mapsUrl,
        paymentMethod: payment || 'card',
        notes: [notes, catRaw && mapServiceCategory(catRaw) === 'general_service' ? catRaw : '']
          .filter(Boolean)
          .join(' · '),
        receiptIds: [],
      });
    });
  }

  // Incomes
  const incSec = getRows(['income', 'receita', 'earning', '收入']);
  if (incSec) {
    incSec.rows.forEach((row) => {
      const dateRaw = pickCol(incSec.headers, row, ['date', 'data', '日期']);
      const gross = parseNumber(pickCol(incSec.headers, row, ['gross', 'amount', 'value', 'total', 'valor', '毛收入', '金额']));
      const fee = parseNumber(pickCol(incSec.headers, row, ['fee', 'commission', '抽成']));
      let net = parseNumber(pickCol(incSec.headers, row, ['net', '净收入']));
      if (!net) net = Math.max(0, gross - fee);
      if (!gross && !net) return;
      const platRaw = pickCol(incSec.headers, row, ['platform', 'type', 'category', 'source', 'tipo', '平台', '来源']);
      const trips = parseNumber(pickCol(incSec.headers, row, ['trip', '单数']));
      const hours = parseNumber(pickCol(incSec.headers, row, ['hour', '时长']));
      const odo = parseNumber(pickCol(incSec.headers, row, ['odometer', 'km', '里程']));
      const notes = pickCol(incSec.headers, row, ['note', 'obs', '备注']);
      const vehicleHint = pickCol(incSec.headers, row, ['vehicle', 'car', '车辆']);

      parsed.incomes.push({
        id: uid('inc'),
        vehicleHint,
        date: normalizeDate(dateRaw),
        platform: mapPlatform(platRaw),
        grossAmount: Number((gross || net).toFixed(2)),
        platformFee: Number(fee.toFixed(2)),
        netAmount: Number(net.toFixed(2)),
        trips: trips || '',
        hours: hours || '',
        odometer: odo || '',
        notes,
        receiptIds: [],
      });
    });
  }

  // Reminders
  const remSec = getRows(['reminder', 'lembrete', '提醒']);
  if (remSec) {
    remSec.rows.forEach((row) => {
      const title = pickCol(remSec.headers, row, ['title', 'name', 'type', 'description', '名称', '类型']) || 'Reminder';
      const dueDate = pickCol(remSec.headers, row, ['date', 'duedate', 'data', '到期']);
      const dueOdo = parseNumber(pickCol(remSec.headers, row, ['odometer', 'km', '里程']));
      const vendor = pickCol(remSec.headers, row, ['location', 'vendor', 'workshop', 'local', '商家', '地点']);
      const mapsUrl = pickCol(remSec.headers, row, ['mapsurl', 'mapurl', 'googlemaps', '地图']);
      const completedRaw = String(pickCol(remSec.headers, row, ['completed', 'done', '完成'])).toLowerCase();
      const notes = pickCol(remSec.headers, row, ['note', 'obs', '备注']);
      const vehicleHint = pickCol(remSec.headers, row, ['vehicle', 'car', '车辆']);
      parsed.reminders.push({
        id: uid('rem'),
        vehicleHint,
        title,
        type: mapServiceCategory(title) !== 'general_service' ? mapServiceCategory(title) : 'custom',
        dueDate: dueDate ? normalizeDate(dueDate) : '',
        dueOdometer: dueOdo || '',
        repeatKm: parseNumber(pickCol(remSec.headers, row, ['repeatkm', 'everykm'])) || '',
        repeatMonths: parseNumber(pickCol(remSec.headers, row, ['repeatmonth', 'everymonth'])) || '',
        vendor,
        mapsUrl,
        completed: ['1', 'true', 'yes', '是'].includes(completedRaw),
        notes,
      });
    });
  }

  return parsed;
}

export function generateSampleDrivvoCsv() {
  return `##Vehicle
Name,Plate,Brand,Year,FuelType,InitialOdometer,TankCapacity
"Perodua Bezza 1.3","WXX 8899","Perodua",2023,"RON95",42000,36

##Refuelling
Date,Time,Odometer,FuelType,Liters,PricePerLiter,TotalCost,FullTank,MissedPrevious,Station,Notes
2026-11-05,08:30,42520,RON95,28.5,2.05,58.43,1,0,"Petronas","Drivvo sample fill"
2026-11-18,19:15,43045,RON95,29.1,2.05,59.66,1,0,"Shell","Highway trip"
2026-12-01,09:00,43580,RON95,30.2,2.05,61.91,1,0,"Petron","Full tank"

##Expense
Date,Odometer,Category,Amount,Vendor,Payment,Notes
2026-11-10,42700,"Toll / TNG",18.50,"PLUS Highway","tng","KL - Seremban"
2026-11-22,43120,"Car Wash",20.00,"Auto Spa","cash","Exterior + vacuum"

##Service
Date,Odometer,Category,Amount,Vendor,Payment,Notes
2026-11-25,43200,"Engine Oil",165.00,"Perodua SC","card","0W-20 + oil filter"

##Income
Date,Platform,GrossAmount,PlatformFee,NetAmount,Trips,Hours,Odometer,Notes
2026-11-12,"Grab",220.00,44.00,176.00,14,7.5,42850,"Weekend shift"
2026-11-20,"inDrive",145.00,14.50,130.50,9,5.0,43100,"Evening"
2026-12-02,"AirAsia Ride",168.00,25.20,142.80,10,6.0,43610,"KLIA run"

##Reminder
Title,DueDate,DueOdometer,RepeatKm,RepeatMonths,Completed,Notes
"Next Oil Change",2027-05-25,53200,10000,6,0,"10,000 km interval"
`;
}

export const FUEL_TYPES = [
  { id: 'RON95', label: 'RON95', zh: 'RON95 汽油', en: 'RON95 Petrol', ms: 'Petrol RON95' },
  { id: 'RON97', label: 'RON97', zh: 'RON97 汽油', en: 'RON97 Petrol', ms: 'Petrol RON97' },
  { id: 'RON100', label: 'RON100', zh: 'RON100 汽油', en: 'RON100 Petrol', ms: 'Petrol RON100' },
  { id: 'Diesel B10', label: 'Diesel B10', zh: 'Diesel Euro 5 B10', en: 'Diesel Euro 5 B10', ms: 'Diesel Euro 5 B10' },
  { id: 'Diesel B20', label: 'Diesel B20', zh: 'Diesel Euro 5 B20', en: 'Diesel Euro 5 B20', ms: 'Diesel Euro 5 B20' },
  { id: 'Diesel B7', label: 'Diesel B7', zh: 'Diesel Euro 5 B7', en: 'Diesel Euro 5 B7', ms: 'Diesel Euro 5 B7' },
  { id: 'EV', label: 'EV', zh: '纯电 (kWh)', en: 'Electric (kWh)', ms: 'Elektrik (kWh)' },
  { id: 'Other', label: 'Other', zh: '其他', en: 'Other', ms: 'Lain-lain' },
];

export function getFuelTagClass(fuelType = '') {
  const s = String(fuelType || '').toLowerCase().replace(/\s+/g, '');
  if (s.includes('ron95')) return 'fuel-ron95';
  if (s.includes('ron97')) return 'fuel-ron97';
  if (s.includes('ron100')) return 'fuel-ron100';
  if (s.includes('diesel')) return 'fuel-diesel';
  return '';
}

export const EXPENSE_CATEGORIES = [
  { id: 'toll', zh: '过路费 / Toll', en: 'Toll / TNG', ms: 'Tol / TNG', color: '#2563EB' },
  { id: 'parking', zh: '停车费', en: 'Parking', ms: 'Parkir', color: '#0EA5E9' },
  { id: 'car_wash', zh: '洗车美容', en: 'Car Wash', ms: 'Cuci Kereta', color: '#06B6D4' },
  { id: 'insurance', zh: '车险', en: 'Insurance', ms: 'Insurans', color: '#0B7A75' },
  { id: 'road_tax', zh: '路税', en: 'Road Tax', ms: 'Cukai Jalan', color: '#14B8A6' },
  { id: 'inspection', zh: '验车 / Puspakom', en: 'Inspection / Puspakom', ms: 'Pemeriksaan / Puspakom', color: '#059669' },
  { id: 'towing', zh: '拖车救援', en: 'Towing', ms: 'Tunda', color: '#EA580C' },
  { id: 'summons', zh: '罚款', en: 'Summons / Fine', ms: 'Saman', color: '#DC2626' },
  { id: 'accessories', zh: '车品配件', en: 'Accessories', ms: 'Aksesori', color: '#D97706' },
  { id: 'financing', zh: '车贷 / 月供', en: 'Financing', ms: 'Ansuran Kereta', color: '#475569' },
  { id: 'other_expense', zh: '其他费用', en: 'Other Expense', ms: 'Perbelanjaan Lain', color: '#64748B' },
];

export const SERVICE_CATEGORIES = [
  { id: 'general_service', zh: '常规保养', en: 'General Service', ms: 'Servis Biasa', color: '#334155' },
  { id: 'oil_change', zh: '换机油', en: 'Engine Oil', ms: 'Minyak Enjin', color: '#475569' },
  { id: 'oil_filter', zh: '机油滤芯', en: 'Oil Filter', ms: 'Penapis Minyak', color: '#0F766E' },
  { id: 'filter', zh: '三滤 / 空滤', en: 'Air / Cabin Filters', ms: 'Penapis Udara / Kabin', color: '#0B7A75' },
  { id: 'spark_plug', zh: '火花塞', en: 'Spark Plug', ms: 'Palam Pencucuh', color: '#F59E0B' },
  { id: 'gear_oil', zh: '变速箱油', en: 'Gear / ATF Oil', ms: 'Minyak Gear / ATF', color: '#3B82F6' },
  { id: 'coolant', zh: '冷却液', en: 'Coolant', ms: 'Cecair Penyejuk', color: '#0284C7' },
  { id: 'brake', zh: '刹车系统', en: 'Brakes', ms: 'Brek', color: '#DC2626' },
  { id: 'brake_fluid', zh: '刹车油', en: 'Brake Fluid', ms: 'Minyak Brek', color: '#B91C1C' },
  { id: 'tires', zh: '轮胎更换', en: 'Tires', ms: 'Tayar', color: '#1E293B' },
  { id: 'alignment', zh: '定位动平衡', en: 'Alignment & Balancing', ms: 'Penjajaran & Imbangan', color: '#64748B' },
  { id: 'suspension', zh: '减震底盘', en: 'Suspension / Absorber', ms: 'Suspensi / Absorber', color: '#4F46E5' },
  { id: 'battery', zh: '蓄电池', en: 'Battery', ms: 'Bateri', color: '#D97706' },
  { id: 'aircond', zh: '空调保养', en: 'Aircond Service', ms: 'Servis Aircond', color: '#0EA5E9' },
  { id: 'belt', zh: '皮带 / 正时', en: 'Belt / Timing Belt', ms: 'Tali Sawat', color: '#7C3AED' },
  { id: 'wipers', zh: '雨刷 / 灯泡', en: 'Wipers / Bulbs', ms: 'Wiper / Mentol', color: '#06B6D4' },
  { id: 'diagnostic', zh: '电脑检测', en: 'Diagnostic / Scan', ms: 'Diagnostik / Imbas', color: '#0D9488' },
  { id: 'repair', zh: '故障维修', en: 'Repair', ms: 'Baiki', color: '#E11D48' },
  { id: 'workmanship', zh: '手工费 / 人工', en: 'Workmanship', ms: 'Upah Kerja', color: '#6366F1' },
  { id: 'labor_fee', zh: '工时费 / Labor', en: 'Labor Fee', ms: 'Caj Buruh', color: '#8B5CF6' },
  { id: 'other_service', zh: '其他保养', en: 'Other Service', ms: 'Servis Lain', color: '#64748B' },
];

export const DEFAULT_HIDDEN_INCOME_PLATFORMS = ['maxim', 'bolt', 'lalamove'];

export const INCOME_PLATFORMS = [
  { id: 'grab', name: 'Grab', zh: 'Grab', en: 'Grab', ms: 'Grab', color: '#00B14F', bg: '#E6F7EE' },
  { id: 'indrive', name: 'inDrive', zh: 'inDrive', en: 'inDrive', ms: 'inDrive', color: '#78AD0A', bg: '#F2F8E3' },
  { id: 'airasia', name: 'AirAsia Ride', zh: 'AirAsia Ride', en: 'AirAsia Ride', ms: 'AirAsia Ride', color: '#E53935', bg: '#FCEAEA' },
  { id: 'maxim', name: 'Maxim', zh: 'Maxim', en: 'Maxim', ms: 'Maxim', color: '#D97706', bg: '#FEF3C7' },
  { id: 'bolt', name: 'Bolt', zh: 'Bolt', en: 'Bolt', ms: 'Bolt', color: '#10B981', bg: '#D1FAE5' },
  { id: 'lalamove', name: 'Lalamove', zh: 'Lalamove', en: 'Lalamove', ms: 'Lalamove', color: '#F97316', bg: '#FFEDD5' },
  { id: 'bonus', name: 'Bonus / Tips', zh: '奖励 / 小费', en: 'Bonus / Tips', ms: 'Bonus / Tip', color: '#D97706', bg: '#FEF3C7' },
  { id: 'other_income', name: 'Other', zh: '其他收入', en: 'Other Income', ms: 'Pendapatan Lain', color: '#475569', bg: '#EEF2F6' },
];

export const REMINDER_TYPES = [
  { id: 'oil_change', zh: '换机油', en: 'Oil Change', ms: 'Tukar Minyak Enjin' },
  { id: 'general_service', zh: '常规保养', en: 'General Service', ms: 'Servis Biasa' },
  { id: 'insurance', zh: '续车险', en: 'Insurance Renewal', ms: 'Perbaharui Insurans' },
  { id: 'road_tax', zh: '续路税', en: 'Road Tax Renewal', ms: 'Perbaharui Cukai Jalan' },
  { id: 'tires', zh: '轮胎换位/更换', en: 'Tire Service', ms: 'Servis Tayar' },
  { id: 'brake', zh: '检查刹车', en: 'Brake Check', ms: 'Semak Brek' },
  { id: 'battery', zh: '检查电瓶', en: 'Battery Check', ms: 'Semak Bateri' },
  { id: 'inspection', zh: '验车 / Puspakom', en: 'Inspection', ms: 'Pemeriksaan / Puspakom' },
  { id: 'custom', zh: '自定义提醒', en: 'Custom', ms: 'Tersuai' },
];

export const CATEGORY_COLOR_PALETTE = [
  '#0B7A75',
  '#2563EB',
  '#0EA5E9',
  '#059669',
  '#78AD0A',
  '#D97706',
  '#DC2626',
  '#E11D48',
  '#7C3AED',
  '#475569',
];

export const CURRENCIES = [
  { code: 'RM', symbol: 'RM', name: 'Malaysian Ringgit (MYR)' },
  { code: 'SGD', symbol: '$', name: 'Singapore Dollar ($)' },
];

export const CONSUMPTION_UNITS = [
  { id: 'km_l', label: 'km/L' },
  { id: 'l_100km', label: 'L/100km' },
];

export function getDefaultCategoryList(type = 'expense') {
  if (type === 'service') return SERVICE_CATEGORIES;
  if (type === 'income') return INCOME_PLATFORMS;
  return EXPENSE_CATEGORIES;
}

export function getOtherCategoryId(type = 'expense') {
  if (type === 'service') return 'other_service';
  if (type === 'income') return 'other_income';
  return 'other_expense';
}

export function getCategoryList(type = 'expense', customCategories = null) {
  const defaults = getDefaultCategoryList(type);
  const custom = customCategories?.[type];
  if (!Array.isArray(custom) || custom.length === 0) return defaults;
  const otherId = getOtherCategoryId(type);
  const hasOther = custom.some((c) => c.id === otherId);
  if (hasOther) return custom;
  const defaultOther = defaults.find((c) => c.id === otherId);
  return defaultOther ? [...custom, defaultOther] : custom;
}

export function getCategoryMeta(id, type = 'expense', lang = 'zh', customCategories = null, customLabel = '') {
  const list = getCategoryList(type, customCategories);
  const defaults = getDefaultCategoryList(type);
  const otherId = getOtherCategoryId(type);
  let found = list.find((c) => c.id === id);
  if (!found && (type === 'service' || type === 'expense')) {
    const fallbackList = getDefaultCategoryList(type === 'service' ? 'expense' : 'service');
    found = fallbackList.find((c) => c.id === id);
  }
  const pickBaseLabel = (item) =>
    lang === 'en'
      ? item.en || item.zh
      : lang === 'ms'
        ? item.ms || item.en || item.zh
        : item.zh || item.en;
  const matchesItemName = (item, lower) =>
    [item?.zh, item?.en, item?.ms, item?.name].some(
      (v) => String(v || '').trim().toLowerCase() === lower
    );

  const cleanCustom = String(customLabel || '').trim();
  const cleanLower = cleanCustom.toLowerCase();

  // If a legacy/imported record stored a default category's name verbatim as customLabel
  // (e.g. '手工费 / 人工' on 'workmanship' or 'other_service'), translate it cleanly in EN/BM.
  if (cleanCustom && (!found || found.id === otherId)) {
    const matchedDef = defaults.find((d) => d.id !== otherId && matchesItemName(d, cleanLower));
    if (matchedDef) {
      return { ...matchedDef, label: pickBaseLabel(matchedDef) };
    }
  }

  if (found) {
    const baseLabel = pickBaseLabel(found);
    if (cleanCustom) {
      const defForId = defaults.find((d) => d.id === found.id);
      if (matchesItemName(found, cleanLower) || (defForId && matchesItemName(defForId, cleanLower))) {
        return { ...found, label: baseLabel };
      }
    }
    return { ...found, label: cleanCustom || baseLabel };
  }
  const other = defaults.find((c) => c.id === otherId);
  return {
    id,
    color: other?.color || '#64748B',
    label: cleanCustom || id || (lang === 'en' ? 'Other' : lang === 'ms' ? 'Lain-lain' : '其他'),
  };
}

export function getPlatformMeta(id, lang = 'zh', customCategories = null, customLabel = '') {
  const list = getCategoryList('income', customCategories);
  const found = list.find((p) => p.id === id);
  const cleanCustom = String(customLabel || '').trim();
  if (found) {
    const baseLabel =
      lang === 'en'
        ? found.en || found.zh || found.name
        : lang === 'ms'
          ? found.ms || found.en || found.zh || found.name
          : found.zh || found.en || found.name;
    return { ...found, bg: found.bg || '#EEF2F6', label: cleanCustom || baseLabel };
  }
  return {
    id,
    color: '#475569',
    bg: '#EEF2F6',
    label: cleanCustom || id || (lang === 'en' ? 'Other' : lang === 'ms' ? 'Lain-lain' : '其他'),
  };
}

export function isNonTripIncomePlatform(id) {
  return id === 'bonus' || id === 'other_income';
}

export function getIncomeBreakdownEntries(record, lang = 'zh', customCategories = null) {
  if (!record) return [];
  if (Array.isArray(record.breakdown) && record.breakdown.length > 0) {
    return record.breakdown
      .filter((item) => item && Number(item.amount) > 0)
      .map((item) => {
        const meta = getPlatformMeta(item.platform, lang, customCategories, item.label || '');
        return {
          platform: item.platform,
          label: item.label || '',
          displayLabel: meta.label,
          color: meta.color,
          bg: meta.bg,
          amount: Number(item.amount) || 0,
          trips: Number(item.trips) || 0,
          hours: Number(item.hours) || 0,
        };
      });
  }
  const net = Number(record.netAmount) || 0;
  if (net <= 0 && !record.platform) return [];
  const meta = getPlatformMeta(record.platform, lang, customCategories, record.customLabel || '');
  return [
    {
      platform: record.platform,
      label: record.customLabel || '',
      displayLabel: meta.label,
      color: meta.color,
      bg: meta.bg,
      amount: net,
      trips: Number(record.trips) || 0,
      hours: Number(record.hours) || 0,
    },
  ];
}

export function getIncomeRecordTitle(record, lang = 'zh', customCategories = null) {
  if (!record) return lang === 'en' ? 'Income' : lang === 'ms' ? 'Pendapatan' : '收入';
  const entries = getIncomeBreakdownEntries(record, lang, customCategories);
  if (entries.length === 1) return entries[0].displayLabel;
  if (entries.length > 1) {
    return entries.map((e) => e.displayLabel).join(' · ');
  }
  if (record.platform === 'combined') {
    return lang === 'en' ? 'Daily Income' : lang === 'ms' ? 'Pendapatan Harian' : '当日收入汇总';
  }
  return getPlatformMeta(record.platform, lang, customCategories, record.customLabel).label;
}

export function getServiceBreakdownEntries(record, lang = 'zh', customCategories = null) {
  if (!record) return [];
  if (Array.isArray(record.breakdown) && record.breakdown.length > 0) {
    return record.breakdown
      .filter((item) => item && Number(item.amount) > 0)
      .map((item) => {
        const catId = item.category || 'other_service';
        const customLbl = item.label || '';
        const meta = getCategoryMeta(catId, 'service', lang, customCategories, customLbl);
        return {
          category: catId,
          label: customLbl,
          displayLabel: meta.label,
          color: meta.color,
          amount: Number(item.amount) || 0,
        };
      });
  }
  const amt = Number(record.amount) || 0;
  if (amt <= 0 && !record.category) return [];
  const meta = getCategoryMeta(record.category || 'other_service', 'service', lang, customCategories, record.customLabel || '');
  return [
    {
      category: record.category || 'other_service',
      label: record.customLabel || '',
      displayLabel: meta.label,
      color: meta.color,
      amount: amt,
    },
  ];
}

export function getServiceRecordTitle(record, lang = 'zh', customCategories = null) {
  if (!record) return lang === 'en' ? 'Service' : lang === 'ms' ? 'Servis' : '保养维修';
  const entries = getServiceBreakdownEntries(record, lang, customCategories);
  if (entries.length === 1) return entries[0].displayLabel;
  if (entries.length > 1) {
    return entries.map((e) => e.displayLabel).join(' · ');
  }
  if (record.category === 'combined') {
    return lang === 'en' ? 'Service Summary' : lang === 'ms' ? 'Ringkasan Servis' : '保养维修汇总';
  }
  return getCategoryMeta(record.category, 'service', lang, customCategories, record.customLabel).label;
}

export function comparePinnedPlaces(a, b) {
  const pa = Number(a?.pinnedAt || (a?.pinned ? 1 : 0));
  const pb = Number(b?.pinnedAt || (b?.pinned ? 1 : 0));
  if (pb !== pa) return pb - pa;
  return String(a?.name || '').localeCompare(String(b?.name || ''));
}

export function getReminderKind(reminder) {
  if (!reminder) return 'service';
  if (reminder.kind === 'expense' || reminder.kind === 'service') return reminder.kind;
  if (
    reminder.type === 'insurance' ||
    reminder.type === 'road_tax' ||
    reminder.type === 'inspection'
  ) {
    return 'expense';
  }
  return 'service';
}

export function getReminderTypeLabel(id, lang = 'zh', customCategories = null, kind = '') {
  const found = REMINDER_TYPES.find((r) => r.id === id);
  if (found) {
    if (lang === 'en') return found.en;
    if (lang === 'ms') return found.ms || found.en;
    return found.zh;
  }
  if (!id) return '';
  if (kind === 'service' || kind === 'expense') {
    return getCategoryMeta(id, kind, lang, customCategories).label;
  }
  const srv = getCategoryMeta(id, 'service', lang, customCategories);
  if (srv && srv.id === id) return srv.label;
  const exp = getCategoryMeta(id, 'expense', lang, customCategories);
  if (exp && exp.id === id) return exp.label;
  return id;
}

/**
 * Extracts custom (other_service / other_expense) names from expense/service records
 * and merges any missing entries into customCategories right before the protected "Other" item.
 */
export function mergeCustomCategoriesFromExpenses(records = [], customCategories = null, idFactory = (p) => `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`) {
  const base = customCategories && typeof customCategories === 'object' ? { ...customCategories } : {};
  const lists = {
    service: [...getCategoryList('service', base)],
    expense: [...getCategoryList('expense', base)],
  };
  let addedCount = 0;

  const GENERIC_OTHER_NAMES = new Set(['其他', '其它', 'other', 'others', 'lain-lain', 'lain']);

  const ensureName = (type, rawName) => {
    const clean = String(rawName || '').trim();
    if (!clean) return;
    const lower = clean.toLowerCase();
    if (GENERIC_OTHER_NAMES.has(lower)) return;
    const list = lists[type];
    const exists = list.some((c) =>
      [c.id, c.zh, c.en, c.ms, c.name].some((v) => String(v || '').trim().toLowerCase() === lower)
    );
    if (exists) return;

    const otherId = getOtherCategoryId(type);
    const color = CATEGORY_COLOR_PALETTE[list.length % CATEGORY_COLOR_PALETTE.length] || '#0B7A75';
    const newItem = {
      id: idFactory('cat'),
      zh: clean,
      en: clean,
      ms: clean,
      color,
    };
    const otherIdx = list.findIndex((c) => c.id === otherId);
    if (otherIdx >= 0) {
      list.splice(otherIdx, 0, newItem);
    } else {
      list.push(newItem);
    }
    addedCount += 1;
  };

  (records || []).forEach((rec) => {
    if (!rec) return;
    const type = rec.type === 'service' ? 'service' : 'expense';
    const otherId = getOtherCategoryId(type);
    if (type === 'service') {
      if (Array.isArray(rec.breakdown) && rec.breakdown.length > 0) {
        rec.breakdown.forEach((it) => {
          if (it?.category === otherId && it?.label) {
            ensureName('service', it.label);
          }
        });
      } else if (rec.category === otherId && rec.customLabel) {
        ensureName('service', rec.customLabel);
      }
    } else if (rec.category === otherId && rec.customLabel) {
      ensureName('expense', rec.customLabel);
    }
  });

  if (addedCount === 0) {
    return { nextCategories: customCategories, addedCount: 0 };
  }
  return {
    nextCategories: {
      ...base,
      service: lists.service,
      expense: lists.expense,
    },
    addedCount,
  };
}

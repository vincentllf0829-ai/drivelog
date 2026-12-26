export const FUEL_TYPES = [
  { id: 'RON95', label: 'RON95', zh: 'RON95 汽油', en: 'RON95 Petrol' },
  { id: 'RON97', label: 'RON97', zh: 'RON97 汽油', en: 'RON97 Petrol' },
  { id: 'RON100', label: 'RON100', zh: 'RON100 汽油', en: 'RON100 Petrol' },
  { id: 'Diesel B10', label: 'Diesel B10', zh: 'Diesel Euro 5 B10', en: 'Diesel Euro 5 B10' },
  { id: 'Diesel B20', label: 'Diesel B20', zh: 'Diesel Euro 5 B20', en: 'Diesel Euro 5 B20' },
  { id: 'Diesel B7', label: 'Diesel B7', zh: 'Diesel Euro 5 B7', en: 'Diesel Euro 5 B7' },
  { id: 'EV', label: 'EV', zh: '纯电 (kWh)', en: 'Electric (kWh)' },
  { id: 'Other', label: 'Other', zh: '其他', en: 'Other' },
];

export function getFuelTagClass(fuelType = '') {
  const s = String(fuelType || '').toLowerCase().replace(/\s+/g, '');
  if (s.includes('ron95')) return 'fuel-ron95';
  if (s.includes('ron97')) return 'fuel-ron97';
  if (s.includes('ron100')) return 'fuel-ron100';
  if (s.includes('diesel')) return 'fuel-diesel';
  return '';
}

export const GAS_STATIONS = [
  'Petronas',
  'Shell',
  'Petron',
  'Caltex',
  'BHPetrol',
  'Other',
];

export const EXPENSE_CATEGORIES = [
  { id: 'toll', zh: '过路费 / Toll', en: 'Toll / TNG', color: '#2563EB' },
  { id: 'parking', zh: '停车费', en: 'Parking', color: '#0EA5E9' },
  { id: 'car_wash', zh: '洗车美容', en: 'Car Wash', color: '#06B6D4' },
  { id: 'insurance', zh: '车险', en: 'Insurance', color: '#0B7A75' },
  { id: 'road_tax', zh: '路税', en: 'Road Tax', color: '#14B8A6' },
  { id: 'summons', zh: '罚款', en: 'Summons / Fine', color: '#DC2626' },
  { id: 'accessories', zh: '车品配件', en: 'Accessories', color: '#D97706' },
  { id: 'financing', zh: '车贷 / 月供', en: 'Financing', color: '#475569' },
  { id: 'other_expense', zh: '其他费用', en: 'Other Expense', color: '#64748B' },
];

export const SERVICE_CATEGORIES = [
  { id: 'oil_change', zh: '换机油', en: 'Engine Oil', color: '#475569' },
  { id: 'general_service', zh: '常规保养', en: 'General Service', color: '#334155' },
  { id: 'tires', zh: '轮胎更换', en: 'Tires', color: '#1E293B' },
  { id: 'alignment', zh: '定位动平衡', en: 'Alignment & Balancing', color: '#64748B' },
  { id: 'brake', zh: '刹车系统', en: 'Brakes', color: '#DC2626' },
  { id: 'battery', zh: '蓄电池', en: 'Battery', color: '#D97706' },
  { id: 'aircond', zh: '空调保养', en: 'Aircond Service', color: '#0EA5E9' },
  { id: 'filter', zh: '三滤更换', en: 'Filters', color: '#0B7A75' },
  { id: 'wipers', zh: '雨刷 / 灯泡', en: 'Wipers / Bulbs', color: '#06B6D4' },
  { id: 'inspection', zh: '验车 / Puspakom', en: 'Inspection', color: '#059669' },
  { id: 'repair', zh: '故障维修', en: 'Repair', color: '#E11D48' },
  { id: 'other_service', zh: '其他保养', en: 'Other Service', color: '#64748B' },
];

export const INCOME_PLATFORMS = [
  { id: 'grab', name: 'Grab', zh: 'Grab', en: 'Grab', color: '#00B14F', bg: '#E6F7EE' },
  { id: 'indrive', name: 'inDrive', zh: 'inDrive', en: 'inDrive', color: '#78AD0A', bg: '#F2F8E3' },
  { id: 'airasia', name: 'AirAsia Ride', zh: 'AirAsia Ride', en: 'AirAsia Ride', color: '#E53935', bg: '#FCEAEA' },
  { id: 'maxim', name: 'Maxim', zh: 'Maxim', en: 'Maxim', color: '#D97706', bg: '#FEF3C7' },
  { id: 'bolt', name: 'Bolt', zh: 'Bolt', en: 'Bolt', color: '#10B981', bg: '#D1FAE5' },
  { id: 'lalamove', name: 'Lalamove', zh: 'Lalamove', en: 'Lalamove', color: '#F97316', bg: '#FFEDD5' },
  { id: 'bonus', name: 'Bonus / Tips', zh: '奖励 / 小费', en: 'Bonus / Tips', color: '#D97706', bg: '#FEF3C7' },
  { id: 'other_income', name: 'Other', zh: '其他收入', en: 'Other Income', color: '#475569', bg: '#EEF2F6' },
];

export const PAYMENT_METHODS = [
  { id: 'tng', zh: 'TNG eWallet', en: 'TNG eWallet' },
  { id: 'duitnow', zh: 'DuitNow QR', en: 'DuitNow QR' },
  { id: 'card', zh: '银行卡', en: 'Card' },
  { id: 'cash', zh: '现金', en: 'Cash' },
  { id: 'fleet_card', zh: '油卡', en: 'Fleet Card' },
];

export const REMINDER_TYPES = [
  { id: 'oil_change', zh: '换机油', en: 'Oil Change' },
  { id: 'general_service', zh: '常规保养', en: 'General Service' },
  { id: 'insurance', zh: '续车险', en: 'Insurance Renewal' },
  { id: 'road_tax', zh: '续路税', en: 'Road Tax Renewal' },
  { id: 'tires', zh: '轮胎换位/更换', en: 'Tire Service' },
  { id: 'brake', zh: '检查刹车', en: 'Brake Check' },
  { id: 'battery', zh: '检查电瓶', en: 'Battery Check' },
  { id: 'inspection', zh: '验车 / Puspakom', en: 'Inspection' },
  { id: 'custom', zh: '自定义提醒', en: 'Custom' },
];

export const VEHICLE_COLORS = [
  '#0B7A75',
  '#1D4ED8',
  '#334155',
  '#B45309',
  '#BE123C',
  '#047857',
  '#4338CA',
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
  const found = list.find((c) => c.id === id);
  const cleanCustom = String(customLabel || '').trim();
  if (found) {
    const baseLabel = lang === 'en' ? (found.en || found.zh) : (found.zh || found.en);
    return { ...found, label: cleanCustom || baseLabel };
  }
  const other = getDefaultCategoryList(type).find((c) => c.id === getOtherCategoryId(type));
  return {
    id,
    color: other?.color || '#64748B',
    label: cleanCustom || id || (lang === 'en' ? 'Other' : '其他'),
  };
}

export function getPlatformMeta(id, lang = 'zh', customCategories = null, customLabel = '') {
  const list = getCategoryList('income', customCategories);
  const found = list.find((p) => p.id === id);
  const cleanCustom = String(customLabel || '').trim();
  if (found) {
    const baseLabel = lang === 'en' ? (found.en || found.zh || found.name) : (found.zh || found.en || found.name);
    return { ...found, bg: found.bg || '#EEF2F6', label: cleanCustom || baseLabel };
  }
  return {
    id,
    color: '#475569',
    bg: '#EEF2F6',
    label: cleanCustom || id || (lang === 'en' ? 'Other' : '其他'),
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
  if (!record) return lang === 'en' ? 'Income' : '收入';
  const entries = getIncomeBreakdownEntries(record, lang, customCategories);
  if (entries.length === 1) return entries[0].displayLabel;
  if (entries.length > 1) {
    return entries.map((e) => e.displayLabel).join(' · ');
  }
  if (record.platform === 'combined') {
    return lang === 'en' ? 'Daily Income' : '当日收入汇总';
  }
  return getPlatformMeta(record.platform, lang, customCategories, record.customLabel).label;
}

export function getReminderTypeLabel(id, lang = 'zh') {
  const found = REMINDER_TYPES.find((r) => r.id === id);
  return found ? (lang === 'en' ? found.en : found.zh) : id;
}

export function getPaymentLabel(id, lang = 'zh') {
  const found = PAYMENT_METHODS.find((p) => p.id === id);
  return found ? (lang === 'en' ? found.en : found.zh) : id;
}

import { useState, useMemo, useEffect, useRef, lazy, Suspense } from 'react';
import { X, Trash2, Gauge, ChevronRight, ChevronDown, ChevronUp, LocateFixed, MapPin, Store, Map as MapIcon, Loader2, Plus, Calculator } from 'lucide-react';
import {
  CATEGORY_COLOR_PALETTE,
  DEFAULT_HIDDEN_INCOME_PLATFORMS,
  EXPENSE_CATEGORIES,
  FUEL_TYPES,
  SERVICE_CATEGORIES,
  getCategoryList,
  getCategoryMeta,
  getOtherCategoryId,
  getReminderKind,
  isNonTripIncomePlatform,
} from '../constants';
import { uid } from '../db';
import { todayIso, currentTimeStr, formatEconomy, formatDuration, getEconomyUnitLabel, getCurrencySymbol, normalizeTimeKey } from '../utils/calculations';
import {
  buildGoogleMapsUrl,
  detectCurrentPosition,
  distanceMeters,
  formatDistance,
  formatStationDisplayName,
  hasCoords,
  reverseGeocode,
  scanNearbyFuelStationsWithMeta,
} from '../utils/maps';
import StationLogo from './StationLogo';
import CustomSelect from './CustomSelect';
import PlacesManagerModal from './PlacesManagerModal';
import ReceiptPicker from './ReceiptGallery';
import ConfirmDialog from './ConfirmDialog';
import DatePickerField from './DatePickerField';
import TimePickerField from './TimePickerField';
import DurationPickerField from './DurationPickerField';
import CategoryPickerSheet from './CategoryPickerSheet';

const MapPickerModal = lazy(() => import('./MapPickerModal'));

const COMMON_PILL_LIMIT = 8;
const BUILTIN_EXPENSE_IDS = new Set(EXPENSE_CATEGORIES.map((c) => c.id));
const BUILTIN_SERVICE_IDS = new Set(SERVICE_CATEGORIES.map((c) => c.id));

const AUTO_LOCATE_CACHE_TTL_MS = 5 * 60 * 1000;
const AUTO_LOCATE_CACHE_RADIUS_M = 100;
const autoLocateCache = {
  strict: null,
  wide: null,
};

function findLatestRefuel(list = [], fuelTypeFilter = null) {
  const candidates = fuelTypeFilter
    ? list.filter((r) => r.fuelType === fuelTypeFilter && Number(r.pricePerLiter) > 0)
    : list.filter((r) => r.fuelType || Number(r.pricePerLiter) > 0);
  if (candidates.length === 0) return null;
  return [...candidates].sort((a, b) => {
    const ka = `${a.date || ''}T${normalizeTimeKey(a.time)}`;
    const kb = `${b.date || ''}T${normalizeTimeKey(b.time)}`;
    if (kb !== ka) return kb.localeCompare(ka);
    return (Number(b.odometer) || 0) - (Number(a.odometer) || 0);
  })[0];
}

export default function RecordFormModal({
  recordType,
  initialRecord,
  activeVehicle,
  lastOdometer = 0,
  allReceipts = [],
  places = [],
  recentRefuels = [],
  vehicleRefuels = [],
  settings,
  lang,
  t,
  onSave,
  onDelete,
  onSavePlace,
  onDeletePlace,
  onSyncHistoryPlaces,
  onManagePlaces,
  onSaveCategories,
  onSaveHiddenPlatforms,
  onClose,
}) {
  const isEdit = Boolean(initialRecord?.id);
  const currency = getCurrencySymbol(settings.currency || 'RM');
  const fuelUnit = settings.fuelUnit || 'km_l';
  const customCategories = settings.categories || null;
  const tr = (zh, en, ms) => (lang === 'en' ? en : lang === 'ms' ? ms : zh);

  // Remember last fuel grade & price per liter from previous refuels
  const lastRefuel = useMemo(
    () => (recordType === 'refuel' ? findLatestRefuel(recentRefuels) : null),
    [recordType, recentRefuels]
  );

  // Common fields
  const [date, setDate] = useState(initialRecord?.date || todayIso());
  const [time, setTime] = useState(initialRecord?.time || currentTimeStr());
  const [odometer, setOdometer] = useState(
    initialRecord?.odometer !== undefined && initialRecord?.odometer !== ''
      ? String(initialRecord.odometer)
      : ''
  );
  const [notes, setNotes] = useState(initialRecord?.notes || '');

  // Refuel fields
  const [fuelType, setFuelType] = useState(
    initialRecord?.fuelType || lastRefuel?.fuelType || activeVehicle?.fuelType || 'RON95'
  );
  const [liters, setLiters] = useState(initialRecord?.liters ? String(initialRecord.liters) : '');
  const [pricePerLiter, setPricePerLiter] = useState(() => {
    if (initialRecord?.pricePerLiter) return String(initialRecord.pricePerLiter);
    if (recordType !== 'refuel') return '';
    if (lastRefuel?.pricePerLiter && Number(lastRefuel.pricePerLiter) > 0) {
      return String(lastRefuel.pricePerLiter);
    }
    return '';
  });
  const [totalCost, setTotalCost] = useState(
    initialRecord?.totalCost ? String(initialRecord.totalCost) : ''
  );
  const [station, setStation] = useState(initialRecord?.station || '');
  const [stationAddress, setStationAddress] = useState(initialRecord?.stationAddress || '');
  const [lat, setLat] = useState(initialRecord?.lat ?? '');
  const [lng, setLng] = useState(initialRecord?.lng ?? '');
  const [fullTank, setFullTank] = useState(initialRecord?.fullTank !== false);
  const [missedPrevious, setMissedPrevious] = useState(Boolean(initialRecord?.missedPrevious));
  const [stationPickerOpen, setStationPickerOpen] = useState(false);
  const [autoLocateState, setAutoLocateState] = useState({ status: 'idle', detail: '' });

  const isMountedRef = useRef(true);
  const locatingRef = useRef(false);
  const autoLocateTriggeredRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Detect gas station within 100m (with duplicate-request lock and 5-min / 100m memory cache)
  const detectStationWithin100m = async (strict100m = true) => {
    if (locatingRef.current) return;
    locatingRef.current = true;
    setAutoLocateState({ status: 'locating', detail: '' });
    try {
      const pos = await detectCurrentPosition(7000);
      if (!isMountedRef.current) return;

      const savedStations = places.filter((p) => p.kind === 'station' && hasCoords(p));
      const savedNearby = savedStations
        .map((p) => ({
          name: p.name,
          address: p.address || '',
          lat: Number(p.lat),
          lng: Number(p.lng),
          dist: distanceMeters(pos.lat, pos.lng, Number(p.lat), Number(p.lng)),
          source: 'saved',
        }))
        .sort((a, b) => a.dist - b.dist);

      const radius = strict100m ? 100 : 2500;
      const hitSaved = savedNearby.find((p) => p.dist <= radius);
      if (hitSaved) {
        setStation(hitSaved.name);
        setStationAddress(hitSaved.address);
        setLat(hitSaved.lat);
        setLng(hitSaved.lng);
        setAutoLocateState({ status: 'found', detail: formatDistance(hitSaved.dist) });
        return;
      }

      const cacheKey = strict100m ? 'strict' : 'wide';
      const cached = autoLocateCache[cacheKey];
      const now = Date.now();
      if (
        cached &&
        cached.lang === lang &&
        now - cached.timestamp <= AUTO_LOCATE_CACHE_TTL_MS &&
        distanceMeters(pos.lat, pos.lng, cached.lat, cached.lng) <= AUTO_LOCATE_CACHE_RADIUS_M
      ) {
        if (cached.status === 'found' && cached.station) {
          const liveDist = distanceMeters(pos.lat, pos.lng, cached.station.lat, cached.station.lng);
          setStation(cached.station.name);
          setStationAddress(cached.station.address);
          setLat(cached.station.lat);
          setLng(cached.station.lng);
          setAutoLocateState({ status: 'found', detail: formatDistance(liveDist) });
        } else {
          setAutoLocateState({ status: 'none', detail: '' });
        }
        return;
      }

      const [scanRes, addr] = await Promise.all([
        scanNearbyFuelStationsWithMeta(pos.lat, pos.lng, strict100m ? 250 : 2500, lang),
        reverseGeocode(pos.lat, pos.lng, lang),
      ]);
      if (!isMountedRef.current) return;

      const rawOsm = scanRes?.stations || [];
      const osmInRange = rawOsm
        .filter((st) => st.dist <= radius)
        .map((st) => {
          const road = st.road || (st.dist <= 600 ? addr.road : '');
          const fullAddr = st.address || (st.dist <= 600 ? addr.address : '');
          return {
            name: formatStationDisplayName(st.rawName || st.name, st.brand, road),
            address: fullAddr,
            lat: st.lat,
            lng: st.lng,
            dist: st.dist,
          };
        });

      if (osmInRange.length > 0) {
        const best = osmInRange[0];
        autoLocateCache[cacheKey] = {
          lat: pos.lat,
          lng: pos.lng,
          lang,
          timestamp: Date.now(),
          status: 'found',
          station: best,
        };
        setStation(best.name);
        setStationAddress(best.address);
        setLat(best.lat);
        setLng(best.lng);
        setAutoLocateState({ status: 'found', detail: formatDistance(best.dist) });
      } else {
        if (scanRes?.anyOk) {
          autoLocateCache[cacheKey] = {
            lat: pos.lat,
            lng: pos.lng,
            lang,
            timestamp: Date.now(),
            status: 'none',
            station: null,
          };
        }
        setAutoLocateState({ status: 'none', detail: '' });
      }
    } catch {
      if (isMountedRef.current) {
        setAutoLocateState({ status: 'none', detail: '' });
      }
    } finally {
      locatingRef.current = false;
    }
  };

  // Auto-detect gas station within 100m when clicking "Add Refuel"
  useEffect(() => {
    if (recordType !== 'refuel' || isEdit || initialRecord?.station) return undefined;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled || autoLocateTriggeredRef.current) return;
      autoLocateTriggeredRef.current = true;
      detectStationWithin100m(true);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track the 2 most recently user-edited fuel fields so auto-calc never overwrites the anchor field
  const manualFuelOrderRef = useRef(isEdit ? ['liters', 'pricePerLiter'] : []);

  const touchManualFuelField = (field, val) => {
    const num = parseFloat(val);
    const hasVal = String(val ?? '').trim() !== '' && isFinite(num) && num > 0;
    const rest = manualFuelOrderRef.current.filter((f) => f !== field);
    manualFuelOrderRef.current = hasVal ? [field, ...rest].slice(0, 2) : rest;
  };

  // Remember last price when user switches fuel grade in a new refuel record
  const handleFuelTypeChange = (nextFuel) => {
    const prevWasEv = fuelType === 'EV';
    const nextIsEv = nextFuel === 'EV';
    setFuelType(nextFuel);
    if (!isEdit) {
      const matched = findLatestRefuel(recentRefuels, nextFuel);
      if (matched?.pricePerLiter && Number(matched.pricePerLiter) > 0) {
        const ppl = Number(matched.pricePerLiter);
        setPricePerLiter(String(ppl));
        const l = parseFloat(liters);
        const tot = parseFloat(totalCost);
        const totIdx = manualFuelOrderRef.current.indexOf('totalCost');
        const litIdx = manualFuelOrderRef.current.indexOf('liters');
        const preferTotalAnchor = tot > 0 && totIdx !== -1 && (litIdx === -1 || totIdx < litIdx);
        if (preferTotalAnchor) {
          setLiters((tot / ppl).toFixed(2));
        } else if (l > 0) {
          setTotalCost((l * ppl).toFixed(2));
        } else if (tot > 0) {
          setLiters((tot / ppl).toFixed(2));
        }
      } else if (nextIsEv && !prevWasEv) {
        setPricePerLiter('');
        touchManualFuelField('pricePerLiter', '');
      } else if (prevWasEv && !nextIsEv) {
        setPricePerLiter('');
        touchManualFuelField('pricePerLiter', '');
      }
    }
  };

  // Expense fields
  const [category, setCategory] = useState(
    initialRecord?.category || 'toll'
  );
  const [amount, setAmount] = useState(initialRecord?.amount ? String(initialRecord.amount) : '');
  const [vendor, setVendor] = useState(initialRecord?.vendor || '');
  const [customLabel, setCustomLabel] = useState(initialRecord?.customLabel || '');
  const [vendorMapPickerOpen, setVendorMapPickerOpen] = useState(false);
  const [vendorPickerOpen, setVendorPickerOpen] = useState(false);

  const renderVendorPickerField = (btnId) => {
    const mapsHref = buildGoogleMapsUrl(vendor, {
      lat,
      lng,
      mapsUrl: initialRecord?.mapsUrl || '',
    });
    return (
      <div className="field">
        <label className="field-label">{t('vendor')}</label>
        <div className="input-with-action">
          <button
            type="button"
            id={btnId}
            className="brand-select-btn"
            style={{ flex: 1, minWidth: 0, overflow: 'hidden', minHeight: 44, height: 44, padding: '0 10px' }}
            onClick={() => setVendorPickerOpen(true)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1, overflow: 'hidden' }}>
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: 'var(--accent-soft)',
                  color: 'var(--accent)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Store size={16} />
              </span>
              <span
                style={{
                  fontSize: 13.5,
                  fontWeight: vendor ? 700 : 500,
                  color: vendor ? 'var(--text)' : 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  minWidth: 0,
                }}
              >
                {vendor || t('pickStorePh')}
              </span>
            </span>
            <ChevronRight size={17} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          </button>

          <button
            type="button"
            className="locate-btn"
            onClick={() => setVendorMapPickerOpen(true)}
            title={t('pickOnMapBtn')}
            aria-label={t('pickOnMapBtn')}
          >
            <MapIcon size={17} />
          </button>

          <a
            href={mapsHref || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className={`maps-action-btn icon-only ${!mapsHref ? 'disabled' : ''}`}
            title={t('openInMaps')}
            aria-label={t('openInMaps')}
            onClick={(e) => {
              if (!mapsHref) e.preventDefault();
            }}
          >
            <MapPin size={16} />
          </a>
        </div>
      </div>
    );
  };

  // Service fields (multi-category + multiple custom items combined into ONE record)
  const expenseCategories = useMemo(
    () => getCategoryList('expense', customCategories),
    [customCategories]
  );
  const otherExpenseId = getOtherCategoryId('expense');
  const regularExpenseCategories = useMemo(
    () => expenseCategories.filter((c) => c.id !== otherExpenseId),
    [expenseCategories, otherExpenseId]
  );
  const visibleExpenseCategories = useMemo(() => {
    const head = regularExpenseCategories.slice(0, COMMON_PILL_LIMIT);
    const headIds = new Set(head.map((c) => c.id));
    if (category && category !== otherExpenseId && !headIds.has(category)) {
      const activeExtra = regularExpenseCategories.find((c) => c.id === category);
      if (activeExtra) return [...head, activeExtra];
    }
    return head;
  }, [regularExpenseCategories, category, otherExpenseId]);
  const expenseHiddenCount = Math.max(
    0,
    regularExpenseCategories.length - visibleExpenseCategories.length
  );
  const [expensePickerOpen, setExpensePickerOpen] = useState(false);
  const [saveExpenseCustomToCat, setSaveExpenseCustomToCat] = useState(true);

  const serviceCategories = useMemo(
    () => getCategoryList('service', customCategories),
    [customCategories]
  );
  const otherServiceId = getOtherCategoryId('service');
  const regularServiceCategories = useMemo(
    () => serviceCategories.filter((c) => c.id !== otherServiceId),
    [serviceCategories, otherServiceId]
  );

  const [selectedServiceIds, setSelectedServiceIds] = useState(() => {
    if (recordType !== 'service' || !initialRecord) return [];
    if (Array.isArray(initialRecord.breakdown) && initialRecord.breakdown.length > 0) {
      const seen = new Set();
      initialRecord.breakdown.forEach((it) => {
        if (it?.category && it.category !== otherServiceId && (initialRecord.__fromReminder || Number(it.amount) > 0)) {
          seen.add(it.category);
        }
      });
      return Array.from(seen);
    }
    if (
      initialRecord.category &&
      initialRecord.category !== otherServiceId &&
      initialRecord.category !== 'combined'
    ) {
      return [initialRecord.category];
    }
    return [];
  });

  const [serviceAmounts, setServiceAmounts] = useState(() => {
    const map = {};
    if (recordType !== 'service' || !initialRecord) return map;
    if (Array.isArray(initialRecord.breakdown) && initialRecord.breakdown.length > 0) {
      initialRecord.breakdown.forEach((it) => {
        if (it?.category && it.category !== otherServiceId && Number(it.amount) > 0) {
          const prev = parseFloat(map[it.category]) || 0;
          map[it.category] = String(Number((prev + Number(it.amount)).toFixed(2)));
        }
      });
    } else if (
      initialRecord.category &&
      initialRecord.category !== otherServiceId &&
      initialRecord.category !== 'combined' &&
      Number(initialRecord.amount) > 0
    ) {
      map[initialRecord.category] = String(initialRecord.amount);
    }
    return map;
  });

  const [serviceCustomItems, setServiceCustomItems] = useState(() => {
    if (recordType !== 'service' || !initialRecord) return [];
    if (Array.isArray(initialRecord.breakdown) && initialRecord.breakdown.length > 0) {
      return initialRecord.breakdown
        .filter((it) => it?.category === otherServiceId && Number(it.amount) > 0)
        .map((it, idx) => ({
          key: `sci-init-${idx}`,
          label: it.label || '',
          amount: String(it.amount),
          saveToCat: true,
        }));
    }
    if (initialRecord.category === otherServiceId && Number(initialRecord.amount) > 0) {
      return [
        {
          key: 'sci-init-0',
          label: initialRecord.customLabel || '',
          amount: String(initialRecord.amount),
          saveToCat: true,
        },
      ];
    }
    return [];
  });

  const toggleServiceCategory = (catId) => {
    setSelectedServiceIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
    clearErrors('serviceAny');
  };

  const setServiceCategoryAmount = (catId, val) => {
    setServiceAmounts((prev) => ({ ...prev, [catId]: val }));
    clearErrors('serviceAny');
  };

  const addServiceCustomItem = () => {
    setServiceCustomItems((prev) => [
      ...prev,
      { key: uid('sci'), label: '', amount: '', saveToCat: true },
    ]);
    clearErrors('serviceAny');
  };

  const updateServiceCustomItem = (key, field, val) => {
    setServiceCustomItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, [field]: val } : item))
    );
    clearErrors('serviceAny');
  };

  const removeServiceCustomItem = (key) => {
    setServiceCustomItems((prev) => prev.filter((item) => item.key !== key));
  };

  const serviceSummary = useMemo(() => {
    const filled = [];
    selectedServiceIds.forEach((catId) => {
      const amt = parseFloat(serviceAmounts[catId]) || 0;
      if (amt > 0) {
        const meta = getCategoryMeta(catId, 'service', lang, customCategories, '');
        filled.push({
          key: `cat-${catId}`,
          category: catId,
          label: '',
          displayLabel: meta.label,
          color: meta.color,
          amount: amt,
        });
      }
    });
    serviceCustomItems.forEach((item) => {
      const amt = parseFloat(item.amount) || 0;
      if (amt > 0) {
        const cleanLabel = item.label.trim();
        const meta = getCategoryMeta(otherServiceId, 'service', lang, customCategories, cleanLabel);
        filled.push({
          key: item.key,
          category: otherServiceId,
          label: cleanLabel,
          displayLabel: meta.label,
          color: meta.color,
          amount: amt,
        });
      }
    });
    const totalAmount = filled.reduce((sum, it) => sum + it.amount, 0);
    return { filled, totalAmount };
  }, [selectedServiceIds, serviceAmounts, serviceCustomItems, lang, customCategories, otherServiceId]);

  const visibleServiceCategories = useMemo(() => {
    const head = regularServiceCategories.slice(0, COMMON_PILL_LIMIT);
    const headIds = new Set(head.map((c) => c.id));
    const extras = regularServiceCategories.filter(
      (c) => selectedServiceIds.includes(c.id) && !headIds.has(c.id)
    );
    return [...head, ...extras];
  }, [regularServiceCategories, selectedServiceIds]);
  const serviceHiddenCount = Math.max(
    0,
    regularServiceCategories.length - visibleServiceCategories.length
  );
  const [servicePickerOpen, setServicePickerOpen] = useState(false);

  // Income fields (multi-platform combined into ONE record)
  const incomePlatforms = useMemo(
    () => getCategoryList('income', customCategories),
    [customCategories]
  );

  const ridePlatforms = useMemo(
    () => incomePlatforms.filter((p) => !isNonTripIncomePlatform(p.id)),
    [incomePlatforms]
  );

  // Remember which platform cards user dismissed via "×" (persisted in settings.hiddenIncomePlatforms)
  const [hiddenPlatformIds, setHiddenPlatformIds] = useState(() =>
    Array.isArray(settings.hiddenIncomePlatforms)
      ? settings.hiddenIncomePlatforms
      : DEFAULT_HIDDEN_INCOME_PLATFORMS
  );

  // Platforms already present in the edited record stay visible so historical amounts are never hidden
  const initialIncomePlatformIds = useMemo(() => {
    const s = new Set();
    if (recordType === 'income' && initialRecord) {
      if (Array.isArray(initialRecord.breakdown)) {
        initialRecord.breakdown.forEach((it) => {
          if (it?.platform && Number(it.amount) > 0) s.add(it.platform);
        });
      } else if (initialRecord.platform && initialRecord.platform !== 'combined') {
        s.add(initialRecord.platform);
      }
    }
    return s;
  }, [recordType, initialRecord]);

  const visibleRidePlatforms = useMemo(
    () =>
      ridePlatforms.filter(
        (p) => !hiddenPlatformIds.includes(p.id) || initialIncomePlatformIds.has(p.id)
      ),
    [ridePlatforms, hiddenPlatformIds, initialIncomePlatformIds]
  );

  const hiddenRidePlatforms = useMemo(
    () =>
      ridePlatforms.filter(
        (p) => hiddenPlatformIds.includes(p.id) && !initialIncomePlatformIds.has(p.id)
      ),
    [ridePlatforms, hiddenPlatformIds, initialIncomePlatformIds]
  );

  const handleHidePlatform = (platId) => {
    // Clear draft inputs for dismissed card so hidden values aren't silently included in total
    updateIncomeEntry(platId, { amount: '', trips: '', hours: '', label: '' });
    clearErrors('incomeAny', `trips_${platId}`);
    const nextHidden = Array.from(new Set([...hiddenPlatformIds, platId]));
    setHiddenPlatformIds(nextHidden);
    onSaveHiddenPlatforms?.(nextHidden);
    setIncomeSlideIdx((prev) => Math.max(0, Math.min(prev, Math.max(0, visibleRidePlatforms.length - 1))));
  };

  const handleRestorePlatform = (platId) => {
    const nextHidden = hiddenPlatformIds.filter((id) => id !== platId);
    setHiddenPlatformIds(nextHidden);
    onSaveHiddenPlatforms?.(nextHidden);
    const nextList = ridePlatforms.filter(
      (p) => !nextHidden.includes(p.id) || initialIncomePlatformIds.has(p.id)
    );
    const targetIdx = nextList.findIndex((p) => p.id === platId);
    if (targetIdx >= 0) {
      setTimeout(() => scrollIncomeSlide(targetIdx), 70);
    }
  };

  const extraPlatforms = useMemo(
    () => incomePlatforms.filter((p) => isNonTripIncomePlatform(p.id)),
    [incomePlatforms]
  );

  const incomeCarouselRef = useRef(null);
  const incomeCarouselRafRef = useRef(null);
  const [incomeSlideIdx, setIncomeSlideIdx] = useState(0);
  const [addingCustomPlat, setAddingCustomPlat] = useState(false);
  const [customPlatName, setCustomPlatName] = useState('');
  const [customPlatError, setCustomPlatError] = useState('');

  const scrollIncomeSlide = (idx) => {
    const el = incomeCarouselRef.current;
    if (!el) return;
    const slides = el.querySelectorAll('.income-platform-slide');
    const target = slides[idx];
    if (!target) return;
    const left = el.scrollLeft + (target.getBoundingClientRect().left - el.getBoundingClientRect().left);
    el.scrollTo({ left, behavior: 'smooth' });
    setIncomeSlideIdx(idx);
  };

  const handleIncomeCarouselScroll = () => {
    if (incomeCarouselRafRef.current) return;
    incomeCarouselRafRef.current = requestAnimationFrame(() => {
      incomeCarouselRafRef.current = null;
      const el = incomeCarouselRef.current;
      if (!el) return;
      const slides = Array.from(el.querySelectorAll('.income-platform-slide'));
      if (!slides.length) return;
      const elCenter = el.getBoundingClientRect().left + el.clientWidth / 2;
      let nearest = 0;
      let minDist = Infinity;
      slides.forEach((s, i) => {
        const rect = s.getBoundingClientRect();
        const dist = Math.abs(rect.left + rect.width / 2 - elCenter);
        if (dist < minDist) {
          minDist = dist;
          nearest = i;
        }
      });
      setIncomeSlideIdx((prev) => (prev === nearest ? prev : nearest));
    });
  };

  const extraCarouselRef = useRef(null);
  const extraCarouselRafRef = useRef(null);
  const [extraSlideIdx, setExtraSlideIdx] = useState(0);

  const scrollExtraSlide = (idx) => {
    const el = extraCarouselRef.current;
    if (!el) return;
    const slides = el.querySelectorAll('.income-extra-slide');
    const target = slides[idx];
    if (!target) return;
    const left = el.scrollLeft + (target.getBoundingClientRect().left - el.getBoundingClientRect().left);
    el.scrollTo({ left, behavior: 'smooth' });
    setExtraSlideIdx(idx);
  };

  const handleExtraCarouselScroll = () => {
    if (extraCarouselRafRef.current) return;
    extraCarouselRafRef.current = requestAnimationFrame(() => {
      extraCarouselRafRef.current = null;
      const el = extraCarouselRef.current;
      if (!el) return;
      const slides = Array.from(el.querySelectorAll('.income-extra-slide'));
      if (!slides.length) return;
      const elCenter = el.getBoundingClientRect().left + el.clientWidth / 2;
      let nearest = 0;
      let minDist = Infinity;
      slides.forEach((s, i) => {
        const rect = s.getBoundingClientRect();
        const dist = Math.abs(rect.left + rect.width / 2 - elCenter);
        if (dist < minDist) {
          minDist = dist;
          nearest = i;
        }
      });
      setExtraSlideIdx((prev) => (prev === nearest ? prev : nearest));
    });
  };

  useEffect(() => {
    return () => {
      if (incomeCarouselRafRef.current) cancelAnimationFrame(incomeCarouselRafRef.current);
      if (extraCarouselRafRef.current) cancelAnimationFrame(extraCarouselRafRef.current);
    };
  }, []);

  const handleCreateCustomPlatform = async () => {
    const trimmed = customPlatName.trim();
    if (!trimmed) {
      setCustomPlatError(lang === 'en' ? 'Enter platform name' : lang === 'ms' ? 'Masukkan nama platform' : '请输入平台名称');
      return;
    }
    const newId = `custom_${Date.now()}`;
    const color = CATEGORY_COLOR_PALETTE[ridePlatforms.length % CATEGORY_COLOR_PALETTE.length] || '#0B7A75';
    const newPlat = {
      id: newId,
      name: trimmed,
      zh: trimmed,
      en: trimmed,
      color,
      bg: `${color}1A`,
    };
    const nextRide = [...incomePlatforms.filter((p) => !isNonTripIncomePlatform(p.id)), newPlat];
    const nextExtra = incomePlatforms.filter((p) => isNonTripIncomePlatform(p.id));
    const nextIncomeList = [...nextRide, ...nextExtra];

    if (onSaveCategories) {
      await onSaveCategories({
        ...(customCategories || {}),
        income: nextIncomeList,
      });
    }
    setIncomeEntries((prev) => ({
      ...prev,
      [newId]: { amount: '', trips: '', hours: '', label: '' },
    }));
    setCustomPlatName('');
    setCustomPlatError('');
    setAddingCustomPlat(false);
    // Scroll to the newly added slide after render
    const nextVisible = nextRide.filter(
      (p) => !hiddenPlatformIds.includes(p.id) || p.id === newId
    );
    const newIdx = Math.max(0, nextVisible.length - 1);
    setTimeout(() => scrollIncomeSlide(newIdx), 80);
  };

  // Compute strict prev/next odometer bounds for refuel records using zero-padded time keys
  // Breaks same-date/time ties using the record's original odometer when editing
  const refuelBounds = useMemo(() => {
    if (recordType !== 'refuel') return { prevRef: null, nextRef: null };
    const entryKey = `${date || ''}T${normalizeTimeKey(time)}`;
    const initialKey = isEdit
      ? `${initialRecord?.date || ''}T${normalizeTimeKey(initialRecord?.time)}`
      : null;
    const initialOdo =
      isEdit && initialRecord?.odometer !== '' && initialRecord?.odometer != null
        ? Number(initialRecord.odometer)
        : null;
    const sameTimestampAsInitial =
      isEdit && initialKey === entryKey && initialOdo !== null && isFinite(initialOdo);

    const otherRefuels = vehicleRefuels
      .filter(
        (r) =>
          r.id !== initialRecord?.id &&
          r.odometer !== '' &&
          r.odometer != null &&
          isFinite(Number(r.odometer))
      )
      .map((r) => ({ odo: Number(r.odometer), key: `${r.date || ''}T${normalizeTimeKey(r.time)}` }))
      .sort((a, b) => (a.key !== b.key ? a.key.localeCompare(b.key) : a.odo - b.odo));

    let prevRef = null;
    let nextRef = null;
    for (const r of otherRefuels) {
      const isBefore =
        r.key < entryKey ||
        (r.key === entryKey && (!sameTimestampAsInitial || r.odo < initialOdo));
      const isAfter =
        r.key > entryKey ||
        (r.key === entryKey && sameTimestampAsInitial && r.odo > initialOdo);

      if (isBefore) {
        prevRef = r;
      } else if (isAfter && !nextRef) {
        nextRef = r;
      }
    }
    return { prevRef, nextRef };
  }, [
    recordType,
    isEdit,
    date,
    time,
    vehicleRefuels,
    initialRecord,
  ]);

  const [incomeEntries, setIncomeEntries] = useState(() => {
    const map = {};
    const list = getCategoryList('income', customCategories);
    list.forEach((p) => {
      map[p.id] = { amount: '', trips: '', hours: '', label: '' };
    });
    if (recordType === 'income' && initialRecord) {
      if (Array.isArray(initialRecord.breakdown) && initialRecord.breakdown.length > 0) {
        initialRecord.breakdown.forEach((item) => {
          if (!item?.platform) return;
          map[item.platform] = {
            amount: item.amount ? String(item.amount) : '',
            trips: item.trips ? String(item.trips) : '',
            hours: item.hours ? String(item.hours) : '',
            label: item.label || '',
          };
        });
      } else if (initialRecord.platform && initialRecord.platform !== 'combined') {
        const val = initialRecord.netAmount ?? initialRecord.grossAmount;
        map[initialRecord.platform] = {
          amount: val ? String(val) : '',
          trips: initialRecord.trips ? String(initialRecord.trips) : '',
          hours: initialRecord.hours ? String(initialRecord.hours) : '',
          label: initialRecord.customLabel || '',
        };
      }
    }
    return map;
  });

  const updateIncomeEntry = (platId, patch) => {
    setIncomeEntries((prev) => ({
      ...prev,
      [platId]: {
        ...(prev[platId] || { amount: '', trips: '', hours: '', label: '' }),
        ...patch,
      },
    }));
  };

  const [totalIncomeHours, setTotalIncomeHours] = useState(() => {
    if (recordType !== 'income' || !initialRecord) return '';
    if (initialRecord.hours !== '' && initialRecord.hours != null && Number(initialRecord.hours) > 0) {
      return String(initialRecord.hours);
    }
    if (Array.isArray(initialRecord.breakdown)) {
      const sum = initialRecord.breakdown.reduce((acc, it) => acc + (Number(it?.hours) || 0), 0);
      return sum > 0 ? String(Number(sum.toFixed(2))) : '';
    }
    return '';
  });

  const [todayDistance, setTodayDistance] = useState(() => {
    if (recordType !== 'income' || !initialRecord) return '';
    return initialRecord.distance !== '' && initialRecord.distance != null && Number(initialRecord.distance) > 0
      ? String(initialRecord.distance)
      : '';
  });
  const [odoHelperOpen, setOdoHelperOpen] = useState(false);
  const [helperPrevOdo, setHelperPrevOdo] = useState(() => (lastOdometer > 0 ? String(lastOdometer) : ''));
  const [helperCurrOdo, setHelperCurrOdo] = useState('');
  const [helperAppliedHint, setHelperAppliedHint] = useState('');

  const odoHelperCalc = useMemo(() => {
    const prevRaw = String(helperPrevOdo ?? '').trim();
    const currRaw = String(helperCurrOdo ?? '').trim();
    if (!prevRaw || !currRaw) return { status: 'empty', diff: 0, prev: 0, curr: 0 };
    const prev = parseFloat(prevRaw);
    const curr = parseFloat(currRaw);
    if (!isFinite(prev) || !isFinite(curr) || prev < 0 || curr < 0) {
      return { status: 'invalid', diff: 0, prev: 0, curr: 0 };
    }
    const diff = Number((curr - prev).toFixed(1));
    if (diff <= 0) return { status: 'non_positive', diff, prev, curr };
    return { status: 'valid', diff, prev, curr };
  }, [helperPrevOdo, helperCurrOdo]);

  const handleToggleOdoHelper = () => {
    setOdoHelperOpen((prev) => {
      const next = !prev;
      if (next && !String(helperPrevOdo ?? '').trim() && lastOdometer > 0) {
        setHelperPrevOdo(String(lastOdometer));
      }
      return next;
    });
  };

  const handleApplyOdoHelper = () => {
    if (odoHelperCalc.status !== 'valid') return;
    setTodayDistance(String(odoHelperCalc.diff));
    setHelperAppliedHint(
      `${odoHelperCalc.curr.toLocaleString('en-US')} − ${odoHelperCalc.prev.toLocaleString('en-US')} = ${odoHelperCalc.diff.toLocaleString('en-US')} km`
    );
    setOdoHelperOpen(false);
  };

  const incomeSummary = useMemo(() => {
    let totalAmount = 0;
    let totalTrips = 0;
    const filled = [];
    incomePlatforms.forEach((p) => {
      const e = incomeEntries[p.id];
      const amt = parseFloat(e?.amount) || 0;
      if (amt > 0) {
        const isNonTrip = isNonTripIncomePlatform(p.id);
        const tr = isNonTrip ? 0 : (parseInt(e?.trips, 10) || 0);
        totalAmount += amt;
        totalTrips += tr;
        const baseName = lang === 'en' ? (p.en || p.zh || p.name) : lang === 'ms' ? (p.ms || p.en || p.zh || p.name) : (p.zh || p.en || p.name);
        const customName = p.id === getOtherCategoryId('income') ? String(e?.label || '').trim() : '';
        filled.push({
          platform: p.id,
          label: customName,
          displayLabel: customName || baseName,
          color: p.color,
          bg: p.bg,
          amount: Number(amt.toFixed(2)),
          trips: tr,
          hours: 0,
        });
      }
    });
    const mergedHours = parseFloat(totalIncomeHours) || 0;
    const mergedDistance = parseFloat(todayDistance) || 0;
    return {
      totalAmount: Number(totalAmount.toFixed(2)),
      totalTrips,
      totalHours: mergedHours > 0 ? Number(mergedHours.toFixed(2)) : 0,
      totalDistance: mergedDistance > 0 ? Number(mergedDistance.toFixed(1)) : 0,
      filled,
    };
  }, [incomePlatforms, incomeEntries, totalIncomeHours, todayDistance, lang]);

  // Reminder fields (Scheme A: Service | Expense tabs + optional estimated amount)
  const initialRemKind = getReminderKind(initialRecord);
  const [remKind, setRemKind] = useState(initialRemKind);
  const [remServiceIds, setRemServiceIds] = useState(() => {
    if (Array.isArray(initialRecord?.serviceCategories) && initialRecord.serviceCategories.length > 0) {
      return initialRecord.serviceCategories;
    }
    if (initialRemKind === 'service' && initialRecord?.category && initialRecord.category !== 'custom') {
      return [initialRecord.category];
    }
    if (initialRemKind === 'service' && initialRecord?.type && initialRecord.type !== 'custom') {
      return [initialRecord.type];
    }
    return ['oil_change'];
  });
  const [remExpenseId, setRemExpenseId] = useState(() => {
    if (initialRemKind === 'expense') {
      return initialRecord?.category || initialRecord?.type || 'road_tax';
    }
    return 'road_tax';
  });
  const [remTitle, setRemTitle] = useState(initialRecord?.title || '');
  const [remTitleDirty, setRemTitleDirty] = useState(Boolean(initialRecord?.title));
  const [remEstAmount, setRemEstAmount] = useState(
    initialRecord?.estimatedAmount ? String(initialRecord.estimatedAmount) : ''
  );
  const [remPickerOpen, setRemPickerOpen] = useState(false);
  const [dueDate, setDueDate] = useState(initialRecord?.dueDate || '');
  const [dueOdometer, setDueOdometer] = useState(
    initialRecord?.dueOdometer ? String(initialRecord.dueOdometer) : ''
  );
  const [repeatKm, setRepeatKm] = useState(
    initialRecord?.repeatKm ? String(initialRecord.repeatKm) : ''
  );
  const [repeatMonths, setRepeatMonths] = useState(
    initialRecord?.repeatMonths ? String(initialRecord.repeatMonths) : ''
  );

  const getRemPresetTitle = (kind, srvIds, expId) => {
    if (kind === 'expense') {
      return getCategoryMeta(expId, 'expense', lang, customCategories).label;
    }
    return srvIds
      .map((id) => getCategoryMeta(id, 'service', lang, customCategories).label)
      .filter(Boolean)
      .join(' · ');
  };

  const toggleRemServiceCat = (catId) => {
    setRemServiceIds((prev) => {
      const next = prev.includes(catId)
        ? (prev.length > 1 ? prev.filter((id) => id !== catId) : prev)
        : [...prev, catId];
      if (!remTitleDirty) {
        setRemTitle(getRemPresetTitle('service', next, remExpenseId));
      }
      return next;
    });
    clearErrors('remTitle');
  };

  // Receipts staged in modal
  const existingReceiptObjs = useMemo(() => {
    const ids = initialRecord?.receiptIds || [];
    return ids.map((id) => allReceipts.find((r) => r.id === id)).filter(Boolean);
  }, [initialRecord, allReceipts]);

  const [stagedReceipts, setStagedReceipts] = useState(existingReceiptObjs);
  const [removedReceiptIds, setRemovedReceiptIds] = useState([]);
  const [errors, setErrors] = useState({});
  const [shaking, setShaking] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const modalBodyRef = useRef(null);

  const triggerShake = () => {
    setShaking(false);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(60); } catch {}
    }
    requestAnimationFrame(() => setShaking(true));
  };

  const clearErrors = (...keys) => {
    setErrors((prev) => {
      let changed = false;
      const next = { ...prev };
      keys.forEach((k) => {
        if (next[k]) {
          delete next[k];
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  };

  // Auto-calculate fuel fields:
  // - Editing liters or totalCost NEVER alters unit pricePerLiter when pricePerLiter > 0.
  // - Editing pricePerLiter respects the user's most recent anchor (totalCost vs liters).
  const handleLitersChange = (val) => {
    setLiters(val);
    touchManualFuelField('liters', val);
    clearErrors('liters', 'totalCost');
    const l = parseFloat(val);
    const p = parseFloat(pricePerLiter);
    const tot = parseFloat(totalCost);
    if (!(l > 0)) return;
    if (p > 0) {
      setTotalCost((l * p).toFixed(2));
    } else if (tot > 0) {
      setPricePerLiter((tot / l).toFixed(3));
      clearErrors('pricePerLiter');
    }
  };

  const handlePriceChange = (val) => {
    setPricePerLiter(val);
    touchManualFuelField('pricePerLiter', val);
    clearErrors('pricePerLiter');
    const p = parseFloat(val);
    const l = parseFloat(liters);
    const tot = parseFloat(totalCost);
    if (!(p > 0)) return;
    const totIdx = manualFuelOrderRef.current.indexOf('totalCost');
    const litIdx = manualFuelOrderRef.current.indexOf('liters');
    // If user typed totalCost more recently than liters (e.g. Total -> Price), keep totalCost locked and compute liters
    const useTotalAnchor = tot > 0 && totIdx !== -1 && (litIdx === -1 || totIdx < litIdx);
    if (useTotalAnchor) {
      setLiters((tot / p).toFixed(2));
      clearErrors('liters');
    } else if (l > 0 && litIdx !== -1) {
      setTotalCost((l * p).toFixed(2));
      clearErrors('totalCost');
    } else if (tot > 0) {
      setLiters((tot / p).toFixed(2));
      clearErrors('liters');
    } else if (l > 0) {
      setTotalCost((l * p).toFixed(2));
      clearErrors('totalCost');
    }
  };

  const handleTotalChange = (val) => {
    setTotalCost(val);
    touchManualFuelField('totalCost', val);
    clearErrors('totalCost', 'liters');
    const tot = parseFloat(val);
    const p = parseFloat(pricePerLiter);
    const l = parseFloat(liters);
    if (!(tot > 0)) return;
    if (p > 0) {
      setLiters((tot / p).toFixed(2));
    } else if (l > 0) {
      setPricePerLiter((tot / l).toFixed(3));
      clearErrors('pricePerLiter');
    }
  };

  // Quick preview of km/L when logging a new full refuel
  const previewEconomy = useMemo(() => {
    if (recordType !== 'refuel' || !fullTank || missedPrevious || isEdit) return null;
    const odo = parseFloat(odometer);
    const l = parseFloat(liters);
    if (!odo || !l || !lastOdometer || odo <= lastOdometer) return null;
    const dist = odo - lastOdometer;
    const kml = dist / l;
    if (kml <= 0 || kml > 80) return null;
    return { dist, kml };
  }, [recordType, fullTank, missedPrevious, isEdit, odometer, liters, lastOdometer]);

  const titleMap = {
    refuel: t('typeRefuel'),
    expense: t('typeExpense'),
    service: t('typeService'),
    income: t('typeIncome'),
    reminder: t('typeReminder'),
  };

  const handleAddReceipt = (photo) => {
    setStagedReceipts((prev) => [...prev, photo]);
  };

  const handleRemoveReceipt = (id) => {
    setStagedReceipts((prev) => prev.filter((r) => r.id !== id));
    if (existingReceiptObjs.some((r) => r.id === id)) {
      setRemovedReceiptIds((prev) => [...prev, id]);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    const isEv = fuelType === 'EV';

    if (recordType !== 'reminder' && !date) {
      nextErrors.date = tr('请选择日期', 'Select a date', 'Pilih tarikh');
    }

    if (recordType === 'refuel') {
      const odoTrim = String(odometer ?? '').trim();
      const l = parseFloat(liters) || 0;
      const p = parseFloat(pricePerLiter) || 0;
      const tot = parseFloat(totalCost) || (l && p ? Number((l * p).toFixed(2)) : 0);

      if (odoTrim === '' || Number(odoTrim) < 0 || !isFinite(Number(odoTrim))) {
        nextErrors.odometer = tr('请填写里程表读数', 'Enter odometer reading', 'Masukkan bacaan odometer');
      } else {
        const enteredOdo = Number(odoTrim);
        const { prevRef, nextRef } = refuelBounds;
        if (prevRef && enteredOdo <= prevRef.odo) {
          nextErrors.odometer = tr(
            `不可小于或等于上一条里程 (${prevRef.odo.toLocaleString()} km)`,
            `Must exceed previous odometer (${prevRef.odo.toLocaleString()} km)`,
            `Mesti melebihi odometer sebelum (${prevRef.odo.toLocaleString()} km)`
          );
        } else if (nextRef && enteredOdo >= nextRef.odo) {
          nextErrors.odometer = tr(
            `不可大于或等于下一条里程 (${nextRef.odo.toLocaleString()} km)`,
            `Must be below next odometer (${nextRef.odo.toLocaleString()} km)`,
            `Mesti kurang daripada odometer seterusnya (${nextRef.odo.toLocaleString()} km)`
          );
        }
      }
      if (!(tot > 0) && !(l > 0)) {
        nextErrors.totalCost = tr('请填写总金额', 'Enter total cost', 'Masukkan jumlah kos');
        nextErrors.liters = isEv
          ? tr('或填写加电量', 'Or enter energy (kWh)', 'Atau isi tenaga (kWh)')
          : tr('或填写升数', 'Or enter liters', 'Atau isi liter');
      }
      if (!(p > 0)) {
        nextErrors.pricePerLiter = isEv
          ? tr('请填写电价', 'Enter rate / kWh', 'Masukkan kadar / kWh')
          : tr('请填写油价', 'Enter price / L', 'Masukkan harga / L');
      }
    } else if (recordType === 'expense') {
      const amt = parseFloat(amount) || 0;
      if (!(amt > 0)) {
        nextErrors.amount = tr('请填写金额', 'Enter amount', 'Masukkan jumlah');
      }
    } else if (recordType === 'service') {
      if (serviceSummary.filled.length === 0 || serviceSummary.totalAmount <= 0) {
        nextErrors.serviceAny = t('enterAtLeastOneService');
      }
    } else if (recordType === 'income') {
      if (incomeSummary.filled.length === 0 || incomeSummary.totalAmount <= 0) {
        nextErrors.incomeAny = t('enterAtLeastOneIncome');
      } else {
        incomeSummary.filled.forEach((item) => {
          if (!isNonTripIncomePlatform(item.platform) && item.trips <= 0) {
            nextErrors[`trips_${item.platform}`] = tr(
              `请填写 ${item.displayLabel} 订单完成`,
              `Enter jobs completed for ${item.displayLabel}`,
              `Masukkan kerja selesai bagi ${item.displayLabel}`
            );
          }
        });
      }
    } else if (recordType === 'reminder') {
      const presetTitle = getRemPresetTitle(remKind, remServiceIds, remExpenseId);
      if (!remTitle.trim() && !presetTitle) {
        nextErrors.remTitle = tr('请填写提醒名称', 'Enter reminder title', 'Masukkan tajuk peringatan');
      }
      if (!dueDate && !dueOdometer) {
        nextErrors.dueDate = tr('请填写到期日期', 'Set due date', 'Pilih tarikh tamat');
        nextErrors.dueOdometer = tr('或填写目标里程', 'Or target odometer', 'Atau odometer sasaran');
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (modalBodyRef.current) modalBodyRef.current.scrollTop = 0;
      triggerShake();
      return;
    }

    setErrors({});
    const vehicleId = initialRecord?.vehicleId || activeVehicle?.id;
    const receiptIds = stagedReceipts.map((r) => r.id);
    const newReceipts = stagedReceipts.filter(
      (r) => !existingReceiptObjs.some((ex) => ex.id === r.id)
    );

    let record = null;
    if (recordType === 'refuel') {
      const l = parseFloat(liters) || 0;
      const p = parseFloat(pricePerLiter) || 0;
      const tot = parseFloat(totalCost) || (l && p ? Number((l * p).toFixed(2)) : 0);
      record = {
        id: initialRecord?.id || uid('ref'),
        vehicleId,
        date,
        time,
        odometer: parseFloat(odometer) || 0,
        liters: Number(l.toFixed(2)),
        pricePerLiter: Number(p.toFixed(3)),
        totalCost: Number(tot.toFixed(2)),
        fuelType,
        station: station.trim(),
        stationAddress: stationAddress.trim(),
        lat: lat !== '' && lat !== null && lat !== undefined ? Number(lat) : '',
        lng: lng !== '' && lng !== null && lng !== undefined ? Number(lng) : '',
        mapsUrl: initialRecord?.mapsUrl || '',
        fullTank,
        missedPrevious,
        notes: notes.trim(),
        receiptIds,
      };
    } else if (recordType === 'expense') {
      const amt = parseFloat(amount) || 0;
      const isOther = category === getOtherCategoryId('expense');
      record = {
        id: initialRecord?.id || uid('exp'),
        vehicleId,
        type: 'expense',
        date,
        odometer: odometer ? parseFloat(odometer) : '',
        category,
        customLabel: isOther ? customLabel.trim() : '',
        amount: Number(amt.toFixed(2)),
        vendor: vendor.trim(),
        lat: lat !== '' && lat !== null && lat !== undefined ? Number(lat) : '',
        lng: lng !== '' && lng !== null && lng !== undefined ? Number(lng) : '',
        mapsUrl: initialRecord?.mapsUrl || '',
        notes: notes.trim(),
        receiptIds,
      };
    } else if (recordType === 'service') {
      const filled = serviceSummary.filled;
      const isSingle = filled.length === 1;
      const first = filled[0];
      const totalAmt = Number(serviceSummary.totalAmount.toFixed(2));
      const cleanBreakdown = filled.map((item) => ({
        category: item.category,
        label: item.label || '',
        amount: Number(item.amount.toFixed(2)),
      }));
      record = {
        id: initialRecord?.id || uid('srv'),
        vehicleId,
        type: 'service',
        date,
        odometer: odometer ? parseFloat(odometer) : '',
        category: isSingle ? first.category : 'combined',
        customLabel: isSingle ? (first.label || '') : '',
        amount: totalAmt,
        vendor: vendor.trim(),
        lat: lat !== '' && lat !== null && lat !== undefined ? Number(lat) : '',
        lng: lng !== '' && lng !== null && lng !== undefined ? Number(lng) : '',
        mapsUrl: initialRecord?.mapsUrl || '',
        notes: notes.trim(),
        receiptIds,
        breakdown: cleanBreakdown,
      };
    } else if (recordType === 'income') {
      const filled = incomeSummary.filled;
      const isSingle = filled.length === 1;
      const first = filled[0];
      const totalAmt = Number(incomeSummary.totalAmount.toFixed(2));
      const cleanBreakdown = filled.map((item) => ({
        platform: item.platform,
        label: item.label || '',
        amount: Number(item.amount.toFixed(2)),
        trips: item.trips || 0,
        hours: item.hours || 0,
      }));
      record = {
        id: initialRecord?.id || uid('inc'),
        vehicleId,
        date,
        platform: isSingle ? first.platform : 'combined',
        customLabel: isSingle ? (first.label || '') : '',
        grossAmount: totalAmt,
        platformFee: 0,
        netAmount: totalAmt,
        trips: incomeSummary.totalTrips > 0 ? incomeSummary.totalTrips : '',
        hours: incomeSummary.totalHours > 0 ? incomeSummary.totalHours : '',
        distance: incomeSummary.totalDistance > 0 ? incomeSummary.totalDistance : '',
        odometer: '',
        notes: notes.trim(),
        receiptIds,
        breakdown: cleanBreakdown,
      };
    } else if (recordType === 'reminder') {
      const presetTitle = getRemPresetTitle(remKind, remServiceIds, remExpenseId);
      const primaryCat = remKind === 'expense' ? remExpenseId : (remServiceIds[0] || 'general_service');
      const parsedEst = parseFloat(remEstAmount);
      record = {
        id: initialRecord?.id || uid('rem'),
        vehicleId,
        title: remTitle.trim() || presetTitle,
        kind: remKind,
        type: primaryCat,
        category: primaryCat,
        serviceCategories: remKind === 'service' ? remServiceIds : [],
        estimatedAmount: parsedEst > 0 ? parsedEst : '',
        dueDate: dueDate || '',
        dueOdometer: dueOdometer ? Number(dueOdometer) : '',
        repeatKm: repeatKm ? Number(repeatKm) : '',
        repeatMonths: repeatMonths ? Number(repeatMonths) : '',
        vendor: vendor.trim(),
        lat: lat !== '' && lat !== null && lat !== undefined ? Number(lat) : '',
        lng: lng !== '' && lng !== null && lng !== undefined ? Number(lng) : '',
        mapsUrl: initialRecord?.mapsUrl || '',
        completed: Boolean(initialRecord?.completed),
        notes: notes.trim(),
      };
    }

    let customCategoryLabels = null;
    if (recordType === 'expense') {
      customCategoryLabels =
        category === otherExpenseId && saveExpenseCustomToCat && customLabel.trim()
          ? [customLabel.trim()]
          : [];
    } else if (recordType === 'service') {
      customCategoryLabels = serviceCustomItems
        .filter((it) => it.saveToCat !== false && (parseFloat(it.amount) || 0) > 0 && it.label.trim())
        .map((it) => it.label.trim());
    }

    onSave(recordType, record, { newReceipts, removedReceiptIds, customCategoryLabels });
  };

  const errorList = Object.values(errors);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className={`modal-sheet ${shaking ? 'modal-shake' : ''}`}
        onAnimationEnd={() => setShaking(false)}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="modal-header">
          <h2 className="modal-title">
            {isEdit ? `${t('edit')} · ` : ''}
            {titleMap[recordType]}
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body" ref={modalBodyRef}>
          {errorList.length > 0 && (
            <div className="form-error-banner" id="form-error-banner">
              {lang === 'en'
                ? `Please check the highlighted fields: ${errorList.join(', ')}`
                : lang === 'ms'
                  ? `Sila semak ruang bertanda merah: ${errorList.join(', ')}`
                  : `请检查红框标注的内容：${errorList.join('、')}`}
            </div>
          )}

          {/* Date & Time (non-reminder) */}
          {recordType !== 'reminder' && (
            <div className={recordType === 'income' ? '' : 'field-grid-2'}>
              <div className="field">
                <label className="field-label">{t('date')} *</label>
                <DatePickerField
                  id="record-date-picker"
                  value={date}
                  lang={lang}
                  hasError={Boolean(errors.date)}
                  onChange={(next) => {
                    setDate(next);
                    clearErrors('date');
                  }}
                />
                {errors.date && <div className="field-error-text">{errors.date}</div>}
              </div>
              {recordType === 'refuel' ? (
                <div className="field">
                  <label className="field-label">{t('time')}</label>
                  <TimePickerField
                    id="record-time-picker"
                    value={time}
                    lang={lang}
                    onChange={setTime}
                  />
                </div>
              ) : recordType !== 'income' ? (
                <div className="field">
                  <label className="field-label">{t('odometer')}</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    className="input num"
                    value={odometer}
                    onChange={(e) => setOdometer(e.target.value)}
                    placeholder={lastOdometer ? `${lastOdometer}` : '0'}
                  />
                </div>
              ) : null}
            </div>
          )}

          {/* Income: online hours & today distance directly below Date */}
          {recordType === 'income' && (
            <>
              <div className="field-grid-2" id="income-hours-distance-row">
                <div className="field">
                  <label className="field-label">{t('totalOnlineHours')}</label>
                  <DurationPickerField
                    id="income-total-hours-picker"
                    value={totalIncomeHours}
                    lang={lang}
                    onChange={setTotalIncomeHours}
                  />
                </div>
                <div className="field">
                  <label className="field-label">{t('todayDistance')}</label>
                  <input
                    id="income-today-distance-input"
                    type="number"
                    step="0.1"
                    inputMode="decimal"
                    className="input num"
                    value={todayDistance}
                    onChange={(e) => {
                      setHelperAppliedHint('');
                      setTodayDistance(e.target.value);
                    }}
                    placeholder="180"
                  />
                </div>
              </div>

              <div className="odo-helper-trigger-row">
                {helperAppliedHint && (
                  <span className="odo-helper-applied num" id="income-odo-helper-applied">
                    {t('odoHelperApplied')}: {helperAppliedHint}
                  </span>
                )}
                <button
                  type="button"
                  id="income-odo-helper-toggle-btn"
                  className="odo-helper-toggle-btn"
                  aria-expanded={odoHelperOpen}
                  onClick={handleToggleOdoHelper}
                >
                  <Calculator size={13} />
                  <span>{odoHelperOpen ? t('odoHelperHide') : t('odoHelperBtn')}</span>
                  {odoHelperOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </button>
              </div>

              {odoHelperOpen && (
                <div className="odo-helper-card" id="income-odo-helper-card">
                  <div className="odo-helper-card-head">
                    <span className="odo-helper-card-title">{t('odoHelperHint')}</span>
                  </div>
                  <div className="field-grid-2">
                    <div className="field" style={{ gap: 4 }}>
                      <label className="field-label" htmlFor="income-odo-prev-input" style={{ fontSize: 11.5 }}>
                        {t('odoHelperPrev')}
                      </label>
                      <input
                        id="income-odo-prev-input"
                        type="number"
                        step="0.1"
                        inputMode="decimal"
                        className="input num odo-helper-input"
                        value={helperPrevOdo}
                        onChange={(e) => setHelperPrevOdo(e.target.value)}
                        placeholder={lastOdometer > 0 ? String(lastOdometer) : '0'}
                      />
                    </div>
                    <div className="field" style={{ gap: 4 }}>
                      <label className="field-label" htmlFor="income-odo-curr-input" style={{ fontSize: 11.5 }}>
                        {t('odoHelperCurr')}
                      </label>
                      <input
                        id="income-odo-curr-input"
                        type="number"
                        step="0.1"
                        inputMode="decimal"
                        className="input num odo-helper-input"
                        value={helperCurrOdo}
                        onChange={(e) => setHelperCurrOdo(e.target.value)}
                        placeholder={lastOdometer > 0 ? String(Math.round(lastOdometer) + 180) : '43776'}
                      />
                    </div>
                  </div>
                  <div className="odo-helper-card-foot">
                    <span
                      id="income-odo-helper-preview"
                      className={`odo-helper-preview num ${
                        odoHelperCalc.status === 'valid'
                          ? 'valid'
                          : odoHelperCalc.status === 'non_positive' || odoHelperCalc.status === 'invalid'
                            ? 'error'
                            : ''
                      }`}
                    >
                      {odoHelperCalc.status === 'valid'
                        ? `${odoHelperCalc.curr.toLocaleString('en-US')} − ${odoHelperCalc.prev.toLocaleString('en-US')} = ${odoHelperCalc.diff.toLocaleString('en-US')} km`
                        : odoHelperCalc.status === 'non_positive'
                          ? t('odoHelperInvalid')
                          : odoHelperCalc.status === 'invalid'
                            ? t('odoHelperEnterValid')
                            : '—'}
                    </span>
                    <button
                      type="button"
                      id="income-odo-helper-apply-btn"
                      className="btn btn-primary btn-sm odo-helper-apply-btn"
                      disabled={odoHelperCalc.status !== 'valid'}
                      onClick={handleApplyOdoHelper}
                    >
                      {t('odoHelperApply')}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* REFUEL FORM */}
          {recordType === 'refuel' && (
            <>
              <div className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                  <label className="field-label">{t('odometer')} *</label>
                  {isEdit && (refuelBounds.prevRef || refuelBounds.nextRef) ? (
                    <span className="field-hint num" id="refuel-odo-range-hint">
                      {lang === 'en' ? 'Range' : lang === 'ms' ? 'Julat' : '允许范围'}:{' '}
                      {refuelBounds.prevRef && refuelBounds.nextRef
                        ? `${refuelBounds.prevRef.odo.toLocaleString()} < x < ${refuelBounds.nextRef.odo.toLocaleString()} km`
                        : refuelBounds.prevRef
                        ? `> ${refuelBounds.prevRef.odo.toLocaleString()} km`
                        : `< ${refuelBounds.nextRef.odo.toLocaleString()} km`}
                    </span>
                  ) : lastOdometer > 0 ? (
                    <span className="field-hint num">
                      {t('lastOdoHint')}: {lastOdometer.toLocaleString()} km
                    </span>
                  ) : null}
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  className={`input num ${errors.odometer ? 'input-error' : ''}`}
                  value={odometer}
                  onChange={(e) => {
                    setOdometer(e.target.value);
                    clearErrors('odometer');
                  }}
                  placeholder={lastOdometer > 0 ? String(lastOdometer) : '0'}
                />
                {errors.odometer && <div className="field-error-text">{errors.odometer}</div>}
              </div>

              <div className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="field-label">{t('autoFillTip')}</span>
                </div>
                <div className="field-grid-3">
                  <div className="field">
                    <label className="field-label">{t('totalCost')} ({currency})</label>
                    <input
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      className={`input num ${errors.totalCost ? 'input-error' : ''}`}
                      value={totalCost}
                      onChange={(e) => handleTotalChange(e.target.value)}
                      placeholder={fuelType === 'EV' ? '45.00' : '65.00'}
                    />
                    {errors.totalCost && <div className="field-error-text">{errors.totalCost}</div>}
                  </div>
                  <div className="field">
                    <label className="field-label">
                      {fuelType === 'EV'
                        ? lang === 'en'
                          ? 'Energy (kWh)'
                          : lang === 'ms'
                            ? 'Tenaga (kWh)'
                            : '加电量 (kWh)'
                        : t('liters')}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      className={`input num ${errors.liters ? 'input-error' : ''}`}
                      value={liters}
                      onChange={(e) => handleLitersChange(e.target.value)}
                      placeholder={fuelType === 'EV' ? '40.00' : '32.66'}
                    />
                    {errors.liters && <div className="field-error-text">{errors.liters}</div>}
                  </div>
                  <div className="field">
                    <label className="field-label">
                      {fuelType === 'EV'
                        ? lang === 'en'
                          ? 'Rate (/kWh)'
                          : lang === 'ms'
                            ? 'Kadar (/kWh)'
                            : '电价 (/kWh)'
                        : t('pricePerLiter')}
                    </label>
                    <input
                      type="number"
                      step="0.001"
                      inputMode="decimal"
                      className={`input num ${errors.pricePerLiter ? 'input-error' : ''}`}
                      value={pricePerLiter}
                      onChange={(e) => handlePriceChange(e.target.value)}
                      placeholder={fuelType === 'EV' ? '1.20' : '1.99'}
                    />
                    {errors.pricePerLiter && <div className="field-error-text">{errors.pricePerLiter}</div>}
                  </div>
                </div>
              </div>

              {previewEconomy && (
                <div className="economy-preview">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Gauge size={16} />
                    {fuelType === 'EV'
                      ? lang === 'en'
                        ? 'Est. Efficiency'
                        : lang === 'ms'
                          ? 'Anggaran Kecekapan'
                          : '预估电耗'
                      : t('computedEconomyPreview')}{' '}
                    (+{previewEconomy.dist.toLocaleString()} km)
                  </span>
                  <span className="num">
                    {fuelType === 'EV'
                      ? `${previewEconomy.kml.toFixed(2)} km/kWh`
                      : `${formatEconomy(previewEconomy.kml, fuelUnit)} ${getEconomyUnitLabel(fuelUnit)}`}
                  </span>
                </div>
              )}

              <div className="field">
                <label className="field-label">{t('fuelType')}</label>
                <CustomSelect
                  id="refuel-fuel-type-select"
                  value={fuelType}
                  title={t('fuelType')}
                  options={FUEL_TYPES.map((f) => ({
                    value: f.id,
                    label: lang === 'en' ? f.en : lang === 'ms' ? (f.ms || f.en) : f.zh,
                  }))}
                  onChange={handleFuelTypeChange}
                />
              </div>

              <div className="field">
                <label className="field-label">
                  {fuelType === 'EV'
                    ? lang === 'en'
                      ? 'Charging Station'
                      : lang === 'ms'
                        ? 'Stesen Pengecas'
                        : '充电站'
                    : t('station')}
                </label>
                <div className="input-with-action">
                  <button
                    type="button"
                    id="refuel-station-picker-btn"
                    className="brand-select-btn"
                    style={{ flex: 1, minWidth: 0, overflow: 'hidden', minHeight: 44, height: 44, padding: '0 10px' }}
                    onClick={() => setStationPickerOpen(true)}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1, overflow: 'hidden' }}>
                      <StationLogo name={station} size={28} />
                      <span
                        style={{
                          fontSize: 13.5,
                          fontWeight: station ? 700 : 500,
                          color: station ? 'var(--text)' : 'var(--text-muted)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          minWidth: 0,
                        }}
                      >
                        {station ||
                          (fuelType === 'EV'
                            ? lang === 'en'
                              ? 'Select or add charger'
                              : lang === 'ms'
                                ? 'Pilih atau tambah pengecas'
                                : '点击选择或添加充电站'
                            : t('pickStationPh'))}
                      </span>
                    </span>
                    <ChevronRight size={17} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                  </button>

                  <button
                    type="button"
                    className="locate-btn"
                    onClick={() => detectStationWithin100m(false)}
                    disabled={autoLocateState.status === 'locating'}
                    title={t('locateMe')}
                    aria-label={t('locateMe')}
                  >
                    {autoLocateState.status === 'locating' ? (
                      <Loader2 size={17} className="spin" />
                    ) : (
                      <LocateFixed size={17} />
                    )}
                  </button>

                  <a
                    href={buildGoogleMapsUrl(station, { lat, lng, mapsUrl: initialRecord?.mapsUrl || '' }) || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`maps-action-btn icon-only ${!buildGoogleMapsUrl(station, { lat, lng, mapsUrl: initialRecord?.mapsUrl || '' }) ? 'disabled' : ''}`}
                    title={t('openInMaps')}
                    aria-label={t('openInMaps')}
                  >
                    <MapPin size={16} />
                  </a>
                </div>

                {autoLocateState.status === 'locating' && (
                  <div className="auto-locate-status">
                    <Loader2 size={12} className="spin" />
                    <span>{t('autoLocating100m')}</span>
                  </div>
                )}
                {autoLocateState.status === 'found' && (
                  <div className="auto-locate-status found">
                    <LocateFixed size={12} />
                    <span>
                      {t('autoLocatedFound')} ({autoLocateState.detail})
                    </span>
                  </div>
                )}
                {autoLocateState.status === 'none' && !station && (
                  <div className="auto-locate-status">
                    <span>{t('autoLocatedNone')}</span>
                  </div>
                )}
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={fullTank}
                  onChange={(e) => setFullTank(e.target.checked)}
                />
                <span>
                  {fuelType === 'EV'
                    ? lang === 'en'
                      ? 'Full charge'
                      : lang === 'ms'
                        ? 'Caj penuh'
                        : '充满电'
                    : t('fullTankLabel')}
                </span>
              </label>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={missedPrevious}
                  onChange={(e) => setMissedPrevious(e.target.checked)}
                />
                <span>
                  {fuelType === 'EV'
                    ? lang === 'en'
                      ? 'Missed previous charge (skip efficiency calc)'
                      : lang === 'ms'
                        ? 'Terlepas caj sebelum (langkau kiraan kecekapan)'
                        : '漏记了上次充电（跳过本次电耗计算）'
                    : t('missedPrevLabel')}
                </span>
              </label>
            </>
          )}

          {/* EXPENSE FORM */}
          {recordType === 'expense' && (
            <>
              <div className="field">
                <label className="field-label">{t('category')}</label>
                <div className="pill-grid" id="expense-category-pills">
                  {visibleExpenseCategories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`choice-pill ${category === c.id ? 'active' : ''}`}
                      onClick={() => setCategory(c.id)}
                    >
                      {lang === 'en' ? (c.en || c.zh) : lang === 'ms' ? (c.ms || c.en || c.zh) : (c.zh || c.en)}
                    </button>
                  ))}
                </div>
                <div className="service-pill-actions-row">
                  <button
                    type="button"
                    id="expense-pill-other_expense"
                    className={`choice-pill ${category === otherExpenseId ? 'active' : ''}`}
                    onClick={() => setCategory(otherExpenseId)}
                  >
                    + {getCategoryMeta(otherExpenseId, 'expense', lang, customCategories, '').label}
                  </button>
                  {expenseHiddenCount > 0 && (
                    <button
                      type="button"
                      id="expense-cats-more-btn"
                      className="cat-pill-more-btn"
                      onClick={() => setExpensePickerOpen(true)}
                    >
                      <span>+ {t('catMoreBtn')} ({expenseHiddenCount})</span>
                      <ChevronRight size={14} />
                    </button>
                  )}
                </div>
              </div>

              {category === otherExpenseId && (
                <div className="field">
                  <label className="field-label">{t('customOtherName')}</label>
                  <input
                    id="record-custom-category-input"
                    className="input"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder={t('customOtherNamePh')}
                  />
                  <label
                    className={`save-to-cat-toggle ${saveExpenseCustomToCat ? 'active' : ''}`}
                    style={{ marginTop: 6 }}
                  >
                    <input
                      type="checkbox"
                      id="expense-save-to-cat-checkbox"
                      checked={saveExpenseCustomToCat}
                      onChange={(e) => setSaveExpenseCustomToCat(e.target.checked)}
                    />
                    <span>{t('saveToCategories')}</span>
                  </label>
                </div>
              )}

              <div className="field">
                <label className="field-label">
                  {t('totalCost')} ({currency}) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  className={`input num ${errors.amount ? 'input-error' : ''}`}
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    clearErrors('amount');
                  }}
                  placeholder="0.00"
                />
                {errors.amount && <div className="field-error-text">{errors.amount}</div>}
              </div>

              {renderVendorPickerField('expense-vendor-picker-btn')}
            </>
          )}

          {/* SERVICE FORM (Multi-category + multiple custom items combined into ONE record) */}
          {recordType === 'service' && (
            <>
              <div className="income-batch-hint">{t('serviceBatchHint')}</div>
              {errors.serviceAny && (
                <div className="field-error-text" id="service-any-error" style={{ marginTop: -4 }}>
                  {errors.serviceAny}
                </div>
              )}

              <div className="field">
                <label className="field-label">{t('category')}</label>
                <div className="pill-grid" id="service-category-pills">
                  {visibleServiceCategories.map((c) => {
                    const active = selectedServiceIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        id={`service-pill-${c.id}`}
                        data-cat-id={c.id}
                        className={`choice-pill ${active ? 'active' : ''}`}
                        onClick={() => toggleServiceCategory(c.id)}
                      >
                        {lang === 'en' ? (c.en || c.zh) : lang === 'ms' ? (c.ms || c.en || c.zh) : (c.zh || c.en)}
                      </button>
                    );
                  })}
                </div>
                <div className="service-pill-actions-row">
                  <button
                    type="button"
                    id="service-pill-other_service"
                    className={`choice-pill ${serviceCustomItems.length > 0 ? 'active' : ''}`}
                    onClick={addServiceCustomItem}
                  >
                    + {(() => {
                      const otherMeta = getCategoryMeta(otherServiceId, 'service', lang, customCategories, '');
                      return serviceCustomItems.length > 0
                        ? `${otherMeta.label} (${serviceCustomItems.length})`
                        : otherMeta.label;
                    })()}
                  </button>
                  {serviceHiddenCount > 0 && (
                    <button
                      type="button"
                      id="service-cats-more-btn"
                      className="cat-pill-more-btn"
                      onClick={() => setServicePickerOpen(true)}
                    >
                      <span>+ {t('catMoreBtn')} ({serviceHiddenCount})</span>
                      <ChevronRight size={14} />
                    </button>
                  )}
                </div>
              </div>

              <div className="service-items-list" id="service-items-list">
                {selectedServiceIds.length === 0 && serviceCustomItems.length === 0 && (
                  <div className="service-empty-hint">{t('serviceSelectHint')}</div>
                )}

                {selectedServiceIds.map((catId) => {
                  const meta = getCategoryMeta(catId, 'service', lang, customCategories, '');
                  const val = serviceAmounts[catId] ?? '';
                  const filled = (parseFloat(val) || 0) > 0;
                  return (
                    <div
                      key={catId}
                      id={`service-row-${catId}`}
                      className={`service-item-row ${filled ? 'filled' : ''}`}
                    >
                      <span className="service-item-dot" style={{ background: meta.color || 'var(--accent)' }} />
                      <span className="service-item-name">{meta.label}</span>
                      <div className="service-amount-wrap">
                        <span className="service-amount-prefix">{currency}</span>
                        <input
                          type="number"
                          step="0.01"
                          inputMode="decimal"
                          id={`service-amount-${catId}`}
                          className="service-amount-input num"
                          value={val}
                          onChange={(e) => setServiceCategoryAmount(catId, e.target.value)}
                          placeholder="0.00"
                        />
                      </div>
                      <button
                        type="button"
                        className="service-item-remove-btn"
                        aria-label={t('delete')}
                        onClick={() => toggleServiceCategory(catId)}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  );
                })}

                {serviceCustomItems.map((item, idx) => {
                  const filled = (parseFloat(item.amount) || 0) > 0;
                  const saveChecked = item.saveToCat !== false;
                  return (
                    <div
                      key={item.key}
                      id={`service-custom-row-${idx}`}
                      className={`service-custom-card ${filled ? 'filled' : ''}`}
                    >
                      <div className="service-custom-card-top">
                        <input
                          className="input service-custom-name-input"
                          id={`service-custom-name-${idx}`}
                          value={item.label}
                          onChange={(e) => updateServiceCustomItem(item.key, 'label', e.target.value)}
                          placeholder={t('serviceCustomItemPh')}
                        />
                        <div className="service-amount-wrap">
                          <span className="service-amount-prefix">{currency}</span>
                          <input
                            type="number"
                            step="0.01"
                            inputMode="decimal"
                            id={`service-custom-amount-${idx}`}
                            className="service-amount-input num"
                            value={item.amount}
                            onChange={(e) => updateServiceCustomItem(item.key, 'amount', e.target.value)}
                            placeholder="0.00"
                          />
                        </div>
                        <button
                          type="button"
                          className="service-item-remove-btn"
                          aria-label={t('delete')}
                          onClick={() => removeServiceCustomItem(item.key)}
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <label className={`save-to-cat-toggle ${saveChecked ? 'active' : ''}`}>
                        <input
                          type="checkbox"
                          id={`service-custom-save-${idx}`}
                          checked={saveChecked}
                          onChange={(e) => updateServiceCustomItem(item.key, 'saveToCat', e.target.checked)}
                        />
                        <span>{t('saveToCategories')}</span>
                      </label>
                    </div>
                  );
                })}

              </div>

              {/* Live Service Summary Card */}
              <div className="income-summary-card service-summary-card" id="service-summary-card">
                <div className="income-summary-top">
                  <div>
                    <div className="income-summary-title">{t('serviceSummaryTitle')}</div>
                    <div className="income-summary-meta num">
                      <span>{serviceSummary.filled.length} {t('incomeItemsCount')}</span>
                    </div>
                  </div>
                  <div className="service-summary-total num" id="service-summary-total">
                    -{currency} {serviceSummary.totalAmount.toFixed(2)}
                  </div>
                </div>
                {serviceSummary.filled.length > 0 && (
                  <div className="income-summary-chips">
                    {serviceSummary.filled.map((item) => (
                      <span
                        key={item.key}
                        className="income-summary-chip num"
                        style={{
                          color: item.color || 'var(--text)',
                          background: 'var(--surface)',
                          borderColor: item.color ? `${item.color}33` : 'var(--border)',
                        }}
                      >
                        {item.displayLabel} {currency} {item.amount.toFixed(2)}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {renderVendorPickerField('service-vendor-picker-btn')}
            </>
          )}

          {/* INCOME FORM (All platforms + tips + other combined into ONE record) */}
          {recordType === 'income' && (
            <>
              <div className="income-batch-hint">{t('incomeBatchHint')}</div>
              {errors.incomeAny && (
                <div className="field-error-text" id="income-any-error" style={{ marginTop: -4 }}>
                  {errors.incomeAny}
                </div>
              )}

              {/* Swipeable Ride-Hailing Platform Carousel + Add Custom tail card */}
              <div className="income-carousel-wrap">
                <div
                  className="income-platform-carousel"
                  id="income-platform-carousel"
                  ref={incomeCarouselRef}
                  onScroll={handleIncomeCarouselScroll}
                >
                  {visibleRidePlatforms.map((p) => {
                    const row = incomeEntries[p.id] || { amount: '', trips: '', hours: '', label: '' };
                    const amtNum = parseFloat(row.amount) || 0;
                    const active = amtNum > 0;
                    const platName = lang === 'en' ? (p.en || p.zh || p.name) : lang === 'ms' ? (p.ms || p.en || p.zh || p.name) : (p.zh || p.en || p.name);
                    const tripErrKey = `trips_${p.id}`;
                    const hasTripErr = Boolean(errors[tripErrKey]);

                    return (
                      <div
                        key={p.id}
                        id={`income-row-${p.id}`}
                        className={`income-platform-slide income-platform-card ${active ? 'active' : ''} ${hasTripErr ? 'has-error' : ''}`}
                        style={active ? { borderColor: p.color } : undefined}
                      >
                        <div className="income-platform-head">
                          <span className="income-platform-label">
                            <span
                              className="income-platform-dot"
                              style={{ background: p.color || 'var(--accent)' }}
                            />
                            <span>{platName}</span>
                          </span>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                            {active && (
                              <span
                                className="income-platform-badge num"
                                style={{ color: p.color || 'var(--income)', background: p.bg || 'var(--income-soft)' }}
                              >
                                +{currency} {amtNum.toFixed(2)}
                              </span>
                            )}
                            <button
                              type="button"
                              id={`income-hide-${p.id}`}
                              className="income-plat-close-btn"
                              onClick={() => handleHidePlatform(p.id)}
                              aria-label={lang === 'en' ? `Hide ${platName}` : lang === 'ms' ? `Sembunyi ${platName}` : `隐藏 ${platName}`}
                              title={lang === 'en' ? 'Hide card (keeps category)' : lang === 'ms' ? 'Sembunyi kad (kategori kekal)' : '隐藏此卡片（不影响分类）'}
                            >
                              <X size={13} strokeWidth={2.4} />
                            </button>
                          </div>
                        </div>

                        <div className="income-platform-inputs-2">
                          <div className="field">
                            <label className="field-label">
                              {t('netAmount')} ({currency})
                            </label>
                            <input
                              id={`income-amt-${p.id}`}
                              type="number"
                              step="0.01"
                              inputMode="decimal"
                              className={`input input-compact num ${errors.incomeAny ? 'input-error' : ''}`}
                              value={row.amount}
                              onChange={(e) => {
                                updateIncomeEntry(p.id, { amount: e.target.value });
                                clearErrors('incomeAny', tripErrKey);
                              }}
                              placeholder="0.00"
                            />
                          </div>
                          <div className="field">
                            <label className="field-label">
                              {t('trips')} {active ? '*' : ''}
                            </label>
                            <input
                              id={`income-trips-${p.id}`}
                              type="number"
                              inputMode="numeric"
                              className={`input input-compact num ${hasTripErr ? 'input-error' : ''}`}
                              value={row.trips}
                              onChange={(e) => {
                                updateIncomeEntry(p.id, { trips: e.target.value });
                                clearErrors(tripErrKey);
                              }}
                              placeholder="0"
                            />
                          </div>
                        </div>
                        {hasTripErr && (
                          <div className="field-error-text">{errors[tripErrKey]}</div>
                        )}
                      </div>
                    );
                  })}

                  {/* Tail Card: Restore Hidden Platforms + Add Custom Platform */}
                  <div
                    id="income-add-custom-platform-card"
                    className={`income-platform-slide income-platform-add-card ${addingCustomPlat ? 'editing' : ''}`}
                  >
                    {addingCustomPlat ? (
                      <div className="income-add-custom-form">
                        {hiddenRidePlatforms.length > 0 && (
                          <div className="income-restore-chips" id="income-restore-chips">
                            {hiddenRidePlatforms.map((hp) => {
                              const hpName = lang === 'en' ? (hp.en || hp.zh || hp.name) : lang === 'ms' ? (hp.ms || hp.en || hp.zh || hp.name) : (hp.zh || hp.en || hp.name);
                              return (
                                <button
                                  key={hp.id}
                                  type="button"
                                  id={`income-restore-${hp.id}`}
                                  className="income-restore-chip"
                                  onClick={() => {
                                    handleRestorePlatform(hp.id);
                                    setAddingCustomPlat(false);
                                  }}
                                >
                                  <span
                                    className="income-platform-dot"
                                    style={{ background: hp.color || 'var(--accent)' }}
                                  />
                                  <span>+ {hpName}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <div className="income-platform-head">
                          <span className="income-platform-label">{t('addCustomPlatformTitle')}</span>
                        </div>
                        <input
                          id="income-custom-platform-input"
                          className={`input input-compact ${customPlatError ? 'input-error' : ''}`}
                          value={customPlatName}
                          onChange={(e) => {
                            setCustomPlatName(e.target.value);
                            if (customPlatError) setCustomPlatError('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleCreateCustomPlatform();
                            }
                          }}
                          placeholder={t('addCustomPlatformPh')}
                        />
                        {customPlatError && <div className="field-error-text">{customPlatError}</div>}
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ flex: 1 }}
                            onClick={() => {
                              setAddingCustomPlat(false);
                              setCustomPlatName('');
                              setCustomPlatError('');
                            }}
                          >
                            {t('cancel')}
                          </button>
                          <button
                            type="button"
                            id="income-custom-platform-save-btn"
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1.2 }}
                            onClick={handleCreateCustomPlatform}
                          >
                            {t('save')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="income-tail-idle">
                        {hiddenRidePlatforms.length > 0 && (
                          <div className="income-restore-chips" id="income-restore-chips-idle">
                            {hiddenRidePlatforms.map((hp) => {
                              const hpName = lang === 'en' ? (hp.en || hp.zh || hp.name) : lang === 'ms' ? (hp.ms || hp.en || hp.zh || hp.name) : (hp.zh || hp.en || hp.name);
                              return (
                                <button
                                  key={hp.id}
                                  type="button"
                                  id={`income-restore-${hp.id}`}
                                  className="income-restore-chip"
                                  onClick={() => handleRestorePlatform(hp.id)}
                                >
                                  <span
                                    className="income-platform-dot"
                                    style={{ background: hp.color || 'var(--accent)' }}
                                  />
                                  <span>+ {hpName}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <button
                          type="button"
                          id="income-add-custom-platform-btn"
                          className={`income-add-custom-trigger ${hiddenRidePlatforms.length > 0 ? 'compact' : ''}`}
                          onClick={() => setAddingCustomPlat(true)}
                        >
                          <span className="income-add-custom-icon">
                            <Plus size={16} strokeWidth={2.5} />
                          </span>
                          <span className="income-add-custom-title">{t('addCustomPlatform')}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Pagination Dots */}
                <div className="income-carousel-dots" role="tablist" aria-label={t('platform')}>
                  {visibleRidePlatforms.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={incomeSlideIdx === idx}
                      aria-label={lang === 'en' ? (p.en || p.name) : lang === 'ms' ? (p.ms || p.en || p.name) : (p.zh || p.name)}
                      className={`hero-dot ${incomeSlideIdx === idx ? 'active' : ''}`}
                      onClick={() => scrollIncomeSlide(idx)}
                    />
                  ))}
                  <button
                    type="button"
                    role="tab"
                    aria-selected={incomeSlideIdx === visibleRidePlatforms.length}
                    aria-label={t('addCustomPlatform')}
                    className={`hero-dot add ${incomeSlideIdx === visibleRidePlatforms.length ? 'active' : ''}`}
                    onClick={() => scrollIncomeSlide(visibleRidePlatforms.length)}
                  >
                    <Plus size={9} strokeWidth={3} />
                  </button>
                </div>
              </div>

              {/* Bonus / Tips & Other Income swipeable horizontal carousel below platform carousel */}
              <div className="income-carousel-wrap" id="income-extra-stack">
                <div
                  className="income-platform-carousel"
                  id="income-extra-carousel"
                  ref={extraCarouselRef}
                  onScroll={handleExtraCarouselScroll}
                >
                  {extraPlatforms.map((p) => {
                    const row = incomeEntries[p.id] || { amount: '', trips: '', hours: '', label: '' };
                    const isOther = p.id === getOtherCategoryId('income');
                    const amtNum = parseFloat(row.amount) || 0;
                    const active = amtNum > 0;
                    const platName = lang === 'en' ? (p.en || p.zh || p.name) : lang === 'ms' ? (p.ms || p.en || p.zh || p.name) : (p.zh || p.en || p.name);

                    return (
                      <div
                        key={p.id}
                        id={`income-row-${p.id}`}
                        className={`income-platform-slide income-extra-slide income-platform-card ${active ? 'active' : ''}`}
                        style={active ? { borderColor: p.color } : undefined}
                      >
                        <div className="income-platform-head">
                          <span className="income-platform-label">
                            <span
                              className="income-platform-dot"
                              style={{ background: p.color || 'var(--accent)' }}
                            />
                            <span>{platName}</span>
                            {p.id === 'bonus' && (
                              <span className="income-optional-badge">{t('optionalLabel')}</span>
                            )}
                          </span>
                          {active && (
                            <span
                              className="income-platform-badge num"
                              style={{ color: p.color || 'var(--income)', background: p.bg || 'var(--income-soft)' }}
                            >
                              +{currency} {amtNum.toFixed(2)}
                            </span>
                          )}
                        </div>

                        <div className={isOther ? 'field-grid-2' : ''}>
                          {isOther && (
                            <div className="field">
                              <label className="field-label">{t('customOtherName')}</label>
                              <input
                                id={`income-label-${p.id}`}
                                className="input input-compact"
                                value={row.label}
                                onChange={(e) => updateIncomeEntry(p.id, { label: e.target.value })}
                                placeholder={t('customOtherNamePh')}
                              />
                            </div>
                          )}
                          <div className="field">
                            <label className="field-label">
                              {t('netAmount')} ({currency})
                            </label>
                            <input
                              id={`income-amt-${p.id}`}
                              type="number"
                              step="0.01"
                              inputMode="decimal"
                              className={`input input-compact num ${errors.incomeAny ? 'input-error' : ''}`}
                              value={row.amount}
                              onChange={(e) => {
                                updateIncomeEntry(p.id, { amount: e.target.value });
                                clearErrors('incomeAny');
                              }}
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination Dots */}
                <div className="income-carousel-dots" role="tablist" aria-label={lang === 'en' ? 'Extra Income' : lang === 'ms' ? 'Pendapatan Lain' : '其他收入项'}>
                  {extraPlatforms.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={extraSlideIdx === idx}
                      aria-label={lang === 'en' ? (p.en || p.name) : lang === 'ms' ? (p.ms || p.en || p.name) : (p.zh || p.name)}
                      className={`hero-dot ${extraSlideIdx === idx ? 'active' : ''}`}
                      onClick={() => scrollExtraSlide(idx)}
                    />
                  ))}
                </div>
              </div>

              {/* Live Income Summary Card */}
              <div className="income-summary-card" id="income-summary-card">
                <div className="income-summary-top">
                  <div>
                    <div className="income-summary-title">{t('incomeSummaryTitle')}</div>
                    <div className="income-summary-meta num">
                      <span>{incomeSummary.filled.length} {t('incomeItemsCount')}</span>
                      {incomeSummary.totalTrips > 0 && (
                        <>
                          <span>·</span>
                          <span>{incomeSummary.totalTrips} {t('jobsShort')}</span>
                        </>
                      )}
                      {incomeSummary.totalHours > 0 && (
                        <>
                          <span>·</span>
                          <span>{formatDuration(incomeSummary.totalHours)}</span>
                        </>
                      )}
                      {incomeSummary.totalDistance > 0 && (
                        <>
                          <span>·</span>
                          <span>{incomeSummary.totalDistance} km</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="income-summary-total num" id="income-summary-total">
                    +{currency} {incomeSummary.totalAmount.toFixed(2)}
                  </div>
                </div>
                {incomeSummary.filled.length > 0 && (
                  <div className="income-summary-chips">
                    {incomeSummary.filled.map((item) => (
                      <span
                        key={item.platform}
                        className="income-summary-chip num"
                        style={{
                          color: item.color || 'var(--text)',
                          background: item.bg || 'var(--surface-2)',
                          borderColor: item.color ? `${item.color}33` : 'var(--border)',
                        }}
                      >
                        {item.displayLabel} {currency} {item.amount.toFixed(2)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* REMINDER FORM */}
          {recordType === 'reminder' && (
            <>
              <div className="field">
                <div
                  className="cashflow-toggle"
                  role="tablist"
                  aria-label={t('remType')}
                  style={{ width: '100%' }}
                >
                  <span
                    className="cashflow-toggle-thumb"
                    style={{
                      transform: remKind === 'expense' ? 'translateX(100%)' : 'translateX(0%)',
                    }}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    id="reminder-kind-service"
                    role="tab"
                    aria-selected={remKind === 'service'}
                    className={`cashflow-toggle-btn ${remKind === 'service' ? 'active' : ''}`}
                    style={{ padding: '7px 12px' }}
                    onClick={() => {
                      setRemKind('service');
                      if (!remTitleDirty) {
                        setRemTitle(getRemPresetTitle('service', remServiceIds, remExpenseId));
                      }
                      clearErrors('remTitle');
                    }}
                  >
                    {t('typeService')}
                  </button>
                  <button
                    type="button"
                    id="reminder-kind-expense"
                    role="tab"
                    aria-selected={remKind === 'expense'}
                    className={`cashflow-toggle-btn ${remKind === 'expense' ? 'active' : ''}`}
                    style={{ padding: '7px 12px' }}
                    onClick={() => {
                      setRemKind('expense');
                      if (!remTitleDirty) {
                        setRemTitle(getRemPresetTitle('expense', remServiceIds, remExpenseId));
                      }
                      clearErrors('remTitle');
                    }}
                  >
                    {t('typeExpense')}
                  </button>
                </div>
              </div>

              <div className="field">
                <label className="field-label">
                  {remKind === 'service'
                    ? tr('保养项目（可多选）', 'Service Items (multi-select)', 'Item Servis (pelbagai)')
                    : tr('费用类别', 'Expense Category', 'Kategori Perbelanjaan')}
                </label>
                <div className="pill-grid">
                  {(() => {
                    const allCats = remKind === 'service' ? regularServiceCategories : regularExpenseCategories;
                    const activeSet = new Set(remKind === 'service' ? remServiceIds : [remExpenseId]);
                    const pinned = allCats.slice(0, 7);
                    const extras = allCats.slice(7).filter((c) => activeSet.has(c.id));
                    const shown = [...pinned, ...extras];
                    return (
                      <>
                        {shown.map((c) => {
                          const meta = getCategoryMeta(c.id, remKind, lang, customCategories);
                          const isActive = activeSet.has(c.id);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              className={`choice-pill ${isActive ? 'active' : ''}`}
                              onClick={() => {
                                if (remKind === 'service') {
                                  toggleRemServiceCat(c.id);
                                } else {
                                  setRemExpenseId(c.id);
                                  if (!remTitleDirty) {
                                    setRemTitle(getRemPresetTitle('expense', remServiceIds, c.id));
                                  }
                                  clearErrors('remTitle');
                                }
                              }}
                            >
                              {meta.label}
                            </button>
                          );
                        })}
                        {allCats.length > 7 && (
                          <button
                            type="button"
                            id="reminder-cat-more-btn"
                            className="choice-pill"
                            style={{ borderStyle: 'dashed', color: 'var(--accent)', borderColor: 'var(--accent)' }}
                            onClick={() => setRemPickerOpen(true)}
                          >
                            {tr(`更多 (${allCats.length})`, `More (${allCats.length})`, `Lagi (${allCats.length})`)} ▸
                          </button>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="field">
                <label className="field-label">{t('remTitle')} *</label>
                <input
                  className={`input ${errors.remTitle ? 'input-error' : ''}`}
                  value={remTitle}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setRemTitle(nextVal);
                    setRemTitleDirty(Boolean(nextVal.trim()));
                    clearErrors('remTitle');
                  }}
                  placeholder={getRemPresetTitle(remKind, remServiceIds, remExpenseId) || t('remTitlePlaceholder')}
                />
                {errors.remTitle && <div className="field-error-text">{errors.remTitle}</div>}
              </div>

              <div className="field">
                <label className="field-label">
                  {tr(`预计金额 (${currency}, 选填)`, `Estimated Amount (${currency}, Optional)`, `Anggaran Amaun (${currency}, Pilihan)`)}
                </label>
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  id="reminder-estimated-amount-input"
                  className="input num"
                  value={remEstAmount}
                  onChange={(e) => setRemEstAmount(e.target.value)}
                  placeholder="0"
                />
              </div>

              <div className="field-grid-2">
                <div className="field">
                  <label className="field-label">{t('remDueDate')}</label>
                  <DatePickerField
                    id="reminder-due-date-picker"
                    value={dueDate}
                    lang={lang}
                    allowClear
                    hasError={Boolean(errors.dueDate)}
                    onChange={(next) => {
                      setDueDate(next);
                      clearErrors('dueDate', 'dueOdometer');
                    }}
                  />
                  {errors.dueDate && <div className="field-error-text">{errors.dueDate}</div>}
                </div>
                <div className="field">
                  <label className="field-label">{t('remDueOdo')}</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    className={`input num ${errors.dueOdometer ? 'input-error' : ''}`}
                    value={dueOdometer}
                    onChange={(e) => {
                      setDueOdometer(e.target.value);
                      clearErrors('dueDate', 'dueOdometer');
                    }}
                    placeholder={lastOdometer ? `${lastOdometer + 10000}` : '50000'}
                  />
                  {errors.dueOdometer && <div className="field-error-text">{errors.dueOdometer}</div>}
                </div>
              </div>

              <div className="field-grid-2">
                <div className="field">
                  <label className="field-label">{t('remEveryKm')}</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    className="input num"
                    value={repeatKm}
                    onChange={(e) => setRepeatKm(e.target.value)}
                    placeholder="10000"
                  />
                </div>
                <div className="field">
                  <label className="field-label">{t('remEveryMonths')}</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    className="input num"
                    value={repeatMonths}
                    onChange={(e) => setRepeatMonths(e.target.value)}
                    placeholder="6"
                  />
                </div>
              </div>

              {renderVendorPickerField('reminder-vendor-picker-btn')}
            </>
          )}

          {/* Notes */}
          <div className="field">
            <label className="field-label">{t('notes')}</label>
            <textarea
              className="textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('notesPlaceholder')}
            />
          </div>

          {/* Receipt Picker (all except reminders) */}
          {recordType !== 'reminder' && (
            <ReceiptPicker
              receipts={stagedReceipts}
              onAddReceipt={handleAddReceipt}
              onRemoveReceipt={handleRemoveReceipt}
              t={t}
            />
          )}
        </div>

        <div className="modal-footer">
          {isEdit && onDelete && (
            <button
              type="button"
              id="record-delete-btn"
              className="btn btn-danger"
              onClick={() => setConfirmDeleteOpen(true)}
              aria-label={t('delete')}
            >
              <Trash2 size={18} />
            </button>
          )}
          <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="submit" className="btn btn-primary" style={{ flex: 1.5 }}>
            {t('save')}
          </button>
        </div>
      </form>

      {stationPickerOpen && (
        <PlacesManagerModal
          kind="station"
          places={places}
          pickerMode
          selectedName={station}
          historySuggestions={recentRefuels
            .filter((r) => r.station && r.station.trim())
            .map((r) => ({ name: r.station.trim(), lat: r.lat ?? '', lng: r.lng ?? '' }))}
          lang={lang}
          t={t}
          onSavePlace={onSavePlace}
          onDeletePlace={onDeletePlace}
          onSyncHistory={onSyncHistoryPlaces}
          onManagePlaces={onManagePlaces}
          onPickPlace={(p) => {
            setStation(p.name);
            setStationAddress(p.address || '');
            setLat(p.lat ?? '');
            setLng(p.lng ?? '');
            setStationPickerOpen(false);
          }}
          onClose={() => setStationPickerOpen(false)}
        />
      )}

      {vendorPickerOpen && (
        <PlacesManagerModal
          kind="location"
          places={places}
          pickerMode
          selectedName={vendor}
          lang={lang}
          t={t}
          onSavePlace={onSavePlace}
          onDeletePlace={onDeletePlace}
          onSyncHistory={onSyncHistoryPlaces}
          onManagePlaces={onManagePlaces}
          onPickPlace={(p) => {
            setVendor(p.name);
            setLat(p.lat ?? '');
            setLng(p.lng ?? '');
            setVendorPickerOpen(false);
          }}
          onClose={() => setVendorPickerOpen(false)}
        />
      )}

      <CategoryPickerSheet
        open={expensePickerOpen}
        title={t('catPickerTitleExpense')}
        categories={regularExpenseCategories}
        builtinIds={BUILTIN_EXPENSE_IDS}
        selectedIds={category && category !== otherExpenseId ? [category] : []}
        multi={false}
        lang={lang}
        t={t}
        onSelectSingle={(catId) => setCategory(catId)}
        onClose={() => setExpensePickerOpen(false)}
      />

      <CategoryPickerSheet
        open={servicePickerOpen}
        title={t('catPickerTitleService')}
        categories={regularServiceCategories}
        builtinIds={BUILTIN_SERVICE_IDS}
        selectedIds={selectedServiceIds}
        multi
        lang={lang}
        t={t}
        onToggle={toggleServiceCategory}
        onClose={() => setServicePickerOpen(false)}
      />

      <CategoryPickerSheet
        open={remPickerOpen}
        title={remKind === 'service' ? t('catPickerTitleService') : t('catPickerTitleExpense')}
        categories={remKind === 'service' ? regularServiceCategories : regularExpenseCategories}
        builtinIds={remKind === 'service' ? BUILTIN_SERVICE_IDS : BUILTIN_EXPENSE_IDS}
        selectedIds={remKind === 'service' ? remServiceIds : (remExpenseId ? [remExpenseId] : [])}
        multi={remKind === 'service'}
        lang={lang}
        t={t}
        onToggle={toggleRemServiceCat}
        onSelectSingle={(catId) => {
          setRemExpenseId(catId);
          if (!remTitleDirty) {
            setRemTitle(getRemPresetTitle('expense', remServiceIds, catId));
          }
          clearErrors('remTitle');
        }}
        onClose={() => setRemPickerOpen(false)}
      />

      {vendorMapPickerOpen && (
        <Suspense fallback={null}>
          <MapPickerModal
            kind="location"
            initialCoords={lat !== '' && lng !== '' ? { lat: Number(lat), lng: Number(lng) } : null}
            savedStations={[]}
            lang={lang}
            t={t}
            onSelect={({ name, lat: nextLat, lng: nextLng }) => {
              if (name) setVendor(name);
              setLat(nextLat ?? '');
              setLng(nextLng ?? '');
              setVendorMapPickerOpen(false);
            }}
            onClose={() => setVendorMapPickerOpen(false)}
          />
        </Suspense>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        title={t('delete')}
        message={t('confirmDelete')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          onDelete(recordType, initialRecord.id);
        }}
      />
    </div>
  );
}

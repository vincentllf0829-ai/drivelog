import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import {
  Home,
  List,
  Plus,
  BarChart3,
  User,
  Car,
  Bell,
  Search,
  X,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  loadAllData,
  saveSetting,
  putItem,
  putMany,
  deleteItem,
  clearAllStores,
  buildBackupJson,
  restoreFromBackupJson,
  restoreFromBackupCsv,
  exportAllToCsv,
  triggerDownload,
  uid,
} from './db';
import { createT } from './i18n';
import {
  DEFAULT_FILTER_STATE,
  computeRefuelStats,
  getCurrentOdometer,
  evaluateReminder,
  todayIso,
  addMonthsIso,
} from './utils/calculations';
import { buildSampleDataset } from './utils/sampleData';
import { DEFAULT_HIDDEN_INCOME_PLATFORMS, getOtherCategoryId, getReminderKind, mergeCustomCategoriesFromExpenses } from './constants';

import OverviewView from './views/OverviewView';
import TimelineView from './views/TimelineView';
import RemindersView from './views/RemindersView';
import VehiclesView from './views/VehiclesView';
import PlacesView from './views/PlacesView';
import CategoriesView from './views/CategoriesView';
import LocalBackupView from './views/LocalBackupView';
import CloudSyncView from './views/CloudSyncView';
import SettingsView from './views/SettingsView';

import QuickAddSheet from './components/QuickAddSheet';
import VehicleModal from './components/VehicleModal';
import RemindersPopover from './components/RemindersPopover';
import { InstallFloatingBanner, InstallGuideModal } from './components/InstallPrompt';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useAppUpdate } from './hooks/useAppUpdate';

const AnalyticsView = lazy(() => import('./views/AnalyticsView'));
const RecordFormModal = lazy(() => import('./components/RecordFormModal'));
const PlacesManagerModal = lazy(() => import('./components/PlacesManagerModal'));
import { normalizeCloudConfig, pushToCloud } from './utils/cloudSync';
import { formatVehicleDisplayName } from './data/carBrands';
import { normalizePaletteId, getPaletteNativeMood } from './data/themePalettes';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('home');

  const [vehicles, setVehicles] = useState([]);
  const [refuels, setRefuels] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [incomes, setIncomes] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [places, setPlaces] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [settings, setSettings] = useState({
    lang: 'zh',
    currency: 'RM',
    fuelUnit: 'km_l',
    theme: 'light',
    activeVehicleId: null,
    cloudConfig: null,
    hiddenIncomePlatforms: DEFAULT_HIDDEN_INCOME_PLATFORMS,
    isSampleData: false,
    initialized: false,
  });

  // Modals & UI overlays
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [formState, setFormState] = useState(null); // { type, record }
  const [vehicleModal, setVehicleModal] = useState(null); // { vehicle }
  const [previewPaletteId, setPreviewPaletteId] = useState(null);
  const [manualThemeOverride, setManualThemeOverride] = useState(null);
  const [placeFormModal, setPlaceFormModal] = useState(null); // null | { kind, editing }
  const [pendingPlacePick, setPendingPlacePick] = useState(null); // null | { kind, selectedName, returnTab }
  const pendingPickCallbackRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [logFilter, setLogFilter] = useState({ ...DEFAULT_FILTER_STATE });
  const [statsFilter, setStatsFilter] = useState({ ...DEFAULT_FILTER_STATE });
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [toast, setToast] = useState('');
  const pwaInstall = usePwaInstall();
  const appUpdate = useAppUpdate();

  const lang = settings.lang || 'zh';
  const t = useMemo(() => createT(lang), [lang]);

  const handleTriggerInstall = useCallback(async () => {
    if (pwaInstall.canNativePrompt) {
      const outcome = await pwaInstall.promptInstall();
      if (outcome === 'accepted') {
        setInstallGuideOpen(false);
      } else if (outcome === 'unavailable') {
        setInstallGuideOpen(true);
      }
      return;
    }
    setInstallGuideOpen(true);
  }, [pwaInstall]);

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Apply html lang attribute
  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : lang === 'ms' ? 'ms' : 'zh-Hans';
  }, [lang]);

  const navigateTab = useCallback((nextTab) => {
    setRemindersOpen(false);
    // Clear any suspended form picker draft if the user explicitly navigates away via nav bar
    if (pendingPickCallbackRef.current) {
      pendingPickCallbackRef.current = null;
      setPendingPlacePick(null);
      setFormState(null);
    }
    setTab(nextTab);
  }, []);

  // Reset scroll position when navigating between tabs
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [tab]);

  // Global modal scroll lock & iOS/Android soft-keyboard viewport restore:
  // prevents background pages (e.g. PlacesView, CategoriesView) from staying
  // scrolled midway after saving/closing a centered modal with inputs.
  const tabRef = useRef(tab);
  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);

  const handleOpenPlacePickerFromForm = useCallback((kind, currentName, onPick) => {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    pendingPickCallbackRef.current = onPick;
    setPendingPlacePick({
      kind,
      selectedName: currentName || '',
      returnTab: tabRef.current,
    });
    setTab(kind === 'station' ? 'stations' : 'locations');
  }, []);

  const handleCancelPlacePick = useCallback(() => {
    const returnTab = pendingPlacePick?.returnTab || 'home';
    pendingPickCallbackRef.current = null;
    setPendingPlacePick(null);
    setTab(returnTab);
  }, [pendingPlacePick]);

  const handleCompletePlacePick = useCallback(
    (place) => {
      const cb = pendingPickCallbackRef.current;
      const returnTab = pendingPlacePick?.returnTab || 'home';
      pendingPickCallbackRef.current = null;
      setPendingPlacePick(null);
      setTab(returnTab);
      if (cb && place) cb(place);
    },
    [pendingPlacePick]
  );

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return undefined;
    let locked = false;
    let savedScrollY = 0;
    let lockedTab = '';
    let restoreTimer = null;

    const lockBody = () => {
      if (locked) return;
      locked = true;
      lockedTab = tabRef.current;
      savedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${savedScrollY}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
    };

    const unlockBody = () => {
      if (!locked) return;
      locked = false;
      const active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) {
        active.blur();
      }
      const targetY = tabRef.current === lockedTab ? savedScrollY : 0;
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.width = '';
      document.body.style.overflow = '';
      window.scrollTo({ top: targetY, behavior: 'instant' });
      requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'instant' });
      });
      if (restoreTimer) clearTimeout(restoreTimer);
      restoreTimer = setTimeout(() => {
        window.scrollTo({ top: targetY, behavior: 'instant' });
      }, 90);
    };

    const syncLock = () => {
      const hasModal = Boolean(document.querySelector('.modal-backdrop:not([data-hidden="true"])'));
      if (hasModal) lockBody();
      else unlockBody();
    };

    syncLock();
    const observer = new MutationObserver(syncLock);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-hidden'],
    });
    return () => {
      observer.disconnect();
      if (restoreTimer) clearTimeout(restoreTimer);
      if (locked) unlockBody();
    };
  }, []);

  const normalizeSettings = (s = {}) => ({
    ...s,
    currency: s.currency === 'SGD' ? 'SGD' : 'RM',
    fuelUnit: s.fuelUnit === 'l_100km' ? 'l_100km' : 'km_l',
    hiddenIncomePlatforms: Array.isArray(s.hiddenIncomePlatforms)
      ? s.hiddenIncomePlatforms
      : DEFAULT_HIDDEN_INCOME_PLATFORMS,
  });

  const reloadFromDb = useCallback(async () => {
    const data = await loadAllData();
    setVehicles(data.vehicles);
    setRefuels(data.refuels);
    setExpenses(data.expenses);
    setIncomes(data.incomes);
    setReminders(data.reminders);
    setPlaces(data.places || []);
    setReceipts(data.receipts);
    setSettings(normalizeSettings(data.settings));
    return data;
  }, []);

  // Initial load + seed realistic sample dataset on very first visit + one-time income platform reset
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await loadAllData();
        if (!data.settings.initialized && data.vehicles.length === 0) {
          const sample = buildSampleDataset();
          await Promise.all([
            putMany('vehicles', sample.vehicles),
            putMany('refuels', sample.refuels),
            putMany('expenses', sample.expenses),
            putMany('incomes', sample.incomes),
            putMany('reminders', sample.reminders),
            putMany('places', sample.places || []),
            saveSetting('activeVehicleId', sample.vehicles[0].id),
            saveSetting('hiddenIncomePlatforms', DEFAULT_HIDDEN_INCOME_PLATFORMS),
            saveSetting('incomePlatformsResetV2', true),
            saveSetting('isSampleData', true),
            saveSetting('initialized', true),
          ]);
          if (mounted) await reloadFromDb();
        } else {
          let nextSettings = data.settings;
          if (!nextSettings.incomePlatformsResetV2) {
            await Promise.all([
              saveSetting('hiddenIncomePlatforms', DEFAULT_HIDDEN_INCOME_PLATFORMS),
              saveSetting('incomePlatformsResetV2', true),
            ]);
            nextSettings = {
              ...nextSettings,
              hiddenIncomePlatforms: DEFAULT_HIDDEN_INCOME_PLATFORMS,
              incomePlatformsResetV2: true,
            };
          }
          if (!nextSettings.categoriesCustomBackfillV1) {
            const { nextCategories, addedCount } = mergeCustomCategoriesFromExpenses(
              data.expenses,
              nextSettings.categories || null,
              uid
            );
            const saves = [saveSetting('categoriesCustomBackfillV1', true)];
            if (addedCount > 0) {
              saves.push(saveSetting('categories', nextCategories));
            }
            await Promise.all(saves);
            nextSettings = {
              ...nextSettings,
              ...(addedCount > 0 ? { categories: nextCategories } : {}),
              categoriesCustomBackfillV1: true,
            };
          }
          if (mounted) {
            setVehicles(data.vehicles);
            setRefuels(data.refuels);
            setExpenses(data.expenses);
            setIncomes(data.incomes);
            setReminders(data.reminders);
            setPlaces(data.places || []);
            setReceipts(data.receipts);
            setSettings(normalizeSettings(nextSettings));
          }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [reloadFromDb]);

  // Active vehicle derived data
  const activeVehicle = useMemo(() => {
    if (!vehicles.length) return null;
    return vehicles.find((v) => v.id === settings.activeVehicleId) || vehicles[0];
  }, [vehicles, settings.activeVehicleId]);

  // Sync whole-app theme palette & Scheme A native light/dark mood
  const activePaletteId = normalizePaletteId(previewPaletteId || activeVehicle?.color);
  const effectiveTheme = previewPaletteId
    ? getPaletteNativeMood(previewPaletteId)
    : manualThemeOverride || getPaletteNativeMood(activePaletteId);

  useEffect(() => {
    const root = document.documentElement;
    const keys = ['--accent', '--accent-hover', '--accent-soft', '--accent-glow', '--accent-ink'];
    keys.forEach((k) => root.style.removeProperty(k));
    root.dataset.palette = activePaletteId;
    root.dataset.theme = effectiveTheme;
  }, [activePaletteId, effectiveTheme]);

  const vRefuels = useMemo(
    () => (activeVehicle ? refuels.filter((r) => r.vehicleId === activeVehicle.id) : []),
    [refuels, activeVehicle]
  );
  const vExpenses = useMemo(
    () => (activeVehicle ? expenses.filter((e) => e.vehicleId === activeVehicle.id) : []),
    [expenses, activeVehicle]
  );
  const vIncomes = useMemo(
    () => (activeVehicle ? incomes.filter((i) => i.vehicleId === activeVehicle.id) : []),
    [incomes, activeVehicle]
  );
  const vReminders = useMemo(
    () => (activeVehicle ? reminders.filter((r) => r.vehicleId === activeVehicle.id) : []),
    [reminders, activeVehicle]
  );

  const refuelStats = useMemo(() => computeRefuelStats(vRefuels), [vRefuels]);
  const currentOdo = useMemo(
    () => getCurrentOdometer(activeVehicle, vRefuels, vExpenses, vIncomes),
    [activeVehicle, vRefuels, vExpenses, vIncomes]
  );

  const overdueCount = useMemo(() => {
    return vReminders.filter((r) => evaluateReminder(r, currentOdo).status === 'overdue').length;
  }, [vReminders, currentOdo]);

  // All-vehicle reminder summary for the topbar bell badge & floating card
  const allVehicleOdoMap = useMemo(() => {
    const map = {};
    vehicles.forEach((v) => {
      map[v.id] = getCurrentOdometer(
        v,
        refuels.filter((r) => r.vehicleId === v.id),
        expenses.filter((e) => e.vehicleId === v.id),
        incomes.filter((i) => i.vehicleId === v.id)
      );
    });
    return map;
  }, [vehicles, refuels, expenses, incomes]);

  const vehicleCardStatsMap = useMemo(() => {
    const map = {};
    vehicles.forEach((v) => {
      const vRefs = refuels.filter((r) => r.vehicleId === v.id);
      const vExps = expenses.filter((e) => e.vehicleId === v.id);
      const vStats = computeRefuelStats(vRefs);
      const fuelSpend = vRefs.reduce((s, r) => s + (Number(r.totalCost) || 0), 0);
      const serviceSpend = vExps
        .filter((e) => e.type === 'service')
        .reduce((s, e) => s + (Number(e.amount) || 0), 0);
      const odoList = [...vRefs, ...vExps]
        .map((x) => Number(x.odometer))
        .filter((n) => isFinite(n) && n > 0);
      const odoSpan = odoList.length >= 2 ? Math.max(...odoList) - Math.min(...odoList) : 0;
      const costDistance =
        vStats.totalMeasuredDistance > 0 ? Math.max(vStats.totalMeasuredDistance, odoSpan) : odoSpan;
      const fuelServiceCostPerKm =
        costDistance > 0 ? (fuelSpend + serviceSpend) / costDistance : null;

      const roadTaxRem = reminders
        .filter((r) => r.vehicleId === v.id && !r.completed && r.type === 'road_tax' && r.dueDate)
        .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))[0];

      map[v.id] = {
        odo: allVehicleOdoMap[v.id] ?? v.initialOdometer ?? 0,
        avgFuelCostPerKm: vStats.avgFuelCostPerKm ?? null,
        fuelServiceCostPerKm,
        roadTaxDueDate: roadTaxRem?.dueDate || '',
        avgKmPerL: vStats.avgKmPerL ?? null,
        worstKmPerL: vStats.worstKmPerL ?? null,
        bestKmPerL: vStats.bestKmPerL ?? null,
      };
    });
    return map;
  }, [vehicles, refuels, expenses, reminders, allVehicleOdoMap]);

  const allActiveReminders = useMemo(() => {
    const vNameMap = Object.fromEntries(vehicles.map((v) => [v.id, formatVehicleDisplayName(v)]));
    const order = { overdue: 0, soon: 1, upcoming: 2 };
    return reminders
      .filter((r) => !r.completed)
      .map((r) => ({
        ...r,
        vehicleName: vNameMap[r.vehicleId] || '',
        vehicleOdo: allVehicleOdoMap[r.vehicleId] ?? currentOdo,
        eval: evaluateReminder(r, allVehicleOdoMap[r.vehicleId] ?? currentOdo),
      }))
      .sort((a, b) => {
        const diff = (order[a.eval.status] ?? 9) - (order[b.eval.status] ?? 9);
        if (diff !== 0) return diff;
        if (a.eval.daysLeft !== null && b.eval.daysLeft !== null && a.eval.daysLeft !== b.eval.daysLeft) {
          return a.eval.daysLeft - b.eval.daysLeft;
        }
        if (a.eval.kmLeft !== null && b.eval.kmLeft !== null && a.eval.kmLeft !== b.eval.kmLeft) {
          return a.eval.kmLeft - b.eval.kmLeft;
        }
        return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
      });
  }, [reminders, vehicles, allVehicleOdoMap, currentOdo]);

  const allOverdueCount = useMemo(
    () => allActiveReminders.filter((r) => r.eval.status === 'overdue').length,
    [allActiveReminders]
  );

  const allSoonCount = useMemo(
    () => allActiveReminders.filter((r) => r.eval.status === 'soon').length,
    [allActiveReminders]
  );

  const maybeAutoSyncCloud = useCallback(async (overrideCfg) => {
    const cfg = normalizeCloudConfig(overrideCfg ?? settings.cloudConfig);
    if (!cfg.enabled || !cfg.autoSync || !cfg.endpoint?.trim()) return;
    try {
      const res = await pushToCloud(cfg);
      const next = { ...cfg, lastSyncedAt: res.updatedAt };
      await saveSetting('cloudConfig', next);
      setSettings((prev) => ({ ...prev, cloudConfig: next }));
    } catch {
      // Keep local save successful even if background cloud sync fails offline
    }
  }, [settings.cloudConfig]);

  // Setting updates (optimistic for instant KPI/carousel sync)
  const handleUpdateSetting = async (key, value) => {
    if (key === 'theme') {
      setManualThemeOverride(value === 'dark' ? 'dark' : 'light');
    } else if (key === 'activeVehicleId') {
      setManualThemeOverride(null);
    }
    setSettings((prev) => ({ ...prev, [key]: value }));
    await saveSetting(key, value);
    if (key === 'hiddenIncomePlatforms' || key === 'categories') {
      maybeAutoSyncCloud();
    }
  };

  const handleSaveCloudConfig = async (cfg) => {
    await saveSetting('cloudConfig', cfg);
    setSettings((prev) => ({ ...prev, cloudConfig: cfg }));
  };

  // Vehicle CRUD
  const handleSelectVehicle = async (id) => {
    await handleUpdateSetting('activeVehicleId', id);
  };

  const handleMoveVehicle = async (idx, delta) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= vehicles.length) return;
    const next = [...vehicles];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    const stamped = next.map((v, i) => ({ ...v, sortOrder: i }));
    setVehicles(stamped);
    await putMany('vehicles', stamped);
    maybeAutoSyncCloud();
  };

  const handleSaveVehicle = async (vehicle, expiryDates = {}) => {
    const isExisting = vehicles.some((v) => v.id === vehicle.id);
    const existingObj = isExisting ? vehicles.find((v) => v.id === vehicle.id) : null;
    const maxOrder = vehicles.reduce(
      (m, v, i) => Math.max(m, typeof v.sortOrder === 'number' ? v.sortOrder : i),
      -1
    );
    const withOrder = {
      ...vehicle,
      sortOrder:
        typeof existingObj?.sortOrder === 'number'
          ? existingObj.sortOrder
          : typeof vehicle.sortOrder === 'number'
          ? vehicle.sortOrder
          : maxOrder + 1,
    };
    await putItem('vehicles', withOrder);
    const autoSpecs = [
      { type: 'road_tax', date: expiryDates.roadTaxDate, title: t('remRoadTaxTitle') },
      { type: 'insurance', date: expiryDates.insuranceDate, title: t('remInsuranceTitle') },
      { type: 'inspection', date: expiryDates.inspectionDate, title: t('remInspectionTitle') },
    ];
    for (const spec of autoSpecs) {
      if (!spec.date) continue;
      const existing = reminders.find(
        (r) => r.vehicleId === vehicle.id && !r.completed && r.type === spec.type
      );
      if (existing) {
        await putItem('reminders', {
          ...existing,
          dueDate: spec.date,
          repeatMonths: existing.repeatMonths || 12,
        });
      } else {
        await putItem('reminders', {
          id: uid('rem'),
          vehicleId: vehicle.id,
          title: spec.title,
          type: spec.type,
          dueDate: spec.date,
          dueOdometer: '',
          repeatKm: '',
          repeatMonths: 12,
          vendor: '',
          lat: '',
          lng: '',
          mapsUrl: '',
          completed: false,
          notes: '',
        });
      }
    }
    await saveSetting('activeVehicleId', vehicle.id);
    await saveSetting('initialized', true);
    await reloadFromDb();
    setPreviewPaletteId(null);
    setManualThemeOverride(null);
    setVehicleModal(null);
    showToast(t('savedToast'));
    maybeAutoSyncCloud();
  };

  const handleDeleteVehicle = async (vehicleId) => {
    if (vehicles.length <= 1) {
      showToast(t('cantDeleteLastVehicle'));
      return;
    }
    await deleteItem('vehicles', vehicleId);
    const rmRefs = refuels.filter((r) => r.vehicleId === vehicleId);
    const rmExps = expenses.filter((e) => e.vehicleId === vehicleId);
    const rmIncs = incomes.filter((i) => i.vehicleId === vehicleId);
    const rmRems = reminders.filter((r) => r.vehicleId === vehicleId);
    await Promise.all([
      ...rmRefs.map((x) => deleteItem('refuels', x.id)),
      ...rmExps.map((x) => deleteItem('expenses', x.id)),
      ...rmIncs.map((x) => deleteItem('incomes', x.id)),
      ...rmRems.map((x) => deleteItem('reminders', x.id)),
    ]);
    const remaining = vehicles.filter((v) => v.id !== vehicleId);
    await saveSetting('activeVehicleId', remaining[0]?.id || null);
    await reloadFromDb();
    setPreviewPaletteId(null);
    setVehicleModal(null);
    showToast(t('deletedToast'));
    maybeAutoSyncCloud();
  };

  // Record CRUD
  const storeForType = (type) => {
    if (type === 'refuel') return 'refuels';
    if (type === 'expense' || type === 'service') return 'expenses';
    if (type === 'income') return 'incomes';
    return 'reminders';
  };

  const handleSaveRecord = async (type, record, { newReceipts = [], removedReceiptIds = [], customCategoryLabels = null } = {}) => {
    const store = storeForType(type);
    await putItem(store, record);
    if (type === 'refuel' && record.station && record.station.trim()) {
      const stationName = record.station.trim();
      const existing = places.find(
        (p) => p.kind === 'station' && p.name.trim().toLowerCase() === stationName.toLowerCase()
      );
      const hasCoords = record.lat !== '' && record.lat != null && record.lng !== '' && record.lng != null;
      const incomingAddress = (record.stationAddress || '').trim();
      if (existing) {
        const nextAddress = incomingAddress || existing.address || '';
        const nextLat = hasCoords ? record.lat : existing.lat ?? '';
        const nextLng = hasCoords ? record.lng : existing.lng ?? '';
        if (
          nextAddress !== (existing.address || '') ||
          String(nextLat) !== String(existing.lat ?? '') ||
          String(nextLng) !== String(existing.lng ?? '')
        ) {
          await putItem('places', {
            ...existing,
            address: nextAddress,
            lat: nextLat,
            lng: nextLng,
          });
        }
      } else {
        await putItem('places', {
          id: uid('plc'),
          kind: 'station',
          name: stationName,
          address: incomingAddress,
          lat: hasCoords ? record.lat : '',
          lng: hasCoords ? record.lng : '',
          notes: '',
          createdAt: new Date().toISOString(),
        });
      }
    }
    if ((type === 'expense' || type === 'service' || type === 'reminder') && record.vendor && record.vendor.trim()) {
      const vendorName = record.vendor.trim();
      const existing = places.find(
        (p) => p.kind === 'location' && p.name.trim().toLowerCase() === vendorName.toLowerCase()
      );
      const hasCoords = record.lat !== '' && record.lat != null && record.lng !== '' && record.lng != null;
      if (existing) {
        const nextLat = hasCoords ? record.lat : existing.lat ?? '';
        const nextLng = hasCoords ? record.lng : existing.lng ?? '';
        if (
          String(nextLat) !== String(existing.lat ?? '') ||
          String(nextLng) !== String(existing.lng ?? '')
        ) {
          await putItem('places', {
            ...existing,
            lat: nextLat,
            lng: nextLng,
          });
        }
      } else {
        await putItem('places', {
          id: uid('plc'),
          kind: 'location',
          name: vendorName,
          address: '',
          lat: hasCoords ? record.lat : '',
          lng: hasCoords ? record.lng : '',
          notes: '',
          createdAt: new Date().toISOString(),
        });
      }
    }
    if (type === 'expense' || type === 'service') {
      const catRecords = Array.isArray(customCategoryLabels)
        ? customCategoryLabels
            .map((label) => String(label || '').trim())
            .filter(Boolean)
            .map((label) => ({
              type,
              category: getOtherCategoryId(type),
              customLabel: label,
            }))
        : [record];
      if (catRecords.length > 0) {
        const { nextCategories, addedCount } = mergeCustomCategoriesFromExpenses(
          catRecords,
          settings.categories || null,
          uid
        );
        if (addedCount > 0) {
          await saveSetting('categories', nextCategories);
          setSettings((prev) => ({ ...prev, categories: nextCategories }));
        }
      }
    }
    if (newReceipts.length > 0) {
      await putMany('receipts', newReceipts);
    }
    if (removedReceiptIds.length > 0) {
      await Promise.all(removedReceiptIds.map((id) => deleteItem('receipts', id)));
    }
    if (formState?.pendingReminder) {
      await completeReminderInDb(formState.pendingReminder);
    }
    await reloadFromDb();
    setFormState(null);
    showToast(t('savedToast'));
    maybeAutoSyncCloud();
  };

  const handleDeleteRecord = async (type, id) => {
    const store = storeForType(type);
    await deleteItem(store, id);
    await reloadFromDb();
    setFormState(null);
    showToast(t('deletedToast'));
    maybeAutoSyncCloud();
  };

  const completeReminderInDb = async (cleanRem) => {
    const targetOdo = allVehicleOdoMap[cleanRem.vehicleId] ?? currentOdo;
    await putItem('reminders', { ...cleanRem, completed: true, completedAt: todayIso() });
    if (cleanRem.repeatKm || cleanRem.repeatMonths) {
      const next = {
        id: uid('rem'),
        vehicleId: cleanRem.vehicleId,
        title: cleanRem.title,
        type: cleanRem.type,
        dueDate: cleanRem.repeatMonths ? addMonthsIso(todayIso(), cleanRem.repeatMonths) : '',
        dueOdometer: cleanRem.repeatKm ? Math.max(targetOdo, Number(cleanRem.dueOdometer) || 0) + Number(cleanRem.repeatKm) : '',
        repeatKm: cleanRem.repeatKm || '',
        repeatMonths: cleanRem.repeatMonths || '',
        vendor: cleanRem.vendor || '',
        lat: cleanRem.lat ?? '',
        lng: cleanRem.lng ?? '',
        mapsUrl: cleanRem.mapsUrl || '',
        completed: false,
        notes: cleanRem.notes || '',
      };
      await putItem('reminders', next);
    }
  };

  // Reminder Mark Done (+ optional auto-recurrence & log entry)
  const handleMarkReminderDone = async (rem, alsoLog) => {
    const { vehicleName: _vn, vehicleOdo: _vo, eval: _ev, ...cleanRem } = rem;
    const targetOdo = allVehicleOdoMap[cleanRem.vehicleId] ?? currentOdo;
    if (alsoLog) {
      // Do NOT mark the reminder completed until the user actually saves the record!
      const remKind = getReminderKind(cleanRem);
      const isExpenseType = remKind === 'expense';
      const estAmt = Number(cleanRem.estimatedAmount) > 0 ? Number(cleanRem.estimatedAmount) : '';
      const srvIds =
        !isExpenseType && Array.isArray(cleanRem.serviceCategories) && cleanRem.serviceCategories.length > 0
          ? cleanRem.serviceCategories
          : [];
      const fallbackCat =
        cleanRem.category ||
        (isExpenseType ? cleanRem.type : cleanRem.type === 'custom' ? 'general_service' : cleanRem.type);
      const prefillBreakdown =
        !isExpenseType && srvIds.length > 0
          ? srvIds.map((catId, i) => ({
              category: catId,
              amount: i === 0 && srvIds.length === 1 && estAmt ? estAmt : '',
            }))
          : undefined;
      setFormState({
        type: isExpenseType ? 'expense' : 'service',
        record: {
          vehicleId: cleanRem.vehicleId,
          date: todayIso(),
          odometer: targetOdo || '',
          category: fallbackCat,
          amount: isExpenseType ? estAmt : srvIds.length <= 1 ? estAmt : '',
          breakdown: prefillBreakdown,
          __fromReminder: true,
          vendor: cleanRem.vendor || '',
          lat: cleanRem.lat ?? '',
          lng: cleanRem.lng ?? '',
          mapsUrl: cleanRem.mapsUrl || '',
          notes: cleanRem.title,
        },
        pendingReminder: cleanRem,
      });
      return;
    }
    await completeReminderInDb(cleanRem);
    await reloadFromDb();
    showToast(t('savedToast'));
    maybeAutoSyncCloud();
  };

  // Backup / Restore / Export / Sample / Clear
  const handleExportJson = async (includePhotos) => {
    const json = await buildBackupJson(includePhotos);
    const dateStr = todayIso();
    triggerDownload(json, `drivelog-backup-${dateStr}.json`, 'application/json');
  };

  const handleRestoreJson = async (text, mode) => {
    try {
      await restoreFromBackupJson(text, mode);
      await reloadFromDb();
      showToast(t('savedToast'));
    } catch {
      showToast('Invalid JSON backup');
    }
  };

  const handleRestoreCsv = async (text, mode) => {
    try {
      const res = await restoreFromBackupCsv(text, mode);
      const reloaded = await reloadFromDb();
      const { nextCategories, addedCount } = mergeCustomCategoriesFromExpenses(
        reloaded?.expenses || [],
        reloaded?.settings?.categories || null,
        uid
      );
      if (addedCount > 0) {
        await saveSetting('categories', nextCategories);
        setSettings((prev) => ({ ...prev, categories: nextCategories }));
      }
      const summary =
        res.skipped > 0
          ? `${t('csvImportedToast')} ${res.totalRecords} (${t('csvSkippedSuffix')} ${res.skipped})`
          : `${t('csvImportedToast')} ${res.totalRecords}`;
      showToast(summary);
      maybeAutoSyncCloud();
    } catch {
      showToast(t('csvInvalidToast'));
    }
  };

  const handleSavePlace = async (place) => {
    await putItem('places', place);
    await reloadFromDb();
    showToast(t('savedToast'));
    maybeAutoSyncCloud();
  };

  const handleDeletePlace = async (id) => {
    await deleteItem('places', id);
    await reloadFromDb();
    showToast(t('deletedToast'));
    maybeAutoSyncCloud();
  };

  const handleTogglePinPlace = async (place) => {
    if (!place?.id) return;
    const isPinned = Boolean(place.pinned || place.pinnedAt);
    const nextPlace = isPinned
      ? { ...place, pinned: false, pinnedAt: 0 }
      : { ...place, pinned: true, pinnedAt: Date.now() };
    await putItem('places', nextPlace);
    await reloadFromDb();
    maybeAutoSyncCloud();
  };

  const handleSyncHistoryPlaces = async (kind, items) => {
    if (!items || items.length === 0) {
      showToast(t('syncNone'));
      return;
    }
    const newPlaces = items.map((item) => ({
      id: uid('plc'),
      kind,
      name: item.name,
      address: '',
      lat: item.lat ?? '',
      lng: item.lng ?? '',
      notes: '',
      createdAt: new Date().toISOString(),
    }));
    await putMany('places', newPlaces);
    await reloadFromDb();
    showToast(`${t('syncAdded')} ${newPlaces.length}`);
    maybeAutoSyncCloud();
  };

  const handleExportCsv = () => {
    const csv = exportAllToCsv({ vehicles, refuels, expenses, incomes, reminders, places });
    triggerDownload(csv, `drivelog-export-${todayIso()}.csv`, 'text/csv;charset=utf-8');
  };

  const handleLoadSample = async () => {
    await clearAllStores();
    const sample = buildSampleDataset();
    await Promise.all([
      putMany('vehicles', sample.vehicles),
      putMany('refuels', sample.refuels),
      putMany('expenses', sample.expenses),
      putMany('incomes', sample.incomes),
      putMany('reminders', sample.reminders),
      putMany('places', sample.places || []),
      saveSetting('activeVehicleId', sample.vehicles[0].id),
      saveSetting('isSampleData', true),
      saveSetting('initialized', true),
    ]);
    await reloadFromDb();
    navigateTab('home');
    showToast(t('savedToast'));
  };

  const handleClearSampleOrAll = async () => {
    await clearAllStores();
    await saveSetting('activeVehicleId', null);
    await saveSetting('isSampleData', false);
    await saveSetting('initialized', true);
    await reloadFromDb();
    navigateTab('home');
    showToast(t('deletedToast'));
  };

  if (loading) {
    return (
      <div
        style={{
          height: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: 12,
          color: 'var(--text-muted)',
        }}
      >
        <div className="splash-logo">
          <img
            src={settings.theme === 'dark' ? './icons/logo-dark.png' : './icons/logo-light.png'}
            alt="MyJalan"
          />
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>MyJalan</div>
      </div>
    );
  }

  const appLogoSrc = settings.theme === 'dark' ? './icons/logo-dark.png' : './icons/logo-light.png';
  const isProfileSection = [
    'settings',
    'reminders',
    'vehicles',
    'stations',
    'locations',
    'categories',
    'local_backup',
    'cloud_sync',
  ].includes(tab);

  const sidebarItems = [
    { id: 'home', label: t('navHome'), icon: Home },
    { id: 'log', label: t('navLog'), icon: List },
    { id: 'stats', label: t('navStats'), icon: BarChart3 },
    { id: 'settings', label: t('navProfile'), icon: User, badge: overdueCount },
  ];

  const totalRecordCount = refuels.length + expenses.length + incomes.length + reminders.length;

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar">
        <button
          type="button"
          className="sidebar-brand"
          id="sidebar-logo-refresh-btn"
          onClick={() => window.location.reload()}
          aria-label="Refresh"
          title="Refresh"
          style={{ textAlign: 'left', width: '100%' }}
        >
          <div className="brand-mark">
            <img src={appLogoSrc} alt="MyJalan" />
          </div>
          <div>
            <div className="sidebar-brand-title">{t('appShort')}</div>
            <div className="sidebar-brand-sub">{t('appSubtitle')}</div>
          </div>
        </button>

        <button className="sidebar-add-btn" onClick={() => setQuickAddOpen(true)} disabled={!activeVehicle}>
          <Plus size={18} strokeWidth={2.5} />
          <span>{t('addRecord')}</span>
        </button>

        <nav className="sidebar-nav">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              tab === item.id || (item.id === 'settings' && isProfileSection);
            return (
              <button
                key={item.id}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => navigateTab(item.id)}
              >
                <span className="sidebar-nav-item-left">
                  <Icon size={19} />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && <span className="sidebar-count">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', padding: '8px 10px' }}>
          Offline PWA · IndexedDB
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-area">
        {/* Sticky Top Bar */}
        <header className="topbar">
          <div className="topbar-left" style={{ gap: 10 }}>
            <button
              type="button"
              id="topbar-logo-refresh-btn"
              className="brand-mark"
              onClick={() => window.location.reload()}
              aria-label="Refresh"
              title="Refresh"
            >
              <img src={appLogoSrc} alt="MyJalan" />
            </button>

            {tab === 'log' ? (
              <div className="topbar-search">
                <Search size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                <input
                  id="topbar-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchQuery(val);
                    if (val.trim() && tab !== 'log') {
                      setRemindersOpen(false);
                      navigateTab('log');
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && tab !== 'log') {
                      setRemindersOpen(false);
                      navigateTab('log');
                    }
                  }}
                  placeholder={t('searchPlaceholder')}
                  aria-label={t('searchPlaceholder')}
                />
                {searchQuery && (
                  <button
                    type="button"
                    id="topbar-search-clear-btn"
                    className="topbar-search-clear"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            ) : (
              <span className="topbar-app-name" id="topbar-app-name">
                {t('appShort')}
              </span>
            )}
          </div>

          <div className="topbar-actions" style={{ position: 'relative' }}>
            <button
              id="topbar-reminders-btn"
              className="icon-btn topbar-rem-btn"
              onClick={() => setRemindersOpen((v) => !v)}
              aria-label={t('navReminders')}
              aria-expanded={remindersOpen}
              title={t('navReminders')}
            >
              <Bell size={23} />
              {allOverdueCount > 0 ? (
                <span className="topbar-rem-badge num">{allOverdueCount}</span>
              ) : allSoonCount > 0 ? (
                <span className="topbar-rem-dot" aria-hidden="true" />
              ) : null}
            </button>
            {remindersOpen && (
              <RemindersPopover
                items={allActiveReminders}
                overdueCount={allOverdueCount}
                soonCount={allSoonCount}
                showVehicleName={vehicles.length > 1}
                t={t}
                onSelectItem={(item) => {
                  if (item?.vehicleId && item.vehicleId !== activeVehicle?.id) {
                    handleUpdateSetting('activeVehicleId', item.vehicleId);
                  }
                  setRemindersOpen(false);
                  navigateTab('reminders');
                }}
                onManage={() => {
                  setRemindersOpen(false);
                  navigateTab('reminders');
                }}
                onClose={() => setRemindersOpen(false)}
              />
            )}
          </div>
        </header>

        {appUpdate.hasUpdate && (
          <div className="app-update-banner-wrap" id="app-update-banner" role="status">
            <div className="app-update-banner">
              <div className="app-update-left">
                <span className="app-update-icon" aria-hidden="true">
                  {appUpdate.updating ? (
                    <RefreshCw size={17} className="spin" />
                  ) : (
                    <Sparkles size={17} />
                  )}
                </span>
                <div className="app-update-text">
                  <div className="app-update-title">
                    {appUpdate.updating
                      ? t('updateUpdatingTitle')
                      : `${t('updateFoundTitle')}${appUpdate.newVersion ? ` ${appUpdate.newVersion}` : ''}`}
                  </div>
                  <div className="app-update-sub">
                    {appUpdate.updating
                      ? t('updateUpdatingSub')
                      : t('updateFoundSub').replace('{curr}', appUpdate.currentVersion || '')}
                  </div>
                </div>
              </div>
              {!appUpdate.updating && (
                <div className="app-update-actions">
                  <button
                    type="button"
                    id="app-update-later-btn"
                    className="app-update-later-btn"
                    onClick={appUpdate.dismissUpdate}
                  >
                    {t('updateLaterBtn')}
                  </button>
                  <button
                    type="button"
                    id="app-update-now-btn"
                    className="app-update-now-btn"
                    onClick={appUpdate.applyUpdate}
                  >
                    {t('updateNowBtn')}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty State if user cleared all vehicles (keep backup, cloud sync & common pages accessible) */}
        {!activeVehicle &&
        !['settings', 'local_backup', 'cloud_sync', 'categories', 'stations', 'locations', 'vehicles'].includes(tab) ? (
          <div className="page-content">
            <div className="card">
              <div className="empty-state">
                <div className="empty-icon">
                  <Car size={28} />
                </div>
                <div className="empty-title">{t('noVehicleTitle')}</div>
                <button
                  className="btn btn-primary"
                  style={{ marginTop: 10 }}
                  onClick={() => setVehicleModal({ vehicle: null })}
                >
                  <Plus size={17} />
                  {t('addFirstVehicle')}
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: 6 }}
                  onClick={handleLoadSample}
                >
                  {t('loadSampleData')}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {tab === 'home' && (
              <OverviewView
                activeVehicle={activeVehicle}
                vehicles={vehicles}
                vehicleStatsMap={vehicleCardStatsMap}
                refuels={vRefuels}
                refuelStats={refuelStats}
                expenses={vExpenses}
                incomes={vIncomes}
                reminders={vReminders}
                currentOdo={currentOdo}
                receipts={receipts}
                settings={{ ...settings, theme: effectiveTheme }}
                lang={lang}
                t={t}
                onNavigate={navigateTab}
                onOpenFilteredLog={(nextFilter) => {
                  setSearchQuery('');
                  setLogFilter({
                    ...DEFAULT_FILTER_STATE,
                    ...nextFilter,
                  });
                  navigateTab('log');
                }}
                onEditRecord={(type, record) => setFormState({ type, record })}
                onSelectVehicle={handleSelectVehicle}
                onEditVehicle={(v) => setVehicleModal({ vehicle: v })}
                onAddVehicle={() => setVehicleModal({ vehicle: null })}
                onClearSample={handleClearSampleOrAll}
              />
            )}

            {tab === 'log' && (
              <TimelineView
                refuels={vRefuels}
                refuelStats={refuelStats}
                expenses={vExpenses}
                incomes={vIncomes}
                receipts={receipts}
                query={searchQuery}
                filterState={logFilter}
                onChangeFilterState={setLogFilter}
                settings={settings}
                lang={lang}
                t={t}
                onEditRecord={(type, record) => setFormState({ type, record })}
              />
            )}

            {tab === 'stats' && (
              <Suspense
                fallback={
                  <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
                    {lang === 'en'
                      ? 'Loading charts...'
                      : lang === 'ms'
                        ? 'Memuatkan carta...'
                        : '图表加载中...'}
                  </div>
                }
              >
                <AnalyticsView
                  refuelStats={refuelStats}
                  expenses={vExpenses}
                  incomes={vIncomes}
                  receipts={receipts}
                  filterState={statsFilter}
                  onChangeFilterState={setStatsFilter}
                  settings={settings}
                  lang={lang}
                  t={t}
                />
              </Suspense>
            )}

            {tab === 'reminders' && (
              <RemindersView
                reminders={vReminders}
                currentOdo={currentOdo}
                currency={settings.currency || 'RM'}
                customCategories={settings.categories}
                lang={lang}
                t={t}
                onBack={() => navigateTab('settings')}
                onAddReminder={() => setFormState({ type: 'reminder', record: null })}
                onEditReminder={(record) => setFormState({ type: 'reminder', record })}
                onMarkDone={handleMarkReminderDone}
                onDeleteReminder={(id) => handleDeleteRecord('reminder', id)}
              />
            )}

            {tab === 'vehicles' && (
              <VehiclesView
                vehicles={vehicles}
                activeVehicleId={activeVehicle?.id}
                vehicleStatsMap={vehicleCardStatsMap}
                currency={settings.currency || 'RM'}
                fuelUnit={settings.fuelUnit || 'km_l'}
                lang={lang}
                t={t}
                onBack={() => navigateTab('settings')}
                onSelectVehicle={handleSelectVehicle}
                onAddVehicle={() => setVehicleModal({ vehicle: null })}
                onEditVehicle={(vehicle) => setVehicleModal({ vehicle })}
                onMoveVehicle={handleMoveVehicle}
              />
            )}

            {(tab === 'stations' || tab === 'locations') && (() => {
              const currentKind = tab === 'stations' ? 'station' : 'location';
              const isPickingHere = Boolean(pendingPlacePick && pendingPlacePick.kind === currentKind);
              return (
                <PlacesView
                  kind={currentKind}
                  places={places}
                  pickerMode={isPickingHere}
                  selectedName={isPickingHere ? pendingPlacePick.selectedName : ''}
                  historySuggestions={
                    tab === 'stations'
                      ? refuels
                          .filter((r) => r.station && r.station.trim())
                          .map((r) => ({ name: r.station.trim(), lat: r.lat ?? '', lng: r.lng ?? '' }))
                      : [...expenses, ...reminders]
                          .filter((e) => e.vendor && e.vendor.trim())
                          .map((e) => ({ name: e.vendor.trim(), lat: e.lat ?? '', lng: e.lng ?? '' }))
                  }
                  t={t}
                  onBack={() => (isPickingHere ? handleCancelPlacePick() : navigateTab('settings'))}
                  onPickPlace={handleCompletePlacePick}
                  onAddPlace={(prefillName) =>
                    setPlaceFormModal({
                      kind: currentKind,
                      editing: { name: prefillName || '', address: '', lat: '', lng: '', notes: '' },
                    })
                  }
                  onEditPlace={(place) =>
                    setPlaceFormModal({
                      kind: currentKind,
                      editing: { ...place },
                    })
                  }
                  onTogglePinPlace={handleTogglePinPlace}
                  onDeletePlace={handleDeletePlace}
                  onSyncHistory={handleSyncHistoryPlaces}
                />
              );
            })()}

            {tab === 'categories' && (
              <CategoriesView
                customCategories={settings.categories || null}
                lang={lang}
                t={t}
                onBack={() => navigateTab('settings')}
                onSaveCategories={(nextCategories) => handleUpdateSetting('categories', nextCategories)}
              />
            )}

            {tab === 'local_backup' && (
              <LocalBackupView
                counts={{
                  vehicles: vehicles.length,
                  records: totalRecordCount,
                  receipts: receipts.length,
                  breakdown: {
                    refuels: refuels.length,
                    incomes: incomes.length,
                    services: expenses.filter((e) => e.type === 'service').length,
                    expenses: expenses.filter((e) => e.type !== 'service').length,
                    reminders: reminders.length,
                  },
                }}
                t={t}
                onBack={() => navigateTab('settings')}
                onExportJson={handleExportJson}
                onRestoreJson={handleRestoreJson}
                onExportCsv={handleExportCsv}
                onRestoreCsv={handleRestoreCsv}
                onLoadSample={handleLoadSample}
                onClearAll={handleClearSampleOrAll}
              />
            )}

            {tab === 'cloud_sync' && (
              <CloudSyncView
                config={normalizeCloudConfig(settings.cloudConfig)}
                t={t}
                onBack={() => navigateTab('settings')}
                onSaveConfig={handleSaveCloudConfig}
                onPulled={reloadFromDb}
              />
            )}

            {tab === 'settings' && (
              <SettingsView
                vehicles={vehicles}
                counts={{ records: totalRecordCount, receipts: receipts.length }}
                placesCount={{
                  stations: places.filter((p) => p.kind === 'station').length,
                  locations: places.filter((p) => p.kind === 'location').length,
                }}
                overdueCount={overdueCount}
                settings={{ ...settings, theme: effectiveTheme }}
                t={t}
                onOpenVehicles={() => navigateTab('vehicles')}
                onOpenReminders={() => navigateTab('reminders')}
                onOpenPlaces={(kind) => navigateTab(kind === 'station' ? 'stations' : 'locations')}
                onOpenCategories={() => navigateTab('categories')}
                onOpenLocalBackup={() => navigateTab('local_backup')}
                cloudConfig={settings.cloudConfig}
                onOpenCloudSync={() => navigateTab('cloud_sync')}
                onUpdateSetting={handleUpdateSetting}
                pwaInstall={pwaInstall}
                onTriggerInstall={handleTriggerInstall}
              />
            )}
          </>
        )}
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav">
        <button
          className={`nav-item ${tab === 'home' ? 'active' : ''}`}
          onClick={() => navigateTab('home')}
        >
          <Home size={21} strokeWidth={tab === 'home' ? 2.5 : 1.85} />
          <span>{t('navHome')}</span>
        </button>
        <button
          className={`nav-item ${tab === 'log' ? 'active' : ''}`}
          onClick={() => navigateTab('log')}
        >
          <List size={21} strokeWidth={tab === 'log' ? 2.5 : 1.85} />
          <span>{t('navLog')}</span>
        </button>

        <div className="fab-slot">
          <button
            id="fab-quick-add"
            className="fab-btn"
            onClick={() => (activeVehicle ? setQuickAddOpen(true) : setVehicleModal({ vehicle: null }))}
            aria-label={t('addRecord')}
          >
            <Plus size={26} strokeWidth={2.6} />
          </button>
        </div>

        <button
          className={`nav-item ${tab === 'stats' ? 'active' : ''}`}
          onClick={() => navigateTab('stats')}
        >
          <BarChart3 size={21} strokeWidth={tab === 'stats' ? 2.5 : 1.85} />
          <span>{t('navStats')}</span>
        </button>
        <button
          id="nav-profile-btn"
          className={`nav-item ${isProfileSection ? 'active' : ''}`}
          onClick={() => navigateTab('settings')}
        >
          <User size={21} strokeWidth={isProfileSection ? 2.5 : 1.85} />
          <span>{t('navProfile')}</span>
          {overdueCount > 0 && <span className="nav-badge">{overdueCount}</span>}
        </button>
      </nav>

      {/* Modals & Sheets */}
      {quickAddOpen && (
        <QuickAddSheet
          t={t}
          onClose={() => setQuickAddOpen(false)}
          onSelect={(type) => {
            setQuickAddOpen(false);
            setFormState({ type, record: null });
          }}
        />
      )}

      <Suspense fallback={null}>
        {formState && (
          <RecordFormModal
            recordType={formState.type}
            initialRecord={formState.record}
            activeVehicle={activeVehicle}
            lastOdometer={currentOdo}
            allReceipts={receipts}
            places={places}
            recentRefuels={vRefuels.length > 0 ? vRefuels : refuels}
            vehicleRefuels={vRefuels}
            settings={settings}
            lang={lang}
            t={t}
            hidden={Boolean(pendingPlacePick)}
            onSave={handleSaveRecord}
            onDelete={handleDeleteRecord}
            onOpenPlacePicker={handleOpenPlacePickerFromForm}
            onSaveCategories={(next) => handleUpdateSetting('categories', next)}
            onSaveHiddenPlatforms={(next) => handleUpdateSetting('hiddenIncomePlatforms', next)}
            onClose={() => {
              pendingPickCallbackRef.current = null;
              setPendingPlacePick(null);
              setFormState(null);
            }}
          />
        )}

        {placeFormModal && (
          <PlacesManagerModal
            kind={placeFormModal.kind}
            places={places}
            initialEditing={placeFormModal.editing}
            lang={lang}
            t={t}
            onSavePlace={handleSavePlace}
            onDeletePlace={handleDeletePlace}
            onClose={() => setPlaceFormModal(null)}
          />
        )}
      </Suspense>

      {vehicleModal && (
        <VehicleModal
          vehicle={vehicleModal.vehicle}
          existingReminders={
            vehicleModal.vehicle
              ? reminders.filter((r) => r.vehicleId === vehicleModal.vehicle.id && !r.completed)
              : []
          }
          canDelete={vehicles.length > 1}
          lang={lang}
          t={t}
          onPreviewPalette={setPreviewPaletteId}
          onSave={handleSaveVehicle}
          onDelete={handleDeleteVehicle}
          onClose={() => {
            setPreviewPaletteId(null);
            setVehicleModal(null);
          }}
        />
      )}

      {tab === 'home' &&
        pwaInstall.showBanner &&
        !quickAddOpen &&
        !formState &&
        !vehicleModal &&
        !placeFormModal &&
        !remindersOpen &&
        !installGuideOpen && (
          <InstallFloatingBanner
            logoSrc={appLogoSrc}
            canNativePrompt={pwaInstall.canNativePrompt}
            t={t}
            onAction={handleTriggerInstall}
            onDismiss={pwaInstall.dismissBanner}
          />
        )}

      {installGuideOpen && (
        <InstallGuideModal
          logoSrc={appLogoSrc}
          canNativePrompt={pwaInstall.canNativePrompt}
          isIos={pwaInstall.isIos}
          isIosSafari={pwaInstall.isIosSafari}
          isInAppBrowser={pwaInstall.isInAppBrowser}
          t={t}
          onNativeInstall={handleTriggerInstall}
          onClose={() => setInstallGuideOpen(false)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

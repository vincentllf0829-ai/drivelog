import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Home,
  List,
  Plus,
  BarChart3,
  Bell,
  Settings,
  ChevronDown,
  Check,
  Car,
  Moon,
  Sun,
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
  exportAllToCsv,
  triggerDownload,
  uid,
} from './db';
import { createT } from './i18n';
import {
  computeRefuelStats,
  getCurrentOdometer,
  evaluateReminder,
  todayIso,
  addMonthsIso,
} from './utils/calculations';
import { buildSampleDataset } from './utils/sampleData';
import { VEHICLE_COLORS } from './constants';

import OverviewView from './views/OverviewView';
import TimelineView from './views/TimelineView';
import AnalyticsView from './views/AnalyticsView';
import RemindersView from './views/RemindersView';
import SettingsView from './views/SettingsView';

import QuickAddSheet from './components/QuickAddSheet';
import RecordFormModal from './components/RecordFormModal';
import VehicleModal from './components/VehicleModal';
import DrivvoImportModal from './components/DrivvoImportModal';
import PlacesManagerModal from './components/PlacesManagerModal';
import CloudSyncModal from './components/CloudSyncModal';
import { normalizeCloudConfig, pushToCloud } from './utils/cloudSync';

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
    isSampleData: false,
    initialized: false,
  });

  // Modals & UI overlays
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [formState, setFormState] = useState(null); // { type, record }
  const [vehicleModal, setVehicleModal] = useState(null); // { vehicle }
  const [placesModalKind, setPlacesModalKind] = useState(null); // null | 'station' | 'location'
  const [cloudSyncOpen, setCloudSyncOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [toast, setToast] = useState('');

  const lang = settings.lang || 'zh';
  const t = useMemo(() => createT(lang), [lang]);

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Apply theme attribute
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme === 'dark' ? 'dark' : 'light';
  }, [settings.theme]);

  // Reset scroll position when navigating between tabs
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [tab]);

  const reloadFromDb = useCallback(async () => {
    const data = await loadAllData();
    setVehicles(data.vehicles);
    setRefuels(data.refuels);
    setExpenses(data.expenses);
    setIncomes(data.incomes);
    setReminders(data.reminders);
    setPlaces(data.places || []);
    setReceipts(data.receipts);
    setSettings(data.settings);
    return data;
  }, []);

  // Initial load + seed realistic sample dataset on very first visit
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
            saveSetting('isSampleData', true),
            saveSetting('initialized', true),
          ]);
          if (mounted) await reloadFromDb();
        } else if (mounted) {
          setVehicles(data.vehicles);
          setRefuels(data.refuels);
          setExpenses(data.expenses);
          setIncomes(data.incomes);
          setReminders(data.reminders);
          setPlaces(data.places || []);
          setReceipts(data.receipts);
          setSettings(data.settings);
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

  // Setting updates
  const handleUpdateSetting = async (key, value) => {
    await saveSetting(key, value);
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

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

  const handleSaveCloudConfig = async (cfg) => {
    await saveSetting('cloudConfig', cfg);
    setSettings((prev) => ({ ...prev, cloudConfig: cfg }));
  };

  // Vehicle CRUD
  const handleSelectVehicle = async (id) => {
    await handleUpdateSetting('activeVehicleId', id);
    setSwitcherOpen(false);
  };

  const handleSaveVehicle = async (vehicle) => {
    await putItem('vehicles', vehicle);
    await saveSetting('activeVehicleId', vehicle.id);
    await saveSetting('initialized', true);
    await reloadFromDb();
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

  const handleSaveRecord = async (type, record, { newReceipts = [], removedReceiptIds = [] } = {}) => {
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
    if (newReceipts.length > 0) {
      await putMany('receipts', newReceipts);
    }
    if (removedReceiptIds.length > 0) {
      await Promise.all(removedReceiptIds.map((id) => deleteItem('receipts', id)));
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

  // Reminder Mark Done (+ optional auto-recurrence & log entry)
  const handleMarkReminderDone = async (rem, alsoLog) => {
    await putItem('reminders', { ...rem, completed: true, completedAt: todayIso() });
    if (rem.repeatKm || rem.repeatMonths) {
      const next = {
        id: uid('rem'),
        vehicleId: rem.vehicleId,
        title: rem.title,
        type: rem.type,
        dueDate: rem.repeatMonths ? addMonthsIso(todayIso(), rem.repeatMonths) : '',
        dueOdometer: rem.repeatKm ? Math.max(currentOdo, Number(rem.dueOdometer) || 0) + Number(rem.repeatKm) : '',
        repeatKm: rem.repeatKm || '',
        repeatMonths: rem.repeatMonths || '',
        vendor: rem.vendor || '',
        lat: rem.lat ?? '',
        lng: rem.lng ?? '',
        mapsUrl: rem.mapsUrl || '',
        completed: false,
        notes: rem.notes || '',
      };
      await putItem('reminders', next);
    }
    await reloadFromDb();
    if (alsoLog) {
      const isExpenseType = rem.type === 'insurance' || rem.type === 'road_tax';
      setFormState({
        type: isExpenseType ? 'expense' : 'service',
        record: {
          vehicleId: rem.vehicleId,
          date: todayIso(),
          odometer: currentOdo || '',
          category: isExpenseType ? rem.type : rem.type === 'custom' ? 'general_service' : rem.type,
          vendor: rem.vendor || '',
          lat: rem.lat ?? '',
          lng: rem.lng ?? '',
          mapsUrl: rem.mapsUrl || '',
          notes: rem.title,
        },
      });
    } else {
      showToast(t('savedToast'));
    }
  };

  // Drivvo CSV Import handler
  const handleDrivvoImport = async (parsed, targetVehicleId) => {
    let defaultVehId = targetVehicleId;
    const newVehicles = [];
    if (targetVehicleId === 'new') {
      if (parsed.vehicles.length > 0) {
        newVehicles.push(...parsed.vehicles);
        defaultVehId = parsed.vehicles[0].id;
      } else {
        const autoVeh = {
          id: uid('veh'),
          name: 'Imported Vehicle',
          plate: '',
          brand: '',
          year: new Date().getFullYear(),
          fuelType: 'RON95',
          initialOdometer: 0,
          tankCapacity: 40,
          color: VEHICLE_COLORS[vehicles.length % VEHICLE_COLORS.length],
        };
        newVehicles.push(autoVeh);
        defaultVehId = autoVeh.id;
      }
      await putMany('vehicles', newVehicles);
    }

    const vByName = Object.fromEntries(
      [...vehicles, ...newVehicles].map((v) => [v.name.toLowerCase(), v.id])
    );
    const resolveVehId = (hint) => {
      if (targetVehicleId !== 'new') return targetVehicleId;
      if (hint && vByName[hint.toLowerCase()]) return vByName[hint.toLowerCase()];
      return defaultVehId;
    };

    const refToSave = parsed.refuels.map(({ vehicleHint, ...r }) => ({
      ...r,
      vehicleId: resolveVehId(vehicleHint),
    }));
    const expToSave = [...parsed.expenses, ...parsed.services].map(({ vehicleHint, ...e }) => ({
      ...e,
      vehicleId: resolveVehId(vehicleHint),
    }));
    const incToSave = parsed.incomes.map(({ vehicleHint, ...i }) => ({
      ...i,
      vehicleId: resolveVehId(vehicleHint),
    }));
    const remToSave = parsed.reminders.map(({ vehicleHint, ...rm }) => ({
      ...rm,
      vehicleId: resolveVehId(vehicleHint),
    }));

    await Promise.all([
      putMany('refuels', refToSave),
      putMany('expenses', expToSave),
      putMany('incomes', incToSave),
      putMany('reminders', remToSave),
      saveSetting('activeVehicleId', defaultVehId),
      saveSetting('isSampleData', false),
      saveSetting('initialized', true),
    ]);
    await reloadFromDb();
    showToast(t('importSuccess'));
    setTab('log');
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
    setTab('home');
    showToast(t('savedToast'));
  };

  const handleClearSampleOrAll = async () => {
    await clearAllStores();
    await saveSetting('activeVehicleId', null);
    await saveSetting('isSampleData', false);
    await saveSetting('initialized', true);
    await reloadFromDb();
    setTab('home');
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
        <img
          src="./icons/icon-192.png"
          alt="DriveLog"
          style={{ width: 64, height: 64, borderRadius: 18, boxShadow: 'var(--shadow-md)' }}
        />
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>DriveLog</div>
      </div>
    );
  }

  const sidebarItems = [
    { id: 'home', label: t('navHome'), icon: Home },
    { id: 'log', label: t('navLog'), icon: List },
    { id: 'stats', label: t('navStats'), icon: BarChart3 },
    { id: 'reminders', label: t('navReminders'), icon: Bell, badge: overdueCount },
    { id: 'settings', label: t('navSettings'), icon: Settings },
  ];

  const totalRecordCount = refuels.length + expenses.length + incomes.length + reminders.length;

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <img src="./icons/icon-192.png" alt="DriveLog" />
          </div>
          <div>
            <div className="sidebar-brand-title">{t('appShort')}</div>
            <div className="sidebar-brand-sub">{t('appSubtitle')}</div>
          </div>
        </div>

        <button className="sidebar-add-btn" onClick={() => setQuickAddOpen(true)} disabled={!activeVehicle}>
          <Plus size={18} strokeWidth={2.5} />
          <span>{t('addRecord')}</span>
        </button>

        <nav className="sidebar-nav">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`sidebar-nav-item ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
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
          <div className="topbar-left" style={{ position: 'relative' }}>
            <div className="brand-mark">
              <img src="./icons/icon-192.png" alt="DriveLog" />
            </div>

            {activeVehicle ? (
              <button
                className="vehicle-pill"
                onClick={() => setSwitcherOpen((v) => !v)}
                id="vehicle-switcher-btn"
              >
                <span
                  className="vehicle-dot"
                  style={{ background: activeVehicle.color || '#0B7A75' }}
                />
                <span className="vehicle-pill-name">{activeVehicle.name}</span>
                <ChevronDown size={15} color="var(--text-muted)" />
              </button>
            ) : (
              <span style={{ fontWeight: 800, fontSize: 15 }}>{t('appShort')}</span>
            )}

            {switcherOpen && (
              <>
                <div
                  style={{ position: 'fixed', inset: 0, zIndex: 55 }}
                  onClick={() => setSwitcherOpen(false)}
                />
                <div className="drop-menu" style={{ left: 0 }}>
                  {vehicles.map((v) => (
                    <button
                      key={v.id}
                      className={`drop-menu-item ${v.id === activeVehicle?.id ? 'active' : ''}`}
                      onClick={() => handleSelectVehicle(v.id)}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                        <span
                          className="vehicle-dot"
                          style={{ background: v.color || '#0B7A75' }}
                        />
                        <span>
                          <div>{v.name}</div>
                          {v.plate && (
                            <div className="num" style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>
                              {v.plate}
                            </div>
                          )}
                        </span>
                      </span>
                      {v.id === activeVehicle?.id && <Check size={16} />}
                    </button>
                  ))}
                  <div style={{ borderTop: '1px solid var(--border)', margin: '5px 0' }} />
                  <button
                    className="drop-menu-item"
                    onClick={() => {
                      setSwitcherOpen(false);
                      setVehicleModal({ vehicle: null });
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--accent)' }}>
                      <Plus size={16} />
                      {t('addVehicle')}
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="topbar-actions">
            <button
              className="lang-chip"
              onClick={() => handleUpdateSetting('lang', lang === 'zh' ? 'en' : 'zh')}
              aria-label="Toggle language"
            >
              {lang === 'zh' ? 'EN' : '中文'}
            </button>
            <button
              className="icon-btn"
              onClick={() =>
                handleUpdateSetting('theme', settings.theme === 'dark' ? 'light' : 'dark')
              }
              aria-label="Toggle theme"
            >
              {settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="icon-btn"
              onClick={() => setTab('settings')}
              aria-label={t('navSettings')}
            >
              <Settings size={19} />
            </button>
          </div>
        </header>

        {/* Empty State if user cleared all vehicles */}
        {!activeVehicle && tab !== 'settings' ? (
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
                refuels={vRefuels}
                refuelStats={refuelStats}
                expenses={vExpenses}
                incomes={vIncomes}
                reminders={vReminders}
                currentOdo={currentOdo}
                receipts={receipts}
                settings={settings}
                lang={lang}
                t={t}
                onNavigate={setTab}
                onQuickAdd={(type) => setFormState({ type, record: null })}
                onEditRecord={(type, record) => setFormState({ type, record })}
                onOpenVehicleSwitcher={() => setSwitcherOpen(true)}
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
                settings={settings}
                lang={lang}
                t={t}
                onEditRecord={(type, record) => setFormState({ type, record })}
              />
            )}

            {tab === 'stats' && (
              <AnalyticsView
                refuels={vRefuels}
                refuelStats={refuelStats}
                expenses={vExpenses}
                incomes={vIncomes}
                settings={settings}
                lang={lang}
                t={t}
              />
            )}

            {tab === 'reminders' && (
              <RemindersView
                reminders={vReminders}
                currentOdo={currentOdo}
                lang={lang}
                t={t}
                onAddReminder={() => setFormState({ type: 'reminder', record: null })}
                onEditReminder={(record) => setFormState({ type: 'reminder', record })}
                onMarkDone={handleMarkReminderDone}
              />
            )}

            {tab === 'settings' && (
              <SettingsView
                vehicles={vehicles}
                activeVehicleId={activeVehicle?.id}
                counts={{ records: totalRecordCount, receipts: receipts.length }}
                placesCount={{
                  stations: places.filter((p) => p.kind === 'station').length,
                  locations: places.filter((p) => p.kind === 'location').length,
                }}
                settings={settings}
                t={t}
                onSelectVehicle={handleSelectVehicle}
                onAddVehicle={() => setVehicleModal({ vehicle: null })}
                onEditVehicle={(vehicle) => setVehicleModal({ vehicle })}
                onOpenPlaces={(kind) => setPlacesModalKind(kind)}
                cloudConfig={settings.cloudConfig}
                onOpenCloudSync={() => setCloudSyncOpen(true)}
                onUpdateSetting={handleUpdateSetting}
                onOpenImport={() => setImportOpen(true)}
                onExportJson={handleExportJson}
                onRestoreJson={handleRestoreJson}
                onExportCsv={handleExportCsv}
                onLoadSample={handleLoadSample}
                onClearAll={handleClearSampleOrAll}
              />
            )}
          </>
        )}
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav">
        <button
          className={`nav-item ${tab === 'home' ? 'active' : ''}`}
          onClick={() => setTab('home')}
        >
          <Home size={21} />
          <span>{t('navHome')}</span>
        </button>
        <button
          className={`nav-item ${tab === 'log' ? 'active' : ''}`}
          onClick={() => setTab('log')}
        >
          <List size={21} />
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
          onClick={() => setTab('stats')}
        >
          <BarChart3 size={21} />
          <span>{t('navStats')}</span>
        </button>
        <button
          className={`nav-item ${tab === 'reminders' ? 'active' : ''}`}
          onClick={() => setTab('reminders')}
        >
          <Bell size={21} />
          <span>{t('navReminders')}</span>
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

      {formState && (
        <RecordFormModal
          recordType={formState.type}
          initialRecord={formState.record}
          activeVehicle={activeVehicle}
          lastOdometer={currentOdo}
          allReceipts={receipts}
          places={places}
          recentRefuels={vRefuels.length > 0 ? vRefuels : refuels}
          settings={settings}
          lang={lang}
          t={t}
          onSave={handleSaveRecord}
          onDelete={handleDeleteRecord}
          onSavePlace={handleSavePlace}
          onDeletePlace={handleDeletePlace}
          onSyncHistoryPlaces={handleSyncHistoryPlaces}
          onClose={() => setFormState(null)}
        />
      )}

      {placesModalKind && (
        <PlacesManagerModal
          kind={placesModalKind}
          places={places}
          historySuggestions={
            placesModalKind === 'station'
              ? refuels
                  .filter((r) => r.station && r.station.trim())
                  .map((r) => ({ name: r.station.trim(), lat: r.lat ?? '', lng: r.lng ?? '' }))
              : [...expenses, ...reminders]
                  .filter((e) => e.vendor && e.vendor.trim())
                  .map((e) => ({ name: e.vendor.trim(), lat: e.lat ?? '', lng: e.lng ?? '' }))
          }
          lang={lang}
          t={t}
          onSavePlace={handleSavePlace}
          onDeletePlace={handleDeletePlace}
          onSyncHistory={handleSyncHistoryPlaces}
          onClose={() => setPlacesModalKind(null)}
        />
      )}

      {vehicleModal && (
        <VehicleModal
          vehicle={vehicleModal.vehicle}
          canDelete={vehicles.length > 1}
          t={t}
          onSave={handleSaveVehicle}
          onDelete={handleDeleteVehicle}
          onClose={() => setVehicleModal(null)}
        />
      )}

      {importOpen && (
        <DrivvoImportModal
          vehicles={vehicles}
          activeVehicleId={activeVehicle?.id}
          t={t}
          onImport={handleDrivvoImport}
          onClose={() => setImportOpen(false)}
        />
      )}

      {cloudSyncOpen && (
        <CloudSyncModal
          config={normalizeCloudConfig(settings.cloudConfig)}
          t={t}
          onSaveConfig={handleSaveCloudConfig}
          onPulled={reloadFromDb}
          onClose={() => setCloudSyncOpen(false)}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

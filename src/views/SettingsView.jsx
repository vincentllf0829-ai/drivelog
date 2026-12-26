import { useState, useRef } from 'react';
import {
  Car,
  Fuel,
  MapPin,
  Globe,
  Coins,
  Gauge,
  Moon,
  Sun,
  Upload,
  Download,
  FileSpreadsheet,
  Database,
  Trash2,
  Sparkles,
  Smartphone,
  ChevronRight,
  Cloud,
  Bell,
  Tags,
} from 'lucide-react';
import { CURRENCIES, CONSUMPTION_UNITS, getCategoryList } from '../constants';
import ConfirmDialog from '../components/ConfirmDialog';

export default function SettingsView({
  vehicles,
  counts,
  placesCount = { stations: 0, locations: 0 },
  overdueCount = 0,
  cloudConfig,
  settings,
  t,
  onOpenVehicles,
  onOpenReminders,
  onOpenPlaces,
  onOpenCategories,
  onOpenCloudSync,
  onUpdateSetting,
  onOpenImport,
  onExportJson,
  onRestoreJson,
  onExportCsv,
  onLoadSample,
  onClearAll,
}) {
  const [includePhotos, setIncludePhotos] = useState(true);
  const [restoreText, setRestoreText] = useState(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const restoreRef = useRef(null);

  const totalCatCount =
    getCategoryList('expense', settings.categories).length +
    getCategoryList('service', settings.categories).length +
    getCategoryList('income', settings.categories).length;

  const handleRestoreFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRestoreText(text);
    if (restoreRef.current) restoreRef.current.value = '';
  };

  return (
    <div className="page-content">
      <h1 style={{ fontSize: 21, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
        {t('navProfile')}
      </h1>

      {/* Card 1: Vehicles & Common Items (mirrors reference grouped card layout) */}
      <section className="profile-card">
        <div className="profile-card-header">
          <h2 className="profile-card-title">{t('vehicleAndPlacesSection')}</h2>
        </div>

        <div className="profile-row-list">
          <button
            type="button"
            className="profile-row"
            id="settings-vehicles-btn"
            onClick={onOpenVehicles}
          >
            <span className="profile-row-left">
              <Car size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('vehicles')}</span>
            </span>
            <span className="profile-row-right">
              <span className="profile-row-count num">{vehicles.length}</span>
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <button
            type="button"
            className="profile-row"
            id="settings-reminders-btn"
            onClick={onOpenReminders}
          >
            <span className="profile-row-left">
              <Bell size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('navReminders')}</span>
            </span>
            <span className="profile-row-right">
              {overdueCount > 0 && <span className="tag danger num">{overdueCount}</span>}
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <button
            type="button"
            className="profile-row"
            id="settings-stations-btn"
            onClick={() => onOpenPlaces('station')}
          >
            <span className="profile-row-left">
              <Fuel size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('gasStations')}</span>
            </span>
            <span className="profile-row-right">
              <span className="profile-row-count num">{placesCount.stations} {t('placeCountUnit')}</span>
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <button
            type="button"
            className="profile-row"
            id="settings-locations-btn"
            onClick={() => onOpenPlaces('location')}
          >
            <span className="profile-row-left">
              <MapPin size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('savedLocations')}</span>
            </span>
            <span className="profile-row-right">
              <span className="profile-row-count num">{placesCount.locations} {t('placeCountUnit')}</span>
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <button
            type="button"
            className="profile-row"
            id="settings-categories-btn"
            onClick={onOpenCategories}
          >
            <span className="profile-row-left">
              <Tags size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('manageCategories')}</span>
            </span>
            <span className="profile-row-right">
              <span className="profile-row-count num">{totalCatCount}</span>
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>
        </div>
      </section>

      {/* Card 2: Preferences */}
      <section className="profile-card">
        <div className="profile-card-header">
          <h2 className="profile-card-title">{t('preferences')}</h2>
        </div>

        <div className="profile-row-list">
          <div className="profile-row static">
            <span className="profile-row-left">
              <Globe size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('language')}</span>
            </span>
            <div className="segmented" id="settings-language-segmented">
              <button
                type="button"
                className={`seg-btn ${settings.lang === 'zh' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('lang', 'zh')}
              >
                中文
              </button>
              <button
                type="button"
                className={`seg-btn ${settings.lang === 'en' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('lang', 'en')}
              >
                EN
              </button>
              <button
                type="button"
                className={`seg-btn ${settings.lang === 'ms' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('lang', 'ms')}
              >
                BM
              </button>
            </div>
          </div>

          <div className="profile-row static">
            <span className="profile-row-left">
              <Coins size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('currency')}</span>
            </span>
            <div className="segmented" id="settings-currency-segmented">
              {CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  className={`seg-btn ${settings.currency === c.code ? 'active' : ''}`}
                  onClick={() => onUpdateSetting('currency', c.code)}
                >
                  {c.symbol}
                </button>
              ))}
            </div>
          </div>

          <div className="profile-row static">
            <span className="profile-row-left">
              <Gauge size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('fuelUnit')}</span>
            </span>
            <div className="segmented" id="settings-fuelunit-segmented">
              {CONSUMPTION_UNITS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className={`seg-btn ${settings.fuelUnit === u.id ? 'active' : ''}`}
                  onClick={() => onUpdateSetting('fuelUnit', u.id)}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          <div className="profile-row static">
            <span className="profile-row-left">
              {settings.theme === 'dark' ? (
                <Moon size={20} strokeWidth={1.85} className="profile-row-icon" />
              ) : (
                <Sun size={20} strokeWidth={1.85} className="profile-row-icon" />
              )}
              <span className="profile-row-title">{t('theme')}</span>
            </span>
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${settings.theme === 'light' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('theme', 'light')}
              >
                {t('themeLight')}
              </button>
              <button
                type="button"
                className={`seg-btn ${settings.theme === 'dark' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('theme', 'dark')}
              >
                {t('themeDark')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Card 3: Data & Backup */}
      <section className="profile-card">
        <div className="profile-card-header">
          <h2 className="profile-card-title">{t('dataManagement')}</h2>
        </div>

        <div className="profile-row-list">
          <button
            type="button"
            className="profile-row"
            id="settings-cloud-sync-btn"
            onClick={onOpenCloudSync}
          >
            <span className="profile-row-left">
              <Cloud size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('cloudSyncTitle')}</span>
            </span>
            <span className="profile-row-right">
              {cloudConfig?.enabled && <span className="tag accent">{t('cloudSyncConnected')}</span>}
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <button type="button" className="profile-row" onClick={onOpenImport}>
            <span className="profile-row-left">
              <Upload size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('importDrivvo')}</span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <div className="profile-row static">
            <span className="profile-row-left">
              <Database size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('includePhotos')}</span>
            </span>
            <span className="profile-row-right" style={{ gap: 10 }}>
              <span className="profile-row-count num" style={{ fontSize: 11.5 }}>
                {counts.records} / {counts.receipts}
              </span>
              <button
                type="button"
                className={`toggle ${includePhotos ? 'on' : ''}`}
                onClick={() => setIncludePhotos((v) => !v)}
                aria-label={t('includePhotos')}
              >
                <div className="toggle-knob" />
              </button>
            </span>
          </div>

          <button type="button" className="profile-row" onClick={() => onExportJson(includePhotos)}>
            <span className="profile-row-left">
              <Download size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('exportJson')}</span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <button type="button" className="profile-row" onClick={() => restoreRef.current?.click()}>
            <span className="profile-row-left">
              <Upload size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('restoreJson')}</span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>
          <input
            ref={restoreRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreFile}
            style={{ display: 'none' }}
          />

          <button type="button" className="profile-row" onClick={onExportCsv}>
            <span className="profile-row-left">
              <FileSpreadsheet size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('exportCsv')}</span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <button type="button" className="profile-row" onClick={onLoadSample}>
            <span className="profile-row-left">
              <Sparkles size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('loadSampleData')}</span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <button
            type="button"
            id="settings-clear-all-btn"
            className="profile-row"
            onClick={() => setConfirmClearOpen(true)}
          >
            <span className="profile-row-left">
              <Trash2 size={20} strokeWidth={1.85} style={{ color: '#EF4444', flexShrink: 0 }} />
              <span className="profile-row-title" style={{ color: '#EF4444' }}>
                {t('clearAllData')}
              </span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>
        </div>
      </section>

      {/* Card 4: PWA Install Tip */}
      <section className="profile-card">
        <div className="profile-card-header" style={{ paddingBottom: 6 }}>
          <h2 className="profile-card-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Smartphone size={16} />
            <span>{t('installTipTitle')}</span>
          </h2>
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '0 18px 16px', lineHeight: 1.55 }}>
          {t('installTipSub')}
        </div>
      </section>

      {/* Restore Mode Dialog */}
      {restoreText && (
        <div className="modal-backdrop" onClick={() => setRestoreText(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h2 className="modal-title">{t('restoreModeTitle')}</h2>
            </div>
            <div className="modal-body">
              <button
                className="btn btn-primary"
                onClick={() => {
                  onRestoreJson(restoreText, 'merge');
                  setRestoreText(null);
                }}
              >
                {t('restoreMerge')}
              </button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  onRestoreJson(restoreText, 'replace');
                  setRestoreText(null);
                }}
              >
                {t('restoreReplace')}
              </button>
              <button className="btn btn-secondary" onClick={() => setRestoreText(null)}>
                {t('cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        title={t('clearAllData')}
        message={t('clearAllConfirm')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          setConfirmClearOpen(false);
          onClearAll();
        }}
      />
    </div>
  );
}

import { useState } from 'react';
import {
  Car,
  Fuel,
  MapPin,
  Globe,
  Coins,
  Gauge,
  Moon,
  Sun,
  HardDrive,
  Smartphone,
  ChevronRight,
  Cloud,
  Bell,
  Tags,
  CheckCircle2,
  Info,
  Database,
  RefreshCw,
} from 'lucide-react';
import { CURRENCIES, CONSUMPTION_UNITS, getCategoryList } from '../constants';

const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';
const APP_CACHE_NAME = typeof __APP_CACHE_NAME__ !== 'undefined' ? __APP_CACHE_NAME__ : 'dev';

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
  onOpenLocalBackup,
  onOpenCloudSync,
  onUpdateSetting,
  pwaInstall,
  onTriggerInstall,
}) {
  const [updateStatus, setUpdateStatus] = useState('idle'); // idle | checking | latest | ready | unsupported
  const totalCatCount =
    getCategoryList('expense', settings.categories).length +
    getCategoryList('service', settings.categories).length +
    getCategoryList('income', settings.categories).length;

  const handleCheckUpdate = async () => {
    if (updateStatus === 'ready') {
      window.location.reload();
      return;
    }
    if (updateStatus === 'checking') return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      setUpdateStatus('unsupported');
      return;
    }
    setUpdateStatus('checking');
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        setUpdateStatus('unsupported');
        return;
      }
      await reg.update();
      if (reg.waiting || reg.installing) {
        setUpdateStatus('ready');
      } else {
        setUpdateStatus('latest');
      }
    } catch {
      setUpdateStatus('unsupported');
    }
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
            id="settings-local-backup-btn"
            onClick={onOpenLocalBackup}
          >
            <span className="profile-row-left">
              <HardDrive size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('localBackupTitle')}</span>
            </span>
            <span className="profile-row-right">
              <span className="profile-row-count num" style={{ fontSize: 11.5 }}>
                {counts.records} / {counts.receipts}
              </span>
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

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
        </div>
      </section>

      {/* Card 4: PWA Install Card */}
      <section className="profile-card">
        {pwaInstall?.isStandalone ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '14px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <CheckCircle2 size={18} style={{ color: 'var(--income)', flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text)' }}>
                  {t('installInstalledBadge')}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.4 }}>
                  {t('installInstalledSub')}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            id="settings-install-btn"
            className="settings-install-card-btn"
            onClick={onTriggerInstall}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minWidth: 0 }}>
              <Smartphone size={18} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text)' }}>
                  {t('installTipTitle')}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.45 }}>
                  {t('installBannerSub')}
                </div>
              </div>
            </div>
            <span className="btn btn-primary btn-sm" style={{ flexShrink: 0, pointerEvents: 'none', borderRadius: 10 }}>
              {pwaInstall?.canNativePrompt ? t('installNowBtn') : t('installHowBtn')}
            </span>
          </button>
        )}
      </section>

      {/* Card 5: About & Version */}
      <section className="profile-card" id="settings-about-card">
        <div className="profile-card-header">
          <h2 className="profile-card-title">{t('aboutTitle')}</h2>
        </div>

        <div className="profile-row-list">
          <div className="profile-row static">
            <span className="profile-row-left">
              <Info size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('appVersionLabel')}</span>
            </span>
            <span className="profile-row-right">
              <span className="tag accent num" id="settings-app-version" style={{ fontWeight: 700 }}>
                {APP_VERSION}
              </span>
            </span>
          </div>

          <div className="profile-row static">
            <span className="profile-row-left">
              <Database size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('cacheVersionLabel')}</span>
            </span>
            <span className="profile-row-right">
              <span
                className="profile-row-count num"
                style={{ fontSize: 11.5, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}
              >
                {APP_CACHE_NAME}
              </span>
            </span>
          </div>

          <button
            type="button"
            className="profile-row"
            id="settings-check-update-btn"
            onClick={handleCheckUpdate}
          >
            <span className="profile-row-left">
              <RefreshCw
                size={20}
                strokeWidth={1.85}
                className="profile-row-icon"
                style={
                  updateStatus === 'checking'
                    ? { animation: 'spin 0.9s linear infinite' }
                    : updateStatus === 'ready'
                      ? { color: 'var(--accent)' }
                      : undefined
                }
              />
              <span
                className="profile-row-title"
                style={updateStatus === 'ready' ? { color: 'var(--accent)', fontWeight: 700 } : undefined}
              >
                {updateStatus === 'ready' ? t('updateFoundReload') : t('checkUpdateBtn')}
              </span>
            </span>
            <span className="profile-row-right">
              {updateStatus === 'checking' && (
                <span className="profile-row-count" style={{ fontSize: 11.5 }}>{t('updateChecking')}</span>
              )}
              {updateStatus === 'latest' && (
                <span className="profile-row-count" style={{ fontSize: 11.5, color: 'var(--income)' }}>
                  {t('updateUpToDate')}
                </span>
              )}
              {updateStatus === 'unsupported' && (
                <span className="profile-row-count" style={{ fontSize: 11.5 }}>{t('updateUnsupported')}</span>
              )}
              {updateStatus === 'idle' && <ChevronRight size={18} className="profile-row-chevron" />}
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}

import { useState, useRef } from 'react';
import {
  Car,
  Plus,
  Pencil,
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
} from 'lucide-react';
import { CURRENCIES, CONSUMPTION_UNITS } from '../constants';
import BrandLogo from '../components/BrandLogo';

export default function SettingsView({
  vehicles,
  activeVehicleId,
  counts,
  placesCount = { stations: 0, locations: 0 },
  overdueCount = 0,
  cloudConfig,
  settings,
  t,
  onSelectVehicle,
  onAddVehicle,
  onEditVehicle,
  onOpenReminders,
  onOpenPlaces,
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
  const restoreRef = useRef(null);

  const handleRestoreFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRestoreText(text);
    if (restoreRef.current) restoreRef.current.value = '';
  };

  return (
    <div className="page-content">
      <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
        {t('navProfile')}
      </h1>

      {/* Reminders quick entry inside Personal/Settings */}
      <div className="settings-group">
        <button className="settings-row" id="settings-reminders-btn" onClick={onOpenReminders}>
          <div className="settings-row-left">
            <div className="settings-icon" style={{ background: overdueCount > 0 ? 'rgba(220, 38, 38, 0.12)' : 'var(--accent-soft)', color: overdueCount > 0 ? '#DC2626' : 'var(--accent)' }}>
              <Bell size={18} />
            </div>
            <div>
              <div className="settings-title">{t('navReminders')}</div>
              <div className="settings-sub">{t('remindersSub')}</div>
            </div>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {overdueCount > 0 && (
              <span className="tag danger num">{overdueCount}</span>
            )}
            <ChevronRight size={17} color="var(--text-muted)" />
          </div>
        </button>
      </div>

      {/* Vehicles Management */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div className="section-label" style={{ padding: 0 }}>
            {t('vehicles')} ({vehicles.length})
          </div>
          <button className="btn btn-primary btn-sm" onClick={onAddVehicle}>
            <Plus size={15} />
            {t('addVehicle')}
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {vehicles.map((v) => {
            const isActive = v.id === activeVehicleId;
            return (
              <div
                key={v.id}
                className={`vehicle-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelectVehicle(v.id)}
                style={{ cursor: 'pointer' }}
              >
                <BrandLogo brand={v.brand || v.name} size={42} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span style={{ fontWeight: 700, fontSize: 14.5 }}>{v.name}</span>
                    {isActive && <span className="tag accent">{t('activeBadge')}</span>}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }} className="num">
                    {[v.plate, v.year, v.fuelType].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <button
                  className="icon-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditVehicle(v);
                  }}
                  aria-label={t('editVehicle')}
                >
                  <Pencil size={16} />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Saved Gas Stations & Locations */}
      <div>
        <div className="section-label">{t('placesSection')}</div>
        <div className="settings-group">
          <button className="settings-row" id="settings-stations-btn" onClick={() => onOpenPlaces('station')}>
            <div className="settings-row-left" style={{ minWidth: 0, flex: 1 }}>
              <div className="settings-icon" style={{ background: 'var(--fuel-soft)', color: 'var(--fuel)' }}>
                <Fuel size={18} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="settings-title">{t('gasStations')}</div>
                <div className="settings-sub">{t('gasStationsSub')}</div>
              </div>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}>
              <span className="num">{placesCount.stations} {t('placeCountUnit')}</span>
              <ChevronRight size={17} />
            </div>
          </button>

          <button className="settings-row" id="settings-locations-btn" onClick={() => onOpenPlaces('location')}>
            <div className="settings-row-left" style={{ minWidth: 0, flex: 1 }}>
              <div className="settings-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                <MapPin size={18} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="settings-title">{t('savedLocations')}</div>
                <div className="settings-sub">{t('savedLocationsSub')}</div>
              </div>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}>
              <span className="num">{placesCount.locations} {t('placeCountUnit')}</span>
              <ChevronRight size={17} />
            </div>
          </button>
        </div>
      </div>

      {/* Preferences */}
      <div>
        <div className="section-label">{t('preferences')}</div>
        <div className="settings-group">
          <div className="settings-row">
            <div className="settings-row-left">
              <div className="settings-icon"><Globe size={18} /></div>
              <div className="settings-title">{t('language')}</div>
            </div>
            <div className="segmented">
              <button
                className={`seg-btn ${settings.lang === 'zh' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('lang', 'zh')}
              >
                中文
              </button>
              <button
                className={`seg-btn ${settings.lang === 'en' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('lang', 'en')}
              >
                EN
              </button>
            </div>
          </div>

          <div className="settings-row">
            <div className="settings-row-left">
              <div className="settings-icon"><Coins size={18} /></div>
              <div className="settings-title">{t('currency')}</div>
            </div>
            <div className="segmented" id="settings-currency-segmented">
              {CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  className={`seg-btn ${settings.currency === c.code ? 'active' : ''}`}
                  onClick={() => onUpdateSetting('currency', c.code)}
                >
                  {c.code}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-row">
            <div className="settings-row-left">
              <div className="settings-icon"><Gauge size={18} /></div>
              <div className="settings-title">{t('fuelUnit')}</div>
            </div>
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

          <div className="settings-row">
            <div className="settings-row-left">
              <div className="settings-icon">
                {settings.theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
              </div>
              <div className="settings-title">{t('theme')}</div>
            </div>
            <div className="segmented">
              <button
                className={`seg-btn ${settings.theme === 'light' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('theme', 'light')}
              >
                {t('themeLight')}
              </button>
              <button
                className={`seg-btn ${settings.theme === 'dark' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('theme', 'dark')}
              >
                {t('themeDark')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Data Management & Drivvo Import */}
      <div>
        <div className="section-label">{t('dataManagement')}</div>
        <div className="settings-group">
          <button className="settings-row" id="settings-cloud-sync-btn" onClick={onOpenCloudSync}>
            <div className="settings-row-left">
              <div className="settings-icon" style={{ background: 'var(--expense-soft)', color: 'var(--expense)' }}>
                <Cloud size={18} />
              </div>
              <div>
                <div className="settings-title">{t('cloudSyncTitle')}</div>
                <div className="settings-sub">{t('cloudSyncSub')}</div>
              </div>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              {cloudConfig?.enabled && <span className="tag accent">{t('cloudSyncConnected')}</span>}
              <ChevronRight size={17} color="var(--text-muted)" />
            </div>
          </button>

          <button className="settings-row" onClick={onOpenImport}>
            <div className="settings-row-left">
              <div className="settings-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                <Upload size={18} />
              </div>
              <div>
                <div className="settings-title">{t('importDrivvo')}</div>
                <div className="settings-sub">{t('importDrivvoSub')}</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--text-muted)" />
          </button>

          <div className="settings-row">
            <div className="settings-row-left">
              <div className="settings-icon"><Database size={18} /></div>
              <div>
                <div className="settings-title">{t('includePhotos')}</div>
                <div className="settings-sub num">
                  {counts.records} {t('recordsLabel')} · {counts.receipts} {t('photosLabel')}
                </div>
              </div>
            </div>
            <button
              className={`toggle ${includePhotos ? 'on' : ''}`}
              onClick={() => setIncludePhotos((v) => !v)}
              aria-label={t('includePhotos')}
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <button className="settings-row" onClick={() => onExportJson(includePhotos)}>
            <div className="settings-row-left">
              <div className="settings-icon"><Download size={18} /></div>
              <div>
                <div className="settings-title">{t('exportJson')}</div>
                <div className="settings-sub">{t('exportJsonSub')}</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--text-muted)" />
          </button>

          <button className="settings-row" onClick={() => restoreRef.current?.click()}>
            <div className="settings-row-left">
              <div className="settings-icon"><Upload size={18} /></div>
              <div>
                <div className="settings-title">{t('restoreJson')}</div>
                <div className="settings-sub">{t('restoreJsonSub')}</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--text-muted)" />
          </button>
          <input
            ref={restoreRef}
            type="file"
            accept=".json,application/json"
            onChange={handleRestoreFile}
            style={{ display: 'none' }}
          />

          <button className="settings-row" onClick={onExportCsv}>
            <div className="settings-row-left">
              <div className="settings-icon"><FileSpreadsheet size={18} /></div>
              <div>
                <div className="settings-title">{t('exportCsv')}</div>
                <div className="settings-sub">{t('exportCsvSub')}</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--text-muted)" />
          </button>

          <button className="settings-row" onClick={onLoadSample}>
            <div className="settings-row-left">
              <div className="settings-icon"><Sparkles size={18} /></div>
              <div>
                <div className="settings-title">{t('loadSampleData')}</div>
                <div className="settings-sub">{t('loadSampleSub')}</div>
              </div>
            </div>
            <ChevronRight size={17} color="var(--text-muted)" />
          </button>

          <button
            className="settings-row"
            onClick={() => {
              if (window.confirm(t('clearAllConfirm'))) onClearAll();
            }}
          >
            <div className="settings-row-left">
              <div className="settings-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
                <Trash2 size={18} />
              </div>
              <div>
                <div className="settings-title" style={{ color: 'var(--danger)' }}>
                  {t('clearAllData')}
                </div>
                <div className="settings-sub">{t('clearAllSub')}</div>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* PWA Install Tip */}
      <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div className="settings-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
          <Smartphone size={18} />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 13.5 }}>{t('installTipTitle')}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3, lineHeight: 1.5 }}>
            {t('installTipSub')}
          </div>
        </div>
      </div>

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
    </div>
  );
}

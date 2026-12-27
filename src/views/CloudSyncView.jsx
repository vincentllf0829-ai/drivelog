import { useState, useRef } from 'react';
import {
  ChevronLeft,
  Cloud,
  UploadCloud,
  DownloadCloud,
  Upload,
  Download,
  Loader2,
  CheckCircle2,
  ChevronRight,
  Save,
} from 'lucide-react';
import { normalizeCloudConfig, pushToCloud, pullFromCloud } from '../utils/cloudSync';
import { triggerDownload } from '../db';

export default function CloudSyncView({
  config,
  t,
  onBack,
  onSaveConfig,
  onPulled,
}) {
  const [draft, setDraft] = useState(() => normalizeCloudConfig(config));
  const [busy, setBusy] = useState(''); // '' | 'push' | 'pull'
  const [statusMsg, setStatusMsg] = useState('');
  const [statusErr, setStatusErr] = useState('');
  const importCfgRef = useRef(null);

  const update = (k, v) => setDraft((prev) => ({ ...prev, [k]: v }));

  const handleSave = async () => {
    const saved = { ...draft, enabled: Boolean(draft.endpoint.trim()) };
    await onSaveConfig(saved);
    setDraft(saved);
    setStatusErr('');
    setStatusMsg(t('savedToast'));
  };

  const handlePush = async () => {
    setBusy('push');
    setStatusErr('');
    setStatusMsg('');
    try {
      const cfg = { ...draft, enabled: Boolean(draft.endpoint.trim()) };
      const res = await pushToCloud(cfg);
      const next = { ...cfg, lastSyncedAt: res.updatedAt };
      setDraft(next);
      await onSaveConfig(next);
      setStatusMsg(t('cloudPushOk'));
    } catch (err) {
      setStatusErr(`${t('cloudError')}: ${err.message}`);
    } finally {
      setBusy('');
    }
  };

  const handlePull = async () => {
    setBusy('pull');
    setStatusErr('');
    setStatusMsg('');
    try {
      const cfg = { ...draft, enabled: Boolean(draft.endpoint.trim()) };
      const res = await pullFromCloud(cfg);
      const next = { ...cfg, lastSyncedAt: res.updatedAt };
      setDraft(next);
      await onSaveConfig(next);
      await onPulled();
      setStatusMsg(`${t('cloudPullOk')} (${res.placesCount} ${t('gasStations')})`);
    } catch (err) {
      setStatusErr(
        err.message === 'EMPTY_CLOUD' ? t('cloudEmpty') : `${t('cloudError')}: ${err.message}`
      );
    } finally {
      setBusy('');
    }
  };

  const handleExportConfig = () => {
    const payload = {
      type: 'myjalan_cloud_config',
      version: 1,
      exportedAt: new Date().toISOString(),
      cloudConfig: normalizeCloudConfig(draft),
    };
    triggerDownload(
      JSON.stringify(payload, null, 2),
      'myjalan-cloud-config.json',
      'application/json;charset=utf-8'
    );
    setStatusErr('');
    setStatusMsg(t('cloudCfgExportOk'));
  };

  const handleImportConfigFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatusErr('');
    setStatusMsg('');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawCfg = parsed?.cloudConfig || parsed;
      if (!rawCfg || typeof rawCfg !== 'object' || !('endpoint' in rawCfg || 'provider' in rawCfg)) {
        setStatusErr(t('cloudCfgInvalid'));
        return;
      }
      const next = normalizeCloudConfig({
        ...rawCfg,
        enabled: Boolean(String(rawCfg.endpoint || '').trim()),
      });
      setDraft(next);
      await onSaveConfig(next);
      setStatusMsg(t('cloudCfgImportOk'));
    } catch {
      setStatusErr(t('cloudCfgInvalid'));
    }
  };

  const isConfigured = Boolean(draft.endpoint.trim());

  return (
    <div className="page-content">
      {/* Header matching VehiclesView / PlacesView / CategoriesView */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onBack && (
            <button
              type="button"
              id="cloud-sync-back-btn"
              className="icon-btn"
              onClick={onBack}
              aria-label={t('navProfile')}
              style={{ width: 34, height: 34 }}
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
            {t('cloudSyncTitle')}
          </h1>
        </div>
        {isConfigured && (
          <span className="tag accent">{t('cloudSyncConnected')}</span>
        )}
      </div>

      {/* Intro & Status */}
      <div className="card" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <Cloud size={19} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {t('cloudSyncIntro')}
          </div>
        </div>
        {draft.lastSyncedAt && (
          <div className="field-hint num" style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
            <CheckCircle2 size={13} color="var(--income)" />
            {t('cloudLastSync')}: {new Date(draft.lastSyncedAt).toLocaleString()}
          </div>
        )}
      </div>

      {statusMsg && (
        <div className="economy-preview" style={{ background: 'var(--income-soft)', color: 'var(--income)' }}>
          <span>{statusMsg}</span>
        </div>
      )}
      {statusErr && <div className="geo-error">{statusErr}</div>}

      {/* Config Form Card */}
      <section className="profile-card">
        <div className="profile-card-header">
          <h2 className="profile-card-title">{t('cloudConfigCardTitle')}</h2>
        </div>

        <div style={{ padding: '12px 16px 16px', display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div className="field">
            <label className="field-label">{t('cloudProvider')}</label>
            <div className="segmented" style={{ width: '100%' }}>
              <button
                type="button"
                className={`seg-btn ${draft.provider === 'firebase' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => update('provider', 'firebase')}
              >
                Firebase RTDB
              </button>
              <button
                type="button"
                className={`seg-btn ${draft.provider === 'supabase' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => update('provider', 'supabase')}
              >
                Supabase
              </button>
            </div>
          </div>

          <div className="field">
            <label className="field-label">
              {draft.provider === 'supabase' ? 'Supabase Project URL' : 'Firebase Database URL'}
            </label>
            <input
              type="url"
              id="cloud-endpoint-input"
              className="input"
              value={draft.endpoint}
              onChange={(e) => update('endpoint', e.target.value)}
              placeholder={
                draft.provider === 'supabase'
                  ? 'https://xxxx.supabase.co'
                  : 'https://your-app-default-rtdb.asia-southeast1.firebasedatabase.app'
              }
            />
          </div>

          <div className="field-grid-2">
            <div className="field">
              <label className="field-label">
                {draft.provider === 'supabase' ? 'Anon Key' : t('cloudAuthOptional')}
              </label>
              <input
                type="password"
                id="cloud-apikey-input"
                className="input"
                value={draft.apiKey}
                onChange={(e) => update('apiKey', e.target.value)}
                placeholder={draft.provider === 'supabase' ? 'eyJ...' : 'Optional'}
              />
            </div>
            <div className="field">
              <label className="field-label">{t('cloudSyncId')}</label>
              <input
                id="cloud-syncid-input"
                className="input"
                value={draft.syncId}
                onChange={(e) => update('syncId', e.target.value)}
                placeholder="my-car"
              />
            </div>
          </div>

          <div className="settings-row" style={{ padding: '4px 0', borderBottom: 'none' }}>
            <div>
              <div className="settings-title">{t('cloudAutoSync')}</div>
              <div className="settings-sub">{t('cloudAutoSyncSub')}</div>
            </div>
            <button
              type="button"
              id="cloud-autosync-toggle"
              className={`toggle ${draft.autoSync ? 'on' : ''}`}
              onClick={() => update('autoSync', !draft.autoSync)}
              aria-label={t('cloudAutoSync')}
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <button
            type="button"
            id="cloud-save-config-btn"
            className="btn btn-primary"
            onClick={handleSave}
          >
            <Save size={16} />
            <span>{t('save')}</span>
          </button>
        </div>
      </section>

      {/* Data Sync Actions Card */}
      <section className="profile-card">
        <div className="profile-card-header">
          <h2 className="profile-card-title">{t('cloudDataActionsTitle')}</h2>
        </div>

        <div className="profile-row-list">
          <button
            type="button"
            id="cloud-push-btn"
            className="profile-row"
            disabled={!isConfigured || Boolean(busy)}
            style={{ opacity: !isConfigured || busy ? 0.55 : 1 }}
            onClick={handlePush}
          >
            <span className="profile-row-left">
              {busy === 'push' ? (
                <Loader2 size={20} className="spin profile-row-icon" />
              ) : (
                <UploadCloud size={20} strokeWidth={1.85} className="profile-row-icon" />
              )}
              <span className="profile-row-title">{t('cloudPushBtn')}</span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <button
            type="button"
            id="cloud-pull-btn"
            className="profile-row"
            disabled={!isConfigured || Boolean(busy)}
            style={{ opacity: !isConfigured || busy ? 0.55 : 1 }}
            onClick={handlePull}
          >
            <span className="profile-row-left">
              {busy === 'pull' ? (
                <Loader2 size={20} className="spin profile-row-icon" />
              ) : (
                <DownloadCloud size={20} strokeWidth={1.85} className="profile-row-icon" />
              )}
              <span className="profile-row-title">{t('cloudPullBtn')}</span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>
        </div>
      </section>

      {/* Cloud Config Export / Import Card */}
      <section className="profile-card">
        <div className="profile-card-header">
          <h2 className="profile-card-title">{t('cloudCfgBackupTitle')}</h2>
        </div>

        <div className="profile-row-list">
          <button
            type="button"
            id="cloud-export-cfg-btn"
            className="profile-row"
            onClick={handleExportConfig}
          >
            <span className="profile-row-left">
              <Upload size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('cloudCfgExportBtn')}</span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <button
            type="button"
            id="cloud-import-cfg-btn"
            className="profile-row"
            onClick={() => importCfgRef.current?.click()}
          >
            <span className="profile-row-left">
              <Download size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('cloudCfgImportBtn')}</span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>
          <input
            ref={importCfgRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportConfigFile}
            style={{ display: 'none' }}
          />
        </div>

        <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '0 16px 14px', lineHeight: 1.45 }}>
          {t('cloudCfgWarn')}
        </div>
      </section>
    </div>
  );
}

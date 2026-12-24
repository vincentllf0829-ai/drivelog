import { useState } from 'react';
import { X, Cloud, UploadCloud, DownloadCloud, Loader2, CheckCircle2 } from 'lucide-react';
import { normalizeCloudConfig, pushToCloud, pullFromCloud } from '../utils/cloudSync';

export default function CloudSyncModal({
  config,
  t,
  onSaveConfig,
  onPulled,
  onClose,
}) {
  const [draft, setDraft] = useState(() => normalizeCloudConfig(config));
  const [busy, setBusy] = useState(''); // '' | 'push' | 'pull'
  const [statusMsg, setStatusMsg] = useState('');
  const [statusErr, setStatusErr] = useState('');

  const update = (k, v) => setDraft((prev) => ({ ...prev, [k]: v }));

  const handleSave = async () => {
    const saved = { ...draft, enabled: Boolean(draft.endpoint.trim()) };
    await onSaveConfig(saved);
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

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Cloud size={20} color="var(--accent)" />
            <h2 className="modal-title">{t('cloudSyncTitle')}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5, background: 'var(--bg)', padding: '10px 12px', borderRadius: 12 }}>
            {t('cloudSyncIntro')}
          </div>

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
                className="input"
                value={draft.apiKey}
                onChange={(e) => update('apiKey', e.target.value)}
                placeholder={draft.provider === 'supabase' ? 'eyJ...' : 'Optional'}
              />
            </div>
            <div className="field">
              <label className="field-label">{t('cloudSyncId')}</label>
              <input
                className="input"
                value={draft.syncId}
                onChange={(e) => update('syncId', e.target.value)}
                placeholder="my-car"
              />
            </div>
          </div>

          <div className="settings-row" style={{ padding: '8px 0', borderBottom: 'none' }}>
            <div>
              <div className="settings-title">{t('cloudAutoSync')}</div>
              <div className="settings-sub">{t('cloudAutoSyncSub')}</div>
            </div>
            <button
              type="button"
              className={`toggle ${draft.autoSync ? 'on' : ''}`}
              onClick={() => update('autoSync', !draft.autoSync)}
              aria-label={t('cloudAutoSync')}
            >
              <div className="toggle-knob" />
            </button>
          </div>

          {draft.lastSyncedAt && (
            <div className="field-hint num" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <CheckCircle2 size={13} color="var(--income)" />
              {t('cloudLastSync')}: {new Date(draft.lastSyncedAt).toLocaleString()}
            </div>
          )}

          {statusMsg && (
            <div className="economy-preview" style={{ background: 'var(--income-soft)', color: 'var(--income)' }}>
              <span>{statusMsg}</span>
            </div>
          )}

          {statusErr && <div className="geo-error">{statusErr}</div>}

          <div className="field-grid-2">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!draft.endpoint.trim() || Boolean(busy)}
              onClick={handlePush}
            >
              {busy === 'push' ? <Loader2 size={16} className="spin" /> : <UploadCloud size={16} />}
              <span>{t('cloudPushBtn')}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!draft.endpoint.trim() || Boolean(busy)}
              onClick={handlePull}
            >
              {busy === 'pull' ? <Loader2 size={16} className="spin" /> : <DownloadCloud size={16} />}
              <span>{t('cloudPullBtn')}</span>
            </button>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
            {t('close')}
          </button>
          <button type="button" className="btn btn-primary" style={{ flex: 1.4 }} onClick={handleSave}>
            {t('save')}
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState, useRef } from 'react';
import {
  ChevronLeft,
  Database,
  Upload,
  Download,
  FileSpreadsheet,
  Sparkles,
  Trash2,
  ChevronRight,
  Car,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';

export default function LocalBackupView({
  counts = { vehicles: 0, records: 0, receipts: 0 },
  t,
  onBack,
  onExportJson,
  onRestoreJson,
  onExportCsv,
  onRestoreCsv,
  onLoadSample,
  onClearAll,
}) {
  const [includePhotos, setIncludePhotos] = useState(true);
  const [restorePayload, setRestorePayload] = useState(null); // { kind: 'json' | 'csv', text }
  const [pendingCsvReplace, setPendingCsvReplace] = useState(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const restoreRef = useRef(null);
  const csvRestoreRef = useRef(null);

  const handleRestoreFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRestorePayload({ kind: 'json', text });
    e.target.value = '';
  };

  const handleRestoreCsvFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRestorePayload({ kind: 'csv', text });
    e.target.value = '';
  };

  return (
    <div className="page-content">
      {/* Header matching VehiclesView / PlacesView / CategoriesView */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {onBack && (
          <button
            type="button"
            id="local-backup-back-btn"
            className="icon-btn"
            onClick={onBack}
            aria-label={t('navProfile')}
            style={{ width: 34, height: 34 }}
          >
            <ChevronLeft size={20} />
          </button>
        )}
        <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
          {t('localBackupTitle')}
        </h1>
      </div>

      {/* Data summary stats */}
      <div
        className="card"
        style={{
          padding: '14px 16px',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 10,
          textAlign: 'center',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <Car size={17} color="var(--accent)" />
          <div className="num" style={{ fontSize: 18, fontWeight: 800 }}>{counts.vehicles ?? 0}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{t('vehicles')}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <FileText size={17} color="var(--accent)" />
          <div className="num" style={{ fontSize: 18, fontWeight: 800 }}>{counts.records ?? 0}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{t('navLog')}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <ImageIcon size={17} color="var(--accent)" />
          <div className="num" style={{ fontSize: 18, fontWeight: 800 }}>{counts.receipts ?? 0}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{t('receipts')}</div>
        </div>
      </div>

      {/* Backup & Restore Card */}
      <section className="profile-card">
        <div className="profile-card-header">
          <h2 className="profile-card-title">{t('localBackupCardTitle')}</h2>
        </div>

        <div className="profile-row-list">
          <div className="profile-row static">
            <span className="profile-row-left">
              <Database size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('includePhotos')}</span>
            </span>
            <button
              type="button"
              id="local-backup-photos-toggle"
              className={`toggle ${includePhotos ? 'on' : ''}`}
              onClick={() => setIncludePhotos((v) => !v)}
              aria-label={t('includePhotos')}
            >
              <div className="toggle-knob" />
            </button>
          </div>

          <button
            type="button"
            id="local-export-json-btn"
            className="profile-row"
            onClick={() => onExportJson(includePhotos)}
          >
            <span className="profile-row-left">
              <Upload size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('exportJson')}</span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <button
            type="button"
            id="local-import-json-btn"
            className="profile-row"
            onClick={() => restoreRef.current?.click()}
          >
            <span className="profile-row-left">
              <Download size={20} strokeWidth={1.85} className="profile-row-icon" />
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

          <button
            type="button"
            id="local-export-csv-btn"
            className="profile-row"
            onClick={onExportCsv}
          >
            <span className="profile-row-left">
              <FileSpreadsheet size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('exportCsv')}</span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>

          <button
            type="button"
            id="local-import-csv-btn"
            className="profile-row"
            onClick={() => csvRestoreRef.current?.click()}
          >
            <span className="profile-row-left">
              <Download size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('importCsv')}</span>
            </span>
            <span className="profile-row-right">
              <ChevronRight size={18} className="profile-row-chevron" />
            </span>
          </button>
          <input
            ref={csvRestoreRef}
            type="file"
            accept=".csv,text/csv,text/plain"
            onChange={handleRestoreCsvFile}
            style={{ display: 'none' }}
          />
        </div>
      </section>

      {/* Danger Zone Card */}
      <section className="profile-card">
        <div className="profile-card-header">
          <h2 className="profile-card-title">{t('dangerZoneTitle')}</h2>
        </div>

        <div className="profile-row-list">
          <button
            type="button"
            id="local-load-sample-btn"
            className="profile-row"
            onClick={onLoadSample}
          >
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

      {/* Restore Mode Dialog */}
      {restorePayload && (
        <div className="modal-backdrop" onClick={() => setRestorePayload(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <div className="modal-header">
              <h2 className="modal-title">{t('restoreModeTitle')}</h2>
            </div>
            <div className="modal-body">
              {restorePayload.kind === 'csv' && (
                <div
                  style={{
                    fontSize: 12,
                    lineHeight: 1.5,
                    color: 'var(--warn)',
                    background: 'var(--warn-soft)',
                    padding: '10px 12px',
                    borderRadius: 12,
                  }}
                >
                  {t('csvImportNote')}
                </div>
              )}
              <button
                type="button"
                id="restore-mode-merge-btn"
                className="btn btn-primary"
                onClick={() => {
                  const payload = restorePayload;
                  setRestorePayload(null);
                  if (payload.kind === 'csv') onRestoreCsv?.(payload.text, 'merge');
                  else onRestoreJson(payload.text, 'merge');
                }}
              >
                {t('restoreMerge')}
              </button>
              <button
                type="button"
                id="restore-mode-replace-btn"
                className="btn btn-danger"
                onClick={() => {
                  const payload = restorePayload;
                  setRestorePayload(null);
                  if (payload.kind === 'csv') {
                    setPendingCsvReplace(payload.text);
                  } else {
                    onRestoreJson(payload.text, 'replace');
                  }
                }}
              >
                {t('restoreReplace')}
              </button>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%' }}
                onClick={() => setRestorePayload(null)}
              >
                {t('cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingCsvReplace)}
        title={t('restoreReplace')}
        message={t('csvImportReplaceConfirm')}
        confirmLabel={t('restoreReplace')}
        cancelLabel={t('cancel')}
        countdownSeconds={10}
        onCancel={() => setPendingCsvReplace(null)}
        onConfirm={() => {
          const text = pendingCsvReplace;
          setPendingCsvReplace(null);
          onRestoreCsv?.(text, 'replace');
        }}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        title={t('clearAllData')}
        message={t('clearAllConfirm')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        countdownSeconds={10}
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          setConfirmClearOpen(false);
          onClearAll();
        }}
      />
    </div>
  );
}

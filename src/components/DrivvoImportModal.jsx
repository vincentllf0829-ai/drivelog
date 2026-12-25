import { useState, useRef } from 'react';
import { X, Upload, Download, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { parseDrivvoCsv, generateSampleDrivvoCsv } from '../utils/drivvoImport';
import CustomSelect from './CustomSelect';
import { triggerDownload } from '../db';

export default function DrivvoImportModal({
  vehicles,
  activeVehicleId,
  t,
  onImport,
  onClose,
}) {
  const fileRef = useRef(null);
  const [parsed, setParsed] = useState(null);
  const [fileName, setFileName] = useState('');
  const [targetVehicleId, setTargetVehicleId] = useState(activeVehicleId || 'new');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const totalCount = parsed
    ? parsed.refuels.length +
      parsed.expenses.length +
      parsed.services.length +
      parsed.incomes.length +
      parsed.reminders.length +
      parsed.vehicles.length
    : 0;

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setFileName(file.name);
    try {
      const text = await file.text();
      const result = parseDrivvoCsv(text);
      const count =
        result.refuels.length +
        result.expenses.length +
        result.services.length +
        result.incomes.length +
        result.reminders.length +
        result.vehicles.length;
      if (count === 0) {
        setParsed(null);
        setError(t('noDataParsed'));
      } else {
        setParsed(result);
        if (result.vehicles.length > 0) setTargetVehicleId('new');
      }
    } catch {
      setError(t('noDataParsed'));
    }
  };

  const handleConfirm = async () => {
    if (!parsed) return;
    setBusy(true);
    try {
      await onImport(parsed, targetVehicleId);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleSampleDownload = () => {
    triggerDownload(generateSampleDrivvoCsv(), 'drivvo-sample-backup.csv', 'text/csv;charset=utf-8');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{t('importTitle')}</h2>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="upload-zone" onClick={() => fileRef.current?.click()}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {parsed ? <FileSpreadsheet size={24} /> : <Upload size={24} />}
            </div>
            <div style={{ fontWeight: 700, fontSize: 14.5 }}>
              {fileName || t('importDropHint')}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 340 }}>
              {t('importSupportHint')}
            </div>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv,text/plain"
            onChange={handleFile}
            style={{ display: 'none' }}
          />

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ alignSelf: 'flex-start' }}
            onClick={handleSampleDownload}
          >
            <Download size={15} />
            {t('downloadSampleCsv')}
          </button>

          {error && (
            <div className="alert-banner overdue" style={{ cursor: 'default' }}>
              <span>{error}</span>
            </div>
          )}

          {parsed && totalCount > 0 && (
            <>
              <div className="section-label" style={{ paddingBottom: 0 }}>
                {t('previewTitle')}
              </div>
              <div className="import-counts">
                <div className="import-count-box">
                  <div className="import-count-num num">{parsed.vehicles.length}</div>
                  <div className="import-count-label">{t('sectionVehicles')}</div>
                </div>
                <div className="import-count-box">
                  <div className="import-count-num num">{parsed.refuels.length}</div>
                  <div className="import-count-label">{t('sectionRefuels')}</div>
                </div>
                <div className="import-count-box">
                  <div className="import-count-num num">{parsed.expenses.length}</div>
                  <div className="import-count-label">{t('sectionExpenses')}</div>
                </div>
                <div className="import-count-box">
                  <div className="import-count-num num">{parsed.services.length}</div>
                  <div className="import-count-label">{t('sectionServices')}</div>
                </div>
                <div className="import-count-box">
                  <div className="import-count-num num">{parsed.incomes.length}</div>
                  <div className="import-count-label">{t('sectionIncomes')}</div>
                </div>
                <div className="import-count-box">
                  <div className="import-count-num num">{parsed.reminders.length}</div>
                  <div className="import-count-label">{t('sectionReminders')}</div>
                </div>
              </div>

              <div className="field">
                <label className="field-label">{t('targetVehicle')}</label>
                <CustomSelect
                  value={targetVehicleId}
                  title={t('targetVehicle')}
                  options={[
                    ...(parsed.vehicles.length > 0
                      ? [
                          {
                            value: 'new',
                            label: `${t('createNewVehicle')} (${parsed.vehicles.map((v) => v.name).join(', ')})`,
                          },
                        ]
                      : []),
                    ...vehicles.map((v) => ({
                      value: v.id,
                      label: `${v.name}${v.plate ? ` (${v.plate})` : ''}`,
                    })),
                    ...(parsed.vehicles.length === 0
                      ? [{ value: 'new', label: t('createNewVehicle') }]
                      : []),
                  ]}
                  onChange={setTargetVehicleId}
                />
              </div>

              {parsed.refuels.length > 0 && (
                <div
                  style={{
                    background: 'var(--bg)',
                    borderRadius: 12,
                    padding: '10px 12px',
                    fontSize: 12,
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>
                    {t('importRowsSample')} ({t('sectionRefuels')})
                  </div>
                  {parsed.refuels.slice(0, 3).map((r) => (
                    <div
                      key={r.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '3px 0',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span className="num">
                        {r.date} · {r.odometer} km
                      </span>
                      <span className="num">
                        {r.liters}L · {r.totalCost.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>
            {t('cancel')}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1.4 }}
            disabled={!parsed || totalCount === 0 || busy}
            onClick={handleConfirm}
          >
            <CheckCircle2 size={17} />
            {busy ? t('importing') : t('confirmImport')}
          </button>
        </div>
      </div>
    </div>
  );
}

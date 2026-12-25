import { useState, useRef } from 'react';
import { Camera, X, Download, ZoomIn } from 'lucide-react';
import { compressImageFile } from '../db';
import ConfirmDialog from './ConfirmDialog';

export function ReceiptLightbox({ photo, t, onClose }) {
  if (!photo) return null;
  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = photo.dataUrl;
    a.download = photo.name || 'receipt.jpg';
    a.click();
  };
  return (
    <div className="lightbox-backdrop" onClick={onClose}>
      <img src={photo.dataUrl} alt={photo.name || 'Receipt'} onClick={(e) => e.stopPropagation()} />
      <div style={{ display: 'flex', gap: 10 }} onClick={(e) => e.stopPropagation()}>
        <button className="btn btn-secondary" onClick={handleDownload}>
          <Download size={16} />
          {t('downloadPhoto')}
        </button>
        <button className="btn btn-primary" onClick={onClose}>
          <X size={16} />
          {t('close')}
        </button>
      </div>
    </div>
  );
}

export default function ReceiptPicker({
  receipts = [],
  onAddReceipt,
  onRemoveReceipt,
  t,
}) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setBusy(true);
    try {
      for (const f of files) {
        const compressed = await compressImageFile(f);
        onAddReceipt(compressed);
      }
    } catch (err) {
      console.error('Receipt compression failed', err);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="field">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <label className="field-label">{t('receipts')}</label>
        <span className="field-hint">{t('photoHint')}</span>
      </div>
      <div className="receipt-strip">
        {receipts.map((r) => (
          <div key={r.id} className="receipt-thumb">
            <img
              src={r.thumbUrl || r.dataUrl}
              alt={r.name}
              onClick={() => setPreview(r)}
              style={{ cursor: 'pointer' }}
            />
            <button
              type="button"
              className="receipt-remove"
              onClick={() => setConfirmRemoveId(r.id)}
              aria-label="Remove receipt"
            >
              <X size={12} />
            </button>
            <button
              type="button"
              onClick={() => setPreview(r)}
              style={{
                position: 'absolute',
                bottom: 4,
                right: 4,
                width: 20,
                height: 20,
                borderRadius: 6,
                background: 'rgba(15,23,42,0.55)',
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-label={t('viewReceipt')}
            >
              <ZoomIn size={11} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="receipt-add-btn"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
        >
          <Camera size={20} />
          <span>{busy ? t('compressing') : t('addPhoto')}</span>
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFiles}
        style={{ display: 'none' }}
      />
      {preview && <ReceiptLightbox photo={preview} t={t} onClose={() => setPreview(null)} />}
      <ConfirmDialog
        open={Boolean(confirmRemoveId)}
        title={t('delete')}
        message={t('confirmDelete')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        onCancel={() => setConfirmRemoveId(null)}
        onConfirm={() => {
          const id = confirmRemoveId;
          setConfirmRemoveId(null);
          if (id) onRemoveReceipt(id);
        }}
      />
    </div>
  );
}

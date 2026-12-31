import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Clock } from 'lucide-react';
import { formatDuration } from '../utils/calculations';

const HOURS = Array.from({ length: 25 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
const ITEM_HEIGHT = 40;

function parseDurationParts(decimalHours) {
  const num = parseFloat(decimalHours);
  if (!Number.isFinite(num) || num <= 0) return { h: 0, mIdx: 0 };
  const totalMins = Math.round(num * 60);
  let h = Math.floor(totalMins / 60);
  let m = totalMins % 60;
  let mIdx = Math.round(m / 5);
  if (mIdx >= MINUTES.length) {
    h += 1;
    mIdx = 0;
  }
  h = Math.min(24, Math.max(0, h));
  return { h, mIdx };
}

function toDecimalHours(h, mIdx) {
  const m = MINUTES[mIdx] || 0;
  if (h === 0 && m === 0) return '';
  return String(Number((h + m / 60).toFixed(2)));
}

export default function DurationPickerField({
  id,
  value = '',
  onChange,
  lang = 'zh',
  placeholder,
}) {
  const tr = (zh, en, ms) => (lang === 'en' ? en : lang === 'ms' ? ms : zh);
  const [open, setOpen] = useState(false);
  const [draftH, setDraftH] = useState(() => parseDurationParts(value).h);
  const [draftMIdx, setDraftMIdx] = useState(() => parseDurationParts(value).mIdx);
  const hourColRef = useRef(null);
  const minColRef = useRef(null);
  const hourTimer = useRef(null);
  const minTimer = useRef(null);

  const openPicker = () => {
    const parsed = parseDurationParts(value);
    setDraftH(parsed.h);
    setDraftMIdx(parsed.mIdx);
    setOpen(true);
  };

  const syncHourFromScroll = () => {
    const el = hourColRef.current;
    if (!el) return;
    const idx = Math.min(24, Math.max(0, Math.round(el.scrollTop / ITEM_HEIGHT)));
    setDraftH((prev) => (prev === idx ? prev : idx));
  };

  const syncMinFromScroll = () => {
    const el = minColRef.current;
    if (!el) return;
    const idx = Math.min(MINUTES.length - 1, Math.max(0, Math.round(el.scrollTop / ITEM_HEIGHT)));
    setDraftMIdx((prev) => (prev === idx ? prev : idx));
  };

  useEffect(() => {
    if (!open) return undefined;
    const hEl = hourColRef.current;
    const mEl = minColRef.current;
    const raf = requestAnimationFrame(() => {
      if (hEl) hEl.scrollTop = draftH * ITEM_HEIGHT;
      if (mEl) mEl.scrollTop = draftMIdx * ITEM_HEIGHT;
    });

    const onHourScrollEnd = () => {
      if (hourTimer.current) clearTimeout(hourTimer.current);
      syncHourFromScroll();
    };
    const onMinScrollEnd = () => {
      if (minTimer.current) clearTimeout(minTimer.current);
      syncMinFromScroll();
    };

    if (hEl && 'onscrollend' in window) hEl.addEventListener('scrollend', onHourScrollEnd, { passive: true });
    if (mEl && 'onscrollend' in window) mEl.addEventListener('scrollend', onMinScrollEnd, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      if (hEl && 'onscrollend' in window) hEl.removeEventListener('scrollend', onHourScrollEnd);
      if (mEl && 'onscrollend' in window) mEl.removeEventListener('scrollend', onMinScrollEnd);
    };
    // Snap scroll and bind scrollend only when modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    return () => {
      if (hourTimer.current) clearTimeout(hourTimer.current);
      if (minTimer.current) clearTimeout(minTimer.current);
    };
  }, []);

  const handleHourScroll = () => {
    if (hourTimer.current) clearTimeout(hourTimer.current);
    hourTimer.current = setTimeout(syncHourFromScroll, 150);
  };

  const handleMinScroll = () => {
    if (minTimer.current) clearTimeout(minTimer.current);
    minTimer.current = setTimeout(syncMinFromScroll, 150);
  };

  const pickHour = (h) => {
    if (hourTimer.current) clearTimeout(hourTimer.current);
    setDraftH(h);
    if (hourColRef.current) {
      hourColRef.current.scrollTo({ top: h * ITEM_HEIGHT, behavior: 'smooth' });
    }
  };

  const pickMinIdx = (idx) => {
    if (minTimer.current) clearTimeout(minTimer.current);
    setDraftMIdx(idx);
    if (minColRef.current) {
      minColRef.current.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' });
    }
  };

  const handleConfirm = () => {
    const h = hourColRef.current
      ? Math.min(24, Math.max(0, Math.round(hourColRef.current.scrollTop / ITEM_HEIGHT)))
      : draftH;
    const mIdx = minColRef.current
      ? Math.min(MINUTES.length - 1, Math.max(0, Math.round(minColRef.current.scrollTop / ITEM_HEIGHT)))
      : draftMIdx;
    onChange(toDecimalHours(h, mIdx));
    setOpen(false);
  };

  const handleClear = () => {
    setDraftH(0);
    setDraftMIdx(0);
    onChange('');
    setOpen(false);
  };

  const previewText =
    draftH === 0 && draftMIdx === 0
      ? '0h'
      : formatDuration(draftH + (MINUTES[draftMIdx] || 0) / 60);

  const displayStr = formatDuration(value);
  const ph = placeholder || tr('选择时长', 'Select duration', 'Pilih tempoh');

  return (
    <>
      <div className="dp-trigger-wrap">
        <button
          type="button"
          id={id}
          className={`input dp-trigger tp-trigger num ${!displayStr ? 'placeholder' : ''}`}
          onClick={openPicker}
          aria-haspopup="dialog"
          aria-expanded={open}
        >
          <Clock size={15} className="dp-trigger-icon" />
          <span className="dp-trigger-text">{displayStr || ph}</span>
        </button>
      </div>

      {open && createPortal(
        <div
          className="dp-backdrop"
          role="dialog"
          aria-modal="true"
          id="duration-picker-dialog"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <div className="dp-dialog tp-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="tp-header">
              <div className="tp-title">{tr('在线时长', 'Online Duration', 'Tempoh Online')}</div>
              <div className="tp-preview num" id="duration-picker-preview">
                {previewText}
              </div>
            </div>

            <div className="tp-labels">
              <span>{tr('小时', 'Hour', 'Jam')}</span>
              <span>{tr('分钟', 'Min', 'Min')}</span>
            </div>

            <div className="tp-wheel-wrap">
              <div className="tp-highlight-band" aria-hidden="true" />
              <div
                className="tp-wheel-col"
                ref={hourColRef}
                onScroll={handleHourScroll}
                aria-label={tr('小时', 'Hours', 'Jam')}
              >
                <div className="tp-wheel-spacer" />
                {HOURS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    className={`tp-wheel-item num ${draftH === h ? 'active' : ''}`}
                    onClick={() => pickHour(h)}
                  >
                    {h}h
                  </button>
                ))}
                <div className="tp-wheel-spacer" />
              </div>

              <div className="tp-wheel-sep" aria-hidden="true">:</div>

              <div
                className="tp-wheel-col"
                ref={minColRef}
                onScroll={handleMinScroll}
                aria-label={tr('分钟', 'Minutes', 'Minit')}
              >
                <div className="tp-wheel-spacer" />
                {MINUTES.map((m, idx) => (
                  <button
                    key={m}
                    type="button"
                    className={`tp-wheel-item num ${draftMIdx === idx ? 'active' : ''}`}
                    onClick={() => pickMinIdx(idx)}
                  >
                    {String(m).padStart(2, '0')}m
                  </button>
                ))}
                <div className="tp-wheel-spacer" />
              </div>
            </div>

            <div className="dp-footer tp-footer">
              <button type="button" className="dp-foot-btn ghost" onClick={handleClear}>
                {tr('清除', 'Clear', 'Padam')}
              </button>
              <div style={{ display: 'inline-flex', gap: 8 }}>
                <button
                  type="button"
                  className="dp-foot-btn ghost"
                  onClick={() => setOpen(false)}
                >
                  {tr('取消', 'Cancel', 'Batal')}
                </button>
                <button
                  type="button"
                  id="duration-picker-confirm-btn"
                  className="dp-foot-btn tp-confirm-btn"
                  onClick={handleConfirm}
                >
                  {tr('确定', 'Confirm', 'Sahkan')}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

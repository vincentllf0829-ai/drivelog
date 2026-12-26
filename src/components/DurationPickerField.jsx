import { useState, useEffect, useRef } from 'react';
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
  const isEn = lang === 'en';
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

  useEffect(() => {
    if (!open) return undefined;
    const raf = requestAnimationFrame(() => {
      if (hourColRef.current) hourColRef.current.scrollTop = draftH * ITEM_HEIGHT;
      if (minColRef.current) minColRef.current.scrollTop = draftMIdx * ITEM_HEIGHT;
    });
    return () => cancelAnimationFrame(raf);
    // Snap scroll only when modal opens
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
    hourTimer.current = setTimeout(() => {
      const el = hourColRef.current;
      if (!el) return;
      const idx = Math.min(24, Math.max(0, Math.round(el.scrollTop / ITEM_HEIGHT)));
      setDraftH(idx);
    }, 60);
  };

  const handleMinScroll = () => {
    if (minTimer.current) clearTimeout(minTimer.current);
    minTimer.current = setTimeout(() => {
      const el = minColRef.current;
      if (!el) return;
      const idx = Math.min(MINUTES.length - 1, Math.max(0, Math.round(el.scrollTop / ITEM_HEIGHT)));
      setDraftMIdx(idx);
    }, 60);
  };

  const pickHour = (h) => {
    setDraftH(h);
    if (hourColRef.current) {
      hourColRef.current.scrollTo({ top: h * ITEM_HEIGHT, behavior: 'smooth' });
    }
  };

  const pickMinIdx = (idx) => {
    setDraftMIdx(idx);
    if (minColRef.current) {
      minColRef.current.scrollTo({ top: idx * ITEM_HEIGHT, behavior: 'smooth' });
    }
  };

  const handleConfirm = () => {
    onChange(toDecimalHours(draftH, draftMIdx));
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
  const ph = placeholder || (isEn ? 'Select duration' : '选择时长');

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

      {open && (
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
              <div className="tp-title">{isEn ? 'Online Duration' : '在线时长'}</div>
              <div className="tp-preview num" id="duration-picker-preview">
                {previewText}
              </div>
            </div>

            <div className="tp-labels">
              <span>{isEn ? 'Hour' : '小时'}</span>
              <span>{isEn ? 'Min' : '分钟'}</span>
            </div>

            <div className="tp-wheel-wrap">
              <div className="tp-highlight-band" aria-hidden="true" />
              <div
                className="tp-wheel-col"
                ref={hourColRef}
                onScroll={handleHourScroll}
                aria-label={isEn ? 'Hours' : '小时'}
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
                aria-label={isEn ? 'Minutes' : '分钟'}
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
                {isEn ? 'Clear' : '清除'}
              </button>
              <div style={{ display: 'inline-flex', gap: 8 }}>
                <button
                  type="button"
                  className="dp-foot-btn ghost"
                  onClick={() => setOpen(false)}
                >
                  {isEn ? 'Cancel' : '取消'}
                </button>
                <button
                  type="button"
                  id="duration-picker-confirm-btn"
                  className="dp-foot-btn tp-confirm-btn"
                  onClick={handleConfirm}
                >
                  {isEn ? 'Confirm' : '确定'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Clock } from 'lucide-react';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const ITEM_HEIGHT = 40;

function parseTime(str) {
  if (!str || typeof str !== 'string') return { h: 12, m: 0 };
  const match = str.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return { h: 12, m: 0 };
  const h = Math.min(23, Math.max(0, Number(match[1]) || 0));
  const m = Math.min(59, Math.max(0, Number(match[2]) || 0));
  return { h, m };
}

function formatTime(h, m) {
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getNowTime() {
  const d = new Date();
  return { h: d.getHours(), m: d.getMinutes() };
}

export default function TimePickerField({
  id,
  value = '',
  onChange,
  lang = 'zh',
  placeholder,
}) {
  const tr = (zh, en, ms) => (lang === 'en' ? en : lang === 'ms' ? ms : zh);
  const [open, setOpen] = useState(false);
  const [draftH, setDraftH] = useState(() => parseTime(value).h);
  const [draftM, setDraftM] = useState(() => parseTime(value).m);
  const hourColRef = useRef(null);
  const minColRef = useRef(null);
  const hourScrollTimer = useRef(null);
  const minScrollTimer = useRef(null);

  const openPicker = () => {
    const base = value ? parseTime(value) : getNowTime();
    setDraftH(base.h);
    setDraftM(base.m);
    setOpen(true);
  };

  const syncHourFromScroll = () => {
    const el = hourColRef.current;
    if (!el) return;
    const idx = Math.min(23, Math.max(0, Math.round(el.scrollTop / ITEM_HEIGHT)));
    setDraftH((prev) => (prev === idx ? prev : idx));
  };

  const syncMinFromScroll = () => {
    const el = minColRef.current;
    if (!el) return;
    const idx = Math.min(59, Math.max(0, Math.round(el.scrollTop / ITEM_HEIGHT)));
    setDraftM((prev) => (prev === idx ? prev : idx));
  };

  useEffect(() => {
    if (!open) return undefined;
    const hEl = hourColRef.current;
    const mEl = minColRef.current;
    const raf = requestAnimationFrame(() => {
      if (hEl) hEl.scrollTop = draftH * ITEM_HEIGHT;
      if (mEl) mEl.scrollTop = draftM * ITEM_HEIGHT;
    });

    const onHourScrollEnd = () => {
      if (hourScrollTimer.current) clearTimeout(hourScrollTimer.current);
      syncHourFromScroll();
    };
    const onMinScrollEnd = () => {
      if (minScrollTimer.current) clearTimeout(minScrollTimer.current);
      syncMinFromScroll();
    };

    if (hEl && 'onscrollend' in window) hEl.addEventListener('scrollend', onHourScrollEnd, { passive: true });
    if (mEl && 'onscrollend' in window) mEl.addEventListener('scrollend', onMinScrollEnd, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      if (hEl && 'onscrollend' in window) hEl.removeEventListener('scrollend', onHourScrollEnd);
      if (mEl && 'onscrollend' in window) mEl.removeEventListener('scrollend', onMinScrollEnd);
    };
    // Only snap scroll position and bind scrollend when modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    return () => {
      if (hourScrollTimer.current) clearTimeout(hourScrollTimer.current);
      if (minScrollTimer.current) clearTimeout(minScrollTimer.current);
    };
  }, []);

  const handleHourScroll = () => {
    if (hourScrollTimer.current) clearTimeout(hourScrollTimer.current);
    hourScrollTimer.current = setTimeout(syncHourFromScroll, 150);
  };

  const handleMinScroll = () => {
    if (minScrollTimer.current) clearTimeout(minScrollTimer.current);
    minScrollTimer.current = setTimeout(syncMinFromScroll, 150);
  };

  const pickHour = (h) => {
    if (hourScrollTimer.current) clearTimeout(hourScrollTimer.current);
    setDraftH(h);
    if (hourColRef.current) {
      hourColRef.current.scrollTo({ top: h * ITEM_HEIGHT, behavior: 'smooth' });
    }
  };

  const pickMinute = (m) => {
    if (minScrollTimer.current) clearTimeout(minScrollTimer.current);
    setDraftM(m);
    if (minColRef.current) {
      minColRef.current.scrollTo({ top: m * ITEM_HEIGHT, behavior: 'smooth' });
    }
  };

  const handleConfirm = () => {
    const h = hourColRef.current
      ? Math.min(23, Math.max(0, Math.round(hourColRef.current.scrollTop / ITEM_HEIGHT)))
      : draftH;
    const m = minColRef.current
      ? Math.min(59, Math.max(0, Math.round(minColRef.current.scrollTop / ITEM_HEIGHT)))
      : draftM;
    onChange(formatTime(h, m));
    setOpen(false);
  };

  const handleNow = () => {
    const now = getNowTime();
    setDraftH(now.h);
    setDraftM(now.m);
    onChange(formatTime(now.h, now.m));
    setOpen(false);
  };

  const displayStr = value ? formatTime(parseTime(value).h, parseTime(value).m) : '';
  const ph = placeholder || tr('选择时间', 'Select time', 'Pilih masa');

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
          id="time-picker-dialog"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <div className="dp-dialog tp-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="tp-header">
              <div className="tp-title">{tr('选择时间', 'Select Time', 'Pilih Masa')}</div>
              <div className="tp-preview num" id="time-picker-preview">
                {String(draftH).padStart(2, '0')}
                <span className="tp-colon">:</span>
                {String(draftM).padStart(2, '0')}
              </div>
            </div>

            <div className="tp-labels">
              <span>{tr('时', 'Hour', 'Jam')}</span>
              <span>{tr('分', 'Min', 'Min')}</span>
            </div>

            <div className="tp-wheel-wrap">
              <div className="tp-highlight-band" aria-hidden="true" />
              <div
                className="tp-wheel-col"
                ref={hourColRef}
                onScroll={handleHourScroll}
                aria-label={tr('小时', 'Hour', 'Jam')}
              >
                <div className="tp-wheel-spacer" />
                {HOURS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    className={`tp-wheel-item num ${draftH === h ? 'active' : ''}`}
                    onClick={() => pickHour(h)}
                  >
                    {String(h).padStart(2, '0')}
                  </button>
                ))}
                <div className="tp-wheel-spacer" />
              </div>

              <div className="tp-wheel-sep" aria-hidden="true">:</div>

              <div
                className="tp-wheel-col"
                ref={minColRef}
                onScroll={handleMinScroll}
                aria-label={tr('分钟', 'Minute', 'Minit')}
              >
                <div className="tp-wheel-spacer" />
                {MINUTES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`tp-wheel-item num ${draftM === m ? 'active' : ''}`}
                    onClick={() => pickMinute(m)}
                  >
                    {String(m).padStart(2, '0')}
                  </button>
                ))}
                <div className="tp-wheel-spacer" />
              </div>
            </div>

            <div className="dp-footer tp-footer">
              <button type="button" className="dp-foot-btn ghost" onClick={handleNow}>
                {tr('现在', 'Now', 'Sekarang')}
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
                  id="time-picker-confirm-btn"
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

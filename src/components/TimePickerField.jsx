import { useState, useEffect, useRef } from 'react';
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
  const isEn = lang === 'en';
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

  useEffect(() => {
    if (!open) return undefined;
    const raf = requestAnimationFrame(() => {
      if (hourColRef.current) {
        hourColRef.current.scrollTop = draftH * ITEM_HEIGHT;
      }
      if (minColRef.current) {
        minColRef.current.scrollTop = draftM * ITEM_HEIGHT;
      }
    });
    return () => cancelAnimationFrame(raf);
    // Only snap scroll position when modal opens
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
    hourScrollTimer.current = setTimeout(() => {
      const el = hourColRef.current;
      if (!el) return;
      const idx = Math.min(23, Math.max(0, Math.round(el.scrollTop / ITEM_HEIGHT)));
      setDraftH(idx);
    }, 60);
  };

  const handleMinScroll = () => {
    if (minScrollTimer.current) clearTimeout(minScrollTimer.current);
    minScrollTimer.current = setTimeout(() => {
      const el = minColRef.current;
      if (!el) return;
      const idx = Math.min(59, Math.max(0, Math.round(el.scrollTop / ITEM_HEIGHT)));
      setDraftM(idx);
    }, 60);
  };

  const pickHour = (h) => {
    setDraftH(h);
    if (hourColRef.current) {
      hourColRef.current.scrollTo({ top: h * ITEM_HEIGHT, behavior: 'smooth' });
    }
  };

  const pickMinute = (m) => {
    setDraftM(m);
    if (minColRef.current) {
      minColRef.current.scrollTo({ top: m * ITEM_HEIGHT, behavior: 'smooth' });
    }
  };

  const handleConfirm = () => {
    onChange(formatTime(draftH, draftM));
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
  const ph = placeholder || (isEn ? 'Select time' : '选择时间');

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
          id="time-picker-dialog"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <div className="dp-dialog tp-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="tp-header">
              <div className="tp-title">{isEn ? 'Select Time' : '选择时间'}</div>
              <div className="tp-preview num" id="time-picker-preview">
                {String(draftH).padStart(2, '0')}
                <span className="tp-colon">:</span>
                {String(draftM).padStart(2, '0')}
              </div>
            </div>

            <div className="tp-labels">
              <span>{isEn ? 'Hour' : '时'}</span>
              <span>{isEn ? 'Min' : '分'}</span>
            </div>

            <div className="tp-wheel-wrap">
              <div className="tp-highlight-band" aria-hidden="true" />
              <div
                className="tp-wheel-col"
                ref={hourColRef}
                onScroll={handleHourScroll}
                aria-label={isEn ? 'Hour' : '小时'}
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
                aria-label={isEn ? 'Minute' : '分钟'}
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
                {isEn ? 'Now' : '现在'}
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
                  id="time-picker-confirm-btn"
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

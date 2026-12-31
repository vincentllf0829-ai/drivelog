import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, CalendarCheck, X } from 'lucide-react';

const ITEM_HEIGHT = 40;
const MIN_YEAR = 2000;
const MAX_YEAR = new Date().getFullYear() + 5;
const YEARS = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => MIN_YEAR + i);
const MONTHS = Array.from({ length: 12 }, (_, i) => i);

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MS_MONTHS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
const ZH_WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const EN_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MS_WEEKDAYS = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];

function getWeekdayLabel(y, mo, d, lang = 'zh') {
  const dow = new Date(y, mo, d).getDay();
  if (lang === 'en') return EN_WEEKDAYS[dow];
  if (lang === 'ms') return MS_WEEKDAYS[dow];
  return ZH_WEEKDAYS[dow];
}

function getDaysInMonth(y, mo) {
  return new Date(y, mo + 1, 0).getDate();
}

function parseIsoDate(iso) {
  if (!iso || typeof iso !== 'string') return null;
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  if (!y || mo < 0 || mo > 11 || d < 1 || d > 31) return null;
  return { y, mo, d };
}

function toIsoDate(y, mo, d) {
  return `${String(y).padStart(4, '0')}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function getTodayParts() {
  const now = new Date();
  return { y: now.getFullYear(), mo: now.getMonth(), d: now.getDate() };
}

function clampYear(y) {
  return Math.min(MAX_YEAR, Math.max(MIN_YEAR, y));
}

function formatDisplayDate(iso, lang = 'zh') {
  const p = parseIsoDate(iso);
  if (!p) return '';
  if (lang === 'en') return `${p.d} ${EN_MONTHS[p.mo]} ${p.y}`;
  if (lang === 'ms') return `${p.d} ${MS_MONTHS[p.mo]} ${p.y}`;
  return `${p.y}-${String(p.mo + 1).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
}

export default function DatePickerField({
  id,
  value = '',
  onChange,
  lang = 'zh',
  placeholder,
  allowClear = false,
  hasError = false,
}) {
  const isEn = lang === 'en';
  const isMs = lang === 'ms';
  const tr = (zh, en, ms) => (isEn ? en : isMs ? ms : zh);

  const [open, setOpen] = useState(false);
  const [draftY, setDraftY] = useState(() => clampYear(parseIsoDate(value)?.y || getTodayParts().y));
  const [draftM, setDraftM] = useState(() => parseIsoDate(value)?.mo ?? getTodayParts().mo);
  const [draftD, setDraftD] = useState(() => parseIsoDate(value)?.d ?? getTodayParts().d);

  const yearColRef = useRef(null);
  const monthColRef = useRef(null);
  const dayColRef = useRef(null);
  const yearTimer = useRef(null);
  const monthTimer = useRef(null);
  const dayTimer = useRef(null);

  const daysCount = getDaysInMonth(draftY, draftM);
  const safeDay = Math.min(draftD, daysCount);
  const dayList = useMemo(
    () => Array.from({ length: daysCount }, (_, i) => i + 1),
    [daysCount]
  );

  const openPicker = () => {
    const base = parseIsoDate(value) || getTodayParts();
    const y = clampYear(base.y);
    const mo = base.mo;
    const d = Math.min(base.d, getDaysInMonth(y, mo));
    setDraftY(y);
    setDraftM(mo);
    setDraftD(d);
    setOpen(true);
  };

  const syncYearFromScroll = () => {
    const el = yearColRef.current;
    if (!el) return;
    const idx = Math.min(YEARS.length - 1, Math.max(0, Math.round(el.scrollTop / ITEM_HEIGHT)));
    const nextY = YEARS[idx];
    setDraftY((prev) => (prev === nextY ? prev : nextY));
  };

  const syncMonthFromScroll = () => {
    const el = monthColRef.current;
    if (!el) return;
    const idx = Math.min(11, Math.max(0, Math.round(el.scrollTop / ITEM_HEIGHT)));
    setDraftM((prev) => (prev === idx ? prev : idx));
  };

  const syncDayFromScroll = () => {
    const el = dayColRef.current;
    if (!el) return;
    const maxD = getDaysInMonth(draftY, draftM);
    const idx = Math.min(maxD - 1, Math.max(0, Math.round(el.scrollTop / ITEM_HEIGHT)));
    const nextD = idx + 1;
    setDraftD((prev) => (prev === nextD ? prev : nextD));
  };

  // Position wheels immediately when opening and bind scrollend for snappy iOS/Android sync
  useEffect(() => {
    if (!open) return undefined;
    const yEl = yearColRef.current;
    const mEl = monthColRef.current;
    const dEl = dayColRef.current;
    if (yEl) yEl.scrollTop = Math.max(0, YEARS.indexOf(draftY)) * ITEM_HEIGHT;
    if (mEl) mEl.scrollTop = draftM * ITEM_HEIGHT;
    if (dEl) dEl.scrollTop = (safeDay - 1) * ITEM_HEIGHT;

    const onYEnd = () => {
      if (yearTimer.current) clearTimeout(yearTimer.current);
      syncYearFromScroll();
    };
    const onMEnd = () => {
      if (monthTimer.current) clearTimeout(monthTimer.current);
      syncMonthFromScroll();
    };
    const onDEnd = () => {
      if (dayTimer.current) clearTimeout(dayTimer.current);
      syncDayFromScroll();
    };
    yEl?.addEventListener('scrollend', onYEnd);
    mEl?.addEventListener('scrollend', onMEnd);
    dEl?.addEventListener('scrollend', onDEnd);

    return () => {
      yEl?.removeEventListener('scrollend', onYEnd);
      mEl?.removeEventListener('scrollend', onMEnd);
      dEl?.removeEventListener('scrollend', onDEnd);
      if (yearTimer.current) clearTimeout(yearTimer.current);
      if (monthTimer.current) clearTimeout(monthTimer.current);
      if (dayTimer.current) clearTimeout(dayTimer.current);
    };
    // Only run when modal opens (scroll position initialized once per open)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Keep day wheel within valid range when month/year shrinks (e.g. Jan 31 -> Feb 28)
  useEffect(() => {
    if (!open) return;
    if (draftD > daysCount) {
      const id = requestAnimationFrame(() => {
        setDraftD(daysCount);
        dayColRef.current?.scrollTo({ top: (daysCount - 1) * ITEM_HEIGHT, behavior: 'smooth' });
      });
      return () => cancelAnimationFrame(id);
    }
  }, [open, draftD, daysCount]);

  const handleYearScroll = () => {
    if (yearTimer.current) clearTimeout(yearTimer.current);
    yearTimer.current = setTimeout(syncYearFromScroll, 150);
  };

  const handleMonthScroll = () => {
    if (monthTimer.current) clearTimeout(monthTimer.current);
    monthTimer.current = setTimeout(syncMonthFromScroll, 150);
  };

  const handleDayScroll = () => {
    if (dayTimer.current) clearTimeout(dayTimer.current);
    dayTimer.current = setTimeout(syncDayFromScroll, 150);
  };

  const pickYear = (y) => {
    if (yearTimer.current) clearTimeout(yearTimer.current);
    setDraftY(y);
    yearColRef.current?.scrollTo({ top: YEARS.indexOf(y) * ITEM_HEIGHT, behavior: 'smooth' });
  };

  const pickMonth = (mo) => {
    if (monthTimer.current) clearTimeout(monthTimer.current);
    setDraftM(mo);
    monthColRef.current?.scrollTo({ top: mo * ITEM_HEIGHT, behavior: 'smooth' });
  };

  const pickDay = (d) => {
    if (dayTimer.current) clearTimeout(dayTimer.current);
    setDraftD(d);
    dayColRef.current?.scrollTo({ top: (d - 1) * ITEM_HEIGHT, behavior: 'smooth' });
  };

  const handleConfirm = () => {
    const clampedD = Math.min(draftD, getDaysInMonth(draftY, draftM));
    onChange?.(toIsoDate(draftY, draftM, clampedD));
    setOpen(false);
  };

  const handleToday = () => {
    const t = getTodayParts();
    onChange?.(toIsoDate(t.y, t.mo, t.d));
    setOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange?.('');
  };

  const displayStr = formatDisplayDate(value, lang);
  const ph = placeholder || tr('选择日期', 'Select date', 'Pilih tarikh');
  const previewDateStr = formatDisplayDate(toIsoDate(draftY, draftM, safeDay), lang);
  const previewWeekday = getWeekdayLabel(draftY, draftM, safeDay, lang);

  return (
    <>
      <div className="dp-trigger-wrap">
        <button
          type="button"
          id={id}
          className={`input dp-trigger num ${!displayStr ? 'placeholder' : ''} ${hasError ? 'input-error' : ''}`}
          onClick={openPicker}
          aria-haspopup="dialog"
          aria-expanded={open}
        >
          <Calendar size={15} className="dp-trigger-icon" />
          <span className="dp-trigger-text">{displayStr || ph}</span>
        </button>
        {allowClear && value && (
          <button
            type="button"
            className="dp-clear-inline"
            aria-label={tr('清除日期', 'Clear date', 'Kosongkan tarikh')}
            onClick={handleClear}
          >
            <X size={13} />
          </button>
        )}
      </div>

      {open && createPortal(
        <div
          className="dp-backdrop"
          role="dialog"
          aria-modal="true"
          id="date-picker-dialog"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <div className="dp-dialog tp-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="tp-header">
              <div className="tp-title">{tr('选择日期', 'Select Date', 'Pilih Tarikh')}</div>
              <div className="tp-preview num dp-preview" id="date-picker-preview">
                <span className="dp-preview-date">{previewDateStr}</span>
                <span className="dp-preview-dot" aria-hidden="true">·</span>
                <span className="dp-preview-dow">{previewWeekday}</span>
              </div>
            </div>

            <div className="tp-labels dp-wheel-labels">
              <span>{tr('年', 'Year', 'Tahun')}</span>
              <span>{tr('月', 'Month', 'Bulan')}</span>
              <span>{tr('日', 'Day', 'Hari')}</span>
            </div>

            <div className="tp-wheel-wrap dp-wheel-wrap">
              <div className="tp-highlight-band" aria-hidden="true" />
              <div
                className="tp-wheel-col"
                ref={yearColRef}
                onScroll={handleYearScroll}
                aria-label={tr('年份', 'Year', 'Tahun')}
              >
                <div className="tp-wheel-spacer" />
                {YEARS.map((y) => (
                  <button
                    key={y}
                    type="button"
                    className={`tp-wheel-item num ${draftY === y ? 'active' : ''}`}
                    onClick={() => pickYear(y)}
                  >
                    {y}
                  </button>
                ))}
                <div className="tp-wheel-spacer" />
              </div>

              <div
                className="tp-wheel-col"
                ref={monthColRef}
                onScroll={handleMonthScroll}
                aria-label={tr('月份', 'Month', 'Bulan')}
              >
                <div className="tp-wheel-spacer" />
                {MONTHS.map((mo) => (
                  <button
                    key={mo}
                    type="button"
                    className={`tp-wheel-item num ${draftM === mo ? 'active' : ''}`}
                    onClick={() => pickMonth(mo)}
                  >
                    {isEn ? EN_MONTHS[mo] : isMs ? MS_MONTHS[mo] : `${String(mo + 1).padStart(2, '0')}月`}
                  </button>
                ))}
                <div className="tp-wheel-spacer" />
              </div>

              <div
                className="tp-wheel-col"
                ref={dayColRef}
                onScroll={handleDayScroll}
                aria-label={tr('日期', 'Day', 'Hari')}
              >
                <div className="tp-wheel-spacer" />
                {dayList.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`tp-wheel-item num ${safeDay === d ? 'active' : ''}`}
                    onClick={() => pickDay(d)}
                  >
                    <span>{String(d).padStart(2, '0')}</span>
                    <span className="dp-wheel-weekday">{getWeekdayLabel(draftY, draftM, d, lang)}</span>
                  </button>
                ))}
                <div className="tp-wheel-spacer" />
              </div>
            </div>

            <div className="dp-quick-row">
              {allowClear && (
                <button
                  type="button"
                  className="dp-chip dp-chip-clear"
                  onClick={() => {
                    onChange?.('');
                    setOpen(false);
                  }}
                >
                  <X size={13} strokeWidth={2.4} />
                  <span>{tr('清除', 'Clear', 'Kosongkan')}</span>
                </button>
              )}
              <button
                type="button"
                className="dp-chip dp-chip-today"
                onClick={handleToday}
              >
                <CalendarCheck size={13} strokeWidth={2.2} />
                <span>{tr('今天', 'Today', 'Hari Ini')}</span>
              </button>
            </div>

            <div className="dp-action-row">
              <button
                type="button"
                className="dp-btn-cancel"
                onClick={() => setOpen(false)}
              >
                {tr('取消', 'Cancel', 'Batal')}
              </button>
              <button
                type="button"
                id="date-picker-confirm-btn"
                className="dp-btn-confirm"
                onClick={handleConfirm}
              >
                {tr('确定', 'Confirm', 'Sahkan')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

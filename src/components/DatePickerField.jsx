import { useState, useMemo } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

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

function getTodayIso() {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

function formatDisplayDate(iso, lang = 'zh') {
  const p = parseIsoDate(iso);
  if (!p) return '';
  if (lang === 'en' || lang === 'ms') {
    const months =
      lang === 'ms'
        ? ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis']
        : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${p.d} ${months[p.mo]} ${p.y}`;
  }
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
  const todayIso = useMemo(() => getTodayIso(), []);
  const parsed = useMemo(() => parseIsoDate(value), [value]);
  const todayParsed = useMemo(() => parseIsoDate(todayIso), [todayIso]);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => parsed?.y || todayParsed.y);
  const [viewMonth, setViewMonth] = useState(() => parsed?.mo ?? todayParsed.mo);

  const openPicker = () => {
    const base = parseIsoDate(value) || parseIsoDate(getTodayIso());
    setViewYear(base.y);
    setViewMonth(base.mo);
    setOpen(true);
  };

  const shiftMonth = (delta) => {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setViewYear(y);
    setViewMonth(m);
  };

  const shiftYear = (delta) => {
    setViewYear((y) => Math.min(2099, Math.max(1990, y + delta)));
  };

  const calendarCells = useMemo(() => {
    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
    const cells = [];

    for (let i = firstDow - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const pm = viewMonth === 0 ? 11 : viewMonth - 1;
      const py = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({ iso: toIsoDate(py, pm, d), day: d, outside: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toIsoDate(viewYear, viewMonth, d), day: d, outside: false });
    }
    let nextDay = 1;
    while (cells.length % 7 !== 0) {
      const nm = viewMonth === 11 ? 0 : viewMonth + 1;
      const ny = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({ iso: toIsoDate(ny, nm, nextDay), day: nextDay, outside: true });
      nextDay++;
    }
    return cells;
  }, [viewYear, viewMonth]);

  const weekdays = isEn
    ? ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
    : isMs
      ? ['Ah', 'Is', 'Se', 'Ra', 'Kh', 'Ju', 'Sa']
      : ['日', '一', '二', '三', '四', '五', '六'];

  const monthHeading = isEn
    ? `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][viewMonth]} ${viewYear}`
    : isMs
      ? `${['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'][viewMonth]} ${viewYear}`
      : `${viewYear}年${viewMonth + 1}月`;

  const displayStr = formatDisplayDate(value, lang);
  const ph = placeholder || tr('选择日期', 'Select date', 'Pilih tarikh');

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
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            aria-label={tr('清除日期', 'Clear date', 'Padam tarikh')}
          >
            <X size={13} />
          </button>
        )}
      </div>

      {open && (
        <div
          className="dp-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <div
            className="dp-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dp-header">
              <div className="dp-nav-group">
                <button
                  type="button"
                  className="dp-nav-btn"
                  onClick={() => shiftYear(-1)}
                  aria-label={tr('上一年', 'Previous year', 'Tahun sebelum')}
                >
                  «
                </button>
                <button
                  type="button"
                  className="dp-nav-btn"
                  onClick={() => shiftMonth(-1)}
                  aria-label={tr('上个月', 'Previous month', 'Bulan sebelum')}
                >
                  <ChevronLeft size={17} />
                </button>
              </div>
              <div className="dp-month-title num">{monthHeading}</div>
              <div className="dp-nav-group">
                <button
                  type="button"
                  className="dp-nav-btn"
                  onClick={() => shiftMonth(1)}
                  aria-label={tr('下个月', 'Next month', 'Bulan seterusnya')}
                >
                  <ChevronRight size={17} />
                </button>
                <button
                  type="button"
                  className="dp-nav-btn"
                  onClick={() => shiftYear(1)}
                  aria-label={tr('下一年', 'Next year', 'Tahun seterusnya')}
                >
                  »
                </button>
              </div>
            </div>

            <div className="dp-weekdays">
              {weekdays.map((w) => (
                <span key={w} className="dp-weekday">{w}</span>
              ))}
            </div>

            <div className="dp-grid">
              {calendarCells.map((cell) => {
                const isSelected = value === cell.iso;
                const isToday = todayIso === cell.iso;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    className={`dp-day num ${cell.outside ? 'outside' : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}`}
                    onClick={() => {
                      onChange(cell.iso);
                      setOpen(false);
                    }}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <div className="dp-footer">
              {allowClear && (
                <button
                  type="button"
                  className="dp-foot-btn ghost"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                  }}
                >
                  {tr('清除', 'Clear', 'Padam')}
                </button>
              )}
              <button
                type="button"
                className="dp-foot-btn accent"
                onClick={() => {
                  onChange(getTodayIso());
                  setOpen(false);
                }}
              >
                {tr('今天', 'Today', 'Hari Ini')}
              </button>
              <button
                type="button"
                className="dp-foot-btn ghost"
                onClick={() => setOpen(false)}
              >
                {tr('关闭', 'Close', 'Tutup')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import { useState, useEffect } from 'react';
import { ChevronDown, Check, X } from 'lucide-react';

/**
 * Theme-integrated custom select dropdown replacing native OS <select> menus.
 * Renders a crisp in-app bottom/center option sheet matching light & dark themes,
 * never invoking the phone's system picker dialog or getting clipped by overflow.
 */
export default function CustomSelect({
  id,
  value,
  options = [], // [{ value, label, sublabel?, icon? }]
  onChange,
  placeholder = 'Select',
  title = '',
  compact = false,
  className = '',
  style = undefined,
}) {
  const [open, setOpen] = useState(false);

  const selected = options.find((opt) => String(opt.value) === String(value));

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        id={id}
        className={`custom-select-btn ${compact ? 'compact' : ''} ${open ? 'open' : ''} ${className}`.trim()}
        style={style}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <span className={`custom-select-value ${!selected ? 'placeholder' : ''}`}>
          {selected?.icon && <span className="custom-select-icon">{selected.icon}</span>}
          <span className="custom-select-text">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown
          size={compact ? 15 : 17}
          className={`custom-select-chevron ${open ? 'rotated' : ''}`}
        />
      </button>

      {open && (
        <div
          className="custom-select-backdrop"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
        >
          <div
            className="custom-select-sheet"
            role="listbox"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="custom-select-sheet-header">
              <span className="custom-select-sheet-title">{title || placeholder}</span>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 32, height: 32 }}
                onClick={() => setOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="custom-select-options">
              {options.map((opt) => {
                const active = String(opt.value) === String(value);
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={`custom-select-option ${active ? 'active' : ''}`}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                  >
                    <span className="custom-select-option-left">
                      {opt.icon && <span className="custom-select-icon">{opt.icon}</span>}
                      <span style={{ minWidth: 0 }}>
                        <div className="custom-select-option-label">{opt.label}</div>
                        {opt.sublabel && (
                          <div className="custom-select-option-sub">{opt.sublabel}</div>
                        )}
                      </span>
                    </span>
                    {active && <Check size={17} color="var(--accent)" style={{ flexShrink: 0 }} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

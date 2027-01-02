import { useState, useEffect, useMemo, useRef, useId } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const CX = 90;
const CY = 90;
const RADIUS = 68;
const BASE_THICK = 18;
const HOVER_GROW = 2.5;
const CORNER_RADIUS = 3;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const COLLAPSE_THRESHOLD = 6;

function pt(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeRoundedWedge(cx, cy, innerR, outerR, startDeg, endDeg, cornerR) {
  const spanDeg = endDeg - startDeg;
  if (spanDeg <= 0) return '';

  // Single visible item: closed full ring
  if (spanDeg >= 359.5) {
    return [
      `M ${cx} ${cy - outerR}`,
      `A ${outerR} ${outerR} 0 1 1 ${cx} ${cy + outerR}`,
      `A ${outerR} ${outerR} 0 1 1 ${cx} ${cy - outerR}`,
      `M ${cx} ${cy - innerR}`,
      `A ${innerR} ${innerR} 0 1 0 ${cx} ${cy + innerR}`,
      `A ${innerR} ${innerR} 0 1 0 ${cx} ${cy - innerR}`,
      'Z',
    ].join(' ');
  }

  const spanRad = (spanDeg * Math.PI) / 180;
  const thickness = outerR - innerR;
  const r = Math.max(
    0,
    Math.min(cornerR, thickness / 2, (innerR * spanRad) / 2, (outerR * spanRad) / 2)
  );

  const daOuterDeg = ((r / outerR) * 180) / Math.PI;
  const daInnerDeg = ((r / innerR) * 180) / Math.PI;

  const p1 = pt(cx, cy, innerR + r, startDeg);
  const c1 = pt(cx, cy, outerR, startDeg);
  const p2 = pt(cx, cy, outerR - r, startDeg);
  const p3 = pt(cx, cy, outerR, startDeg + daOuterDeg);
  const p4 = pt(cx, cy, outerR, endDeg - daOuterDeg);
  const c2 = pt(cx, cy, outerR, endDeg);
  const p5 = pt(cx, cy, outerR - r, endDeg);
  const p6 = pt(cx, cy, innerR + r, endDeg);
  const c3 = pt(cx, cy, innerR, endDeg);
  const p7 = pt(cx, cy, innerR, endDeg - daInnerDeg);
  const p8 = pt(cx, cy, innerR, startDeg + daInnerDeg);
  const c4 = pt(cx, cy, innerR, startDeg);

  const largeOuter = spanDeg - 2 * daOuterDeg > 180 ? 1 : 0;
  const largeInner = spanDeg - 2 * daInnerDeg > 180 ? 1 : 0;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `L ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `Q ${c1.x.toFixed(2)} ${c1.y.toFixed(2)} ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeOuter} 1 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    `Q ${c2.x.toFixed(2)} ${c2.y.toFixed(2)} ${p5.x.toFixed(2)} ${p5.y.toFixed(2)}`,
    `L ${p6.x.toFixed(2)} ${p6.y.toFixed(2)}`,
    `Q ${c3.x.toFixed(2)} ${c3.y.toFixed(2)} ${p7.x.toFixed(2)} ${p7.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeInner} 0 ${p8.x.toFixed(2)} ${p8.y.toFixed(2)}`,
    `Q ${c4.x.toFixed(2)} ${c4.y.toFixed(2)} ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

export default function ExpenseDonutChart({
  series = [],
  center,
  formatValue,
  ariaLabel = 'Expense breakdown donut chart',
  showAllLabel = 'Show all',
  collapseLabel = 'Show less',
  hiddenIds: controlledHiddenIds,
  onChangeHiddenIds,
}) {
  const maskId = `donut-sweep-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [internalHiddenIds, setInternalHiddenIds] = useState(() => new Set());
  const hiddenIds = controlledHiddenIds || internalHiddenIds;
  const setHiddenIds = onChangeHiddenIds || setInternalHiddenIds;
  const [hoveredId, setHoveredId] = useState(null);
  const [lockedId, setLockedId] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const rootRef = useRef(null);

  const seriesKey = useMemo(
    () => series.map((s) => `${s.id}:${s.value}`).join('|'),
    [series]
  );

  // Trigger smooth clockwise sweep on mount and when filtered dataset changes
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      const raf = requestAnimationFrame(() => setRevealed(true));
      return () => cancelAnimationFrame(raf);
    }
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      setRevealed(false);
      raf2 = requestAnimationFrame(() => {
        setRevealed(true);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [seriesKey]);

  // Clear tap-locked preview when clicking outside this chart
  useEffect(() => {
    if (!lockedId) return undefined;
    const onDocClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setLockedId(null);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [lockedId]);

  const validIds = useMemo(() => new Set(series.map((s) => s.id)), [series]);
  const effectiveHidden = useMemo(() => {
    const next = new Set();
    hiddenIds.forEach((id) => {
      if (validIds.has(id)) next.add(id);
    });
    return next;
  }, [hiddenIds, validIds]);

  const visibleItems = useMemo(
    () => series.filter((s) => !effectiveHidden.has(s.id) && s.value > 0),
    [series, effectiveHidden]
  );

  const total = useMemo(
    () => visibleItems.reduce((sum, s) => sum + (Number(s.value) || 0), 0),
    [visibleItems]
  );

  const activeId =
    hoveredId && !effectiveHidden.has(hoveredId) && validIds.has(hoveredId)
      ? hoveredId
      : lockedId && !effectiveHidden.has(lockedId) && validIds.has(lockedId)
        ? lockedId
        : null;

  const activeItem = activeId ? visibleItems.find((i) => i.id === activeId) : null;

  const slices = useMemo(() => {
    if (total <= 0) return [];
    const isSingle = visibleItems.length === 1;
    let currentAngle = 0;
    return visibleItems.map((item) => {
      const shareDeg = (item.value / total) * 360;
      const localGap = isSingle ? 0 : Math.min(1.6, shareDeg * 0.25);
      const startDeg = isSingle ? 0 : currentAngle + localGap / 2;
      const endDeg = isSingle
        ? 359.99
        : currentAngle + Math.max(shareDeg - localGap / 2, localGap / 2 + 0.6);
      const isActive = activeId === item.id;
      const grow = isActive ? HOVER_GROW : 0;
      const innerR = RADIUS - BASE_THICK / 2 - grow * 0.4;
      const outerR = RADIUS + BASE_THICK / 2 + grow;
      const d = describeRoundedWedge(CX, CY, innerR, outerR, startDeg, endDeg, CORNER_RADIUS);
      currentAngle += shareDeg;
      return {
        ...item,
        d,
        pct: (item.value / total) * 100,
        isActive,
        isDimmed: Boolean(activeId && !isActive),
      };
    });
  }, [visibleItems, total, activeId]);

  const toggleItem = (id) => {
    const willHide = !effectiveHidden.has(id);
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    if (willHide) {
      if (hoveredId === id) setHoveredId(null);
      if (lockedId === id) setLockedId(null);
    }
  };

  const hiddenCount = effectiveHidden.size;
  const canCollapse = series.length > COLLAPSE_THRESHOLD;
  const legendItems = canCollapse && !expanded ? series.slice(0, COLLAPSE_THRESHOLD) : series;

  const activePct = activeItem && total > 0 ? (activeItem.value / total) * 100 : 0;
  const centerText = center?.value ? center.value(total) : formatValue(total);
  const centerLabelText = activeItem
    ? activeItem.name
    : visibleItems.length === 0
      ? center?.emptyLabel || ''
      : hiddenCount > 0
        ? center?.visibleLabel || center?.label || ''
        : center?.label || '';
  const centerValueText = activeItem ? formatValue(activeItem.value) : centerText;
  const centerSubText = activeItem
    ? `${activePct.toFixed(1)}%`
    : hiddenCount > 0 && visibleItems.length > 0 && center?.hiddenLabel
      ? center.hiddenLabel(hiddenCount)
      : '';

  return (
    <div ref={rootRef} className="expense-donut-root">
      <div className="expense-donut-split">
        <div className="expense-donut-ring-wrap">
          <svg
            viewBox="0 0 180 180"
            className="expense-donut-svg"
            role="img"
            aria-label={ariaLabel}
          >
            <defs>
              <mask id={maskId}>
                <rect x="-20" y="-20" width="220" height="220" fill="black" />
                <circle
                  cx={CX}
                  cy={CY}
                  r={RADIUS}
                  fill="none"
                  stroke="white"
                  strokeWidth="36"
                  transform={`rotate(-90 ${CX} ${CY})`}
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={revealed ? 0 : CIRCUMFERENCE}
                  className={revealed ? 'expense-donut-reveal' : 'expense-donut-reveal reset'}
                />
              </mask>
              <linearGradient id={`${maskId}-gloss`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
                <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.06" />
                <stop offset="72%" stopColor="#000000" stopOpacity="0.04" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
              </linearGradient>
              <radialGradient id={`${maskId}-bevel`} cx="50%" cy="50%" r="50%">
                <stop offset="63%" stopColor="#000000" stopOpacity="0.22" />
                <stop offset="74%" stopColor="#FFFFFF" stopOpacity="0.22" />
                <stop offset="82%" stopColor="#FFFFFF" stopOpacity="0.04" />
                <stop offset="94%" stopColor="#000000" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
              </radialGradient>
            </defs>
            <circle
              cx={CX}
              cy={CY}
              r={RADIUS}
              fill="none"
              strokeWidth={BASE_THICK}
              className="expense-donut-track"
            />
            <g mask={`url(#${maskId})`}>
              {slices.map((s) => (
                <g key={s.id} style={{ opacity: s.isDimmed ? 0.28 : 1 }}>
                  <path
                    d={s.d}
                    fill={s.color}
                    className="expense-donut-slice"
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse') setHoveredId(s.id);
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType === 'mouse') {
                        setHoveredId((prev) => (prev === s.id ? null : prev));
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setLockedId((prev) => (prev === s.id ? null : s.id));
                    }}
                  />
                  <path
                    d={s.d}
                    fill={`url(#${maskId}-gloss)`}
                    pointerEvents="none"
                  />
                  <path
                    d={s.d}
                    fill={`url(#${maskId}-bevel)`}
                    pointerEvents="none"
                  />
                </g>
              ))}
            </g>
          </svg>

          <div
            className={`expense-donut-center ${revealed ? 'visible' : ''}`}
            aria-live="polite"
          >
            <span className="expense-donut-center-label">{centerLabelText}</span>
            <span
              className="expense-donut-center-value num"
              style={activeItem ? { color: activeItem.color } : undefined}
            >
              {centerValueText}
            </span>
            <span
              className="expense-donut-center-sub num"
              style={activeItem ? { color: activeItem.color } : undefined}
            >
              {centerSubText}
            </span>
          </div>
        </div>

        <div className="expense-donut-legend-col">
          <div className="expense-donut-legend">
            {legendItems.map((item) => {
              const isHidden = effectiveHidden.has(item.id);
              const isActive = !isHidden && activeId === item.id;
              const pct = !isHidden && total > 0 ? (item.value / total) * 100 : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={!isHidden}
                  className={`expense-donut-legend-btn ${isHidden ? 'is-hidden' : ''} ${isActive ? 'is-active' : ''}`}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse' && !isHidden) setHoveredId(item.id);
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType === 'mouse') {
                      setHoveredId((prev) => (prev === item.id ? null : prev));
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleItem(item.id);
                  }}
                >
                  <span className="expense-donut-legend-top">
                    <span className="expense-donut-legend-name-wrap">
                      <span
                        className="expense-donut-dot"
                        style={{ background: isHidden ? 'var(--text-muted)' : item.color }}
                      />
                      <span className="expense-donut-legend-name">{item.name}</span>
                    </span>
                    <span className="expense-donut-legend-pct num">
                      {isHidden ? '—' : `${pct.toFixed(0)}%`}
                    </span>
                  </span>
                  <span className="expense-donut-legend-val num">
                    {formatValue(item.value)}
                  </span>
                </button>
              );
            })}
          </div>

          {canCollapse && (
            <div className="expense-donut-actions">
              <button
                type="button"
                id="expense-donut-toggle-btn"
                className="expense-donut-action-btn"
                onClick={() => setExpanded((v) => !v)}
              >
                {expanded ? (
                  <>
                    <span>{collapseLabel}</span>
                    <ChevronUp size={14} />
                  </>
                ) : (
                  <>
                    <span>
                      {showAllLabel} ({series.length})
                    </span>
                    <ChevronDown size={14} />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef } from 'react';
import { Bell, CheckCircle2, ChevronRight, Calendar, Gauge } from 'lucide-react';
import { formatNumber } from '../utils/calculations';

function formatDueCompact(rem, ev, t) {
  const parts = [];
  if (ev.daysLeft !== null) {
    if (ev.daysLeft === 0) parts.push(t('remDueToday'));
    else if (ev.daysLeft > 0) parts.push(`${ev.daysLeft} ${t('remDaysLeft')}`);
    else parts.push(`${Math.abs(ev.daysLeft)} ${t('remDaysOver')}`);
  }
  if (ev.kmLeft !== null) {
    if (ev.kmLeft >= 0) parts.push(`${formatNumber(ev.kmLeft)} ${t('remKmLeft')}`);
    else parts.push(`${formatNumber(Math.abs(ev.kmLeft))} ${t('remKmOver')}`);
  }
  if (parts.length > 0) return parts.join(' · ');
  if (rem.dueDate) return rem.dueDate;
  if (rem.dueOdometer) return `${formatNumber(rem.dueOdometer)} km`;
  return '';
}

export default function RemindersPopover({
  items,
  overdueCount,
  soonCount,
  showVehicleName,
  t,
  onSelectItem,
  onManage,
  onClose,
}) {
  const bodyRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const onScroll = (e) => {
      // Allow scrolling inside the popover list itself; collapse on any page scroll
      if (bodyRef.current && e.target instanceof Node && bodyRef.current.contains(e.target)) {
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [onClose]);

  const urgentItems = items.filter((x) => x.eval.status === 'overdue' || x.eval.status === 'soon');
  const displayItems = (urgentItems.length > 0 ? urgentItems : items).slice(0, 4);
  const hasMore = (urgentItems.length > 0 ? urgentItems.length : items.length) > displayItems.length;

  return (
    <>
      <div
        className="rem-popover-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        id="topbar-reminders-popover"
        className="rem-popover"
        role="dialog"
        aria-label={t('navReminders')}
      >
        <div className="rem-popover-header">
          <div className="rem-popover-title-wrap">
            <Bell size={15} className="rem-popover-bell" />
            <span className="rem-popover-title">{t('navReminders')}</span>
          </div>
          <div className="rem-popover-chips">
            {overdueCount > 0 && (
              <span className="tag danger num rem-popover-chip">
                {overdueCount} {t('remStatusOverdue')}
              </span>
            )}
            {soonCount > 0 && (
              <span className="tag warn num rem-popover-chip">
                {soonCount} {t('remStatusSoon')}
              </span>
            )}
            {overdueCount === 0 && soonCount === 0 && items.length > 0 && (
              <span className="tag accent rem-popover-chip">
                {t('remAllGoodBadge')}
              </span>
            )}
          </div>
        </div>

        <div className="rem-popover-body" ref={bodyRef}>
          {displayItems.length === 0 ? (
            <button
              type="button"
              className="rem-popover-empty rem-popover-empty-btn"
              onClick={onManage}
            >
              <div className="rem-popover-empty-icon">
                <CheckCircle2 size={20} />
              </div>
              <div className="rem-popover-empty-title">{t('remAllClear')}</div>
              <div className="rem-popover-empty-sub">{t('remAllClearSub')}</div>
            </button>
          ) : (
            <div className="rem-popover-list">
              {displayItems.map((item) => {
                const { eval: ev, vehicleName } = item;
                const dueText = formatDueCompact(item, ev, t);
                const statusClass =
                  ev.status === 'overdue'
                    ? 'overdue'
                    : ev.status === 'soon'
                    ? 'soon'
                    : 'upcoming';

                return (
                  <button
                    key={item.id}
                    type="button"
                    className="rem-popover-item rem-popover-item-btn"
                    onClick={() => onSelectItem(item)}
                  >
                    <span className={`rem-status-dot ${statusClass}`} aria-hidden="true" />
                    <div className="rem-popover-item-main">
                      <div className="rem-popover-item-top">
                        <span className="rem-popover-item-title">{item.title}</span>
                        {showVehicleName && vehicleName && (
                          <span className="rem-vehicle-tag">{vehicleName}</span>
                        )}
                      </div>
                      {dueText && (
                        <div className={`rem-popover-item-meta num ${statusClass}`}>
                          {ev.daysLeft !== null ? (
                            <Calendar size={11} />
                          ) : (
                            <Gauge size={11} />
                          )}
                          <span>{dueText}</span>
                        </div>
                      )}
                    </div>
                    <ChevronRight size={15} className="rem-popover-item-arrow" />
                  </button>
                );
              })}
              {hasMore && (
                <button
                  type="button"
                  className="rem-popover-more rem-popover-more-btn"
                  onClick={onManage}
                >
                  +{(urgentItems.length > 0 ? urgentItems.length : items.length) - displayItems.length} {t('remMoreItems')}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="rem-popover-footer">
          <button
            type="button"
            id="rem-popover-manage-btn"
            className="rem-popover-manage-btn"
            onClick={onManage}
          >
            <span>{t('remManageLink')}</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </>
  );
}

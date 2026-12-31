import { useMemo, useState, useEffect } from 'react';
import { Bell, Plus, Calendar, Gauge, Repeat, Wrench, ChevronLeft } from 'lucide-react';
import { evaluateReminder, formatNumber } from '../utils/calculations';
import { getReminderKind, getReminderTypeLabel } from '../constants';
import MapsLink from '../components/MapsLink';
import SwipeActionRow from '../components/SwipeActionRow';
import ConfirmDialog from '../components/ConfirmDialog';

export default function RemindersView({
  reminders,
  currentOdo,
  currency = 'RM',
  customCategories = null,
  lang,
  t,
  onBack,
  onAddReminder,
  onEditReminder,
  onMarkDone,
  onDeleteReminder,
}) {
  const [openSwipeId, setOpenSwipeId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  useEffect(() => {
    const close = () => setOpenSwipeId(null);
    window.addEventListener('scroll', close, { passive: true });
    return () => window.removeEventListener('scroll', close);
  }, []);

  const evaluated = useMemo(() => {
    const order = { overdue: 0, soon: 1, upcoming: 2, done: 3 };
    return reminders
      .map((r) => ({ ...r, eval: evaluateReminder(r, currentOdo) }))
      .sort((a, b) => {
        const diff = order[a.eval.status] - order[b.eval.status];
        if (diff !== 0) return diff;
        return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
      });
  }, [reminders, currentOdo]);

  const activeItems = useMemo(() => evaluated.filter((r) => r.eval.status !== 'done'), [evaluated]);
  const doneItems = useMemo(() => evaluated.filter((r) => r.eval.status === 'done'), [evaluated]);

  const statusBadge = (ev) => {
    if (ev.status === 'done') return <span className="tag">{t('remStatusDone')}</span>;
    if (ev.status === 'overdue') return <span className="tag danger">{t('remStatusOverdue')}</span>;
    if (ev.status === 'soon') return <span className="tag warn">{t('remStatusSoon')}</span>;
    return <span className="tag accent">{t('remStatusUpcoming')}</span>;
  };

  const renderCardBody = (r) => {
    const ev = r.eval;
    const remKind = getReminderKind(r);
    const kindLabel = remKind === 'expense' ? t('typeExpense') : t('typeService');
    const estNum = Number(r.estimatedAmount) || 0;
    const estPrefix = lang === 'en' ? 'Est.' : lang === 'ms' ? 'Angg.' : '预计';
    return (
      <>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 15.5, fontWeight: 700 }}>{r.title}</span>
              <span className={`rem-kind-badge ${remKind}`}>{kindLabel}</span>
              {statusBadge(ev)}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
              <span>
                {getReminderTypeLabel(r.category || r.type, lang, customCategories, remKind)}
                {r.vendor ? ` · ${r.vendor}` : ''}
                {r.notes ? (
                  <>
                    {' · '}
                    <span className="selectable-text">{r.notes}</span>
                  </>
                ) : null}
              </span>
              {(r.vendor || r.mapsUrl || (r.lat !== '' && r.lat !== undefined)) && (
                <MapsLink
                  query={r.vendor || r.title}
                  lat={r.lat}
                  lng={r.lng}
                  mapsUrl={r.mapsUrl}
                  compact
                  label={t('mapsShort')}
                  title={t('openInMaps')}
                />
              )}
            </div>
          </div>
          {(r.repeatKm || r.repeatMonths) && (
            <span className="tag" style={{ flexShrink: 0 }}>
              <Repeat size={11} />
              {r.repeatKm ? `${formatNumber(r.repeatKm)}km` : ''}
              {r.repeatKm && r.repeatMonths ? ' / ' : ''}
              {r.repeatMonths ? `${r.repeatMonths}mo` : ''}
            </span>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 14,
            marginTop: 12,
            fontSize: 12.5,
            color: 'var(--text-secondary)',
          }}
          className="num"
        >
          {r.dueDate && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Calendar size={14} color="var(--text-muted)" />
              <span>{r.dueDate}</span>
              {ev.daysLeft !== null && (
                <span
                  style={{
                    fontWeight: 700,
                    color: ev.daysLeft < 0 ? 'var(--danger)' : ev.daysLeft <= 14 ? 'var(--warn)' : 'var(--accent)',
                  }}
                >
                  (
                  {ev.daysLeft === 0
                    ? t('remDueToday')
                    : ev.daysLeft > 0
                    ? `${ev.daysLeft} ${t('remDaysLeft')}`
                    : `${Math.abs(ev.daysLeft)} ${t('remDaysOver')}`}
                  )
                </span>
              )}
            </span>
          )}
          {r.dueOdometer ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Gauge size={14} color="var(--text-muted)" />
              <span>{formatNumber(r.dueOdometer)} km</span>
              {ev.kmLeft !== null && (
                <span
                  style={{
                    fontWeight: 700,
                    color: ev.kmLeft < 0 ? 'var(--danger)' : ev.kmLeft <= 1000 ? 'var(--warn)' : 'var(--accent)',
                  }}
                >
                  (
                  {ev.kmLeft >= 0
                    ? `${formatNumber(ev.kmLeft)} ${t('remKmLeft')}`
                    : `${formatNumber(Math.abs(ev.kmLeft))} ${t('remKmOver')}`}
                  )
                </span>
              )}
            </span>
          ) : null}
          {estNum > 0 && (
            <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
              {estPrefix} {currency} {formatNumber(estNum, estNum % 1 === 0 ? 0 : 2)}
            </span>
          )}
        </div>

        {ev.status !== 'done' && (
          <div
            style={{ display: 'flex', gap: 8, marginTop: 13 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => onMarkDone(r, true)}
            >
              <Wrench size={15} />
              {t('remDoneAndLog')}
            </button>
          </div>
        )}
      </>
    );
  };

  return (
    <div className="page-content" onClick={() => openSwipeId && setOpenSwipeId(null)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onBack && (
            <button
              type="button"
              id="reminders-back-btn"
              className="icon-btn"
              onClick={onBack}
              aria-label={t('navProfile')}
              style={{ width: 34, height: 34 }}
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
            {t('navReminders')}
          </h1>
        </div>
        <button className="btn btn-primary btn-sm" onClick={onAddReminder}>
          <Plus size={16} />
          {t('typeReminder')}
        </button>
      </div>

      {evaluated.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">
              <Bell size={24} />
            </div>
            <div className="empty-title">{t('remNoItems')}</div>
            <div className="empty-sub">{t('remNoItemsSub')}</div>
            <button className="btn btn-primary" style={{ marginTop: 8 }} onClick={onAddReminder}>
              <Plus size={17} />
              {t('typeReminder')}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {activeItems.map((r) => (
            <div
              key={r.id}
              id={`reminder-card-${r.id}`}
              className="card"
              style={{ padding: 15, cursor: 'pointer' }}
              onClick={() => onEditReminder(r)}
            >
              {renderCardBody(r)}
            </div>
          ))}

          {doneItems.length > 0 && (
            <>
              <div className="cat-swipe-hint" style={{ marginTop: activeItems.length > 0 ? 4 : -4 }}>
                {t('reminderDoneSwipeHint')}
              </div>
              {doneItems.map((r) => (
                <SwipeActionRow
                  key={r.id}
                  id={`reminder-done-row-${r.id}`}
                  deleteBtnId={`reminder-delete-btn-${r.id}`}
                  openSide={openSwipeId === r.id ? 'delete' : null}
                  hasOtherOpen={Boolean(openSwipeId && openSwipeId !== r.id)}
                  onOpenChange={(side) => setOpenSwipeId(side === 'delete' ? r.id : null)}
                  onCloseAll={() => setOpenSwipeId(null)}
                  disablePin
                  deleteLabel={t('delete')}
                  onDelete={() => setConfirmDelete(r)}
                  onClick={() => onEditReminder(r)}
                  foregroundStyle={{
                    padding: 15,
                    display: 'block',
                  }}
                >
                  <div style={{ opacity: 0.72 }}>{renderCardBody(r)}</div>
                </SwipeActionRow>
              ))}
            </>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={t('delete')}
        message={t('confirmDelete')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          const target = confirmDelete;
          setConfirmDelete(null);
          if (target) onDeleteReminder?.(target.id);
        }}
      />
    </div>
  );
}

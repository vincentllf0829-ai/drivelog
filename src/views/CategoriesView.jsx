import { useState, useRef, useEffect } from 'react';
import { ChevronLeft, Plus, Trash2, RotateCcw, X, Pin, PinOff } from 'lucide-react';
import {
  CATEGORY_COLOR_PALETTE,
  getCategoryList,
  getOtherCategoryId,
} from '../constants';
import { uid } from '../db';
import ConfirmDialog from '../components/ConfirmDialog';

const SWIPE_ACTION_W = 84;

function hexToSoftBg(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (clean.length !== 6) return '#EEF2F6';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, 0.14)`;
}

export default function CategoriesView({
  customCategories = null,
  lang = 'zh',
  t,
  onBack,
  onSaveCategories,
}) {
  const [activeType, setActiveType] = useState('expense'); // 'expense' | 'service' | 'income'
  const [editing, setEditing] = useState(null); // null | { id?, name, color }
  const [nameError, setNameError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Swipe state: openSwipe = { id, side: 'pin' | 'delete' } | null
  const [openSwipe, setOpenSwipe] = useState(null);
  const [dragState, setDragState] = useState(null); // { id, offset } | null
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    const close = () => setOpenSwipe(null);
    window.addEventListener('scroll', close, { passive: true });
    return () => window.removeEventListener('scroll', close);
  }, []);

  const tabs = [
    { id: 'expense', label: t('typeExpense') },
    { id: 'service', label: t('typeService') },
    { id: 'income', label: t('typeIncome') },
  ];

  const list = getCategoryList(activeType, customCategories);
  const otherId = getOtherCategoryId(activeType);
  const hasCustomOverride = Array.isArray(customCategories?.[activeType]);

  const commitList = (nextList) => {
    const nextConfig = {
      ...(customCategories || {}),
      [activeType]: nextList,
    };
    onSaveCategories(nextConfig);
  };

  const handleTogglePin = (cat) => {
    if (!cat || cat.id === otherId) return;
    setOpenSwipe(null);
    setDragState(null);
    if (cat.pinned) {
      const updated = { ...cat };
      delete updated.pinned;
      const without = list.filter((c) => c.id !== cat.id);
      const pinnedPart = without.filter((c) => c.pinned && c.id !== otherId);
      const restPart = without.filter((c) => !c.pinned || c.id === otherId);
      const otherItem = restPart.find((c) => c.id === otherId);
      const nonOtherRest = restPart.filter((c) => c.id !== otherId);
      const nextList = otherItem
        ? [...pinnedPart, updated, ...nonOtherRest, otherItem]
        : [...pinnedPart, updated, ...nonOtherRest];
      commitList(nextList);
    } else {
      const pinnedItem = { ...cat, pinned: true };
      const without = list.filter((c) => c.id !== cat.id);
      const otherItem = without.find((c) => c.id === otherId);
      const nonOther = without.filter((c) => c.id !== otherId);
      const nextList = otherItem ? [pinnedItem, ...nonOther, otherItem] : [pinnedItem, ...nonOther];
      commitList(nextList);
    }
  };

  const handlePointerDown = (e, catId, isProtected) => {
    if (isProtected) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const baseOffset =
      openSwipe && openSwipe.id === catId
        ? openSwipe.side === 'pin'
          ? SWIPE_ACTION_W
          : -SWIPE_ACTION_W
        : 0;
    if (openSwipe && openSwipe.id !== catId) {
      setOpenSwipe(null);
    }
    dragRef.current = {
      id: catId,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseOffset,
      isHorizontal: false,
      moved: false,
    };
  };

  const handlePointerMove = (e, catId) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== catId || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.isHorizontal) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.2) {
        drag.isHorizontal = true;
        drag.moved = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore if capture unsupported
        }
      } else {
        dragRef.current = null;
        return;
      }
    }
    const raw = drag.baseOffset + dx;
    const clamped = Math.max(-SWIPE_ACTION_W - 14, Math.min(SWIPE_ACTION_W + 14, raw));
    setDragState({ id: catId, offset: clamped });
  };

  const finishDrag = (e, catId) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== catId) return;
    if (e && drag.isHorizontal) {
      try {
        e.currentTarget.releasePointerCapture(drag.pointerId);
      } catch {
        // ignore
      }
    }
    if (drag.isHorizontal) {
      const dx = (e ? e.clientX : drag.startX) - drag.startX;
      const finalOffset = drag.baseOffset + dx;
      suppressClickRef.current = true;
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 220);
      if (finalOffset >= 36) {
        setOpenSwipe({ id: catId, side: 'pin' });
      } else if (finalOffset <= -36) {
        setOpenSwipe({ id: catId, side: 'delete' });
      } else {
        setOpenSwipe(null);
      }
    }
    dragRef.current = null;
    setDragState(null);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const clean = (editing?.name || '').trim();
    if (!clean) {
      setNameError(
        lang === 'en'
          ? 'Enter a category name'
          : lang === 'ms'
            ? 'Masukkan nama kategori'
            : '请输入分类名称'
      );
      return;
    }
    setNameError('');

    const color = editing.color || CATEGORY_COLOR_PALETTE[0];
    if (editing.id) {
      const nextList = list.map((c) => {
        if (c.id !== editing.id) return c;
        return {
          ...c,
          zh: clean,
          en: clean,
          ...(activeType === 'income' ? { name: clean, bg: hexToSoftBg(color) } : {}),
          color,
        };
      });
      commitList(nextList);
    } else {
      const newItem = {
        id: uid('cat'),
        zh: clean,
        en: clean,
        ...(activeType === 'income' ? { name: clean, bg: hexToSoftBg(color) } : {}),
        color,
      };
      const otherIdx = list.findIndex((c) => c.id === otherId);
      const nextList =
        otherIdx >= 0
          ? [...list.slice(0, otherIdx), newItem, ...list.slice(otherIdx)]
          : [...list, newItem];
      commitList(nextList);
    }
    setEditing(null);
  };

  const handleDelete = (cat) => {
    if (!cat || cat.id === otherId) return;
    setOpenSwipe(null);
    commitList(list.filter((c) => c.id !== cat.id));
    setConfirmDelete(null);
    if (editing?.id === cat.id) setEditing(null);
  };

  const handleReset = () => {
    const nextConfig = { ...(customCategories || {}) };
    delete nextConfig[activeType];
    onSaveCategories(nextConfig);
    setOpenSwipe(null);
    setConfirmResetOpen(false);
    setEditing(null);
  };

  return (
    <div className="page-content" onClick={() => openSwipe && setOpenSwipe(null)}>
      {/* Header matching RemindersView / VehiclesView / PlacesView */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onBack && (
            <button
              type="button"
              id="categories-back-btn"
              className="icon-btn"
              onClick={onBack}
              aria-label={t('navProfile')}
              style={{ width: 34, height: 34 }}
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>
            {t('manageCategories')}
          </h1>
        </div>
        <button
          type="button"
          id="categories-page-add-btn"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setOpenSwipe(null);
            setNameError('');
            setEditing({ name: '', color: CATEGORY_COLOR_PALETTE[0] });
          }}
        >
          <Plus size={16} />
          <span>{t('addCategory')}</span>
        </button>
      </div>

      {/* Segmented type tabs + optional Reset button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div className="segmented" style={{ flex: 1 }}>
          {tabs.map((tb) => (
            <button
              key={tb.id}
              type="button"
              id={`categories-tab-${tb.id}`}
              className={`seg-btn ${activeType === tb.id ? 'active' : ''}`}
              style={{ flex: 1 }}
              onClick={() => {
                setOpenSwipe(null);
                setActiveType(tb.id);
              }}
            >
              {tb.label}
            </button>
          ))}
        </div>
        {hasCustomOverride && (
          <button
            type="button"
            id="categories-reset-btn"
            className="icon-btn"
            style={{ width: 36, height: 36, borderRadius: 10, border: '1px solid var(--border)' }}
            onClick={() => {
              setOpenSwipe(null);
              setConfirmResetOpen(true);
            }}
            title={t('resetDefaultCats')}
            aria-label={t('resetDefaultCats')}
          >
            <RotateCcw size={15} />
          </button>
        )}
      </div>

      <div className="cat-swipe-hint">{t('categorySwipeHint')}</div>

      {/* Full-page swipeable cards list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {list.map((c) => {
          const label =
            lang === 'en'
              ? c.en || c.zh
              : lang === 'ms'
                ? c.ms || c.en || c.zh
                : c.zh || c.en;
          const isProtected = c.id === otherId;
          const color = c.color || CATEGORY_COLOR_PALETTE[0];
          const isDragging = dragState && dragState.id === c.id;
          const isOpen = openSwipe && openSwipe.id === c.id;
          const offset = isDragging
            ? dragState.offset
            : isOpen
              ? openSwipe.side === 'pin'
                ? SWIPE_ACTION_W
                : -SWIPE_ACTION_W
              : 0;

          return (
            <div
              key={c.id}
              id={`cat-row-${c.id}`}
              className="cat-swipe-row"
              onClick={(e) => e.stopPropagation()}
            >
              {!isProtected && (
                <>
                  <button
                    type="button"
                    id={`cat-pin-btn-${c.id}`}
                    className="cat-swipe-action pin"
                    onClick={() => handleTogglePin(c)}
                    aria-label={c.pinned ? t('unpin') : t('pinToTop')}
                  >
                    {c.pinned ? <PinOff size={17} /> : <Pin size={17} />}
                    <span>{c.pinned ? t('unpin') : t('pinToTop')}</span>
                  </button>
                  <button
                    type="button"
                    id={`cat-delete-btn-${c.id}`}
                    className="cat-swipe-action delete"
                    onClick={() => {
                      setOpenSwipe(null);
                      setConfirmDelete(c);
                    }}
                    aria-label={t('delete')}
                  >
                    <Trash2 size={17} />
                    <span>{t('delete')}</span>
                  </button>
                </>
              )}

              <div
                className={`cat-swipe-foreground ${isDragging ? 'dragging' : ''}`}
                style={{ transform: `translateX(${offset}px)` }}
                onPointerDown={(e) => handlePointerDown(e, c.id, isProtected)}
                onPointerMove={(e) => handlePointerMove(e, c.id)}
                onPointerUp={(e) => finishDrag(e, c.id)}
                onPointerCancel={(e) => finishDrag(e, c.id)}
                onClick={() => {
                  if (suppressClickRef.current) return;
                  if (isOpen) {
                    setOpenSwipe(null);
                    return;
                  }
                  if (openSwipe) {
                    setOpenSwipe(null);
                    return;
                  }
                  setNameError('');
                  setEditing({ id: c.id, name: label, color });
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      background: color,
                      flexShrink: 0,
                      boxShadow: `0 0 0 4px ${hexToSoftBg(color)}`,
                    }}
                  />
                  <span
                    style={{
                      fontSize: 15,
                      fontWeight: 700,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {label}
                  </span>
                </div>
                {c.pinned && !isProtected && (
                  <span className="cat-pinned-badge" aria-label={t('pinToTop')}>
                    <Pin size={12} />
                  </span>
                )}
                {isProtected && (
                  <span className="tag compact-tag" style={{ flexShrink: 0 }}>
                    {lang === 'en' ? 'Default' : lang === 'ms' ? 'Asal' : '默认保留'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Category Modal (Centered on screen) */}
      {editing && (
        <div className="modal-backdrop modal-center" style={{ zIndex: 95 }} onClick={() => setEditing(null)}>
          <div className="modal-sheet modal-center-sheet" id="category-edit-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editing.id ? t('editCategory') : t('addCategory')}
              </h2>
              <button type="button" className="icon-btn" onClick={() => setEditing(null)} aria-label={t('close')}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} noValidate style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="modal-body" style={{ gap: 16 }}>
                <div className="field">
                  <label className="field-label">{t('categoryName')} *</label>
                  <input
                    id="category-name-input"
                    autoFocus
                    className={`input ${nameError ? 'input-error' : ''}`}
                    value={editing.name}
                    onChange={(e) => {
                      setEditing((prev) => ({ ...prev, name: e.target.value }));
                      if (nameError) setNameError('');
                    }}
                    placeholder={t('categoryNamePh')}
                  />
                  {nameError && <div className="field-error-text">{nameError}</div>}
                </div>

                <div className="field">
                  <label className="field-label">
                    {lang === 'en' ? 'Color' : lang === 'ms' ? 'Warna' : '颜色'}
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {CATEGORY_COLOR_PALETTE.map((hex) => {
                      const active = editing.color === hex;
                      return (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setEditing((prev) => ({ ...prev, color: hex }))}
                          aria-label={hex}
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            background: hex,
                            border: active ? '3px solid var(--text)' : '2px solid transparent',
                            boxShadow: active ? '0 0 0 2px var(--surface)' : 'none',
                            cursor: 'pointer',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                {editing.id && editing.id !== otherId && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => setConfirmDelete(list.find((c) => c.id === editing.id) || editing)}
                    aria-label={t('delete')}
                  >
                    <Trash2 size={18} />
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setEditing(null)}
                >
                  {t('cancel')}
                </button>
                <button type="submit" id="category-save-btn" className="btn btn-primary" style={{ flex: 1.4 }}>
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={t('delete')}
        message={t('confirmDelete')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => handleDelete(confirmDelete)}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        title={t('resetDefaultCats')}
        message={t('resetDefaultCatsConfirm')}
        confirmLabel={t('resetDefaultCats')}
        cancelLabel={t('cancel')}
        danger={false}
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={handleReset}
      />
    </div>
  );
}

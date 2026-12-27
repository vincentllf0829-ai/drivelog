import { useState, useRef } from 'react';
import { Pin, PinOff, Trash2 } from 'lucide-react';

const SWIPE_ACTION_W = 84;

export default function SwipeActionRow({
  id,
  openSide = null, // null | 'pin' | 'delete'
  hasOtherOpen = false,
  onOpenChange,
  onCloseAll,
  pinned = false,
  disabled = false,
  disablePin = false,
  disableDelete = false,
  pinLabel = 'Pin',
  unpinLabel = 'Unpin',
  deleteLabel = 'Delete',
  pinBtnId,
  deleteBtnId,
  onPin,
  onDelete,
  onClick,
  foregroundStyle,
  children,
}) {
  const [dragOffset, setDragOffset] = useState(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);

  const allowPin = !disabled && !disablePin;
  const allowDelete = !disabled && !disableDelete;

  const handlePointerDown = (e) => {
    if (!allowPin && !allowDelete) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // Ignore drags starting on nested action buttons/links (e.g. Google Maps button)
    if (e.target?.closest?.('a, button')) return;
    const baseOffset =
      openSide === 'pin' && allowPin
        ? SWIPE_ACTION_W
        : openSide === 'delete' && allowDelete
          ? -SWIPE_ACTION_W
          : 0;
    if (hasOtherOpen && !openSide && onCloseAll) {
      onCloseAll();
    }
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseOffset,
      isHorizontal: false,
    };
  };

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.isHorizontal) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.2) {
        drag.isHorizontal = true;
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
    const minOff = allowDelete ? -SWIPE_ACTION_W - 14 : 0;
    const maxOff = allowPin ? SWIPE_ACTION_W + 14 : 0;
    const clamped = Math.max(minOff, Math.min(maxOff, raw));
    setDragOffset(clamped);
  };

  const finishDrag = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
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
      if (allowPin && finalOffset >= 36) {
        onOpenChange?.('pin');
      } else if (allowDelete && finalOffset <= -36) {
        onOpenChange?.('delete');
      } else {
        onOpenChange?.(null);
      }
    }
    dragRef.current = null;
    setDragOffset(null);
  };

  const isDragging = dragOffset !== null;
  const offset = isDragging
    ? dragOffset
    : openSide === 'pin' && allowPin
      ? SWIPE_ACTION_W
      : openSide === 'delete' && allowDelete
        ? -SWIPE_ACTION_W
        : 0;
  const showPin = allowPin && (offset > 0 || openSide === 'pin');
  const showDelete = allowDelete && (offset < 0 || openSide === 'delete');

  return (
    <div id={id} className="cat-swipe-row" onClick={(e) => e.stopPropagation()}>
      {showPin && (
        <button
          type="button"
          id={pinBtnId}
          className="cat-swipe-action pin"
          onClick={() => {
            onOpenChange?.(null);
            onPin?.();
          }}
          aria-label={pinned ? unpinLabel : pinLabel}
        >
          {pinned ? <PinOff size={17} /> : <Pin size={17} />}
          <span>{pinned ? unpinLabel : pinLabel}</span>
        </button>
      )}
      {showDelete && (
        <button
          type="button"
          id={deleteBtnId}
          className="cat-swipe-action delete"
          onClick={() => {
            onOpenChange?.(null);
            onDelete?.();
          }}
          aria-label={deleteLabel}
        >
          <Trash2 size={17} />
          <span>{deleteLabel}</span>
        </button>
      )}

      <div
        className={`cat-swipe-foreground ${isDragging ? 'dragging' : ''}`}
        style={{ ...foregroundStyle, transform: `translateX(${offset}px)` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClick={() => {
          if (suppressClickRef.current) return;
          if (openSide || hasOtherOpen) {
            onCloseAll?.();
            return;
          }
          onClick?.();
        }}
      >
        {children}
      </div>
    </div>
  );
}

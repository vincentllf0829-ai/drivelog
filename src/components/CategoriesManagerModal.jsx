import { useState } from 'react';
import { X, Plus, Pencil, Trash2, RotateCcw } from 'lucide-react';
import {
  CATEGORY_COLOR_PALETTE,
  getCategoryList,
  getOtherCategoryId,
} from '../constants';
import { uid } from '../db';
import ConfirmDialog from './ConfirmDialog';

function hexToSoftBg(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (clean.length !== 6) return '#EEF2F6';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, 0.14)`;
}

export default function CategoriesManagerModal({
  customCategories = null,
  lang = 'zh',
  t,
  onSaveCategories,
  onClose,
}) {
  const [activeType, setActiveType] = useState('expense'); // 'expense' | 'service' | 'income'
  const [editing, setEditing] = useState(null); // null | { id?, name, color }
  const [nameError, setNameError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null); // category obj
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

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

  const handleSave = (e) => {
    e.preventDefault();
    const clean = (editing?.name || '').trim();
    if (!clean) {
      setNameError(lang === 'en' ? 'Enter a category name' : '请输入分类名称');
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
    commitList(list.filter((c) => c.id !== cat.id));
    setConfirmDelete(null);
    if (editing?.id === cat.id) setEditing(null);
  };

  const handleReset = () => {
    const nextConfig = { ...(customCategories || {}) };
    delete nextConfig[activeType];
    onSaveCategories(nextConfig);
    setConfirmResetOpen(false);
    setEditing(null);
  };

  return (
    <div className="modal-backdrop" style={{ zIndex: 92 }} onClick={onClose}>
      <div
        className="modal-sheet"
        id="categories-manager-modal"
        style={{ maxHeight: '88vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">
            {editing ? (editing.id ? t('editCategory') : t('addCategory')) : t('manageCategories')}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {!editing && (
              <button
                type="button"
                id="categories-add-btn"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setNameError('');
                  setEditing({ name: '', color: CATEGORY_COLOR_PALETTE[0] });
                }}
              >
                <Plus size={15} />
                <span>{lang === 'en' ? 'Add' : '添加'}</span>
              </button>
            )}
            <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
              <X size={20} />
            </button>
          </div>
        </div>

        {editing ? (
          <form onSubmit={handleSave} noValidate style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <div className="modal-body" style={{ gap: 16 }}>
              <div className="field">
                <label className="field-label">{t('categoryName')} *</label>
                <input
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
                <label className="field-label">{lang === 'en' ? 'Color' : '颜色'}</label>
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
              <button type="submit" className="btn btn-primary" style={{ flex: 1.4 }}>
                {t('save')}
              </button>
            </div>
          </form>
        ) : (
          <div className="modal-body" style={{ gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div className="segmented" style={{ flex: 1 }}>
                {tabs.map((tb) => (
                  <button
                    key={tb.id}
                    type="button"
                    className={`seg-btn ${activeType === tb.id ? 'active' : ''}`}
                    style={{ flex: 1 }}
                    onClick={() => setActiveType(tb.id)}
                  >
                    {tb.label}
                  </button>
                ))}
              </div>
              {hasCustomOverride && (
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 36, height: 36, borderRadius: 10, border: '1px solid var(--border)' }}
                  onClick={() => setConfirmResetOpen(true)}
                  title={t('resetDefaultCats')}
                  aria-label={t('resetDefaultCats')}
                >
                  <RotateCcw size={15} />
                </button>
              )}
            </div>

            <div className="record-list">
              {list.map((c) => {
                const label = lang === 'en' ? (c.en || c.zh) : (c.zh || c.en);
                const isProtected = c.id === otherId;
                return (
                  <div
                    key={c.id}
                    className="record-row"
                    style={{ cursor: 'pointer', padding: '10px 8px' }}
                    onClick={() => {
                      setNameError('');
                      setEditing({ id: c.id, name: label, color: c.color || CATEGORY_COLOR_PALETTE[0] });
                    }}
                  >
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        background: c.color || 'var(--accent)',
                        flexShrink: 0,
                      }}
                    />
                    <div className="record-main">
                      <div className="record-title">
                        <span>{label}</span>
                        {isProtected && (
                          <span className="tag" style={{ fontSize: 10 }}>
                            {lang === 'en' ? 'Custom input' : '可自填名称'}
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 32, height: 32 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setNameError('');
                          setEditing({ id: c.id, name: label, color: c.color || CATEGORY_COLOR_PALETTE[0] });
                        }}
                        aria-label={t('edit')}
                      >
                        <Pencil size={14} />
                      </button>
                      {!isProtected && (
                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 32, height: 32, color: 'var(--danger)' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDelete(c);
                          }}
                          aria-label={t('delete')}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={t('delete')}
        message={
          confirmDelete
            ? `${t('confirmDelete').replace('这条记录', `「${lang === 'en' ? (confirmDelete.en || confirmDelete.zh) : (confirmDelete.zh || confirmDelete.en)}」`).replace('this record', `"${confirmDelete.en || confirmDelete.zh}"`)}`
            : t('confirmDelete')
        }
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
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={handleReset}
      />
    </div>
  );
}

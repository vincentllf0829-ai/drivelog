import { Fuel, Receipt, Wrench, TrendingUp, Bell, X, ChevronRight } from 'lucide-react';

export default function QuickAddSheet({ t, onClose, onSelect }) {
  const items = [
    {
      type: 'refuel',
      title: t('typeRefuel'),
      desc: t('typeRefuelDesc'),
      icon: Fuel,
      color: 'var(--accent)',
      bg: 'var(--accent-soft)',
    },
    {
      type: 'income',
      title: t('typeIncome'),
      desc: t('typeIncomeDesc'),
      icon: TrendingUp,
      color: 'var(--accent)',
      bg: 'var(--accent-soft)',
    },
    {
      type: 'service',
      title: t('typeService'),
      desc: t('typeServiceDesc'),
      icon: Wrench,
      color: 'var(--accent)',
      bg: 'var(--accent-soft)',
    },
    {
      type: 'expense',
      title: t('typeExpense'),
      desc: t('typeExpenseDesc'),
      icon: Receipt,
      color: 'var(--accent)',
      bg: 'var(--accent-soft)',
    },
    {
      type: 'reminder',
      title: t('typeReminder'),
      desc: t('typeReminderDesc'),
      icon: Bell,
      color: 'var(--accent)',
      bg: 'var(--accent-soft)',
    },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{t('quickAddTitle')}</h2>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              {t('quickAddSub')}
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <div className="quick-add-grid">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.type}
                  id={`quick-add-${item.type}`}
                  className="quick-add-item"
                  onClick={() => onSelect(item.type)}
                >
                  <div
                    className="record-icon"
                    style={{ background: item.bg, color: item.color, width: 44, height: 44 }}
                  >
                    <Icon size={21} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>
                      {item.desc}
                    </div>
                  </div>
                  <ChevronRight size={18} color="var(--text-muted)" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

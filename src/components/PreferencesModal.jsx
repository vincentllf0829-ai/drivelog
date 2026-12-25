import { Globe, Coins, Gauge, Moon, Sun, X } from 'lucide-react';
import { CURRENCIES, CONSUMPTION_UNITS } from '../constants';

export default function PreferencesModal({ settings, t, onUpdateSetting, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{t('preferences')}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t('close')}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body" style={{ padding: '6px 0 22px' }}>
          <div className="profile-row static">
            <span className="profile-row-left">
              <Globe size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('language')}</span>
            </span>
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${settings.lang === 'zh' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('lang', 'zh')}
              >
                中文
              </button>
              <button
                type="button"
                className={`seg-btn ${settings.lang === 'en' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('lang', 'en')}
              >
                EN
              </button>
            </div>
          </div>

          <div className="profile-row static">
            <span className="profile-row-left">
              <Coins size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('currency')}</span>
            </span>
            <div className="segmented" id="settings-currency-segmented">
              {CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  className={`seg-btn ${settings.currency === c.code ? 'active' : ''}`}
                  onClick={() => onUpdateSetting('currency', c.code)}
                >
                  {c.code}
                </button>
              ))}
            </div>
          </div>

          <div className="profile-row static">
            <span className="profile-row-left">
              <Gauge size={20} strokeWidth={1.85} className="profile-row-icon" />
              <span className="profile-row-title">{t('fuelUnit')}</span>
            </span>
            <div className="segmented" id="settings-fuelunit-segmented">
              {CONSUMPTION_UNITS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className={`seg-btn ${settings.fuelUnit === u.id ? 'active' : ''}`}
                  onClick={() => onUpdateSetting('fuelUnit', u.id)}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          <div className="profile-row static">
            <span className="profile-row-left">
              {settings.theme === 'dark' ? (
                <Moon size={20} strokeWidth={1.85} className="profile-row-icon" />
              ) : (
                <Sun size={20} strokeWidth={1.85} className="profile-row-icon" />
              )}
              <span className="profile-row-title">{t('theme')}</span>
            </span>
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${settings.theme === 'light' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('theme', 'light')}
              >
                {t('themeLight')}
              </button>
              <button
                type="button"
                className={`seg-btn ${settings.theme === 'dark' ? 'active' : ''}`}
                onClick={() => onUpdateSetting('theme', 'dark')}
              >
                {t('themeDark')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useEffect } from 'react';
import {
  Download,
  X,
  Share,
  SquarePlus,
  MoreVertical,
  CheckCircle2,
  Zap,
  WifiOff,
  Maximize2,
  ExternalLink,
} from 'lucide-react';

export function InstallFloatingBanner({
  logoSrc,
  canNativePrompt,
  t,
  onAction,
  onDismiss,
}) {
  return (
    <div
      id="pwa-install-banner"
      className="pwa-install-banner"
      role="region"
      aria-label={t('installBannerTitle')}
    >
      <img src={logoSrc} alt="" className="pwa-install-logo" />
      <div className="pwa-install-copy">
        <div className="pwa-install-title">{t('installBannerTitle')}</div>
        <div className="pwa-install-sub">{t('installBannerSub')}</div>
      </div>
      <div className="pwa-install-actions">
        <button
          type="button"
          id="pwa-install-btn"
          className="btn btn-primary btn-sm pwa-install-cta"
          onClick={onAction}
        >
          {canNativePrompt && <Download size={14} strokeWidth={2.2} />}
          <span>{canNativePrompt ? t('installNowBtn') : t('installHowBtn')}</span>
        </button>
        <button
          type="button"
          id="pwa-install-dismiss"
          className="pwa-install-close"
          aria-label={t('close')}
          onClick={onDismiss}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

export function InstallGuideModal({
  logoSrc,
  canNativePrompt,
  isIos,
  isIosSafari,
  isInAppBrowser,
  t,
  onNativeInstall,
  onClose,
}) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const steps = isIos
    ? [
        {
          icon: Share,
          title: isIosSafari ? t('installIosStep1Safari') : t('installIosStep1Other'),
          hint: isIosSafari ? t('installIosStep1SafariHint') : t('installIosStep1OtherHint'),
        },
        {
          icon: SquarePlus,
          title: t('installIosStep2'),
          hint: t('installIosStep2Hint'),
        },
        {
          icon: CheckCircle2,
          title: t('installStep3'),
          hint: t('installStep3Hint'),
        },
      ]
    : [
        {
          icon: MoreVertical,
          title: t('installAndroidStep1'),
          hint: t('installAndroidStep1Hint'),
        },
        {
          icon: Download,
          title: t('installAndroidStep2'),
          hint: t('installAndroidStep2Hint'),
        },
        {
          icon: CheckCircle2,
          title: t('installStep3'),
          hint: t('installStep3Hint'),
        },
      ];

  return (
    <div
      className="modal-backdrop modal-center"
      role="dialog"
      aria-modal="true"
      aria-label={t('installGuideTitle')}
      onClick={onClose}
    >
      <div
        id="pwa-install-guide-modal"
        className="modal-sheet pwa-guide-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src={logoSrc} alt="" className="pwa-guide-logo" />
            <div>
              <h2 className="modal-title" style={{ margin: 0, fontSize: 16 }}>
                {t('installGuideTitle')}
              </h2>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 1 }}>
                MyJalan PWA
              </div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label={t('close')}
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body pwa-guide-body">
          <div className="pwa-guide-perks">
            <span className="pwa-guide-perk">
              <Zap size={13} />
              <span>{t('installPerkSmooth')}</span>
            </span>
            <span className="pwa-guide-perk">
              <Maximize2 size={13} />
              <span>{t('installPerkFullscreen')}</span>
            </span>
            <span className="pwa-guide-perk">
              <WifiOff size={13} />
              <span>{t('installPerkOffline')}</span>
            </span>
          </div>

          {isInAppBrowser && (
            <div className="pwa-guide-warn">
              <ExternalLink size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{t('installInAppWarn')}</span>
            </div>
          )}

          {canNativePrompt && (
            <button
              type="button"
              id="pwa-guide-native-btn"
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
              onClick={onNativeInstall}
            >
              <Download size={16} />
              <span>{t('installNowBtn')}</span>
            </button>
          )}

          <div className="pwa-guide-steps">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={idx} className="pwa-guide-step">
                  <div className="pwa-guide-step-num">{idx + 1}</div>
                  <div className="pwa-guide-step-icon">
                    <Icon size={17} />
                  </div>
                  <div className="pwa-guide-step-text">
                    <div className="pwa-guide-step-title">{step.title}</div>
                    {step.hint && <div className="pwa-guide-step-hint">{step.hint}</div>}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}
            onClick={onClose}
          >
            {t('installGotIt')}
          </button>
        </div>
      </div>
    </div>
  );
}

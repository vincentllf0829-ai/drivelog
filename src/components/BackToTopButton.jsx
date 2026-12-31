import { useState, useEffect, useRef } from 'react';
import { ArrowUp } from 'lucide-react';

export default function BackToTopButton({ id = 'back-to-top-btn', lang = 'zh' }) {
  const [visible, setVisible] = useState(false);
  const rafRef = useRef(null);

  useEffect(() => {
    const SHOW_AT = 600;
    const HIDE_AT = 480;

    const updateVisibility = () => {
      rafRef.current = null;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setVisible((prev) => {
        if (y >= SHOW_AT) return true;
        if (y <= HIDE_AT) return false;
        return prev;
      });
    };

    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(updateVisibility);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    updateVisibility();

    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const label = lang === 'en' ? 'Back to top' : lang === 'ms' ? 'Kembali ke atas' : '返回顶部';

  return (
    <button
      type="button"
      id={id}
      className={`timeline-top-btn ${visible ? 'is-visible' : ''}`}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={label}
      title={label}
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
    >
      <ArrowUp size={20} strokeWidth={2.6} />
    </button>
  );
}

import { useState, useEffect, useRef } from 'react';
import { ArrowUp } from 'lucide-react';

export default function BackToTopButton({ id = 'back-to-top-btn', lang = 'zh' }) {
  const [visible, setVisible] = useState(false);
  const stopTimerRef = useRef(null);

  useEffect(() => {
    const checkPosition = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setVisible(y > 320);
    };

    const onScroll = () => {
      setVisible(false);
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
      stopTimerRef.current = setTimeout(checkPosition, 220);
    };

    const onScrollEnd = () => {
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
      checkPosition();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    if ('onscrollend' in window) {
      window.addEventListener('scrollend', onScrollEnd, { passive: true });
    }
    checkPosition();

    return () => {
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
      window.removeEventListener('scroll', onScroll);
      if ('onscrollend' in window) {
        window.removeEventListener('scrollend', onScrollEnd);
      }
    };
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      id={id}
      className="timeline-top-btn"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={lang === 'en' ? 'Back to top' : lang === 'ms' ? 'Kembali ke atas' : '返回顶部'}
      title={lang === 'en' ? 'Back to top' : lang === 'ms' ? 'Kembali ke atas' : '返回顶部'}
    >
      <ArrowUp size={20} strokeWidth={2.6} />
    </button>
  );
}

import { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';

export default function BackToTopButton({ id = 'back-to-top-btn', lang = 'zh' }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const docH = document.documentElement.scrollHeight || 0;
      const winH = window.innerHeight || 0;
      const nearBottom = docH > winH + 120 && y + winH >= docH - 220;
      setVisible(y > 320 || nearBottom);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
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
      <ArrowUp size={15} strokeWidth={2.6} />
      <span>TOP</span>
    </button>
  );
}

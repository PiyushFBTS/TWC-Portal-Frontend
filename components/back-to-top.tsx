'use client';

import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';

/** Appears after the page is scrolled down, and returns to the top of the screen. */
export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className="fixed bottom-5 right-5 z-30 inline-flex size-11 items-center justify-center rounded-full bg-brand text-white shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-brand-dark"
    >
      <ArrowUp size={18} aria-hidden />
    </button>
  );
}

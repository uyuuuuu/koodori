'use client';
import { useEffect, useState } from 'react';
import { Icon } from './ui/icon';

export function BackToTop() {
  const [far, setFar] = useState(false);
  useEffect(() => {
    const look = () => setFar(scrollY > innerHeight * 1.5);
    look();
    addEventListener('scroll', look, { passive: true });
    return () => removeEventListener('scroll', look);
  }, []);
  return (
    <button type="button" hidden={!far} onClick={() => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })} className="fixed right-5 bottom-5 z-10 h-11 items-center gap-1.5 rounded-md bg-white px-4 font-medium shadow-layer not-[[hidden]]:inline-flex">
      <Icon name="up" size={17} />上に戻る
    </button>
  );
}

'use client';
import { useEffect, useState } from 'react';

const sections = { list: '展覧会', works: '作品', course: '回り方', venues: '会場', reviews: '感想' };

/** Marks the section that is being read. */
export function SiteNav() {
  const [now, setNow] = useState('list');
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) if (isIntersecting) setNow(target.id);
    }, { rootMargin: '-30% 0px -65% 0px' });
    for (const id of Object.keys(sections)) { const section = document.getElementById(id); if (section) observer.observe(section); }
    return () => observer.disconnect();
  }, []);
  return (
    <nav aria-label="このページの中" className="flex h-16 gap-5 max-lg:hidden">
      {Object.entries(sections).map(([id, name]) => (
        <a key={id} href={`#${id}`} aria-current={id === now ? 'location' : undefined} className="flex items-center border-y-2 border-transparent font-medium text-muted hover:text-ink aria-[current=location]:border-b-accent aria-[current=location]:text-ink">{name}</a>
      ))}
    </nav>
  );
}

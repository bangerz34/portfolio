'use client';

import { useEffect, useRef } from 'react';

export function PortfolioMotion({ reading = false, pageKey }: { reading?: boolean; pageKey: string }) {
  const progress = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const main = document.getElementById('portfolio-content');
    if (!main) return;
    if (!reading) return;

    const headings = Array.from(main.querySelectorAll<HTMLElement>('[data-reading-section]'));
    const links = Array.from(main.querySelectorAll<HTMLAnchorElement>('[data-section-link]'));
    let animationFrame = 0;
    let currentId: string | undefined;
    const update = () => {
      animationFrame = 0;
      const bounds = main.getBoundingClientRect();
      const available = main.offsetHeight - window.innerHeight;
      const fraction = available > 0 ? Math.max(0, Math.min(1, -bounds.top / available)) : 1;
      if (progress.current) progress.current.style.transform = `scaleX(${fraction})`;
      const active = headings.findLast((heading) => heading.getBoundingClientRect().top <= 112)?.id ?? headings[0]?.id;
      if (active === currentId) return;
      currentId = active;
      for (const link of links) {
        if (link.getAttribute('href') === `#${active}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    };
    const schedule = () => { if (!animationFrame) animationFrame = requestAnimationFrame(update); };
    const resize = reading && 'ResizeObserver' in window ? new ResizeObserver(schedule) : undefined;
    if (reading) {
      update();
      resize?.observe(main);
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule);
    }
    return () => {
      resize?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (animationFrame) cancelAnimationFrame(animationFrame);
    };
  }, [reading, pageKey]);
  return reading ? <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-16 z-50 h-[3px] bg-primary-fixed/50">
    <div ref={progress} className="h-full origin-left bg-primary-container" style={{ transform: 'scaleX(0)' }} />
  </div> : null;
}

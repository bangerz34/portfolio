'use client';

import { useEffect, useRef } from 'react';

export function PortfolioMotion({ reading = false, pageKey }: { reading?: boolean; pageKey: string }) {
  const progress = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const main = document.getElementById('portfolio-content');
    if (!main) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let observer: IntersectionObserver | undefined;
    const animations = new Set<Animation>();
    const observe = () => {
      observer?.disconnect();
      for (const animation of animations) animation.cancel();
      if (preference.matches || !('IntersectionObserver' in window)) return;
      observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          observer?.unobserve(target);
          if (target.contains(document.activeElement)) continue;
          const animation = target.animate([
            { opacity: 0.55, translate: '0 12px' },
            { opacity: 1, translate: '0 0' },
          ], { duration: 420, easing: 'cubic-bezier(.2,.7,.25,1)' });
          animations.add(animation);
          void animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
        }
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
      for (const section of main.querySelectorAll('section')) {
        if (section.querySelector('h1') || section.getBoundingClientRect().top < window.innerHeight - 24) continue;
        observer.observe(section);
      }
    };
    observe();
    preference.addEventListener('change', observe);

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
      observer?.disconnect();
      for (const animation of animations) animation.cancel();
      preference.removeEventListener('change', observe);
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

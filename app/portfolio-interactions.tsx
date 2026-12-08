'use client';
import { useEffect } from 'react';

export function PortfolioInteractions() {
  useEffect(() => {
    const fine = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
    let active: HTMLElement | null = null;
    let frame = 0;
    function reset() {
      cancelAnimationFrame(frame);
      active?.style.removeProperty('translate');
      active = null;
    }
    function move(event: PointerEvent) {
      const element = event.target instanceof Element && fine.matches
        ? event.target.closest<HTMLElement>('.portfolio-public :is(a.rounded-full,.btn,[data-admin-portrait])') : null;
      if (element !== active) reset();
      if (!element) return;
      active = element;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const bounds = element.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - .5;
        const y = (event.clientY - bounds.top) / bounds.height - .5;
        element.style.translate = `${x * 5}px ${y * 5}px`;
      });
    }
    document.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', reset);
    fine.addEventListener('change', reset);
    return () => {
      reset();
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', reset);
      fine.removeEventListener('change', reset);
    };
  }, []);
  return null;
}

'use client';

import { useEffect, useRef, useState } from 'react';

type Photo = { url: string; title: string };

export function CaseGallery() {
  const dialog = useRef<HTMLDialogElement>(null);
  const toggle = useRef<HTMLElement | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const root = document.getElementById('portfolio-content');
    if (!root) return;
    const open = (event: MouseEvent) => {
      const button = (event.target as HTMLElement).closest<HTMLElement>('[data-case-photo]');
      if (!button) return;
      const buttons = [...root.querySelectorAll<HTMLElement>('[data-case-photo]')];
      const index = buttons.indexOf(button);
      if (index < 0) return;
      setPhotos(buttons.map((node) => ({
        url: node.dataset.casePhoto ?? '',
        title: node.dataset.casePhotoTitle ?? '',
      })));
      setActive(index);
      toggle.current = button;
      dialog.current?.showModal();
      requestAnimationFrame(() => dialog.current?.querySelector<HTMLButtonElement>('.case-lightbox-close')?.focus());
    };
    root.addEventListener('click', open);
    return () => root.removeEventListener('click', open);
  }, []);
  const photo = photos[active];
  const navigate = (step: number) => setActive((index) => (index + step + photos.length) % photos.length);

  return <dialog ref={dialog} aria-label="Case study image gallery" className="case-lightbox" onClose={() => toggle.current?.focus()}
    onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
    onKeyDown={(event) => {
      if (photos.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      navigate(event.key === 'ArrowRight' ? 1 : -1);
    }}>
    {photo && <div className="case-lightbox-inner">
      <button type="button" className="case-lightbox-close" onClick={() => dialog.current?.close()} aria-label="Close image">
        <span className="material-symbols-outlined" aria-hidden="true">close</span>
      </button>
      <figure className="min-w-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={photo.url} className="case-lightbox-image" src={photo.url} alt={photo.title} />
        <figcaption className="sr-only">{photo.title}</figcaption>
      </figure>
      {photos.length > 1 && <div className="case-lightbox-navigation">
        <button type="button" onClick={() => navigate(-1)} aria-label="Previous image">←</button>
        <span aria-live="polite">{active + 1} / {photos.length}</span>
        <button type="button" onClick={() => navigate(1)} aria-label="Next image">→</button>
      </div>}
    </div>}
  </dialog>;
}

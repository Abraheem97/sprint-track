import React from 'react';
import { Dialog } from '@headlessui/react';

export default function ImageLightbox({ open, onClose, items = [], index = 0, onIndexChange }) {
  const hasPrev = index > 0;
  const hasNext = index < items.length - 1;

  const goPrev = () => { if (hasPrev) onIndexChange(index - 1); };
  const goNext = () => { if (hasNext) onIndexChange(index + 1); };

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index, items.length]);

  if (!open || items.length === 0) return null;
  const { src, alt } = items[index] || {};

  return (
    <Dialog open={open} onClose={onClose} className="relative z-[60]">
      <div className="fixed inset-0 bg-black/80" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel className="relative w-full max-w-5xl">
          <img src={src} alt={alt || ''} className="max-h-[80vh] w-auto mx-auto rounded-lg shadow-2xl" />
          {/* Controls */}
          <button
            onClick={onClose}
            className="absolute top-2 right-2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
            aria-label="Close"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M6.28 5.22a.75.75 0 011.06 0L10 7.94l2.66-2.72a.75.75 0 011.08 1.04L11.06 9l2.68 2.72a.75.75 0 11-1.08 1.04L10 10.06l-2.66 2.7a.75.75 0 11-1.06-1.06L8.94 9 6.28 6.28a.75.75 0 010-1.06z"/></svg>
          </button>
          {hasPrev && (
            <button
              onClick={goPrev}
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
              aria-label="Previous"
            >
              <svg className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path d="M12.79 16.29a1 1 0 01-1.41 0l-5-5a1 1 0 010-1.41l5-5a1 1 0 111.41 1.41L8.91 10l3.88 3.88a1 1 0 010 1.41z"/></svg>
            </button>
          )}
          {hasNext && (
            <button
              onClick={goNext}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
              aria-label="Next"
            >
              <svg className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path d="M7.21 3.71a1 1 0 011.41 0l5 5a1 1 0 010 1.41l-5 5a1 1 0 11-1.41-1.41L11.09 10 7.21 6.12a1 1 0 010-1.41z"/></svg>
            </button>
          )}
          {/* Counter */}
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
            {index + 1} / {items.length}
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
}

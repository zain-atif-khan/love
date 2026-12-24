import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export function MemoryPhotoViewer({ photo, onClose, returnFocusEl }) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!photo) return undefined;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      returnFocusEl?.focus?.();
    };
  }, [photo, onClose, returnFocusEl]);

  if (!photo) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={photo.alt || 'Enlarged memory photograph'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] max-w-[92vw] flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close photograph"
          className="absolute -top-11 right-0 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/80 text-white transition-colors hover:border-[#f498b0] hover:text-[#f498b0]"
        >
          <X className="h-4 w-4" />
        </button>

        <img
          src={photo.src}
          alt={photo.alt || 'Memory photograph'}
          className="max-h-[78vh] max-w-full rounded-[4px] border border-white/15 object-contain shadow-2xl"
        />

        {photo.caption && (
          <p
            className="mt-3 text-center text-lg italic"
            style={{ color: '#f498b0', fontFamily: "'Caveat', cursive" }}
          >
            {photo.caption}
          </p>
        )}
      </div>
    </div>
  );
}

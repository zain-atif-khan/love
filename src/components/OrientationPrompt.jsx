import React, { useEffect, useState } from 'react';

export function OrientationPrompt({ target = 'landscape', onContinueAnyway }) {
  const [canBypass, setCanBypass] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setCanBypass(true), 3000);
    return () => clearTimeout(timer);
  }, [target]);

  const message =
    target === 'portrait' ? 'Turn your phone upright.' : 'Turn your phone sideways.';

  return (
    <div
      className="fixed inset-0 z-[180] flex flex-col items-center justify-center bg-black px-6 text-center select-none"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <p
        className="m-0 text-2xl italic sm:text-3xl"
        style={{
          color: '#f498b0',
          fontFamily: "'Cormorant Garamond', Georgia, serif",
          letterSpacing: '0.03em',
        }}
      >
        {message}
      </p>

      {canBypass && onContinueAnyway && (
        <button
          type="button"
          onClick={onContinueAnyway}
          className="mt-6 cursor-pointer border-0 bg-transparent text-xs tracking-[0.18em] uppercase text-white/45 transition-colors hover:text-[#f498b0]"
          style={{ fontFamily: "'Manrope', sans-serif" }}
        >
          Continue anyway
        </button>
      )}
    </div>
  );
}

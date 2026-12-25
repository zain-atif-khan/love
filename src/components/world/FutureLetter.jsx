import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { gsap } from 'gsap';
import { FUTURE_LETTER_CONFIG, TWO_LIVES_CONFIG } from '../../config/memoriesConfig';

const WAITING_MESSAGES = [
  'Not yet, my love. Some things are worth the wait.',
  'A little piece of today, waiting for our tomorrow.',
  "Until then, let's make a thousand more memories.",
  'Patience, beautiful. Our story is still being written.',
  "The words are ready. The moment isn't.",
  "A little surprise for the people we'll become.",
  'Every passing second brings us closer.',
  'This letter is saving a little love for later.',
  "Imagine where we'll be when we finally read this.",
  'Our future has something beautiful waiting.',
  "For now, let's enjoy being us.",
  'One day closer to another beautiful memory.',
  'A little promise tucked away in time.',
  'Some moments deserve the perfect timing.',
  "The best part is that we'll read it together.",
];

function pad2(n) {
  return String(Math.max(0, n)).padStart(2, '0');
}

function splitDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
  };
}

function formatReadableDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function FutureLetter({
  config = FUTURE_LETTER_CONFIG,
  onBack,
}) {
  const firstInitial = (TWO_LIVES_CONFIG.firstInitial || TWO_LIVES_CONFIG.firstName?.[0] || 'A').toUpperCase();
  const secondInitial = (TWO_LIVES_CONFIG.secondInitial || TWO_LIVES_CONFIG.secondName?.[0] || 'M').toUpperCase();
  const initials = config.initials || `${firstInitial} & ${secondInitial}`;

  const [now, setNow] = useState(() => new Date());
  const [waitingMsg, setWaitingMsg] = useState('');
  const [isOpening, setIsOpening] = useState(false);
  const [isLetterOpen, setIsLetterOpen] = useState(false);
  const [showComposer, setShowComposer] = useState(false);
  const [customOpenTime, setCustomOpenTime] = useState(null);
  const [customSalutation, setCustomSalutation] = useState('');
  const [customBody, setCustomBody] = useState('');
  const [customSignature, setCustomSignature] = useState('');

  const usedIndicesRef = useRef([]);
  const envelopeRef = useRef(null);
  const sealRef = useRef(null);
  const flapRef = useRef(null);
  const tlRef = useRef(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 1000);
    const onVis = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
      tlRef.current?.kill();
    };
  }, []);

  const openTime = customOpenTime ?? new Date(config.openDate).getTime();
  const remainingMs = Number.isNaN(openTime) ? 0 : Math.max(0, openTime - now.getTime());
  const isUnlocked = remainingMs === 0;
  const countdown = splitDuration(remainingMs);

  const activeSalutation = customSalutation;
  const activeParagraphs = customBody
    ? customBody.split(/\n+/).filter(Boolean)
    : [];
  const activeSignature = customSignature;

  const waitingPool = useMemo(
    () => (Array.isArray(config.waitingMessages) && config.waitingMessages.length > 0
      ? config.waitingMessages
      : WAITING_MESSAGES),
    [config.waitingMessages]
  );

  const pickNextWaitingMessage = useCallback(() => {
    if (usedIndicesRef.current.length >= waitingPool.length) {
      usedIndicesRef.current = [];
    }
    const available = waitingPool
      .map((_, i) => i)
      .filter((i) => !usedIndicesRef.current.includes(i));
    const chosenIdx = available[Math.floor(Math.random() * available.length)] ?? 0;
    usedIndicesRef.current.push(chosenIdx);
    setWaitingMsg(waitingPool[chosenIdx]);
  }, [waitingPool]);

  const handleEnvelopeClick = () => {
    if (isOpening || isLetterOpen) return;

    if (!isUnlocked) {
      pickNextWaitingMessage();
      if (envelopeRef.current) {
        tlRef.current?.kill();
        const tl = gsap.timeline();
        tlRef.current = tl;
        tl.to(envelopeRef.current, {
          scale: 1.03,
          rotation: 2.4,
          duration: 0.22,
          ease: 'power2.out',
        }).to(envelopeRef.current, {
          scale: 1,
          rotation: 0,
          duration: 0.35,
          ease: 'power2.inOut',
        });
      }
      if (sealRef.current) {
        gsap.fromTo(
          sealRef.current,
          { boxShadow: '0 0 18px rgba(244, 152, 176, 0.45), 0 4px 10px rgba(0,0,0,0.6)' },
          { boxShadow: '0 4px 10px rgba(0,0,0,0.6)', duration: 0.7, ease: 'power2.out' }
        );
      }
      return;
    }

    // Unlocked: physical envelope opening sequence
    setIsOpening(true);
    const env = envelopeRef.current;
    const seal = sealRef.current;
    const flap = flapRef.current;

    if (!env || !seal || !flap) {
      setIsOpening(false);
      setIsLetterOpen(true);
      return;
    }

    tlRef.current?.kill();
    const tl = gsap.timeline({
      onComplete: () => {
        setIsOpening(false);
        setIsLetterOpen(true);
      },
    });
    tlRef.current = tl;

    tl.to(env, { scale: 1.04, duration: 0.35, ease: 'power2.out' })
      .to(seal, { y: -14, opacity: 0, scale: 0.85, duration: 0.4, ease: 'power2.in' })
      .to(flap, { rotationX: 175, duration: 0.65, ease: 'power2.inOut' }, '-=0.15')
      .to(env, { opacity: 0, y: 18, duration: 0.4, ease: 'power2.in' });
  };

  const handleCloseLetter = () => {
    setIsLetterOpen(false);
    if (envelopeRef.current) {
      gsap.set(envelopeRef.current, { opacity: 1, y: 0, scale: 1, rotation: 0 });
    }
    if (sealRef.current) {
      gsap.set(sealRef.current, { opacity: 1, y: 0, scale: 1 });
    }
    if (flapRef.current) {
      gsap.set(flapRef.current, { rotationX: 0 });
    }
  };

  return (
    <div className="min-h-screen w-full bg-black px-5 py-10 text-white sm:px-8 sm:py-14">
      <div className="mx-auto flex max-w-2xl flex-col items-center">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-8 inline-flex items-center gap-2 self-start rounded-full border border-white/15 bg-white/[0.03] px-4 py-1.5 text-xs tracking-wider text-white/75 transition-colors hover:border-[#f498b0]/50 hover:text-[#f498b0]"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Our World
          </button>
        )}

        {/* 1 & 2: Heading & Supporting Sentence */}
        <header className="mb-10 text-center">
          <h1
            className="m-0 mb-3 text-3xl italic sm:text-4xl md:text-5xl"
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontWeight: 500,
              color: '#f498b0',
            }}
          >
            {config.heading || 'A letter to our future selves.'}
          </h1>
          <p
            className="m-0 text-sm text-white/65 sm:text-base"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          >
            Some words are worth waiting for.
          </p>
        </header>

        {!isLetterOpen ? (
          <>
            {/* 3 & 4: Realistic Vintage Parchment Envelope + Deep Burgundy Wax Seal */}
            <button
              ref={envelopeRef}
              type="button"
              onClick={handleEnvelopeClick}
              disabled={isOpening}
              aria-label={isUnlocked ? 'Open our future letter' : 'Sealed letter to our future selves'}
              className="group relative my-2 h-[200px] w-[300px] cursor-pointer border-0 bg-transparent p-0 focus:outline-none sm:h-[230px] sm:w-[350px]"
              style={{ perspective: '1000px' }}
            >
              {/* Envelope Base */}
              <div
                className="relative h-full w-full overflow-hidden rounded-[4px] shadow-2xl"
                style={{
                  backgroundImage: "url('/aged_parchment.jpg')",
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  boxShadow: '0 24px 48px rgba(0,0,0,0.85)',
                }}
              >
                {/* Diagonal bottom-left & bottom-right paper folds */}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(33deg, rgba(56,35,24,0.16) 49.5%, transparent 50%), linear-gradient(-33deg, rgba(56,35,24,0.14) 49.5%, transparent 50%)',
                  }}
                />
              </div>

              {/* Triangular Closing Flap */}
              <div
                ref={flapRef}
                className="pointer-events-none absolute top-0 right-0 left-0 z-10 h-[56%] origin-top"
                style={{
                  clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                  backgroundImage: "url('/aged_parchment.jpg')",
                  backgroundSize: 'cover',
                  backgroundPosition: 'top center',
                  filter: 'drop-shadow(0 6px 8px rgba(36,20,14,0.45))',
                  transformStyle: 'preserve-3d',
                }}
              />

              {/* Deep Burgundy Wax Seal */}
              <div
                ref={sealRef}
                className="pointer-events-none absolute top-[54%] left-1/2 z-20 flex h-[54px] w-[54px] -translate-x-1/2 -translate-y-1/2 items-center justify-center sm:h-[60px] sm:w-[60px]"
                style={{
                  borderRadius: '48% 52% 46% 54% / 52% 48% 54% 46%',
                  background:
                    'radial-gradient(circle at 35% 30%, #9b2c47 0%, #6b172b 52%, #420c19 100%)',
                  boxShadow: isUnlocked
                    ? '0 0 20px rgba(244, 152, 176, 0.35), 0 6px 14px rgba(0,0,0,0.65), inset 0 2px 3px rgba(255,210,220,0.25)'
                    : '0 6px 14px rgba(0,0,0,0.65), inset 0 2px 3px rgba(255,210,220,0.2)',
                  border: '2px solid rgba(52, 9, 20, 0.7)',
                }}
              >
                <span
                  className="text-xs tracking-[0.14em] uppercase"
                  style={{
                    color: '#e6c2b8',
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    textShadow: '0 1px 2px rgba(0,0,0,0.7)',
                  }}
                >
                  {initials}
                </span>
              </div>
            </button>

            {/* Fixed-height Waiting Message Slot (prevents layout shift) */}
            <div className="mt-5 flex min-h-[28px] items-center justify-center text-center">
              {waitingMsg && !isUnlocked && (
                <p
                  className="m-0 text-base italic text-[#f498b0]/90"
                  style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                >
                  {waitingMsg}
                </p>
              )}
            </div>

            {/* 4, 5, 6, 7: Unlock Date, Live Countdown (or Unlocked Message), Supporting & Sealed Date */}
            <div className="mt-6 flex flex-col items-center text-center">
              <p
                className="m-0 mb-5 text-xs tracking-[0.2em] uppercase text-white/50"
                style={{ fontFamily: "'Manrope', sans-serif" }}
              >
                Unlocks {formatReadableDate(config.openDate)}
              </p>

              {isUnlocked ? (
                <div className="flex flex-col items-center">
                  <p
                    className="m-0 mb-4 text-xl italic text-[#f498b0] sm:text-2xl"
                    style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                  >
                    The day we've been waiting for is finally here.
                  </p>
                  <button
                    type="button"
                    onClick={handleEnvelopeClick}
                    className="cursor-pointer border-0 bg-transparent px-4 py-1.5 text-xs tracking-[0.2em] uppercase text-[#f498b0] underline underline-offset-4 transition-opacity hover:opacity-80"
                    style={{ fontFamily: "'Manrope', sans-serif" }}
                  >
                    Open our letter.
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-6 sm:gap-10">
                  {[
                    { value: countdown.days, label: 'Days' },
                    { value: pad2(countdown.hours), label: 'Hours' },
                    { value: pad2(countdown.minutes), label: 'Minutes' },
                    { value: pad2(countdown.seconds), label: 'Seconds' },
                  ].map((item) => (
                    <div key={item.label} className="flex flex-col items-center">
                      <span
                        className="text-3xl tabular-nums sm:text-5xl"
                        style={{
                          color: '#f498b0',
                          fontFamily: "'Cormorant Garamond', Georgia, serif",
                          fontWeight: 500,
                        }}
                      >
                        {item.value}
                      </span>
                      <span
                        className="mt-1 text-[10px] tracking-[0.22em] uppercase text-white/45"
                        style={{ fontFamily: "'Manrope', sans-serif" }}
                      >
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {config.sealedDate && (
                <p
                  className="mt-8 text-xs tracking-[0.16em] text-white/40"
                  style={{ fontFamily: "'Manrope', sans-serif" }}
                >
                  Sealed on {formatReadableDate(config.sealedDate)}
                </p>
              )}

              <button
                type="button"
                onClick={() => setShowComposer((s) => !s)}
                className="mt-6 cursor-pointer border-0 bg-transparent px-3 py-1 text-[11px] tracking-[0.16em] uppercase text-white/45 transition-colors hover:text-[#f498b0]"
                style={{ fontFamily: "'Manrope', sans-serif" }}
              >
                {showComposer ? 'Hide letter & timer setup' : 'Write letter & set test timer'}
              </button>

              {showComposer && (
                <div className="mt-5 w-full max-w-md rounded-xl border border-white/10 bg-white/[0.03] p-5 text-left">
                  <div className="mb-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setCustomOpenTime(Date.now() + 10000)}
                      className="cursor-pointer rounded-full border border-[#f498b0]/35 bg-[#f498b0]/10 px-3 py-1 text-[11px] text-[#f498b0]"
                    >
                      Test 10s
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomOpenTime(Date.now() + 60000)}
                      className="cursor-pointer rounded-full border border-[#f498b0]/35 bg-[#f498b0]/10 px-3 py-1 text-[11px] text-[#f498b0]"
                    >
                      Test 1m
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomOpenTime(Date.now())}
                      className="cursor-pointer rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] text-white/80"
                    >
                      Unlock now
                    </button>
                  </div>
                  <input
                    type="text"
                    value={customSalutation}
                    onChange={(e) => setCustomSalutation(e.target.value)}
                    placeholder="Salutation (e.g. To our future selves,)"
                    className="mb-2.5 w-full rounded border border-white/15 bg-black/60 px-3 py-2 text-xs text-white placeholder:text-white/35 focus:border-[#f498b0] focus:outline-none"
                  />
                  <textarea
                    rows={4}
                    value={customBody}
                    onChange={(e) => setCustomBody(e.target.value)}
                    placeholder="Write your letter here..."
                    className="mb-2.5 w-full rounded border border-white/15 bg-black/60 px-3 py-2 text-xs text-white placeholder:text-white/35 focus:border-[#f498b0] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={customSignature}
                    onChange={(e) => setCustomSignature(e.target.value)}
                    placeholder="Signature (e.g. Always yours)"
                    className="w-full rounded border border-white/15 bg-black/60 px-3 py-2 text-xs text-white placeholder:text-white/35 focus:border-[#f498b0] focus:outline-none"
                  />
                </div>
              )}
            </div>
          </>
        ) : (
          /* 11: Unfolded Handwritten Future Letter */
          <div className="w-full max-w-[560px]">
            <div
              className="px-7 py-10 sm:px-14 sm:py-12"
              style={{
                backgroundImage: "url('/aged_parchment.jpg')",
                backgroundSize: '100% 100%',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
              }}
            >
              {config.sealedDate && (
                <p
                  className="m-0 mb-5 text-xs tracking-[0.18em] uppercase"
                  style={{ color: '#654735', fontFamily: "'Manrope', sans-serif" }}
                >
                  Written on {formatReadableDate(config.sealedDate)}
                </p>
              )}

              {activeSalutation && (
                <p
                  className="m-0 mb-5 text-2xl"
                  style={{ color: '#382318', fontFamily: "'Caveat', cursive" }}
                >
                  {activeSalutation}
                </p>
              )}

              {activeParagraphs.length > 0 ? (
                <div className="space-y-4">
                  {activeParagraphs.map((p, idx) => (
                    <p
                      key={idx}
                      className="m-0 text-xl leading-relaxed"
                      style={{ color: '#382318', fontFamily: "'Caveat', cursive" }}
                    >
                      {p}
                    </p>
                  ))}
                </div>
              ) : (
                <p
                  className="m-0 text-xl italic leading-relaxed"
                  style={{ color: '#654735', fontFamily: "'Caveat', cursive" }}
                >
                  (No letter written yet — fold back to compose one.)
                </p>
              )}

              {activeSignature && (
                <p
                  className="m-0 mt-8 text-2xl"
                  style={{ color: '#654735', fontFamily: "'Caveat', cursive" }}
                >
                  {activeSignature}
                </p>
              )}
            </div>

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={handleCloseLetter}
                className="cursor-pointer border-0 bg-transparent px-4 py-1.5 text-xs tracking-[0.18em] uppercase text-[#f498b0]/85 transition-opacity hover:opacity-75"
                style={{ fontFamily: "'Manrope', sans-serif" }}
              >
                Fold & return to envelope
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default FutureLetter;

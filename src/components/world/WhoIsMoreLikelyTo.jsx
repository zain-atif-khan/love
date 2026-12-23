import React, { useState, useMemo } from 'react';
import { WHO_IS_MORE_LIKELY_CONFIG, TWO_LIVES_CONFIG } from '../../config/memoriesConfig';

export function WhoIsMoreLikelyTo({
  theme,
  config = WHO_IS_MORE_LIKELY_CONFIG,
  onBack,
}) {
  const firstName = TWO_LIVES_CONFIG.firstName || 'Partner 1';
  const secondName = TWO_LIVES_CONFIG.secondName || 'Partner 2';
  const firstInit = (TWO_LIVES_CONFIG.firstInitial || firstName[0]).toUpperCase();
  const secondInit = (TWO_LIVES_CONFIG.secondInitial || secondName[0]).toUpperCase();
  const rounds = config.rounds || [];
  const total = rounds.length;

  const [mode, setMode] = useState('solo'); // 'solo' | 'together'
  const [step, setStep] = useState('intro'); // 'intro' | 'p1' | 'handover' | 'p2' | 'done'
  const [idx, setIdx] = useState(0);
  const [p1Answers, setP1Answers] = useState({});
  const [p2Answers, setP2Answers] = useState({});

  const current = rounds[idx];
  const activeAnswers = step === 'p2' ? p2Answers : p1Answers;
  const selected = current ? activeAnswers[current.id] : null;

  const counts = useMemo(() => {
    const c = { first: 0, second: 0, both: 0 };
    Object.values(p1Answers).forEach((v) => {
      if (c[v] !== undefined) c[v] += 1;
    });
    return c;
  }, [p1Answers]);

  const matches = useMemo(() => {
    if (mode !== 'together') return 0;
    return rounds.reduce((s, r) => s + (p1Answers[r.id] && p1Answers[r.id] === p2Answers[r.id] ? 1 : 0), 0);
  }, [mode, rounds, p1Answers, p2Answers]);

  const startGame = (chosenMode) => {
    setMode(chosenMode);
    setP1Answers({});
    setP2Answers({});
    setIdx(0);
    setStep('p1');
  };

  const handleChoose = (choice) => {
    if (!current || selected) return;
    if (step === 'p2') {
      setP2Answers((prev) => ({ ...prev, [current.id]: choice }));
    } else {
      setP1Answers((prev) => ({ ...prev, [current.id]: choice }));
    }
  };

  const handleNext = () => {
    if (idx + 1 < total) {
      setIdx((i) => i + 1);
    } else if (mode === 'together' && step === 'p1') {
      setIdx(0);
      setStep('handover');
    } else {
      setStep('done');
    }
  };

  const labelFor = (val) => (val === 'first' ? firstName : val === 'second' ? secondName : 'Both of us');

  const renderPlayerCard = (choiceKey, name, initial, photo, nickname) => {
    const isHighlighted = selected === choiceKey || selected === 'both';
    return (
      <button
        type="button"
        onClick={() => handleChoose(choiceKey)}
        disabled={Boolean(selected)}
        aria-label={`Select ${name}`}
        className="flex flex-col items-center p-4 sm:p-5 border bg-transparent cursor-pointer disabled:cursor-default transition-all"
        style={{
          borderColor: isHighlighted ? theme.burgundy : 'rgba(194, 155, 117, 0.45)',
          backgroundColor: isHighlighted ? 'rgba(235, 209, 213, 0.35)' : '#FFFBF4',
          boxShadow: isHighlighted ? '0 12px 28px rgba(121, 38, 60, 0.14)' : '0 8px 20px rgba(56, 36, 38, 0.06)',
        }}
      >
        <div
          className="w-20 h-20 sm:w-24 sm:h-24 mb-3 flex items-center justify-center overflow-hidden border"
          style={{
            backgroundColor: 'rgba(235, 209, 213, 0.28)',
            borderColor: 'rgba(194, 155, 117, 0.35)',
          }}
        >
          {photo ? (
            <img src={photo} alt={name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-3xl sm:text-4xl" style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}>
              {initial}
            </span>
          )}
        </div>
        <span className="text-lg sm:text-xl" style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.brown }}>
          {name}
        </span>
        {nickname && <span className="text-xs opacity-55 mt-0.5">{nickname}</span>}
      </button>
    );
  };

  return (
    <section className="max-w-3xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <button
        type="button"
        onClick={onBack}
        className="bg-transparent border-0 p-0 mb-8 text-sm cursor-pointer opacity-60 hover:opacity-100 transition-opacity"
        style={{ color: theme.brown }}
      >
        ← Back to Our Little World
      </button>

      <header className="text-center max-w-2xl mx-auto mb-12">
        <h1
          className="text-4xl sm:text-5xl font-normal m-0 mb-3"
          style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
        >
          {config.heading}
        </h1>
        <p className="text-base sm:text-lg m-0 opacity-75">{config.subtitle}</p>
      </header>

      {step === 'intro' && (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-6">
          <button
            type="button"
            onClick={() => startGame('solo')}
            className="bg-transparent border border-[#79263C]/60 hover:border-[#79263C] px-8 py-3 text-base cursor-pointer"
            style={{ color: theme.burgundy }}
          >
            Play Solo
          </button>
          <button
            type="button"
            onClick={() => startGame('together')}
            className="bg-transparent border border-[#C29B75]/65 hover:border-[#79263C] px-8 py-3 text-base cursor-pointer"
            style={{ color: theme.brown }}
          >
            Play Together (Same Device)
          </button>
        </div>
      )}

      {step === 'handover' && (
        <div className="p-10 border text-center" style={{ backgroundColor: '#FFFBF4', borderColor: 'rgba(194, 155, 117, 0.45)' }}>
          <p className="text-2xl sm:text-3xl m-0 mb-4" style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}>
            Answers hidden safely.
          </p>
          <p className="text-base opacity-80 m-0 mb-8">
            Pass the device to {secondName} to answer the same questions.
          </p>
          <button
            type="button"
            onClick={() => setStep('p2')}
            className="bg-transparent border border-[#79263C]/60 hover:border-[#79263C] px-7 py-2.5 text-sm cursor-pointer"
            style={{ color: theme.burgundy }}
          >
            Ready — Start {secondName}’s Turn
          </button>
        </div>
      )}

      {(step === 'p1' || step === 'p2') && current && (
        <div className="p-7 sm:p-10 border" style={{ backgroundColor: '#FFFBF4', borderColor: 'rgba(194, 155, 117, 0.45)' }}>
          <p className="text-xs uppercase tracking-[0.2em] m-0 mb-3 opacity-55 text-center tabular-nums" style={{ color: theme.gold }}>
            {mode === 'together' ? `${step === 'p1' ? firstName : secondName} · ` : ''}Round {idx + 1} of {total}
          </p>

          <h2
            className="text-2xl sm:text-3xl font-normal text-center m-0 mb-8"
            style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.brown }}
          >
            {current.question}
          </h2>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 mb-5">
            {renderPlayerCard('first', firstName, firstInit, config.firstPhoto, config.firstNickname)}
            {renderPlayerCard('second', secondName, secondInit, config.secondPhoto, config.secondNickname)}
          </div>

          <div className="text-center mb-2">
            <button
              type="button"
              onClick={() => handleChoose('both')}
              disabled={Boolean(selected)}
              className="bg-transparent border-0 border-b pb-0.5 text-sm cursor-pointer disabled:cursor-default"
              style={{
                borderColor: selected === 'both' ? theme.burgundy : 'rgba(194, 155, 117, 0.5)',
                color: selected === 'both' ? theme.burgundy : theme.brown,
                opacity: selected && selected !== 'both' ? 0.45 : 1,
              }}
            >
              Both of us
            </button>
          </div>

          {selected && (
            <div className="mt-7 pt-6 border-t text-center" style={{ borderColor: 'rgba(194, 155, 117, 0.28)' }}>
              <p className="text-2xl m-0 mb-5" style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}>
                {current.reactions?.[selected] || ''}
              </p>
              <button
                type="button"
                onClick={handleNext}
                className="bg-transparent border border-[#79263C]/60 hover:border-[#79263C] px-6 py-2 text-sm cursor-pointer"
                style={{ color: theme.burgundy }}
              >
                {idx + 1 >= total ? (mode === 'together' && step === 'p1' ? 'Pass Device' : 'See Summary') : 'Next Round'}
              </button>
            </div>
          )}
        </div>
      )}

      {step === 'done' && (
        <div className="p-8 sm:p-11 border text-center" style={{ backgroundColor: '#FFFBF4', borderColor: 'rgba(194, 155, 117, 0.45)' }}>
          {mode === 'together' ? (
            <>
              <p className="text-xs uppercase tracking-[0.2em] m-0 mb-2 opacity-55" style={{ color: theme.gold }}>
                Matching answers
              </p>
              <p className="text-5xl font-normal m-0 mb-4 tabular-nums" style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}>
                {matches} / {total}
              </p>
              <p className="text-2xl m-0 mb-8 whitespace-pre-line" style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}>
                {config.compareClosingMessage}
              </p>
              <div className="text-left border-t pt-6 space-y-4 mb-8" style={{ borderColor: 'rgba(194, 155, 117, 0.28)' }}>
                {rounds.map((r) => (
                  <div key={r.id} className="text-sm">
                    <p className="m-0 opacity-60">{r.question}</p>
                    <p className="m-0 mt-0.5">
                      {firstName}: <strong>{labelFor(p1Answers[r.id])}</strong> · {secondName}: <strong>{labelFor(p2Answers[r.id])}</strong>
                    </p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-4 mb-8 border-b pb-6" style={{ borderColor: 'rgba(194, 155, 117, 0.28)' }}>
                <div>
                  <p className="text-3xl font-normal m-0 tabular-nums" style={{ fontFamily: "'Instrument Serif', serif", color: theme.burgundy }}>
                    {counts.first}
                  </p>
                  <p className="text-xs opacity-60 m-0 mt-1">{firstName}</p>
                </div>
                <div>
                  <p className="text-3xl font-normal m-0 tabular-nums" style={{ fontFamily: "'Instrument Serif', serif", color: theme.burgundy }}>
                    {counts.second}
                  </p>
                  <p className="text-xs opacity-60 m-0 mt-1">{secondName}</p>
                </div>
                <div>
                  <p className="text-3xl font-normal m-0 tabular-nums" style={{ fontFamily: "'Instrument Serif', serif", color: theme.burgundy }}>
                    {counts.both}
                  </p>
                  <p className="text-xs opacity-60 m-0 mt-1">Both</p>
                </div>
              </div>
              <p className="text-2xl sm:text-3xl m-0 mb-8 whitespace-pre-line" style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}>
                {config.closingMessage}
              </p>
            </>
          )}

          <button
            type="button"
            onClick={() => setStep('intro')}
            className="bg-transparent border border-[#79263C]/60 hover:border-[#79263C] px-7 py-2.5 text-sm cursor-pointer"
            style={{ color: theme.burgundy }}
          >
            Play Again
          </button>
        </div>
      )}
    </section>
  );
}

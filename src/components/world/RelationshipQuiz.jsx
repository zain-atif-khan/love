import React, { useState, useMemo } from 'react';
import { QUIZ_CONFIG } from '../../config/memoriesConfig';

export function RelationshipQuiz({
  theme,
  config = QUIZ_CONFIG,
  onBack,
}) {
  const questions = config.questions || [];
  const total = questions.length;

  const [started, setStarted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({}); // { [questionId]: optionId }
  const [finished, setFinished] = useState(false);
  const [showReview, setShowReview] = useState(false);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const current = questions[idx];
  const selectedId = current ? answers[current.id] : null;
  const isAnswered = Boolean(selectedId);

  const score = useMemo(() => {
    return questions.reduce((sum, q) => sum + (answers[q.id] === q.correctId ? 1 : 0), 0);
  }, [questions, answers]);

  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const resultMsg =
    pct >= (config.results?.high?.minPct ?? 80)
      ? config.results?.high?.message
      : pct >= (config.results?.medium?.minPct ?? 50)
      ? config.results?.medium?.message
      : config.results?.low?.message;

  const handleSelect = (optionId) => {
    if (!current || answers[current.id]) return;
    setAnswers((prev) => ({ ...prev, [current.id]: optionId }));
  };

  const handleNext = () => {
    if (idx + 1 >= total) {
      setFinished(true);
    } else {
      setIdx((i) => i + 1);
    }
  };

  const handlePlayAgain = () => {
    setAnswers({});
    setIdx(0);
    setFinished(false);
    setShowReview(false);
    setStarted(true);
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

      {!started ? (
        <div className="text-center py-8">
          <button
            type="button"
            onClick={() => setStarted(true)}
            className="bg-transparent border border-[#79263C]/60 hover:border-[#79263C] px-8 py-3 text-base cursor-pointer transition-colors"
            style={{ color: theme.burgundy }}
          >
            Start Playing
          </button>
        </div>
      ) : finished ? (
        <div className="p-8 sm:p-12 border text-center" style={{ backgroundColor: '#FFFBF4', borderColor: 'rgba(194, 155, 117, 0.45)' }}>
          <p className="text-xs uppercase tracking-[0.2em] m-0 mb-3 opacity-55" style={{ color: theme.gold }}>
            Your score
          </p>
          <p
            className="text-5xl sm:text-6xl font-normal m-0 mb-2 tabular-nums"
            style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
          >
            {score} / {total}
          </p>
          <p className="text-sm opacity-55 mb-6">{pct}%</p>

          <p className="text-2xl sm:text-3xl m-0 mb-4" style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}>
            {resultMsg}
          </p>
          <p className="text-base opacity-80 m-0 mb-10">{config.reassurance}</p>

          <div className="flex items-center justify-center gap-8 text-sm">
            <button
              type="button"
              onClick={handlePlayAgain}
              className="bg-transparent border border-[#79263C]/55 hover:border-[#79263C] px-6 py-2.5 cursor-pointer"
              style={{ color: theme.burgundy }}
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={() => setShowReview((v) => !v)}
              className="bg-transparent border-0 p-0 cursor-pointer opacity-65 hover:opacity-100"
              style={{ color: theme.brown }}
            >
              {showReview ? 'Hide review' : 'Review answers'}
            </button>
          </div>

          {showReview && (
            <div className="mt-10 pt-8 border-t text-left space-y-5" style={{ borderColor: 'rgba(194, 155, 117, 0.28)' }}>
              {questions.map((q, qi) => {
                const chosen = q.options.find((o) => o.id === answers[q.id]);
                const right = q.options.find((o) => o.id === q.correctId);
                return (
                  <div key={q.id}>
                    <p className="m-0 text-sm opacity-50 mb-1">
                      {String(qi + 1).padStart(2, '0')} · {q.question}
                    </p>
                    <p className="m-0 text-base">
                      You chose: <strong>{chosen?.label || '—'}</strong>
                      {chosen?.id !== right?.id && (
                        <span className="opacity-70"> · Answer: {right?.label}</span>
                      )}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div
          key={current.id}
          className="p-7 sm:p-11 border"
          style={{
            backgroundColor: '#FFFBF4',
            borderColor: 'rgba(194, 155, 117, 0.45)',
            boxShadow: '0 18px 46px rgba(56, 36, 38, 0.08)',
            transition: reducedMotion ? 'none' : 'opacity 0.35s ease',
          }}
        >
          <p className="text-xs uppercase tracking-[0.2em] m-0 mb-4 opacity-55 tabular-nums" style={{ color: theme.gold }}>
            Question {idx + 1} of {total}
          </p>

          <h2
            className="text-2xl sm:text-3xl font-normal m-0 mb-7 leading-snug"
            style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.brown }}
          >
            {current.question}
          </h2>

          <div className="space-y-3">
            {current.options.map((opt) => {
              const isSelected = selectedId === opt.id;
              const isCorrect = opt.id === current.correctId;
              let borderColor = 'rgba(194, 155, 117, 0.35)';
              let bg = 'transparent';
              if (isAnswered) {
                if (isCorrect) {
                  borderColor = theme.burgundy;
                  bg = 'rgba(235, 209, 213, 0.35)';
                } else if (isSelected) {
                  borderColor = 'rgba(56, 36, 38, 0.45)';
                  bg = 'rgba(56, 36, 38, 0.05)';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelect(opt.id)}
                  disabled={isAnswered}
                  className="w-full text-left px-5 py-3.5 border cursor-pointer disabled:cursor-default transition-colors"
                  style={{ borderColor, backgroundColor: bg, color: theme.brown }}
                >
                  <span className="text-base">{opt.label}</span>
                  {isAnswered && isCorrect && (
                    <span className="ml-3 text-xs italic" style={{ color: theme.burgundy }}>
                      (right answer)
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div className="mt-7 pt-6 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ borderColor: 'rgba(194, 155, 117, 0.28)' }}>
              <p className="text-2xl m-0" style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}>
                {selectedId === current.correctId ? current.correctReaction : current.wrongReaction}
              </p>
              <button
                type="button"
                onClick={handleNext}
                className="self-start sm:self-auto shrink-0 bg-transparent border border-[#79263C]/60 hover:border-[#79263C] px-6 py-2 text-sm cursor-pointer"
                style={{ color: theme.burgundy }}
              >
                {idx + 1 >= total ? 'See Result' : 'Next Question'}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

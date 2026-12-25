import React, { useState, useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { QUIZ_CONFIG } from '../../config/memoriesConfig';

const PARCHMENT_STYLE = {
  backgroundImage: "url('/aged_parchment.jpg')",
  backgroundSize: '100% 100%',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
};

export function RelationshipQuiz({
  config = QUIZ_CONFIG,
  onBack,
}) {
  const questions = useMemo(() => config.questions || [], [config.questions]);
  const total = questions.length;

  const [started, setStarted] = useState(false);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [finished, setFinished] = useState(false);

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
    setStarted(true);
  };

  const progressPct = total > 0 ? Math.round(((idx + (isAnswered ? 1 : 0)) / total) * 100) : 0;

  return (
    <div className="min-h-screen w-full bg-black px-5 py-10 text-white sm:px-8 sm:py-14">
      <div className="mx-auto max-w-2xl">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.03] px-4 py-1.5 text-xs tracking-wider text-white/75 transition-colors hover:border-[#f498b0]/50 hover:text-[#f498b0]"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Our World
          </button>
        )}

        <header className="mb-10 text-center">
          <h1
            className="m-0 mb-3 text-3xl italic sm:text-4xl md:text-5xl"
            style={{
              fontFamily: "'Cormorant Garamond', Georgia, serif",
              fontWeight: 500,
              color: '#f498b0',
            }}
          >
            {config.heading}
          </h1>
          <p
            className="m-0 text-sm text-white/65 sm:text-base"
            style={{ fontFamily: "'Manrope', sans-serif" }}
          >
            {config.subtitle}
          </p>
        </header>

        {!started ? (
          <div className="py-10 text-center">
            <button
              type="button"
              onClick={() => setStarted(true)}
              className="cursor-pointer rounded-full border border-[#f498b0]/45 bg-[#f498b0]/12 px-8 py-3 text-xs font-medium tracking-[0.2em] uppercase text-[#f498b0] transition-colors hover:bg-[#f498b0]/22"
              style={{ fontFamily: "'Manrope', sans-serif" }}
            >
              Start Playing
            </button>
          </div>
        ) : finished ? (
          <div
            className="mx-auto max-w-[540px] px-7 py-10 text-center sm:px-14 sm:py-12"
            style={PARCHMENT_STYLE}
          >
            <p
              className="m-0 mb-2 text-xs tracking-[0.2em] uppercase"
              style={{ color: '#795A40', fontFamily: "'Manrope', sans-serif" }}
            >
              Your score
            </p>
            <p
              className="m-0 mb-1 text-5xl font-normal tabular-nums sm:text-6xl"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#382318' }}
            >
              {score} / {total}
            </p>
            <p
              className="mb-6 text-sm"
              style={{ color: '#654735', fontFamily: "'Manrope', sans-serif" }}
            >
              {pct}%
            </p>

            <p
              className="m-0 mb-4 text-2xl sm:text-3xl"
              style={{ fontFamily: "'Caveat', cursive", color: '#79263C' }}
            >
              {resultMsg}
            </p>
            <p
              className="m-0 mb-10 text-base"
              style={{ color: '#654735', fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              {config.reassurance}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-6 text-xs tracking-[0.16em] uppercase">
              <button
                type="button"
                onClick={handlePlayAgain}
                className="cursor-pointer border border-[#79263C] bg-transparent px-5 py-2.5 font-medium transition-colors hover:bg-[#79263C]/10"
                style={{ color: '#79263C', fontFamily: "'Manrope', sans-serif" }}
              >
                Play Again
              </button>
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="cursor-pointer border-0 bg-transparent px-3 py-2 font-medium transition-opacity hover:opacity-75"
                  style={{ color: '#654735', fontFamily: "'Manrope', sans-serif" }}
                >
                  Back to Our World
                </button>
              )}
            </div>
          </div>
        ) : current ? (
          <div
            className="mx-auto max-w-[540px] px-7 py-10 sm:px-14 sm:py-12"
            style={PARCHMENT_STYLE}
          >
            {/* Question Counter & Progress Line */}
            <div className="mb-6">
              <div className="mb-2 flex items-center justify-between text-xs tracking-[0.16em] uppercase">
                <span style={{ color: '#795A40', fontFamily: "'Manrope', sans-serif" }}>
                  Question {idx + 1} of {total}
                </span>
                <span style={{ color: '#795A40', fontFamily: "'Manrope', sans-serif" }}>
                  {progressPct}%
                </span>
              </div>
              <div
                className="h-[2px] w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'rgba(121, 90, 64, 0.25)' }}
              >
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${progressPct}%`,
                    backgroundColor: '#79263C',
                  }}
                />
              </div>
            </div>

            {/* Handwritten Question */}
            <h2
              className="m-0 mb-7 text-2xl leading-snug sm:text-3xl"
              style={{ fontFamily: "'Caveat', cursive", color: '#382318' }}
            >
              {current.question}
            </h2>

            {/* Vertical Answer Options */}
            <div className="flex flex-col gap-3">
              {current.options.map((opt) => {
                const isSelected = selectedId === opt.id;
                const isCorrect = opt.id === current.correctId;

                let borderColor = '#B89B78';
                let textColor = '#493020';
                let bgColor = 'transparent';

                if (isAnswered) {
                  if (isCorrect) {
                    borderColor = '#3b6e4c';
                    textColor = '#254d32';
                    bgColor = 'rgba(59, 110, 76, 0.08)';
                  } else if (isSelected) {
                    borderColor = '#79263C';
                    textColor = '#5e1b2d';
                    bgColor = 'rgba(121, 38, 60, 0.08)';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelect(opt.id)}
                    className={`w-full rounded-[3px] px-4 py-3 text-left text-base transition-colors sm:text-lg ${
                      isAnswered ? 'cursor-default' : 'cursor-pointer hover:bg-[#382318]/[0.05]'
                    }`}
                    style={{
                      backgroundColor: bgColor,
                      border: `1px solid ${borderColor}`,
                      color: textColor,
                      fontFamily: "'Cormorant Garamond', Georgia, serif",
                      fontWeight: isSelected || (isAnswered && isCorrect) ? 600 : 500,
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Personalized Reaction & Next Question */}
            {isAnswered && (
              <div className="mt-7 border-t border-[#B89B78]/50 pt-5">
                <p
                  className="m-0 mb-5 text-xl leading-snug"
                  style={{ fontFamily: "'Caveat', cursive", color: '#654735' }}
                >
                  {selectedId === current.correctId
                    ? current.correctReaction
                    : current.wrongReaction}
                </p>

                <button
                  type="button"
                  onClick={handleNext}
                  className="cursor-pointer rounded-[3px] border border-[#79263C] bg-transparent px-5 py-2 text-xs font-medium tracking-[0.16em] uppercase transition-colors hover:bg-[#79263C]/10"
                  style={{ color: '#79263C', fontFamily: "'Manrope', sans-serif" }}
                >
                  {idx + 1 >= total ? 'See Our Score' : 'Next Question →'}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default RelationshipQuiz;

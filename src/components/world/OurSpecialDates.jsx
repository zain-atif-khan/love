import React, { useEffect, useMemo, useState } from 'react';
import { SPECIAL_DATES_CONFIG } from '../../config/memoriesConfig';
import { loadFeatureData, saveFeatureData } from '../../utils/worldProgressStorage';

function pad2(n) {
  return String(Math.max(0, n)).padStart(2, '0');
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function getRecurringTarget(baseDate, year, feb29Policy) {
  const month = baseDate.getMonth();
  const day = baseDate.getDate();
  if (month === 1 && day === 29 && !isLeapYear(year)) {
    return feb29Policy === 'mar01'
      ? new Date(year, 2, 1, baseDate.getHours(), baseDate.getMinutes(), baseDate.getSeconds())
      : new Date(year, 1, 28, baseDate.getHours(), baseDate.getMinutes(), baseDate.getSeconds());
  }
  return new Date(year, month, day, baseDate.getHours(), baseDate.getMinutes(), baseDate.getSeconds());
}

function getOccurrenceInfo(item, now, feb29Policy) {
  const base = new Date(item.date);
  if (Number.isNaN(base.getTime())) {
    return { target: null, isToday: false, isPast: true, diffMs: 0 };
  }

  let target = base;
  if (item.recurring) {
    target = getRecurringTarget(base, now.getFullYear(), feb29Policy);
    const sameDay =
      target.getFullYear() === now.getFullYear() &&
      target.getMonth() === now.getMonth() &&
      target.getDate() === now.getDate();
    if (sameDay) {
      return { target, isToday: true, isPast: false, diffMs: 0 };
    }
    if (target.getTime() < now.getTime()) {
      target = getRecurringTarget(base, now.getFullYear() + 1, feb29Policy);
    }
  } else {
    const sameDay =
      target.getFullYear() === now.getFullYear() &&
      target.getMonth() === now.getMonth() &&
      target.getDate() === now.getDate();
    if (sameDay) {
      return { target, isToday: true, isPast: false, diffMs: 0 };
    }
    if (target.getTime() < now.getTime()) {
      return { target, isToday: false, isPast: true, diffMs: 0 };
    }
  }

  return {
    target,
    isToday: false,
    isPast: false,
    diffMs: Math.max(0, target.getTime() - now.getTime()),
  };
}

function splitDuration(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds };
}

function formatDisplayDate(dateObj) {
  if (!dateObj || Number.isNaN(dateObj.getTime())) return '';
  return dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function OurSpecialDates({ experienceId, theme, onBack }) {
  const storageKey = 'special-dates';
  const feb29Policy = SPECIAL_DATES_CONFIG.feb29Policy || 'feb28';

  const [customDates, setCustomDates] = useState(() => {
    const saved = loadFeatureData(experienceId, storageKey, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [now, setNow] = useState(() => new Date());
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [dateInput, setDateInput] = useState('');
  const [note, setNote] = useState('');
  const [recurring, setRecurring] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    saveFeatureData(experienceId, storageKey, customDates);
  }, [experienceId, customDates]);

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
    };
  }, []);

  const enriched = useMemo(() => {
    const combined = [
      ...SPECIAL_DATES_CONFIG.dates.map((d) => ({ ...d, isCustom: false })),
      ...customDates.map((d) => ({ ...d, isCustom: true })),
    ];
    return combined
      .map((item) => ({ ...item, info: getOccurrenceInfo(item, now, feb29Policy) }))
      .sort((a, b) => {
        if (a.info.isToday && !b.info.isToday) return -1;
        if (!a.info.isToday && b.info.isToday) return 1;
        if (a.info.isPast && !b.info.isPast) return 1;
        if (!a.info.isPast && b.info.isPast) return -1;
        const ta = a.info.target ? a.info.target.getTime() : 0;
        const tb = b.info.target ? b.info.target.getTime() : 0;
        return ta - tb;
      });
  }, [customDates, now, feb29Policy]);

  const nextOccasion = enriched.find((item) => item.info.isToday || !item.info.isPast) || null;
  const countdown = nextOccasion ? splitDuration(nextOccasion.info.diffMs) : null;

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || !dateInput) return;
    setCustomDates((prev) => [
      ...prev,
      {
        id: `custom-date-${Date.now()}`,
        title: trimmed,
        date: `${dateInput}T00:00:00`,
        recurring,
        note: note.trim() || null,
      },
    ]);
    setTitle('');
    setDateInput('');
    setNote('');
    setRecurring(true);
    setShowAdd(false);
  };

  const handleDelete = (id) => {
    setCustomDates((prev) => prev.filter((item) => item.id !== id));
    setConfirmDeleteId(null);
  };

  return (
    <main className="max-w-3xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <button
        type="button"
        onClick={onBack}
        className="bg-transparent border-0 p-0 mb-8 text-sm cursor-pointer opacity-60 hover:opacity-100 transition-opacity"
        style={{ color: theme.brown }}
      >
        ← Back to Our Little World
      </button>

      <header className="text-center mb-12">
        <h1
          className="text-4xl sm:text-5xl font-normal m-0 mb-3"
          style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
        >
          {SPECIAL_DATES_CONFIG.heading}
        </h1>
        <p className="text-base m-0 opacity-75">{SPECIAL_DATES_CONFIG.subtitle}</p>
        {SPECIAL_DATES_CONFIG.isPlaceholderDates && (
          <p className="text-[11px] uppercase tracking-[0.16em] mt-4 opacity-45">
            Development placeholder dates — saved additions stay on this device
          </p>
        )}
      </header>

      {/* Next Upcoming Occasion Hero */}
      {nextOccasion && (
        <section
          className="text-center py-10 sm:py-12 px-6 border-y mb-14"
          style={{ borderColor: 'rgba(194, 155, 117, 0.38)' }}
        >
          <p
            className="text-xs uppercase tracking-[0.2em] m-0 mb-3 opacity-65"
            style={{ color: theme.gold }}
          >
            {nextOccasion.info.isToday ? 'Today is the day' : 'Next up'}
          </p>
          <h2
            className="text-3xl sm:text-4xl font-normal m-0 mb-2"
            style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
          >
            {nextOccasion.title}
          </h2>
          <p className="text-sm m-0 mb-8 opacity-65">
            {formatDisplayDate(nextOccasion.info.target)}
          </p>

          {nextOccasion.info.isToday ? (
            <p
              className="text-3xl sm:text-4xl m-0"
              style={{ fontFamily: "'Caveat', cursive", color: theme.burgundy }}
            >
              Happy {nextOccasion.title}
            </p>
          ) : (
            <div className="grid grid-cols-4 max-w-md mx-auto gap-4">
              {[
                { label: 'Days', value: countdown.days },
                { label: 'Hours', value: pad2(countdown.hours) },
                { label: 'Minutes', value: pad2(countdown.minutes) },
                { label: 'Seconds', value: pad2(countdown.seconds) },
              ].map((u) => (
                <div key={u.label} className="flex flex-col items-center">
                  <span
                    className="text-3xl sm:text-4xl font-normal leading-none tabular-nums"
                    style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.burgundy }}
                  >
                    {u.value}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.18em] mt-2 opacity-55">
                    {u.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Chronological List */}
      <section className="space-y-6">
        {enriched.map((item) => {
          const d = splitDuration(item.info.diffMs);
          return (
            <div
              key={item.id}
              className="border-b pb-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
              style={{ borderColor: 'rgba(194, 155, 117, 0.28)' }}
            >
              <div className="min-w-0">
                <h3
                  className="text-2xl font-normal m-0"
                  style={{ fontFamily: "'Instrument Serif', Georgia, serif", color: theme.brown }}
                >
                  {item.title}
                </h3>
                <p className="text-xs m-0 mt-1 opacity-60">
                  {formatDisplayDate(item.info.target)}
                  {item.recurring ? ' · Annual' : ''}
                </p>
                {item.note && (
                  <p className="text-sm m-0 mt-1.5 opacity-75">{item.note}</p>
                )}
              </div>

              <div className="flex items-center gap-4 shrink-0 text-sm">
                <span style={{ color: theme.burgundy }}>
                  {item.info.isToday
                    ? 'Today'
                    : item.info.isPast
                    ? 'Passed'
                    : `${d.days} ${d.days === 1 ? 'day' : 'days'} away`}
                </span>

                {item.isCustom && confirmDeleteId !== item.id && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="bg-transparent border-0 p-0 text-xs cursor-pointer opacity-50 hover:opacity-100"
                    style={{ color: theme.burgundy }}
                  >
                    Remove
                  </button>
                )}

                {confirmDeleteId === item.id && (
                  <span className="inline-flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="bg-transparent border-0 p-0 cursor-pointer underline underline-offset-4"
                      style={{ color: theme.burgundy }}
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="bg-transparent border-0 p-0 cursor-pointer opacity-60"
                      style={{ color: theme.brown }}
                    >
                      Cancel
                    </button>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Add Special Date */}
      <section className="mt-10">
        {!showAdd ? (
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="bg-transparent border-0 p-0 text-sm cursor-pointer underline underline-offset-4 hover:opacity-75 transition-opacity"
            style={{ color: theme.burgundy }}
          >
            Add a special date
          </button>
        ) : (
          <form
            onSubmit={handleAdd}
            className="border p-5 sm:p-6 space-y-4"
            style={{ borderColor: 'rgba(194, 155, 117, 0.38)', backgroundColor: 'rgba(235, 209, 213, 0.16)' }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Occasion title"
                className="px-3 py-2 border bg-transparent text-sm"
                style={{ borderColor: theme.gold, color: theme.brown }}
              />
              <input
                type="date"
                required
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="px-3 py-2 border bg-transparent text-sm"
                style={{ borderColor: theme.gold, color: theme.brown }}
              />
            </div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional short note"
              className="w-full px-3 py-2 border bg-transparent text-sm"
              style={{ borderColor: theme.gold, color: theme.brown }}
            />
            <label className="flex items-center gap-2 text-xs opacity-80 cursor-pointer">
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
              />
              Repeats every year
            </label>
            <div className="flex items-center gap-4">
              <button
                type="submit"
                className="bg-transparent border px-4 py-2 text-xs uppercase tracking-[0.16em] cursor-pointer hover:opacity-80"
                style={{ borderColor: theme.burgundy, color: theme.burgundy }}
              >
                Save date
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="bg-transparent border-0 p-0 text-xs cursor-pointer opacity-60"
                style={{ color: theme.brown }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}

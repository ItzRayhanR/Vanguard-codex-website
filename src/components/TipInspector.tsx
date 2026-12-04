import { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  ShieldAlert,
} from 'lucide-react';
import { GENRE_ARTWORK } from '../data/tips';
import type { GameTip } from '../types/codex';
import { validateFieldNote } from '../utils/codexLogic';
import { MechanicDiagram } from './MechanicDiagram';

interface TipInspectorProps {
  tip: GameTip;
  isMastered: boolean;
  isSaved: boolean;
  savedNote: string;
  onToggleMastered: (id: string) => void;
  onToggleLoadout: (id: string) => void;
  onSaveNote: (id: string, note: string) => void;
  onStepTip: (direction: -1 | 1) => void;
}

export function TipInspector({
  tip,
  isMastered,
  isSaved,
  savedNote,
  onToggleMastered,
  onToggleLoadout,
  onSaveNote,
  onStepTip,
}: TipInspectorProps) {
  const [noteInput, setNoteInput] = useState(savedNote);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [noteFeedback, setNoteFeedback] = useState<string | null>(null);

  useEffect(() => {
    setNoteError(null);
    setNoteFeedback(null);
  }, [tip.id]);

  useEffect(() => {
    setNoteInput(savedNote);
  }, [tip.id, savedNote]);

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateFieldNote(noteInput);
    if (!result.valid) {
      setNoteError(result.error);
      setNoteFeedback(null);
      return;
    }
    setNoteError(null);
    onSaveNote(tip.id, result.sanitized);
    setNoteFeedback('Note saved to your local codex.');
  };

  const artworkSrc = GENRE_ARTWORK[tip.genre];

  return (
    <article
      aria-label={`Selected tip: ${tip.title}`}
      data-testid="tip-inspector"
      className="mc-panel flex flex-col overflow-hidden"
    >
      {/* Voxel Pixel Art Header with Scrim */}
      <div className="relative h-48 w-full overflow-hidden border-b-2 border-[#050312] bg-[#0C0822] sm:h-56">
        <img
          src={artworkSrc}
          alt={`${tip.genre} pixel-art tactical scene`}
          referrerPolicy="no-referrer"
          className="pixel-art h-full w-full object-cover object-center opacity-85"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#151034] via-[#151034]/65 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 px-6 pb-5">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-indigo-100">
              <span className="font-mono text-[11px] text-[#FF6B9C] tabular-nums">
                Entry {tip.index}
              </span>
              <span aria-hidden="true">·</span>
              <span>{tip.genre}</span>
              <span aria-hidden="true">·</span>
              <span>{tip.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>{tip.impact}</span>
            </div>
            <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white [text-wrap:balance] sm:text-4xl">
              {tip.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onStepTip(-1)}
              aria-label="Previous tip"
              className="mc-btn inline-flex h-10 w-10 items-center justify-center text-indigo-100 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onStepTip(1)}
              aria-label="Next tip"
              className="mc-btn inline-flex h-10 w-10 items-center justify-center text-indigo-100 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="space-y-6 p-6">
        {/* Action Bar & Summary */}
        <div className="flex flex-col gap-5 border-b-2 border-[#080519] pb-6 sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-2xl text-[15px] leading-relaxed text-indigo-100/90">
            {tip.summary}
          </p>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onToggleMastered(tip.id)}
              aria-pressed={isMastered}
              className={`inline-flex items-center gap-2 px-4 py-2.5 font-display text-sm font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6] ${
                isMastered ? 'mc-btn-emerald' : 'mc-btn-gold'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {isMastered ? 'Mastered' : 'Mark Mastered'}
            </button>

            <button
              type="button"
              onClick={() => onToggleLoadout(tip.id)}
              aria-pressed={isSaved}
              className={`mc-btn inline-flex items-center gap-2 px-4 py-2.5 font-display text-sm font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6] ${
                isSaved ? 'text-[#F5D0FE]' : 'text-indigo-100 hover:text-white'
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${isSaved ? 'fill-[#FF6B9C] text-[#FF6B9C]' : ''}`}
                aria-hidden="true"
              />
              {isSaved ? 'Saved in Loadout' : 'Save to Loadout'}
            </button>
          </div>
        </div>

        {/* Key Numeric Specs in Pixel Slots */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {tip.metrics.map((metric) => (
            <div key={metric.label} className="mc-slot px-4 py-3">
              <div className="text-xs text-indigo-300/75">{metric.label}</div>
              <div className="mt-1 font-mono text-sm font-bold text-[#F5D0FE] tabular-nums">
                {metric.value}
              </div>
            </div>
          ))}
        </div>

        {/* Pixel Schematic */}
        <MechanicDiagram kind={tip.diagramKind} title={tip.title} />

        {/* Execution Steps + Pixel Keycaps */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold tracking-wide text-indigo-50">
              Execution Sequence
            </h3>
            <div className="flex flex-wrap items-center gap-2" aria-label="Control inputs">
              {tip.inputs.map((input, idx) => (
                <span key={`${tip.id}-input-${idx}-${input}`} className="inline-flex items-center gap-2">
                  <kbd className="mc-slot px-2.5 py-1 font-mono text-[11px] text-[#5CE1E6]">
                    {input}
                  </kbd>
                  {idx < tip.inputs.length - 1 && (
                    <span className="font-mono text-xs text-indigo-300/70" aria-hidden="true">
                      →
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>

          <ol className="space-y-2.5">
            {tip.steps.map((step, idx) => (
              <li
                key={`${tip.id}-step-${idx}`}
                className="mc-slot flex items-start gap-3.5 px-4 py-3 text-sm leading-relaxed text-indigo-100"
              >
                <span className="mt-0.5 font-mono text-xs font-bold text-[#C084FC] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Common Mistake & Practice Drill */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="mc-slot border-2 border-rose-400/30 p-4">
            <div className="flex items-center gap-2 font-display text-sm font-bold text-rose-300">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Common Pitfall</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-indigo-100/90">
              {tip.commonMistake}
            </p>
          </div>

          <div className="mc-slot border-2 border-cyan-400/30 p-4">
            <div className="flex items-center justify-between gap-2 font-display text-sm font-bold text-[#5CE1E6]">
              <div className="flex items-center gap-2">
                <Crosshair className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>60-Second Practice Drill</span>
              </div>
              <a
                href="#practice-drills"
                className="font-mono text-[11px] text-[#FF6B9C] hover:underline"
              >
                Play Challenge ↓
              </a>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-indigo-100/90">{tip.drill}</p>
          </div>
        </div>

        {/* Personal Field Note */}
        <form onSubmit={handleNoteSubmit} className="border-t-2 border-[#080519] pt-5">
          <div className="flex items-center justify-between gap-4">
            <label
              htmlFor={`field-note-${tip.id}`}
              className="font-display text-base font-bold text-indigo-50"
            >
              Personal Field Note
            </label>
            <span className="font-mono text-[11px] text-indigo-300/75 tabular-nums">
              {noteInput.length}/280
            </span>
          </div>
          <p className="mt-1 text-xs text-indigo-300/75">
            Record keybinds, boss names, or match reminders specific to your build.
          </p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start">
            <textarea
              id={`field-note-${tip.id}`}
              rows={2}
              value={noteInput}
              onChange={(e) => {
                setNoteInput(e.target.value);
                if (noteError) setNoteError(null);
                if (noteFeedback) setNoteFeedback(null);
              }}
              placeholder="e.g., Works cleanly against Phase 2 sweeping halberd..."
              className="mc-slot w-full px-3.5 py-2.5 text-sm text-indigo-50 placeholder:text-indigo-300/45 focus:outline-2 focus:outline-[#5CE1E6]"
            />
            <button
              type="submit"
              className="mc-btn inline-flex shrink-0 items-center justify-center px-4 py-2.5 font-display text-sm font-semibold text-indigo-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
            >
              Save Note
            </button>
          </div>
          {noteError && (
            <p role="alert" className="mt-2 text-xs text-rose-400">
              {noteError}
            </p>
          )}
          {noteFeedback && (
            <p className="mt-2 text-xs text-[#5CE1E6]">{noteFeedback}</p>
          )}
        </form>
      </div>
    </article>
  );
}

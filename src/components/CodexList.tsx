import { Bookmark, CheckCircle2, RotateCcw } from 'lucide-react';
import type { GameTip } from '../types/codex';

interface CodexListProps {
  tips: GameTip[];
  totalCount: number;
  selectedTipId: string;
  masteredIds: string[];
  loadoutIds: string[];
  onSelectTip: (id: string) => void;
  onResetFilters: () => void;
}

export function CodexList({
  tips,
  totalCount,
  selectedTipId,
  masteredIds,
  loadoutIds,
  onSelectTip,
  onResetFilters,
}: CodexListProps) {
  const masteredSet = new Set(masteredIds);
  const loadoutSet = new Set(loadoutIds);

  return (
    <section
      aria-label="Game tips directory"
      className="mc-panel flex flex-col"
    >
      <div className="flex items-center justify-between gap-4 border-b-2 border-[#050312] bg-[#1D1645] px-5 py-3.5">
        <h2 className="font-display text-xl font-bold tracking-wide text-indigo-50">
          Tactical Entries
        </h2>
        <span className="font-mono text-[11px] text-indigo-200 tabular-nums">
          {tips.length}/{totalCount}
        </span>
      </div>

      {tips.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <p className="font-display text-lg font-semibold text-indigo-50">
            No tips match your active filters.
          </p>
          <p className="mt-1.5 max-w-xs text-sm text-indigo-300/75">
            Clear your search query or switch back to all genres and difficulties.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mc-btn mt-5 inline-flex items-center gap-2 px-4 py-2 font-display text-sm font-semibold text-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset Filters
          </button>
        </div>
      ) : (
        <ul
          data-testid="codex-tip-list"
          className="hud-scroll divide-y-2 divide-[#080519] lg:max-h-[780px] lg:overflow-y-auto"
        >
          {tips.map((tip) => {
            const isSelected = tip.id === selectedTipId;
            const isMastered = masteredSet.has(tip.id);
            const isSaved = loadoutSet.has(tip.id);

            return (
              <li key={tip.id}>
                <button
                  type="button"
                  onClick={() => onSelectTip(tip.id)}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`group relative flex w-full items-start gap-4 px-5 py-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#5CE1E6] ${
                    isSelected
                      ? 'bg-[#281D58] shadow-[inset_2px_2px_0_#C084FC,inset_-2px_-2px_0_#100B2B]'
                      : 'bg-transparent hover:bg-[#1D1645]/80'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-1 font-mono text-[11px] tabular-nums ${
                      isSelected ? 'text-[#FF6B9C]' : 'text-indigo-400/70'
                    }`}
                  >
                    {tip.index}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`font-display text-base font-semibold leading-snug ${
                          isSelected
                            ? 'text-[#F5D0FE]'
                            : 'text-indigo-50 group-hover:text-white'
                        }`}
                      >
                        {tip.title}
                      </span>

                      <span className="flex shrink-0 items-center gap-1.5 pt-0.5">
                        {isSaved && (
                          <Bookmark
                            className="h-3.5 w-3.5 fill-[#FF6B9C] text-[#FF6B9C]"
                            aria-label="Saved in loadout"
                          />
                        )}
                        {isMastered && (
                          <CheckCircle2
                            className="h-3.5 w-3.5 text-[#5CE1E6]"
                            aria-label="Mastered"
                          />
                        )}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-indigo-300/75">
                      <span>{tip.genre}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tip.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tip.readTime}</span>
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="hidden items-center justify-between border-t-2 border-[#050312] bg-[#100B2A] px-5 py-2.5 text-xs text-indigo-300/75 lg:flex">
        <span>Keyboard navigation</span>
        <span className="font-mono text-[10px] text-indigo-200">
          ↑ / ↓ Browse · M Master · B Save
        </span>
      </div>
    </section>
  );
}

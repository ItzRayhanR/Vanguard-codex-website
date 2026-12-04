import { useState } from 'react';
import { Check, Copy, Trash2, X } from 'lucide-react';
import type { GameTip } from '../types/codex';
import { formatLoadoutExport } from '../utils/codexLogic';

interface LoadoutDrawerProps {
  isOpen: boolean;
  savedTips: GameTip[];
  onClose: () => void;
  onInspectTip: (id: string) => void;
  onRemoveTip: (id: string) => void;
  onClearAll: () => void;
}

export function LoadoutDrawer({
  isOpen,
  savedTips,
  onClose,
  onInspectTip,
  onRemoveTip,
  onClearAll,
}: LoadoutDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) {
    return null;
  }

  const handleCopy = async () => {
    const text = formatLoadoutExport(savedTips);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loadout-drawer-title"
    >
      <div className="mc-panel flex h-full w-full max-w-md flex-col">
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#050312] bg-[#1D1645] px-6 py-4">
          <div>
            <h2
              id="loadout-drawer-title"
              className="font-display text-2xl font-bold tracking-wide text-white"
            >
              Pre-Match Loadout
            </h2>
            <p className="font-mono text-[11px] text-indigo-200 tabular-nums">
              {savedTips.length} {savedTips.length === 1 ? 'tip' : 'tips'} queued
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close loadout drawer"
            className="mc-btn inline-flex h-10 w-10 items-center justify-center text-indigo-100 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="hud-scroll flex-1 overflow-y-auto p-6">
          {savedTips.length === 0 ? (
            <div className="mc-slot p-6 text-center">
              <p className="font-display text-base font-semibold text-indigo-100">
                Your pre-match loadout is empty.
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-indigo-300/75">
                Save tips while browsing the Codex to build a focused pre-game checklist.
              </p>
            </div>
          ) : (
            <ul className="mc-slot divide-y-2 divide-[#050312]">
              {savedTips.map((tip) => (
                <li key={tip.id} className="flex items-start justify-between gap-3 p-4">
                  <button
                    type="button"
                    onClick={() => {
                      onInspectTip(tip.id);
                      onClose();
                    }}
                    className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
                  >
                    <div className="font-display text-base font-semibold text-indigo-50 hover:text-[#F5D0FE]">
                      {tip.title}
                    </div>
                    <div className="mt-1 text-xs text-indigo-300/75">
                      {tip.genre} · {tip.difficulty}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveTip(tip.id)}
                    aria-label={`Remove ${tip.title} from loadout`}
                    className="mc-btn inline-flex h-9 w-9 shrink-0 items-center justify-center text-indigo-200 hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {savedTips.length > 0 && (
          <div className="flex items-center justify-between gap-3 border-t-2 border-[#050312] bg-[#100B2A] px-6 py-4">
            <button
              type="button"
              onClick={handleCopy}
              className="mc-btn-gold inline-flex flex-1 items-center justify-center gap-2 px-4 py-2.5 font-display text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Copied Loadout
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy Checklist
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="mc-btn inline-flex items-center justify-center px-4 py-2.5 font-display text-sm font-semibold text-indigo-100 hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5CE1E6]"
            >
              Clear All
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

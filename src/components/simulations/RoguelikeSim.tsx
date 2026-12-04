import { useCallback, useEffect, useRef, useState } from 'react';
import { calculateInterestBonus, clampDt } from '../../utils/simulationRules';
import { soundFx } from '../../utils/soundFx';
import type { SimRuntimeProps } from './ActionRpgSim';

interface DraftOption {
  id: string;
  label: string;
  effect: string;
  kind: 'engine' | 'filler';
}

const DRAFT_ROUNDS: DraftOption[][] = [
  [
    { id: 'r1-a', label: 'Arcane Surge', effect: '+1 Core Engine · Draw 1', kind: 'engine' },
    { id: 'r1-b', label: 'Heavy Cleave', effect: 'Filler 1-Cost Attack', kind: 'filler' },
    { id: 'r1-c', label: 'Iron Buckler', effect: 'Filler 1-Cost Block', kind: 'filler' },
  ],
  [
    { id: 'r2-a', label: 'Rusty Dagger', effect: 'Filler 0-Cost Poke', kind: 'filler' },
    { id: 'r2-b', label: 'Wild Slash', effect: 'Filler Unscaled Hit', kind: 'filler' },
    { id: 'r2-c', label: 'Stone Ward', effect: 'Filler Basic Guard', kind: 'filler' },
  ],
  [
    { id: 'r3-a', label: 'Cycle Engine', effect: '+1 Core Engine · +1 Energy', kind: 'engine' },
    { id: 'r3-b', label: 'Clumsy Swing', effect: 'Filler Heavy Attack', kind: 'filler' },
    { id: 'r3-c', label: 'Dull Spear', effect: 'Filler Common Hit', kind: 'filler' },
  ],
  [
    { id: 'r4-a', label: 'Bloat Armor', effect: 'Filler Slow Block', kind: 'filler' },
    { id: 'r4-b', label: 'Stray Arrow', effect: 'Filler Weak Poke', kind: 'filler' },
    { id: 'r4-c', label: 'Quick Jab', effect: 'Filler Low Impact', kind: 'filler' },
  ],
  [
    { id: 'r5-a', label: 'Echo Catalyst', effect: '+1 Core Engine · Scales Power', kind: 'engine' },
    { id: 'r5-b', label: 'Wooden Club', effect: 'Filler Common Attack', kind: 'filler' },
    { id: 'r5-c', label: 'Spare Shield', effect: 'Filler Basic Guard', kind: 'filler' },
  ],
];

export function RoguelikeSim({ tip, mode, phase, onStart, onFinish }: SimRuntimeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const variant = tip.simConfig.variant;
  const goal = mode === 'hard' ? tip.simConfig.hardGoal : tip.simConfig.standardGoal;
  const duration =
    mode === 'hard' ? tip.simConfig.hardDurationSec : tip.simConfig.standardDurationSec;

  // Common timer
  const [timeLeft, setTimeLeft] = useState(duration);
  const endedRef = useRef(false);

  // Variant 1: deck-thin
  const [draftRound, setDraftRound] = useState(0);
  const [engineCards, setEngineCards] = useState(4);
  const [starterCards, setStarterCards] = useState(5);
  const [fillerCards, setFillerCards] = useState(0);
  const [shopGold, setShopGold] = useState(50);

  // Variant 2: elite-hp
  const [actNode, setActNode] = useState(1); // 1..4 then Boss at 5
  const [hp, setHp] = useState(72);
  const [relics, setRelics] = useState(1);
  const [potions, setPotions] = useState(2);
  const [potionArmed, setPotionArmed] = useState(false);

  // Variant 3: interest-cap
  const [ecoRound, setEcoRound] = useState(1);
  const [gold, setGold] = useState(mode === 'hard' ? 18 : 19);
  const [benchUnits, setBenchUnits] = useState<string[]>(['Goblin (1g)', 'Slime (1g)']);
  const [upgradedPower, setUpgradedPower] = useState(false);

  const [banner, setBanner] = useState('');

  const resetSim = useCallback(() => {
    endedRef.current = false;
    setTimeLeft(duration);

    setDraftRound(0);
    setEngineCards(4);
    setStarterCards(5);
    setFillerCards(0);
    setShopGold(50);

    setActNode(1);
    setHp(72);
    setRelics(1);
    setPotions(2);
    setPotionArmed(false);

    setEcoRound(1);
    setGold(mode === 'hard' ? 18 : 19);
    setBenchUnits(['Goblin (1g)', 'Slime (1g)']);
    setUpgradedPower(false);

    setBanner(
      variant === 'deck-thin'
        ? `Pick Synergy Engine cards, Skip weak filler (+25g), and Remove Starters!`
        : variant === 'elite-hp'
          ? `Trade HP for Elites + arm Potions so you enter Node 5 Boss with ${goal}+ Relics!`
          : `Sell 1g bench units before ending round to cross 10g interest tiers toward ${goal}g!`,
    );
  }, [duration, goal, mode, variant]);

  useEffect(() => {
    resetSim();
  }, [tip.id, mode, resetSim]);

  // Countdown & lightweight canvas visual update
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let timerAccum = 0;

    const tick = (now: number) => {
      const dt = clampDt((now - lastTime) / 1000);
      lastTime = now;

      if (phase === 'playing' && !endedRef.current) {
        timerAccum += dt;
        if (timerAccum >= 0.25) {
          timerAccum = 0;
          setTimeLeft((prev) => {
            const next = Math.max(0, prev - 0.25);
            if (next <= 0 && !endedRef.current) {
              endedRef.current = true;
              soundFx.playError();
              onFinishRef.current(false, 'Clock expired before completing run');
            }
            return next;
          });
        }
      }

      // Draw compact tabletop banner canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#080518';
          ctx.fillRect(0, 0, 640, 120);
          ctx.fillStyle = '#120D30';
          for (let x = 0; x < 640; x += 24) {
            ctx.fillRect(x, 0, 12, 120);
          }

          if (variant === 'deck-thin') {
            const total = engineCards + starterCards + fillerCards;
            const pct = total > 0 ? Math.round((engineCards / total) * 100) : 0;
            ctx.fillStyle = '#1D1645';
            ctx.fillRect(36, 28, 568, 28);
            ctx.fillStyle = pct >= goal ? '#5CE1E6' : '#FF6B9C';
            ctx.fillRect(40, 32, Math.round(560 * (Math.min(100, pct) / 100)), 20);
            ctx.fillStyle = '#F3EFFF';
            ctx.font = 'bold 14px monospace';
            ctx.fillText(`ENGINE CONSISTENCY: ${pct}% (GOAL: ${goal}%)`, 38, 84);
            ctx.fillText(`DECK: ${total} CARDS`, 470, 84);
          } else if (variant === 'elite-hp') {
            for (let n = 1; n <= 5; n += 1) {
              const nx = 60 + (n - 1) * 124;
              if (n < 5) {
                ctx.fillStyle = n < actNode ? '#5CE1E6' : '#332770';
                ctx.fillRect(nx + 28, 56, 96, 6);
              }
              ctx.fillStyle =
                n < actNode ? '#0E7490' : n === actNode ? '#FF6B9C' : '#1D1645';
              ctx.fillRect(nx, 40, 36, 36);
              ctx.fillStyle = '#FFFFFF';
              ctx.font = 'bold 12px monospace';
              ctx.fillText(n === 5 ? 'BOSS' : `N${n}`, nx + 4, 62);
            }
            ctx.fillStyle = '#F3EFFF';
            ctx.font = 'bold 13px monospace';
            ctx.fillText(`HP: ${hp}/72   RELICS: ${relics}/${goal}   POTIONS: ${potions}`, 60, 102);
          } else {
            const interest = calculateInterestBonus(gold, 50);
            ctx.fillStyle = '#1D1645';
            ctx.fillRect(36, 28, 568, 28);
            ctx.fillStyle = gold >= goal ? '#5CE1E6' : '#C084FC';
            ctx.fillRect(40, 32, Math.round(560 * Math.min(1, gold / goal)), 20);
            ctx.fillStyle = '#F3EFFF';
            ctx.font = 'bold 14px monospace';
            ctx.fillText(
              `GOLD: ${gold}g / ${goal}g   INTEREST: +${interest}g/TURN`,
              38,
              86,
            );
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [actNode, engineCards, fillerCards, goal, gold, hp, phase, potions, relics, starterCards, variant]);

  const totalDeck = engineCards + starterCards + fillerCards;
  const consistencyPct = totalDeck > 0 ? Math.round((engineCards / totalDeck) * 100) : 0;

  // Deck-thinning actions
  const handlePickCard = (opt: DraftOption) => {
    if (phase !== 'playing' || endedRef.current) return;
    const nextEng = opt.kind === 'engine' ? engineCards + 1 : engineCards;
    const nextFil = opt.kind === 'filler' ? fillerCards + 1 : fillerCards;
    setEngineCards(nextEng);
    setFillerCards(nextFil);

    if (opt.kind === 'engine') {
      soundFx.playConfirm();
      setBanner(`Drafted ${opt.label}! Engine concentration increased.`);
    } else {
      soundFx.playError();
      setBanner(`Drafted filler ${opt.label} — diluted your draw engine!`);
    }

    advanceDraft(nextEng, starterCards, nextFil);
  };

  const handleSkipDraft = () => {
    if (phase !== 'playing' || endedRef.current) return;
    soundFx.playConfirm();
    setShopGold((g) => g + 25);
    setBanner('Skipped filler reward (+25g for Card Removal).');
    advanceDraft(engineCards, starterCards, fillerCards);
  };

  const handleRemoveStarter = () => {
    if (phase !== 'playing' || endedRef.current || shopGold < 25 || starterCards <= 1) return;
    soundFx.playConfirm();
    setShopGold((g) => g - 25);
    setStarterCards((s) => s - 1);
    setBanner('Removed a Starter Strike! Engine draw odds jumped.');
  };

  const advanceDraft = (eng: number, str: number, fil: number) => {
    const nextRound = draftRound + 1;
    if (nextRound >= DRAFT_ROUNDS.length) {
      const finalPct = Math.round((eng / (eng + str + fil)) * 100);
      endedRef.current = true;
      if (finalPct >= goal) {
        soundFx.playConfirm();
        onFinishRef.current(true, `${finalPct}% draw consistency`);
      } else {
        soundFx.playError();
        onFinishRef.current(false, `${finalPct}% consistency (needed ${goal}%)`);
      }
    } else {
      setDraftRound(nextRound);
    }
  };

  // Elite routing actions
  const handlePickNode = (choice: 'elite' | 'safe' | 'campfire') => {
    if (phase !== 'playing' || endedRef.current || actNode >= 5) return;

    if (choice === 'elite') {
      const dmg = potionArmed ? 8 : mode === 'hard' ? 28 : 22;
      const nextHp = hp - dmg;
      const nextRelics = relics + 1;
      if (potionArmed) {
        setPotions((p) => Math.max(0, p - 1));
        setPotionArmed(false);
      }
      if (nextHp <= 0) {
        setHp(0);
        endedRef.current = true;
        soundFx.playError();
        onFinishRef.current(false, 'Defeated by Elite — use a Potion earlier!');
        return;
      }
      setHp(nextHp);
      setRelics(nextRelics);
      soundFx.playConfirm();
      setBanner(`Cleared Elite (-${dmg} HP) -> Gained Relic #${nextRelics}!`);
    } else if (choice === 'campfire') {
      const nextHp = Math.min(72, hp + 18);
      setHp(nextHp);
      soundFx.playSelect();
      setBanner('Rested at Campfire (+18 HP), 0 Relics gained.');
    } else {
      const nextHp = hp - 4;
      setHp(nextHp);
      soundFx.playSelect();
      setBanner('Took safe hallway (-4 HP), skipped Relic opportunity.');
    }

    setActNode((n) => n + 1);
  };

  const handleFightBoss = () => {
    if (phase !== 'playing' || endedRef.current) return;
    endedRef.current = true;
    if (relics >= goal && hp > 0) {
      soundFx.playConfirm();
      onFinishRef.current(true, `Boss defeated with ${relics} Relics & ${hp} HP`);
    } else {
      soundFx.playError();
      onFinishRef.current(
        false,
        `Entered Boss with ${relics}/${goal} Relics — need more Elites!`,
      );
    }
  };

  // Economy actions
  const handleSellBench = (idx: number) => {
    if (phase !== 'playing' || endedRef.current) return;
    const removed = benchUnits[idx];
    setBenchUnits((prev) => prev.filter((_, i) => i !== idx));
    setGold((g) => g + 1);
    soundFx.playConfirm();
    setBanner(`Sold ${removed} for +1g.`);
  };

  const handleRerollTrap = () => {
    if (phase !== 'playing' || endedRef.current || gold < 2) return;
    soundFx.playError();
    setGold((g) => g - 2);
    setBanner('Rerolled (-2g)! Care: breaking 10g thresholds costs compound interest!');
  };

  const handleEndEcoRound = () => {
    if (phase !== 'playing' || endedRef.current) return;
    const interest = calculateInterestBonus(gold, 50);
    const baseIncome = mode === 'hard' ? 6 : 7;
    const nextGold = gold + baseIncome + interest;
    setGold(nextGold);
    soundFx.playSelect();

    const maxRounds = mode === 'hard' ? 5 : 4;
    if (ecoRound >= maxRounds) {
      setBanner(
        nextGold >= goal
          ? `Collected +${baseIncome + interest}g! Buy the ${goal}g Upgrade!`
          : `Final round reached at ${nextGold}g (needed ${goal}g).`,
      );
      if (nextGold < goal) {
        endedRef.current = true;
        soundFx.playError();
        onFinishRef.current(false, `${nextGold}g / ${goal}g needed`);
      }
      return;
    }

    setEcoRound((r) => r + 1);
    setBenchUnits((prev) => [...prev, 'Archer (1g)']);
    setBanner(
      `Round ${ecoRound} paid +${baseIncome}g base + ${interest}g interest! Check bench before next round.`,
    );
  };

  const handleBuyTier5 = () => {
    if (phase !== 'playing' || endedRef.current || gold < goal) return;
    setGold((g) => g - goal);
    setUpgradedPower(true);
    endedRef.current = true;
    soundFx.playConfirm();
    onFinishRef.current(true, `Bought ${goal}g Power Upgrade with ${ecoRound} rounds!`);
  };

  return (
    <div className="space-y-3">
      {/* Compact HUD Bar */}
      <div className="mc-slot flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
        {variant === 'deck-thin' && (
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono text-[#5CE1E6] tabular-nums">
              CONSISTENCY: {consistencyPct}%
            </span>
            <span className="font-mono text-[#C084FC] tabular-nums">
              GOLD: {shopGold}g
            </span>
            <span className="font-mono text-indigo-200 tabular-nums">
              DRAFT: {Math.min(5, draftRound + 1)}/5
            </span>
          </div>
        )}
        {variant === 'elite-hp' && (
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono text-rose-300 tabular-nums">HP: {hp}/72</span>
            <span className="font-mono text-[#C084FC] tabular-nums">
              RELICS: {relics}/{goal}
            </span>
            <span className="font-mono text-[#5CE1E6] tabular-nums">
              POTIONS: {potions}
            </span>
          </div>
        )}
        {variant === 'interest-cap' && (
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-mono text-[#C084FC] tabular-nums">
              GOLD: {gold}g
            </span>
            <span className="font-mono text-[#5CE1E6] tabular-nums">
              INTEREST: +{calculateInterestBonus(gold, 50)}g
            </span>
            <span className="font-mono text-indigo-200 tabular-nums">
              ROUND: {ecoRound}/{mode === 'hard' ? 5 : 4}
            </span>
          </div>
        )}

        <div className="font-mono text-[#FF6B9C] tabular-nums">
          TIME: {Math.ceil(timeLeft)}s
        </div>
      </div>

      {/* Tabletop Visual Canvas + Ready Overlay */}
      <div className="relative border-2 border-[#050312] bg-[#080518]">
        <canvas
          ref={canvasRef}
          width={640}
          height={120}
          data-testid="sim-canvas"
          className="pixel-art block h-auto w-full"
        />

        {phase === 'ready' && (
          <div className="mc-slot border-t-2 border-[#050312] p-6 text-center">
            <p className="font-display text-xl font-bold text-white">
              {tip.simConfig.objectiveLabel}
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-indigo-200/85">
              {tip.simConfig.controlsHint}
            </p>
            <button
              type="button"
              onClick={onStart}
              data-testid="sim-start-btn"
              className="mc-btn-gold mt-4 px-5 py-2.5 font-display text-sm font-bold"
            >
              Start Simulation
            </button>
          </div>
        )}

        {phase === 'playing' && variant === 'deck-thin' && (
          <div className="space-y-4 bg-[#0C0822] p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(DRAFT_ROUNDS[draftRound] ?? []).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePickCard(opt)}
                  className={`p-3 text-left transition-colors ${
                    opt.kind === 'engine'
                      ? 'mc-btn text-[#5CE1E6] hover:bg-[#16314A]'
                      : 'mc-btn text-indigo-100'
                  }`}
                >
                  <div className="font-display text-sm font-bold text-white">
                    {opt.label}
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-indigo-200/80">
                    {opt.effect}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#080519] pt-3">
              <div className="font-mono text-[11px] text-indigo-200">
                Engine: {engineCards} · Starters: {starterCards} · Filler: {fillerCards}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSkipDraft}
                  className="mc-btn-gold px-3.5 py-2 font-display text-xs font-bold"
                >
                  Skip Reward (+25g)
                </button>
                <button
                  type="button"
                  disabled={shopGold < 25 || starterCards <= 1}
                  onClick={handleRemoveStarter}
                  className="mc-btn-emerald px-3.5 py-2 font-display text-xs font-bold disabled:opacity-45"
                >
                  Remove Starter (-25g)
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'playing' && variant === 'elite-hp' && (
          <div className="space-y-4 bg-[#0C0822] p-4">
            {actNode < 5 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handlePickNode('elite')}
                  className="mc-btn-gold p-3.5 text-left"
                >
                  <div className="font-display text-sm font-bold">
                    Challenge Elite (+1 Relic)
                  </div>
                  <div className="mt-1 font-mono text-[11px]">
                    {potionArmed
                      ? 'Potion armed: only -8 HP!'
                      : `Cost: -${mode === 'hard' ? 28 : 22} HP`}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handlePickNode('campfire')}
                  className="mc-btn p-3.5 text-left text-[#5CE1E6]"
                >
                  <div className="font-display text-sm font-bold text-white">
                    Campfire Rest (+18 HP)
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-indigo-200/85">
                    Recover HP · 0 Relics
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handlePickNode('safe')}
                  className="mc-btn p-3.5 text-left text-indigo-100"
                >
                  <div className="font-display text-sm font-bold text-white">
                    Safe Corridor (-4 HP)
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-indigo-200/85">
                    Avoid danger · 0 Relics
                  </div>
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="font-display text-base font-bold text-white">
                  Act 1 Boss Gate Reached ({relics}/{goal} Relics)
                </div>
                <button
                  type="button"
                  onClick={handleFightBoss}
                  className="mc-btn-emerald px-4 py-2 font-display text-sm font-bold"
                >
                  Enter Boss Fight
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#080519] pt-3">
              <span className="font-mono text-[11px] text-indigo-200">
                Arm a Fire Potion before an Elite to save 14–20 HP.
              </span>
              <button
                type="button"
                disabled={potions <= 0 || potionArmed || actNode >= 5}
                onClick={() => {
                  soundFx.playSelect();
                  setPotionArmed(true);
                  setBanner('Fire Potion armed for next Elite!');
                }}
                className={`px-3.5 py-2 font-display text-xs font-bold disabled:opacity-45 ${
                  potionArmed ? 'mc-btn-emerald' : 'mc-btn text-[#F5D0FE]'
                }`}
              >
                {potionArmed ? 'Potion Armed!' : `Use Fire Potion (${potions})`}
              </button>
            </div>
          </div>
        )}

        {phase === 'playing' && variant === 'interest-cap' && (
          <div className="space-y-4 bg-[#0C0822] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-display text-sm font-bold text-white">
                  Bench Units (Sell before round end to hit 10g breakpoints)
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {benchUnits.length === 0 ? (
                    <span className="font-mono text-[11px] text-indigo-300/70">
                      Bench empty
                    </span>
                  ) : (
                    benchUnits.map((unit, idx) => (
                      <button
                        key={`${unit}-${idx}`}
                        type="button"
                        onClick={() => handleSellBench(idx)}
                        className="mc-btn px-3 py-1.5 font-mono text-[11px] text-[#F5D0FE]"
                      >
                        Sell {unit}
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={gold < 2}
                  onClick={handleRerollTrap}
                  className="mc-btn px-3 py-2 font-display text-xs font-semibold text-rose-300 disabled:opacity-45"
                >
                  Reroll Shop (-2g)
                </button>
                <button
                  type="button"
                  onClick={handleEndEcoRound}
                  className="mc-btn-gold px-3.5 py-2 font-display text-xs font-bold"
                >
                  End Round (+{calculateInterestBonus(gold, 50)}g Interest)
                </button>
                <button
                  type="button"
                  disabled={gold < goal || upgradedPower}
                  onClick={handleBuyTier5}
                  className="mc-btn-emerald px-3.5 py-2 font-display text-xs font-bold disabled:opacity-45"
                >
                  Buy Tier-5 Upgrade ({goal}g)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Live Status */}
      <p className="font-mono text-[11px] text-indigo-100">{banner}</p>
    </div>
  );
}

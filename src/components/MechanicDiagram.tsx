import type { DiagramKind } from '../types/codex';

interface MechanicDiagramProps {
  kind: DiagramKind;
  title: string;
}

export function MechanicDiagram({ kind, title }: MechanicDiagramProps) {
  return (
    <figure className="mc-slot p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <figcaption className="font-display text-sm font-semibold tracking-wide text-indigo-200">
          Pixel Schematic — {title}
        </figcaption>
        <span className="font-mono text-[11px] text-[#FF6B9C] tabular-nums">
          {kind === 'iframe-arc' && 'Hitbox vs. I-Frame Arc'}
          {kind === 'angle-geometry' && 'Corner Sightline Blocks'}
          {kind === 'wave-freeze' && 'Lane Equilibrium Zone'}
          {kind === 'frame-timeline' && 'Frame Advantage Ticks'}
          {kind === 'deck-curve' && 'Draw & Gold Curve'}
          {kind === 'storm-rotation' && 'High-Ground Storm Ring'}
          {kind === 'concave-flank' && 'Squad Arc Flanking'}
          {kind === 'coyote-arc' && 'Coyote Window & Apex'}
        </span>
      </div>

      {kind === 'iframe-arc' && (
        <svg
          viewBox="0 0 480 150"
          shapeRendering="crispEdges"
          className="h-36 w-full border-2 border-[#050312] bg-[#080518]"
          role="img"
          aria-label="Pixel diagram comparing rolling backward along a blade swing versus rolling inward through the arc"
        >
          {/* Voxel Boss Block */}
          <rect x="74" y="54" width="40" height="40" fill="#231A52" stroke="#C084FC" strokeWidth="2" />
          <rect x="82" y="64" width="6" height="6" fill="#FF6B9C" />
          <rect x="100" y="64" width="6" height="6" fill="#FF6B9C" />
          <text x="94" y="86" textAnchor="middle" fill="#F3EFFF" fontSize="9" fontFamily="Silkscreen">
            BOSS
          </text>

          {/* Stepped Pixel Blade Arc */}
          <rect x="128" y="24" width="12" height="12" fill="#FF6B9C" fillOpacity="0.85" />
          <rect x="140" y="36" width="12" height="14" fill="#FF6B9C" fillOpacity="0.85" />
          <rect x="150" y="50" width="12" height="50" fill="#FF6B9C" fillOpacity="0.85" />
          <rect x="140" y="100" width="12" height="14" fill="#FF6B9C" fillOpacity="0.85" />
          <rect x="128" y="114" width="12" height="12" fill="#FF6B9C" fillOpacity="0.85" />
          <text x="174" y="36" fill="#FDA4AF" fontSize="9" fontFamily="Silkscreen">
            BLADE ARC (8F)
          </text>

          {/* Wrong Backward Roll */}
          <rect x="206" y="90" width="16" height="4" fill="#FB7185" />
          <rect x="230" y="94" width="16" height="4" fill="#FB7185" />
          <rect x="254" y="98" width="16" height="4" fill="#FB7185" />
          <rect x="276" y="94" width="12" height="12" fill="#F43F5E" />
          <text x="296" y="104" fill="#FDA4AF" fontSize="9" fontFamily="Silkscreen">
            BACK ROLL HIT
          </text>

          {/* Player Block */}
          <rect x="176" y="62" width="24" height="24" fill="#C084FC" fillOpacity="0.3" stroke="#C084FC" strokeWidth="2" />
          <text x="188" y="77" textAnchor="middle" fill="#F5D0FE" fontSize="8" fontFamily="Silkscreen">
            YOU
          </text>

          {/* Optimal Inward Roll */}
          <rect x="164" y="54" width="12" height="4" fill="#5CE1E6" />
          <rect x="152" y="50" width="12" height="4" fill="#5CE1E6" />
          <rect x="134" y="42" width="14" height="14" fill="#0891B2" stroke="#67E8F9" strokeWidth="2" />
          <text x="214" y="64" fill="#5CE1E6" fontSize="9" fontFamily="Silkscreen">
            INWARD ROLL (2F)
          </text>
        </svg>
      )}

      {kind === 'angle-geometry' && (
        <svg
          viewBox="0 0 480 150"
          shapeRendering="crispEdges"
          className="h-36 w-full border-2 border-[#050312] bg-[#080518]"
          role="img"
          aria-label="Pixel diagram showing why a player standing farther from cover spots an opponent first"
        >
          {/* Cobble Wall Blocks */}
          <rect x="196" y="66" width="36" height="36" fill="#231A52" stroke="#7C3AED" strokeWidth="2" />
          <rect x="232" y="66" width="36" height="36" fill="#231A52" stroke="#7C3AED" strokeWidth="2" />
          <rect x="196" y="102" width="36" height="42" fill="#18123B" stroke="#7C3AED" strokeWidth="2" />
          <rect x="232" y="102" width="36" height="42" fill="#18123B" stroke="#7C3AED" strokeWidth="2" />
          <text x="232" y="110" textAnchor="middle" fill="#C4B5FD" fontSize="9" fontFamily="Silkscreen">
            STONE WALL
          </text>

          {/* Far Defender */}
          <rect x="58" y="36" width="24" height="24" fill="#0891B2" fillOpacity="0.3" stroke="#5CE1E6" strokeWidth="2" />
          <text x="70" y="51" textAnchor="middle" fill="#5CE1E6" fontSize="8" fontFamily="Silkscreen">
            FAR
          </text>

          {/* Near Peeker */}
          <rect x="276" y="72" width="24" height="24" fill="#F43F5E" fillOpacity="0.28" stroke="#FB7185" strokeWidth="2" />
          <text x="288" y="87" textAnchor="middle" fill="#FDA4AF" fontSize="8" fontFamily="Silkscreen">
            NEAR
          </text>

          {/* Stepped Pixel Sightline */}
          <line x1="82" y1="48" x2="364" y2="82" stroke="#FF6B9C" strokeWidth="2" strokeDasharray="6 4" />
          <text x="102" y="30" fill="#FF6B9C" fontSize="9" fontFamily="Silkscreen">
            FAR SEES SHOULDER FIRST
          </text>
          <text x="308" y="106" fill="#FDA4AF" fontSize="9" fontFamily="Silkscreen">
            NEAR BLOCKED
          </text>
        </svg>
      )}

      {kind === 'wave-freeze' && (
        <svg
          viewBox="0 0 480 150"
          shapeRendering="crispEdges"
          className="h-36 w-full border-2 border-[#050312] bg-[#080518]"
          role="img"
          aria-label="Pixel lane diagram highlighting the safe freeze zone outside friendly turret attack range"
        >
          <rect x="28" y="74" width="424" height="12" fill="#231A52" />
          {/* Friendly Turret Block */}
          <rect x="44" y="52" width="28" height="52" fill="#151034" stroke="#5CE1E6" strokeWidth="2" />
          <text x="58" y="81" textAnchor="middle" fill="#5CE1E6" fontSize="9" fontFamily="Silkscreen">
            T1
          </text>

          {/* Turret Range Line */}
          <line x1="146" y1="22" x2="146" y2="132" stroke="#5CE1E6" strokeWidth="2" strokeDasharray="6 4" />
          <text x="90" y="28" fill="#5CE1E6" fontSize="9" fontFamily="Silkscreen">
            TOWER RANGE
          </text>

          {/* Freeze Zone Box */}
          <rect x="164" y="56" width="88" height="44" fill="#C084FC" fillOpacity="0.22" stroke="#C084FC" strokeWidth="2" />
          <text x="208" y="81" textAnchor="middle" fill="#F5D0FE" fontSize="9" fontFamily="Silkscreen">
            FREEZE
          </text>

          {/* Caster Pixel Blocks */}
          <rect x="268" y="64" width="10" height="10" fill="#FF6B9C" />
          <rect x="284" y="74" width="10" height="10" fill="#FF6B9C" />
          <rect x="268" y="84" width="10" height="10" fill="#FF6B9C" />
          <text x="304" y="82" fill="#FDA4AF" fontSize="9" fontFamily="Silkscreen">
            3-4 CASTERS
          </text>
        </svg>
      )}

      {kind === 'frame-timeline' && (
        <svg
          viewBox="0 0 480 150"
          shapeRendering="crispEdges"
          className="h-36 w-full border-2 border-[#050312] bg-[#080518]"
          role="img"
          aria-label="Pixel frame timeline illustrating startup advantage and counter-hit gap"
        >
          <text x="20" y="46" fill="#C4B5FD" fontSize="9" fontFamily="Silkscreen">
            P1 (+2F)
          </text>
          <rect x="130" y="30" width="68" height="22" fill="#0891B2" fillOpacity="0.3" stroke="#5CE1E6" strokeWidth="2" />
          <text x="164" y="44" textAnchor="middle" fill="#5CE1E6" fontSize="8" fontFamily="Silkscreen">
            +2 ADV
          </text>
          <rect x="204" y="30" width="112" height="22" fill="#C084FC" fillOpacity="0.28" stroke="#C084FC" strokeWidth="2" />
          <text x="260" y="44" textAnchor="middle" fill="#F5D0FE" fontSize="8" fontFamily="Silkscreen">
            5F MEDIUM
          </text>

          <text x="20" y="96" fill="#C4B5FD" fontSize="9" fontFamily="Silkscreen">
            DEFENDER
          </text>
          <rect x="130" y="80" width="96" height="22" fill="#1D1645" stroke="#7C3AED" strokeWidth="2" />
          <text x="178" y="94" textAnchor="middle" fill="#C4B5FD" fontSize="8" fontFamily="Silkscreen">
            BLOCKSTUN
          </text>
          <rect x="232" y="80" width="106" height="22" fill="#F43F5E" fillOpacity="0.28" stroke="#FB7185" strokeWidth="2" />
          <text x="285" y="94" textAnchor="middle" fill="#FDA4AF" fontSize="8" fontFamily="Silkscreen">
            4F JAB LOSES
          </text>

          <line x1="316" y1="20" x2="316" y2="112" stroke="#FF6B9C" strokeWidth="2" strokeDasharray="4 4" />
          <text x="326" y="132" fill="#FF6B9C" fontSize="8" fontFamily="Silkscreen">
            COUNTER HIT 1F FASTER
          </text>
        </svg>
      )}

      {kind === 'deck-curve' && (
        <svg
          viewBox="0 0 480 150"
          shapeRendering="crispEdges"
          className="h-36 w-full border-2 border-[#050312] bg-[#080518]"
          role="img"
          aria-label="Pixel bar chart comparing tight 18-card cycle consistency against bloated 34-card decks"
        >
          <line x1="44" y1="118" x2="440" y2="118" stroke="#4B399E" strokeWidth="2" />
          <line x1="44" y1="22" x2="44" y2="118" stroke="#4B399E" strokeWidth="2" />

          {/* Lean Deck Stepped Pixel Curve */}
          <polyline
            points="44,110 92,110 92,76 156,76 156,48 230,48 230,32 420,32"
            fill="none"
            stroke="#5CE1E6"
            strokeWidth="3"
          />
          <text x="242" y="24" fill="#5CE1E6" fontSize="8" fontFamily="Silkscreen">
            LEAN 18-22 CARD CYCLE
          </text>

          {/* Bloated Deck Stepped Pixel Curve */}
          <polyline
            points="44,114 140,114 140,98 240,98 240,82 340,82 340,68 420,68"
            fill="none"
            stroke="#FF6B9C"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          <text x="232" y="106" fill="#FDA4AF" fontSize="8" fontFamily="Silkscreen">
            BLOATED 34+ DECK
          </text>
          <text x="430" y="136" textAnchor="end" fill="#C4B5FD" fontSize="8" fontFamily="Silkscreen">
            TURN 1 → TURN 5
          </text>
        </svg>
      )}

      {kind === 'storm-rotation' && (
        <svg
          viewBox="0 0 480 150"
          shapeRendering="crispEdges"
          className="h-36 w-full border-2 border-[#050312] bg-[#080518]"
          role="img"
          aria-label="Pixel diagram showing early high-ground ridge rotation ahead of a closing storm ring"
        >
          {/* Shrinking Storm Ring */}
          <rect x="26" y="18" width="428" height="114" fill="none" stroke="#FF6B9C" strokeWidth="2" strokeDasharray="6 4" />
          <text x="40" y="34" fill="#FF6B9C" fontSize="8" fontFamily="Silkscreen">
            STORM BOUNDARY
          </text>

          {/* Elevated Ridge */}
          <rect x="190" y="42" width="110" height="58" fill="#231A52" stroke="#C084FC" strokeWidth="2" />
          <text x="245" y="74" textAnchor="middle" fill="#F5D0FE" fontSize="9" fontFamily="Silkscreen">
            HIGH RIDGE
          </text>

          {/* Player Rotating Early */}
          <rect x="78" y="88" width="16" height="16" fill="#0891B2" stroke="#5CE1E6" strokeWidth="2" />
          <polyline points="98,96 144,96 144,72 184,72" fill="none" stroke="#5CE1E6" strokeWidth="3" />
          <text x="58" y="122" fill="#5CE1E6" fontSize="8" fontFamily="Silkscreen">
            EARLY ROTATE
          </text>

          {/* Late Edge Runner */}
          <rect x="372" y="86" width="16" height="16" fill="#9F1239" stroke="#FB7185" strokeWidth="2" />
          <text x="344" y="122" fill="#FDA4AF" fontSize="8" fontFamily="Silkscreen">
            PINNED LATE
          </text>
        </svg>
      )}

      {kind === 'concave-flank' && (
        <svg
          viewBox="0 0 480 150"
          shapeRendering="crispEdges"
          className="h-36 w-full border-2 border-[#050312] bg-[#080518]"
          role="img"
          aria-label="Pixel diagram comparing a wide concave squad firing arc against a clumped enemy ball"
        >
          {/* Clumped Enemy Ball */}
          <rect x="218" y="34" width="14" height="14" fill="#FF6B9C" />
          <rect x="236" y="30" width="14" height="14" fill="#FF6B9C" />
          <rect x="252" y="38" width="14" height="14" fill="#FF6B9C" />
          <rect x="228" y="52" width="14" height="14" fill="#FB7185" />
          <text x="242" y="22" textAnchor="middle" fill="#FDA4AF" fontSize="8" fontFamily="Silkscreen">
            CLUMPED ENEMY
          </text>

          {/* Wide Concave Squad */}
          <rect x="104" y="84" width="14" height="14" fill="#5CE1E6" />
          <rect x="164" y="102" width="14" height="14" fill="#5CE1E6" />
          <rect x="234" y="110" width="14" height="14" fill="#5CE1E6" />
          <rect x="304" y="102" width="14" height="14" fill="#5CE1E6" />
          <rect x="364" y="84" width="14" height="14" fill="#5CE1E6" />

          {/* Converging Firing Lines */}
          <line x1="118" y1="84" x2="225" y2="50" stroke="#5CE1E6" strokeWidth="2" strokeDasharray="4 4" />
          <line x1="241" y1="110" x2="241" y2="66" stroke="#5CE1E6" strokeWidth="2" strokeDasharray="4 4" />
          <line x1="364" y1="84" x2="262" y2="50" stroke="#5CE1E6" strokeWidth="2" strokeDasharray="4 4" />
          <text x="240" y="138" textAnchor="middle" fill="#5CE1E6" fontSize="8" fontFamily="Silkscreen">
            120° CONCAVE FOCUS FIRE
          </text>
        </svg>
      )}

      {kind === 'coyote-arc' && (
        <svg
          viewBox="0 0 480 150"
          shapeRendering="crispEdges"
          className="h-36 w-full border-2 border-[#050312] bg-[#080518]"
          role="img"
          aria-label="Pixel diagram showing ledge coyote grace window and variable jump arc under overhead spikes"
        >
          {/* Left Sky Platform */}
          <rect x="32" y="96" width="110" height="24" fill="#231A52" stroke="#C084FC" strokeWidth="2" />
          {/* Coyote Grace Extension */}
          <rect x="142" y="96" width="28" height="8" fill="#5CE1E6" fillOpacity="0.4" stroke="#5CE1E6" strokeWidth="1" />
          <text x="156" y="128" textAnchor="middle" fill="#5CE1E6" fontSize="8" fontFamily="Silkscreen">
            COYOTE 100MS
          </text>

          {/* Overhead Spike Ceiling */}
          <rect x="200" y="20" width="96" height="20" fill="#9F1239" stroke="#FB7185" strokeWidth="2" />
          <text x="248" y="34" textAnchor="middle" fill="#FFE4E6" fontSize="8" fontFamily="Silkscreen">
            SPIKE CEILING
          </text>

          {/* Jump Arc */}
          <polyline
            points="160,92 195,56 260,56 320,92"
            fill="none"
            stroke="#5CE1E6"
            strokeWidth="3"
          />

          {/* Right Sky Platform */}
          <rect x="316" y="96" width="128" height="24" fill="#231A52" stroke="#C084FC" strokeWidth="2" />
          <text x="380" y="112" textAnchor="middle" fill="#F5D0FE" fontSize="8" fontFamily="Silkscreen">
            SAFE LANDING
          </text>
        </svg>
      )}
    </figure>
  );
}

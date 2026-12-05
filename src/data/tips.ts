import type { GameGenre, GameTip } from '../types/codex';

export const HERO_ARTWORK_SRC = '/src/assets/images/mc_hero_citadel_1796399920266.jpg';

export const GENRE_ARTWORK: Record<GameGenre, string> = {
  'Action RPG': '/src/assets/images/mc_genre_rpg_1796399921010.jpg',
  'Tactical FPS': '/src/assets/images/mc_genre_fps_1796399920461.jpg',
  MOBA: '/src/assets/images/mc_genre_strategy_1796399920844.jpg',
  Fighting: '/src/assets/images/mc_genre_rpg_1796399921010.jpg',
  Roguelike: '/src/assets/images/mc_genre_strategy_1796399920844.jpg',
  'Battle Royale': '/src/assets/images/mc_genre_fps_1796399920461.jpg',
  RTS: '/src/assets/images/mc_genre_strategy_1796399920844.jpg',
  Platformer: '/src/assets/images/mc_hero_citadel_1796399920266.jpg',
};

export const GENRES: GameGenre[] = [
  'Action RPG',
  'Tactical FPS',
  'MOBA',
  'Fighting',
  'Roguelike',
  'Battle Royale',
  'RTS',
  'Platformer',
];

export const GAME_TIPS: GameTip[] = [
  {
    id: 'rpg-dodge-inward',
    index: '01',
    title: 'Dodge Into Active Blade Arcs',
    genre: 'Action RPG',
    difficulty: 'Foundations',
    readTime: '3 min drill',
    impact: 'Boss Survival',
    summary:
      'Rolling opposite the direction of an enemy sweep cuts hitbox overlap down to a couple of frames and leaves you positioned behind their flank for a safe counter.',
    steps: [
      'Watch the boss shoulder or elbow rather than the weapon tip to read the release frame.',
      'Push your directional input forward-left or forward-right toward the swinging arm.',
      'Trigger dodge just as the weapon transitions from windup pause into forward acceleration.',
      'Use the recovery window at the boss flank for a single light attack or stamina regen.',
    ],
    commonMistake:
      'Rolling straight backward keeps your hurtbox traveling along the arc of wide horizontal sweeps and catches you when invulnerability ends.',
    drill:
      'Enter an early boss arena without attacking for 90 seconds. Survive purely by rolling inward past every horizontal swing.',
    inputs: ['L-Stick Forward', 'Space / B'],
    metrics: [
      { label: 'Invulnerability', value: '13 frames' },
      { label: 'Overlap Saved', value: '62%' },
      { label: 'Counter Window', value: '1.2 sec' },
    ],
    diagramKind: 'iframe-arc',
    drillChallenge: {
      question:
        'A boss winds up a wide horizontal cleave from your right to your left. Which dodge direction minimizes hitbox overlap?',
      options: [
        'Roll forward-right into the oncoming blade',
        'Roll straight backward away from the boss',
        'Roll left along the blade travel path',
      ],
      correctIndex: 0,
      explanation:
        'Moving opposite the blade arc passes your hurtbox cleanly through the active hitbox during your earliest invulnerability frames.',
    },
    simConfig: {
      variant: 'dodge-inward',
      objectiveLabel: 'Evade 3 blade sweeps by dodging inward',
      controlsHint: 'WASD / Arrows Move · Space Roll Inward · J Counter',
      standardGoal: 3,
      hardGoal: 5,
      nightmareGoal: 7,
      standardDurationSec: 32,
      hardDurationSec: 28,
      nightmareDurationSec: 24,
      timeAttackGoal: 6,
      timeAttackSec: 20,
      cameraLabel: '3rd-Person Chase Cam',
    },
  },
  {
    id: 'rpg-stamina-buffer',
    index: '02',
    title: 'Reserve a Twenty-Percent Stamina Floor',
    genre: 'Action RPG',
    difficulty: 'Foundations',
    readTime: '2 min drill',
    impact: 'Resource Control',
    summary:
      'Never spend your last sliver of stamina on a greedy combo finisher. Keeping one dodge worth of stamina prevents the slow exhaustion penalty.',
    steps: [
      'Identify the exact stamina cost of one standard dodge roll in your current build.',
      'Stop your attack string one hit earlier whenever your bar drops near that threshold.',
      'Release block between enemy swings because holding guard cuts stamina regeneration by over half.',
    ],
    commonMistake:
      'Draining stamina into negative territory forces a brief lockout where neither dodge nor sprint responds to input.',
    drill:
      'Clear three elite enemies in a row while never letting your stamina bar hit zero once.',
    inputs: ['R1', 'R1', 'Release Guard'],
    metrics: [
      { label: 'Safe Floor', value: '20% bar' },
      { label: 'Guard Penalty', value: '-65% regen' },
      { label: 'Punish Risk', value: 'High at 0%' },
    ],
    diagramKind: 'iframe-arc',
    drillChallenge: {
      question:
        'Between two slow boss combos, your stamina is at 30% and you are holding your shield up. What restores stamina fastest?',
      options: [
        'Drop guard for one second while strafing',
        'Keep guard raised and walk backward',
        'Spend remaining stamina on a jump attack',
      ],
      correctIndex: 0,
      explanation:
        'Lowering your shield immediately restores full stamina regeneration speed so you can roll or block the next string.',
    },
    simConfig: {
      variant: 'stamina-floor',
      objectiveLabel: 'Land 4 counters without hitting 0% stamina',
      controlsHint: 'J Attack · Hold Shift Guard · Release to Regen',
      standardGoal: 4,
      hardGoal: 6,
      nightmareGoal: 8,
      standardDurationSec: 32,
      hardDurationSec: 28,
      nightmareDurationSec: 24,
      timeAttackGoal: 7,
      timeAttackSec: 22,
      cameraLabel: '3rd-Person Chase Cam',
    },
  },
  {
    id: 'rpg-poise-pressure',
    index: '03',
    title: 'Chain Heavy Stagger Windows Over Chip Damage',
    genre: 'Action RPG',
    difficulty: 'Advanced',
    readTime: '4 min drill',
    impact: 'Damage Output',
    summary:
      'Boss posture bars regenerate rapidly if left untouched for six seconds. Quick throwing knives or jumping heavies reset that decay timer while you reposition.',
    steps: [
      'Count enemy posture decay: after roughly 5 to 6 seconds without hits, stagger buildup drops fast.',
      'Toss a quick ranged consumable or dash-poke if a boss leaps out of melee range.',
      'Prioritize charged heavy attacks or jump attacks during long boss recovery animations.',
    ],
    commonMistake:
      'Backing off to heal for eight seconds lets the hidden posture meter reset to zero, wasting half a phase of pressure.',
    drill:
      'Use throwing darts between boss jump-aways in one encounter to land a stance break within 45 seconds.',
    inputs: ['Lock-On', 'Forward + R2'],
    metrics: [
      { label: 'Decay Delay', value: '5.5 sec' },
      { label: 'Crit Multiplier', value: '2.4x dmg' },
      { label: 'Heavy Ratio', value: '3x posture' },
    ],
    diagramKind: 'iframe-arc',
    drillChallenge: {
      question:
        'A boss leaps across the arena right before breaking stance, and you are at full HP. What keeps your stagger buildup alive?',
      options: [
        'Hit them with a fast ranged dart before 5 seconds pass',
        'Wait patiently in the center for them to return',
        'Re-buff your weapon twice',
      ],
      correctIndex: 0,
      explanation:
        'Even 1 point of ranged chip damage resets the posture decay timer so your prior heavy hits are preserved.',
    },
    simConfig: {
      variant: 'stagger-reset',
      objectiveLabel: 'Fill boss stagger bar before decay resets it',
      controlsHint: 'K Heavy Strike (Close) · F Quick Dart (Far)',
      standardGoal: 100,
      hardGoal: 100,
      nightmareGoal: 100,
      standardDurationSec: 30,
      hardDurationSec: 24,
      nightmareDurationSec: 18,
      timeAttackGoal: 100,
      timeAttackSec: 16,
      cameraLabel: '3rd-Person Boss Cam',
    },
  },
  {
    id: 'fps-head-level',
    index: '04',
    title: 'Anchor Crosshair to Architectural Head Lines',
    genre: 'Tactical FPS',
    difficulty: 'Foundations',
    readTime: '3 min drill',
    impact: 'First-Shot Accuracy',
    summary:
      'Vertical mouse corrections take far longer than horizontal clicks. Use doorframes, crate tops, and wall trim lines to hold permanent head elevation.',
    steps: [
      'Find consistent map cues—horizontal wall seams or box edges—that match standing head height.',
      'Pre-aim the next angle behind the wall before you strafe past the corner.',
      'Adjust slightly wider off the corner if you expect the defender to wide-swing rather than hold tight.',
    ],
    commonMistake:
      'Looking slightly downward while rotating between sites forces a diagonal flick every time an opponent appears.',
    drill:
      'Play one five-minute deathmatch round focusing purely on keeping your crosshair level with map trim lines while moving.',
    inputs: ['A / D', 'Mouse1'],
    metrics: [
      { label: 'Reaction Saved', value: '180 ms' },
      { label: 'Head Multiplier', value: '4.0x dmg' },
      { label: 'Corner Buffer', value: '0.4 m' },
    ],
    diagramKind: 'angle-geometry',
    drillChallenge: {
      question:
        'You expect an enemy to swing fast around a corner rather than crouch-hold tight to the wall. Where should your crosshair sit?',
      options: [
        'Slightly off the wall edge at head height',
        'Pressed directly onto the corner pixel',
        'At chest height on the floor line',
      ],
      correctIndex: 0,
      explanation:
        'Leaving a small reaction buffer off the wall lets a swinging target walk straight into your crosshair without over-flicking.',
    },
    simConfig: {
      variant: 'head-level',
      objectiveLabel: 'Score 4 head-height eliminations before time expires',
      controlsHint: 'Move Mouse Aim · Click Fire',
      standardGoal: 4,
      hardGoal: 6,
      nightmareGoal: 8,
      standardDurationSec: 25,
      hardDurationSec: 20,
      nightmareDurationSec: 16,
      timeAttackGoal: 7,
      timeAttackSec: 15,
      cameraLabel: '1st-Person Sightline',
    },
  },
  {
    id: 'fps-angle-geometry',
    index: '05',
    title: 'Respect Distance-to-Cover Angle Geometry',
    genre: 'Tactical FPS',
    difficulty: 'Intermediate',
    readTime: '3 min drill',
    impact: 'Duel Advantage',
    summary:
      'The player standing farther from the corner sees the opponent’s shoulder before the close player can see them at all.',
    steps: [
      'When holding a static angle, back up as far from the doorway or pillar as the room allows.',
      'If forced to peek from close to a wall, use a fast wide-swing or utility flash rather than slow-walking.',
      'Slice multi-angle rooms one slice at a time so only one sightline is exposed per step.',
    ],
    commonMistake:
      'Crouch-walking right against a wall corner exposes half your torso on the enemy’s screen before your camera clears the edge.',
    drill:
      'Walk through an empty custom map and practice clearing three-angle sites by exposing only one sliver at a time.',
    inputs: ['Step Back', 'Slice Angle', 'A + D'],
    metrics: [
      { label: 'Vision Lead', value: 'Up to 140 ms' },
      { label: 'Close Penalty', value: 'High' },
      { label: 'Slice Arc', value: '15 deg' },
    ],
    diagramKind: 'angle-geometry',
    drillChallenge: {
      question:
        'Two players peek the same box corner at the same speed. Player A is 1 meter from the box; Player B is 9 meters back. Who spots the other first?',
      options: [
        'Player B (9 meters back)',
        'Player A (1 meter close)',
        'Both spot each other identically',
      ],
      correctIndex: 0,
      explanation:
        'Perspective geometry gives the player farther from the corner a wider line of sight past the edge before their own center reveals.',
    },
    simConfig: {
      variant: 'angle-geometry',
      objectiveLabel: 'Step back from cover & win 4 angle peeks',
      controlsHint: 'W/S Distance From Cover · A/D Slice · Click Fire',
      standardGoal: 4,
      hardGoal: 5,
      nightmareGoal: 7,
      standardDurationSec: 28,
      hardDurationSec: 22,
      nightmareDurationSec: 18,
      timeAttackGoal: 6,
      timeAttackSec: 18,
      cameraLabel: '1st-Person Sightline',
    },
  },
  {
    id: 'fps-counter-strafe',
    index: '06',
    title: 'Deadzone Counter-Strafing for Instant Reset',
    genre: 'Tactical FPS',
    difficulty: 'Expert',
    readTime: '4 min drill',
    impact: 'Movement Precision',
    summary:
      'Tapping the opposite movement key cancels momentum faster than simply releasing your key, snapping weapon spread to zero on the exact frame you fire.',
    steps: [
      'Strafe out of cover with A or D without touching W or S.',
      'Release the active key and briefly tap the opposite strafe key to brake velocity to zero.',
      'Fire a controlled 2-bullet burst at the exact zero-velocity crossing before sliding back to cover.',
    ],
    commonMistake:
      'Holding W + D diagonally makes counter-strafing inconsistent and widens your movement accuracy penalty.',
    drill:
      'Enable movement error on your crosshair in practice mode and hit ten consecutive stationary targets while strafing left and right.',
    inputs: ['Hold D', 'Tap A', 'Fire Burst'],
    metrics: [
      { label: 'Stop Time', value: '65 ms' },
      { label: 'Coast Time', value: '210 ms' },
      { label: 'Burst Size', value: '2 rounds' },
    ],
    diagramKind: 'angle-geometry',
    drillChallenge: {
      question:
        'Why should you avoid holding W while peeking a lateral corner in a tactical shooter?',
      options: [
        'Diagonal velocity requires two counter-inputs and slows your lateral swing',
        'W disables headshot multipliers',
        'W increases recoil per bullet',
      ],
      correctIndex: 0,
      explanation:
        'Pure A/D strafes move at maximum horizontal speed relative to the defender and can be braked cleanly with one opposite tap.',
    },
    simConfig: {
      variant: 'counter-strafe',
      objectiveLabel: 'Land 4 zero-velocity counter-strafe shots',
      controlsHint: 'A / D Strafe · Tap Opposite Key to Stop · Click Shoot',
      standardGoal: 4,
      hardGoal: 6,
      nightmareGoal: 8,
      standardDurationSec: 28,
      hardDurationSec: 22,
      nightmareDurationSec: 18,
      timeAttackGoal: 7,
      timeAttackSec: 18,
      cameraLabel: '1st-Person Sightline',
    },
  },
  {
    id: 'moba-wave-freeze',
    index: '07',
    title: 'Three-Caster Wave Freeze Outside Tower Range',
    genre: 'MOBA',
    difficulty: 'Intermediate',
    readTime: '4 min drill',
    impact: 'Gold & XP Denial',
    summary:
      'Holding three to four extra enemy caster minions just outside your turret locks the wave in place, forcing opponents to overextend for every last hit.',
    steps: [
      'Wait for the enemy wave to push toward your side without spamming area abilities.',
      'Tank the surviving 3 to 4 enemy caster minions briefly in front of your turret range until your next wave arrives.',
      'Last-hit only on the final frame of each minion’s HP bar so the equilibrium never pushes outward.',
    ],
    commonMistake:
      'Letting enemy minions walk inside turret aggro range kills them rapidly and bounces the wave back toward safety for the enemy.',
    drill:
      'Practice holding a wave freeze for three consecutive minion waves in a solo lane without letting turret shots hit a single caster.',
    inputs: ['S (Stop)', 'Right Click'],
    metrics: [
      { label: 'Caster Buffer', value: '3–4 units' },
      { label: 'XP Lead', value: '+1.5 levels' },
      { label: 'Gank Safety', value: 'High' },
    ],
    diagramKind: 'wave-freeze',
    drillChallenge: {
      question:
        'Your enemy wave has 4 extra caster minions walking toward your tower. Where should you pause them to keep a freeze?',
      options: [
        'Just outside tower attack range until your wave meets them',
        'Directly underneath your tower',
        'In the middle of the river',
      ],
      correctIndex: 0,
      explanation:
        'Keeping them outside tower fire prevents fast tower clears and anchors the clash near your safe zone.',
    },
    simConfig: {
      variant: 'wave-freeze',
      objectiveLabel: 'Hold 3–4 casters outside tower range for 12s',
      controlsHint: 'Click Minion to Trim · S / Hold Freeze Zone',
      standardGoal: 12,
      hardGoal: 16,
      nightmareGoal: 20,
      standardDurationSec: 26,
      hardDurationSec: 26,
      nightmareDurationSec: 28,
      timeAttackGoal: 14,
      timeAttackSec: 20,
      cameraLabel: 'Isometric Lane Cam',
    },
  },
  {
    id: 'moba-minimap-cadence',
    index: '08',
    title: 'Three-Second Minimap Glance Rhythm',
    genre: 'MOBA',
    difficulty: 'Foundations',
    readTime: '2 min drill',
    impact: 'Map Awareness',
    summary:
      'Tying a half-second minimap check to every last-hit turns macro awareness into an automatic reflex rather than a conscious chore.',
    steps: [
      'Between auto-attack windups on minions, flick your eyes to the minimap for half a second.',
      'Count visible enemy icons: if fewer than four are shown, assume the missing ones are pathing toward the most pushed lane.',
      'Track the enemy jungler’s starting buff side to predict their first gank window around minute three.',
    ],
    commonMistake:
      'Checking the map only after taking damage or seeing an enemy step out of river brush leaves zero time to retreat.',
    drill:
      'Play one match saying aloud where the enemy jungler was last spotted every time a cannon wave arrives.',
    inputs: ['Last Hit', 'Map Glance'],
    metrics: [
      { label: 'Cadence', value: 'Every 3–4s' },
      { label: 'Glance Time', value: '0.4 sec' },
      { label: 'Gank Window', value: '3:15 mark' },
    ],
    diagramKind: 'wave-freeze',
    drillChallenge: {
      question:
        'You are pushing your lane past the river line and only two enemies are visible on the minimap. What is the disciplined read?',
      options: [
        'Drop wards and step back until threats appear elsewhere',
        'All-in your lane opponent immediately',
        'Use your escape dash to clear casters faster',
      ],
      correctIndex: 0,
      explanation:
        'Missing map icons combined with an overextended lane state is the highest-probability setup for a multi-player collapse.',
    },
    simConfig: {
      variant: 'map-glance',
      objectiveLabel: 'Last-hit 4 minions & ping missing jungler 3 times',
      controlsHint: 'Click Low Minions · Press G / Ping When Jungler Vanishes',
      standardGoal: 3,
      hardGoal: 4,
      nightmareGoal: 6,
      standardDurationSec: 28,
      hardDurationSec: 24,
      nightmareDurationSec: 20,
      timeAttackGoal: 5,
      timeAttackSec: 18,
      cameraLabel: 'Isometric Lane Cam',
    },
  },
  {
    id: 'moba-objective-setup',
    index: '09',
    title: 'Forty-Five Second Objective Setup Window',
    genre: 'MOBA',
    difficulty: 'Advanced',
    readTime: '3 min drill',
    impact: 'Objective Control',
    summary:
      'Major objectives are won forty-five seconds before they spawn through base resets, wave shoves, and choke-point vision—not by face-checking at 0:00.',
    steps: [
      'Recall at 60 seconds remaining so you arrive with fresh items and full wards by 45 seconds.',
      'Shove the adjacent lane wave first so enemies must choose between losing farm or contesting blind.',
      'Sweep and place deep wards along the enemy entry chokes rather than inside the objective pit.',
    ],
    commonMistake:
      'Recalling with 15 seconds left on the spawn timer hands over every bush and forces your team to walk through blind chokes.',
    drill:
      'Ping objective timers at 1:00 remaining in your next three games and clear at least two enemy wards before spawn.',
    inputs: ['B (Recall)', 'Sweep Choke', 'Ping 1:00'],
    metrics: [
      { label: 'Recall Mark', value: '-60 sec' },
      { label: 'Arrival Mark', value: '-40 sec' },
      { label: 'Ward Placement', value: 'Entry chokes' },
    ],
    diagramKind: 'wave-freeze',
    drillChallenge: {
      question:
        'With 40 seconds before a major neutral objective spawns, where do your wards give the highest tactical value?',
      options: [
        'Along the enemy’s approach paths and jungle chokes',
        'Stacked inside the empty objective pit',
        'Behind your own outer tower',
      ],
      correctIndex: 0,
      explanation:
        'Spotting enemy rotation routes early lets your team catch isolated targets or disengage cleanly before a coinflip fight.',
    },
    simConfig: {
      variant: 'objective-setup',
      objectiveLabel: 'Reset, shove wave & ward 3 choke nodes before spawn',
      controlsHint: 'Click Base Reset, Wave Shove & Entry Choke Ward Slots',
      standardGoal: 3,
      hardGoal: 4,
      nightmareGoal: 5,
      standardDurationSec: 22,
      hardDurationSec: 16,
      nightmareDurationSec: 13,
      timeAttackGoal: 4,
      timeAttackSec: 12,
      cameraLabel: 'Isometric Pit Cam',
    },
  },
  {
    id: 'fight-hit-confirm',
    index: '10',
    title: 'Two-Hit Confirm Before Special Cancels',
    genre: 'Fighting',
    difficulty: 'Foundations',
    readTime: '3 min drill',
    impact: 'Safety on Block',
    summary:
      'Never blindly cancel a poke into an unsafe special move. Use two fast normal attacks to buy 250ms of human reaction time to confirm hit or block.',
    steps: [
      'Chain two fast lights or a medium-into-medium target combo.',
      'Watch the hitspark color and listen for the impact sound during the second hit.',
      'Cancel into your damaging launcher only on hit; end with a safe pushback normal if blocked.',
    ],
    commonMistake:
      'Dialing an entire combo string from muscle memory gets you full-punished every time the opponent holds back.',
    drill:
      'Set the training dummy guard to Random and practice converting hits while stopping safely on blocks twenty times cleanly.',
    inputs: ['L', 'L', 'Confirm -> Special'],
    metrics: [
      { label: 'Confirm Window', value: '240 ms' },
      { label: 'On-Block Risk', value: '-12f unsafe' },
      { label: 'Safe Stop', value: '-2f neutral' },
    ],
    diagramKind: 'frame-timeline',
    drillChallenge: {
      question:
        'Why do strong players chain two light attacks before committing to a special move?',
      options: [
        'Two hits provide enough visual reaction time to verify hit vs. block',
        'Special moves deal zero damage after one hit',
        'Light attacks bypass throw invulnerability',
      ],
      correctIndex: 0,
      explanation:
        'A single light attack is faster than human visual reaction (~200ms); chaining two lights creates a reliable hit-confirm window.',
    },
    simConfig: {
      variant: 'hit-confirm',
      objectiveLabel: 'Complete 3 clean hit-confirms (cancel on Hit, stop on Block)',
      controlsHint: 'J Light · J Light · L Special (Hit) or Back (Block)',
      standardGoal: 3,
      hardGoal: 5,
      nightmareGoal: 7,
      standardDurationSec: 30,
      hardDurationSec: 24,
      nightmareDurationSec: 20,
      timeAttackGoal: 6,
      timeAttackSec: 18,
      cameraLabel: '2.5D Dojo Stage Cam',
    },
  },
  {
    id: 'fight-frame-trap',
    index: '11',
    title: 'Create Three-Frame Traps From Plus Pressure',
    genre: 'Fighting',
    difficulty: 'Intermediate',
    readTime: '3 min drill',
    impact: 'Counter-Hit Damage',
    summary:
      'Leaving an intentional two-to-four frame gap after a plus-on-block attack beats opponents mashing their fastest button while remaining safe against reversals.',
    steps: [
      'Check training frame data for a button that leaves you +2 or +3 on block.',
      'Follow it with a fast 5-frame or 6-frame medium attack—the gap is 2 to 4 frames.',
      'Opponents pressing their 4-frame jab get counter-hit cleanly into full combo conversion.',
    ],
    commonMistake:
      'Repeating zero-gap blockstrings pushes yourself out without ever punishing opponents who mash out of pressure.',
    drill:
      'Program the training dummy to mash its fastest jab on block and land ten clean counter-hit frame traps.',
    inputs: ['+2 Move', 'Slight Delay', 'Medium'],
    metrics: [
      { label: 'Advantage', value: '+2 to +3f' },
      { label: 'Gap Width', value: '2–4 frames' },
      { label: 'Counter Bonus', value: '+2f hitstun' },
    ],
    diagramKind: 'frame-timeline',
    drillChallenge: {
      question:
        'You are +2 on block and press a 5-frame attack while the defender mashes a 4-frame jab. Who wins the exchange?',
      options: [
        'Your 5-frame attack hits 1 frame earlier for a counter-hit',
        'The defender’s 4-frame jab interrupts you',
        'Both attacks clash evenly',
      ],
      correctIndex: 0,
      explanation:
        'Because you recover 2 frames sooner, your 5-frame startup becomes effectively frame 3 against their frame 4 jab.',
    },
    simConfig: {
      variant: 'frame-trap',
      objectiveLabel: 'Land 3 counter-hit frame traps inside the 3-frame gap',
      controlsHint: 'J (+2 Setup) · Wait for Cyan Gap · K Medium Trap',
      standardGoal: 3,
      hardGoal: 5,
      nightmareGoal: 7,
      standardDurationSec: 30,
      hardDurationSec: 24,
      nightmareDurationSec: 20,
      timeAttackGoal: 6,
      timeAttackSec: 18,
      cameraLabel: '2.5D Dojo Stage Cam',
    },
  },
  {
    id: 'fight-delay-tech',
    index: '12',
    title: 'Delay Throw Tech Against Wakeup Mixups',
    genre: 'Fighting',
    difficulty: 'Expert',
    readTime: '4 min drill',
    impact: 'Defense & Recovery',
    summary:
      'Pressing throw slightly after blocking on wakeup automatically guards against immediate strikes while still breaking delayed throws.',
    steps: [
      'Hold crouch-back on your wakeup to block any immediate meaty strike.',
      'Input Throw 4 to 6 frames after standing/waking up rather than on frame 1.',
      'If they struck, your character stays in blockstun and ignores the throw input; if they walked up to throw, you break it.',
    ],
    commonMistake:
      'Mashing throw on frame 1 of wakeup loses to every properly timed meaty attack and eats full combo damage.',
    drill:
      'Record the dummy alternating between a meaty strike and a walk-up throw on your wakeup, and defend ten mixups in a row.',
    inputs: ['Hold Down-Back', 'Wait 5f', 'Throw'],
    metrics: [
      { label: 'Tech Delay', value: '4–6 frames' },
      { label: 'Throw Window', value: '7–10 frames' },
      { label: 'Beats', value: 'Strike + Throw' },
    ],
    diagramKind: 'frame-timeline',
    drillChallenge: {
      question:
        'What is the counterplay if an opponent notices you consistently using delay throw tech on wakeup?',
      options: [
        'Shimmy (step back out of throw range) and punish your whiffed throw',
        'Do faster meaty light attacks',
        'Walk forward and throw earlier',
      ],
      correctIndex: 0,
      explanation:
        'Delay tech beats both immediate strikes and throws, so the attacker counters by baiting the delayed throw whiff with a micro-step back.',
    },
    simConfig: {
      variant: 'delay-tech',
      objectiveLabel: 'Defend 3 wakeup mixups with delayed throw tech',
      controlsHint: 'Hold S Crouch-Block · Press L (Throw) on Delayed Beat',
      standardGoal: 3,
      hardGoal: 5,
      nightmareGoal: 7,
      standardDurationSec: 30,
      hardDurationSec: 24,
      nightmareDurationSec: 20,
      timeAttackGoal: 6,
      timeAttackSec: 18,
      cameraLabel: '2.5D Dojo Stage Cam',
    },
  },
  {
    id: 'rogue-deck-thinning',
    index: '13',
    title: 'Skip Weak Rewards to Protect Draw Consistency',
    genre: 'Roguelike',
    difficulty: 'Foundations',
    readTime: '3 min drill',
    impact: 'Draw Consistency',
    summary:
      'Every mediocre card added to your deck dilutes the probability of drawing your core engine. Skipping is often stronger than picking.',
    steps: [
      'In Act 1, add only high-efficiency frontloaded damage needed to defeat the first elite.',
      'Once your core damage/block loop is online, decline filler commons that lack synergy or card draw.',
      'Spend shop gold to remove starter strikes/defends rather than buying flashy off-archetype rares.',
    ],
    commonMistake:
      'Drafting a card from every post-combat screen bloats your deck past 30 cards and buries your scaling powers until turn five.',
    drill:
      'Finish an entire Act 2 run with 22 cards or fewer by skipping at least half of post-combat rewards.',
    inputs: ['Evaluate Draw', 'Skip Card'],
    metrics: [
      { label: 'Target Size', value: '18–22 cards' },
      { label: 'Cycle Speed', value: 'Every 3 turns' },
      { label: 'Removal Priority', value: 'High' },
    ],
    diagramKind: 'deck-curve',
    drillChallenge: {
      question:
        'You already have strong AoE and scaling for Act 2, and a reward offers three average single-target damage cards. What is optimal?',
      options: [
        'Click Skip to keep your draw cycle tight',
        'Pick the rarest color card anyway',
        'Pick the cheapest 0-cost attack regardless of effect',
      ],
      correctIndex: 0,
      explanation:
        'Adding cards that do not outperform your current average draw lowers your deck’s floor on critical boss turns.',
    },
    simConfig: {
      variant: 'deck-thin',
      objectiveLabel: 'Reach the Boss in 5 drafts with ≥70% engine consistency',
      controlsHint: '1/2/3 or Click Card · Skip or Remove Starter',
      standardGoal: 70,
      hardGoal: 82,
      nightmareGoal: 90,
      standardDurationSec: 45,
      hardDurationSec: 35,
      nightmareDurationSec: 25,
      timeAttackGoal: 78,
      timeAttackSec: 20,
      cameraLabel: 'Tabletop Spire Cam',
    },
  },
  {
    id: 'rogue-elite-routing',
    index: '14',
    title: 'Treat HP as Spendable Currency for Elites',
    genre: 'Roguelike',
    difficulty: 'Intermediate',
    readTime: '3 min drill',
    impact: 'Scaling Pace',
    summary:
      'Entering a boss fight at 100% HP with weak relics loses late runs. Trade excess HP aggressively to clear Act 1 elites for permanent power spikes.',
    steps: [
      'Scout the map from top to bottom before clicking node one, checking split paths around campfires.',
      'Aim for two to three Act 1 elites backed by at least one upgrade campfire or early shop.',
      'Use potions specifically to win elite fights with minimal HP loss rather than hoarding them for the final boss.',
    ],
    commonMistake:
      'Dodging every elite to preserve full health starves your build of relics and rare card odds before Act 2 spikes.',
    drill:
      'Path into at least two Act 1 elites on your next run and spend one potion proactively during the hardest elite turn.',
    inputs: ['Scout Map', 'Pick Forked Path'],
    metrics: [
      { label: 'Act 1 Elites', value: '2–3 nodes' },
      { label: 'Safe Boss HP', value: '35–50%' },
      { label: 'Potion Value', value: '15–25 HP saved' },
    ],
    diagramKind: 'deck-curve',
    drillChallenge: {
      question:
        'You sit at 75% HP outside an Act 1 Elite with a Fire Potion in your belt. Should you save the potion for the Act 1 Boss?',
      options: [
        'Use it in the Elite fight if it saves 15+ HP and secures the relic cleanly',
        'Never spend potions before the final Act',
        'Discard it to open a slot',
      ],
      correctIndex: 0,
      explanation:
        'Saving 20 HP in an Elite often lets you upgrade a key card at the next campfire instead of resting, compounding power for the whole run.',
    },
    simConfig: {
      variant: 'elite-hp',
      objectiveLabel: 'Clear 2 Elites & defeat the Act Boss with 3+ Relics',
      controlsHint: 'Pick Elite Nodes · Use Potion on Heavy Turns',
      standardGoal: 3,
      hardGoal: 4,
      nightmareGoal: 5,
      standardDurationSec: 45,
      hardDurationSec: 35,
      nightmareDurationSec: 26,
      timeAttackGoal: 4,
      timeAttackSec: 22,
      cameraLabel: 'Tabletop Spire Cam',
    },
  },
  {
    id: 'rogue-interest-economy',
    index: '15',
    title: 'Hold Economy Thresholds Before Reroll Spending',
    genre: 'Roguelike',
    difficulty: 'Advanced',
    readTime: '3 min drill',
    impact: 'Late-Game Economy',
    summary:
      'In economy-interest roguelikes and auto-battlers, premature shop rerolls destroy compound interest and lock you out of late-game tier upgrades.',
    steps: [
      'Identify the interest cap (commonly 50 gold for +5 income per round).',
      'Refrain from rolling down until you cross that cap or drop below critical HP thresholds.',
      'Buy only pairs or strong temporary stabilizers that preserve interest breakpoints.',
    ],
    commonMistake:
      'Rolling down to zero gold on stage 2 over minor shop upgrades costs 20 to 30 cumulative gold over the next five rounds.',
    drill:
      'Hit maximum interest before stage 3-2 in your next run by selling low-priority bench units at each 10-gold breakpoint.',
    inputs: ['Hold 50g', 'Sell Bench', 'Level Up'],
    metrics: [
      { label: 'Interest Cap', value: '50 gold' },
      { label: 'Bonus Income', value: '+5 per turn' },
      { label: 'Compound Gain', value: '+35g / stage' },
    ],
    diagramKind: 'deck-curve',
    drillChallenge: {
      question:
        'You have 29 gold right before the round ends (interest pays +1 per 10 gold) and a 1-gold bench unit you do not need. What is the play?',
      options: [
        'Sell the 1-gold bench unit to cross 30 gold before the round timer ticks',
        'Reroll once for 2 gold hoping for a pair',
        'Hold the unit until next round',
      ],
      correctIndex: 0,
      explanation:
        'Crossing the 30-gold threshold before combat ends secures an immediate +1 interest gold at zero opportunity cost.',
    },
    simConfig: {
      variant: 'interest-cap',
      objectiveLabel: 'Reach 50g interest cap & buy the Tier-5 Power Upgrade',
      controlsHint: 'Sell Bench to Hit 10g Breakpoints · End Round for Interest',
      standardGoal: 50,
      hardGoal: 60,
      nightmareGoal: 70,
      standardDurationSec: 45,
      hardDurationSec: 35,
      nightmareDurationSec: 26,
      timeAttackGoal: 60,
      timeAttackSec: 22,
      cameraLabel: 'Tabletop Spire Cam',
    },
  },
  {
    id: 'br-high-ground-rotate',
    index: '16',
    title: 'Rotate Early to High-Ground Storm Ridges',
    genre: 'Battle Royale',
    difficulty: 'Foundations',
    readTime: '3 min drill',
    impact: 'Endgame Survival',
    summary:
      'Rotating toward the dead side of the safe zone 25 seconds early secures natural elevation and cover before late teams clash in the open.',
    steps: [
      'Open the map immediately on circle reveal and identify the shortest-edge high-ground ridge.',
      'Move before the storm wall closes so you hold elevation instead of sprinting uphill under fire.',
      'Use natural voxel cover blocks to break sightlines from both flank angles.',
    ],
    commonMistake:
      'Looting extra crates on the far storm edge until the closing countdown forces you into open downhill crossfire.',
    drill:
      'Reach top-5 three matches in a row by rotating within 15 seconds of every new zone reveal.',
    inputs: ['WASD Move', 'Jump Climb', 'Hold Ridge'],
    metrics: [
      { label: 'Rotate Lead', value: '25 sec' },
      { label: 'Height Edge', value: '+40% win' },
      { label: 'Exposure', value: 'Low on dead side' },
    ],
    diagramKind: 'storm-rotation',
    drillChallenge: {
      question:
        'Circle 4 reveals uphill in the northeast while the storm wall is 15 seconds away. What gives the highest survival odds?',
      options: [
        'Rotate early up the quiet dead-side ridge and claim cover first',
        'Stay low to finish looting gray ground chests',
        'Wait inside the gas until squads shoot each other',
      ],
      correctIndex: 0,
      explanation:
        'Claiming high ground early forces late-rotating squads to climb exposed slopes into your defensive sightline.',
    },
    simConfig: {
      variant: 'high-ground-rotate',
      objectiveLabel: 'Claim 3 high-ground zone beacons ahead of the storm ring',
      controlsHint: 'WASD / Arrows Move · Space Jump Ridge · Reach Glowing Ring',
      standardGoal: 3,
      hardGoal: 4,
      nightmareGoal: 6,
      standardDurationSec: 32,
      hardDurationSec: 26,
      nightmareDurationSec: 20,
      timeAttackGoal: 5,
      timeAttackSec: 18,
      cameraLabel: 'Tactical Drop Cam',
    },
  },
  {
    id: 'br-armor-swap',
    index: '17',
    title: 'Instant Armor Swap Before Third-Party Pushes',
    genre: 'Battle Royale',
    difficulty: 'Intermediate',
    readTime: '3 min drill',
    impact: 'Clutch Survival',
    summary:
      'Swapping into a fresh loot-box shield takes under half a second and restores full effective HP faster than channeling a five-second battery.',
    steps: [
      'As soon as a squad falls, scan the dropped loot crates before popping healing items.',
      'Grab even a slightly lower-tier full armor plate immediately when footsteps approach.',
      'Pop fast heals behind cover only after equipping fresh instant protection.',
    ],
    commonMistake:
      'Starting a slow shield battery in the open while a third-party team pushes the gunfire audio.',
    drill:
      'Practice five loot-box armor swaps in under 0.8 seconds each before resetting to high ground.',
    inputs: ['E / Click Crate', 'Swap Shield', 'Fire Defense'],
    metrics: [
      { label: 'Swap Time', value: '0.4 sec' },
      { label: 'Battery Time', value: '5.0 sec' },
      { label: 'Instant EHP', value: '+100 armor' },
    ],
    diagramKind: 'storm-rotation',
    drillChallenge: {
      question:
        'Your purple armor is cracked after wiping a duo and you hear enemy footsteps sprinting toward you. What is fastest?',
      options: [
        'Instant-swap to a full blue shield from the death crate, then fight',
        'Hide in a corner and channel a 5-second battery',
        'Loot ammo and attachments first',
      ],
      correctIndex: 0,
      explanation:
        'Full lower-tier armor immediately gives 75–100 extra HP in 0.4 seconds—fast enough to beat any third-party push.',
    },
    simConfig: {
      variant: 'armor-swap',
      objectiveLabel: 'Execute 4 rapid armor swaps & repel incoming third-parties',
      controlsHint: 'J / Click Enemy to Crack · Space Armor Swap Crate',
      standardGoal: 4,
      hardGoal: 6,
      nightmareGoal: 8,
      standardDurationSec: 30,
      hardDurationSec: 24,
      nightmareDurationSec: 19,
      timeAttackGoal: 6,
      timeAttackSec: 17,
      cameraLabel: 'Tactical Drop Cam',
    },
  },
  {
    id: 'br-zone-gatekeep',
    index: '18',
    title: 'Pin Late Rotations on the Shrinking Zone Edge',
    genre: 'Battle Royale',
    difficulty: 'Expert',
    readTime: '4 min drill',
    impact: 'Zone Control',
    summary:
      'Holding the safe inner rim lets you shoot opponents trapped between storm tick damage and your cover without sacrificing your own rotation route.',
    steps: [
      'Anchor just inside the safe white boundary behind indestructible voxel rock cover.',
      'Tag storm-chasing players cleanly with controlled bursts as they cross open terrain.',
      'Disengage inward immediately once the storm begins closing again so no one gatekeeps you next.',
    ],
    commonMistake:
      'Over-chasing knocks back into the storm and losing your safe-zone position when the next ring pulls away.',
    drill:
      'Eliminate three edge-runners in endgame simulations without taking a single tick of storm damage.',
    inputs: ['A / D Strafe', 'Click Burst', 'S Step Inward'],
    metrics: [
      { label: 'Storm Damage', value: '0 ticks' },
      { label: 'Cover Anchor', value: 'Inner rim' },
      { label: 'Exit Lead', value: '6 sec' },
    ],
    diagramKind: 'storm-rotation',
    drillChallenge: {
      question:
        'You knock one enemy right outside the closing storm while their teammate retreats behind gas cover. Should you sprint into the storm to finish?',
      options: [
        'Hold the safe inner rim and advance inward with the next circle',
        'Sprint deep into the storm for the finish',
        'Stand motionless in the open without cover',
      ],
      correctIndex: 0,
      explanation:
        'Protecting your inner-rim position forces the surviving enemy to walk into your sights under storm pressure.',
    },
    simConfig: {
      variant: 'zone-gatekeep',
      objectiveLabel: 'Eliminate 5 edge-runners while taking zero storm ticks',
      controlsHint: 'WASD Stay Inside Safe Ring · Click Target Runners',
      standardGoal: 5,
      hardGoal: 7,
      nightmareGoal: 9,
      standardDurationSec: 30,
      hardDurationSec: 24,
      nightmareDurationSec: 20,
      timeAttackGoal: 7,
      timeAttackSec: 18,
      cameraLabel: 'Tactical Drop Cam',
    },
  },
  {
    id: 'rts-worker-macro',
    index: '19',
    title: 'Maintain Continuous Worker Production Cycles',
    genre: 'RTS',
    difficulty: 'Foundations',
    readTime: '3 min drill',
    impact: 'Economic Lead',
    summary:
      'Even a three-second gap in worker production snowballs into hundreds of lost minerals by minute six. Bind your command hub and queue without looking home.',
    steps: [
      'Assign your main command citadel to control group 1 and press it every 12 seconds.',
      'Queue exactly one worker when the progress bar reaches 90%—never over-queue five at once.',
      'Assign idle harvesters immediately to mineral veins rather than letting them stand frozen.',
    ],
    commonMistake:
      'Staring at a small early skirmish for 25 seconds while your town hall sits idle with unspent minerals.',
    drill:
      'Play a 5-minute custom match hitting 45 workers with zero idle command seconds.',
    inputs: ['Q Queue Worker', 'E Spend Army', 'W Rally'],
    metrics: [
      { label: 'Hub Cadence', value: 'Every 12s' },
      { label: 'Idle Penalty', value: '-45g / min' },
      { label: 'Queue Limit', value: '1–2 max' },
    ],
    diagramKind: 'concave-flank',
    drillChallenge: {
      question:
        'Why is queuing 5 workers at once inferior to queuing 1 worker at a time on cadence?',
      options: [
        'Pre-queuing locks up 200+ resources you could invest in production buildings now',
        'Queued workers harvest slower',
        'Workers despawn if queued past two',
      ],
      correctIndex: 0,
      explanation:
        'Keeping queues at 1–2 workers frees immediate income to expand barracks and tech buildings earlier.',
    },
    simConfig: {
      variant: 'worker-macro',
      objectiveLabel: 'Train 8 harvesters & spend excess resources without stalling',
      controlsHint: 'Q Train Worker · E Build Squad · Click Gold Nodes',
      standardGoal: 8,
      hardGoal: 11,
      nightmareGoal: 14,
      standardDurationSec: 32,
      hardDurationSec: 26,
      nightmareDurationSec: 22,
      timeAttackGoal: 10,
      timeAttackSec: 18,
      cameraLabel: 'Isometric Command Cam',
    },
  },
  {
    id: 'rts-concave-flank',
    index: '20',
    title: 'Spread Units Into Wide Concave Firing Arcs',
    genre: 'RTS',
    difficulty: 'Intermediate',
    readTime: '3 min drill',
    impact: 'Combat Efficiency',
    summary:
      'A packed deathball lets back-row units wander uselessly behind frontliners. Spreading squads into a wide C-shaped concave puts every weapon in range simultaneously.',
    steps: [
      'Box-split your ranged and melee squads before stepping through a narrow ramp.',
      'Fan the flanks forward so your formation wraps around the enemy ball in a wide crescent.',
      'Focus-fire high-DPS frontliners while keeping fragile ranged units spaced from splash.',
    ],
    commonMistake:
      'Attack-moving a single dense clump straight into an enemy arc, losing 40% of your army before your back row fires once.',
    drill:
      'Win an equal-supply skirmish test purely by pre-splitting into a 120-degree concave before engaging.',
    inputs: ['A / D Fan Flanks', 'Space Engage', 'Click Target'],
    metrics: [
      { label: 'Active DPS', value: '+55% units' },
      { label: 'Ideal Arc', value: '110–140 deg' },
      { label: 'Splash Loss', value: '-60% taken' },
    ],
    diagramKind: 'concave-flank',
    drillChallenge: {
      question:
        'Two identical 20-unit armies clash in the middle of an open field. Why does a curved concave win overwhelmingly against a tight clump?',
      options: [
        'All units on the arc fire at once while the clump blocks its own back row',
        'Curved formations move 50% faster',
        'Tight clumps receive double cooldowns',
      ],
      correctIndex: 0,
      explanation:
        'In a concave arc, every unit sits within weapon range on frame one and absorbs far less area-of-effect splash damage.',
    },
    simConfig: {
      variant: 'concave-flank',
      objectiveLabel: 'Fan squads into 3 wide concaves & crush opposing clumps',
      controlsHint: 'A / D Widen Concave Arc · Space Focus Fire Volley',
      standardGoal: 3,
      hardGoal: 5,
      nightmareGoal: 7,
      standardDurationSec: 30,
      hardDurationSec: 25,
      nightmareDurationSec: 20,
      timeAttackGoal: 5,
      timeAttackSec: 18,
      cameraLabel: 'Isometric Command Cam',
    },
  },
  {
    id: 'rts-scout-denial',
    index: '21',
    title: 'Read Tech Timings and Deny Enemy Scouts',
    genre: 'RTS',
    difficulty: 'Expert',
    readTime: '4 min drill',
    impact: 'Information Advantage',
    summary:
      'High-level RTS matches turn on denying enemy scout vision at your natural ramp while flying fast recon drones past their mineral line before 2:30.',
    steps: [
      'Send an early scout past the opponent’s ramp to count gas extractors and production count.',
      'Station two patrol interceptors at your flank choke to snipe enemy scout drones before they see your tech switch.',
      'Pivot unit composition immediately when you spot greedy expansions or fast air tech.',
    ],
    commonMistake:
      'Letting an enemy scout orbit your base untouched for thirty seconds, giving them full time to build hard counters.',
    drill:
      'Intercept three incoming scouts while scanning three enemy tech beacons cleanly.',
    inputs: ['Click / Intercept Scout', 'E Launch Scan'],
    metrics: [
      { label: 'Scout Mark', value: '2:15 game' },
      { label: 'Denial Window', value: '1.4 sec' },
      { label: 'Tech Read', value: 'Gas count' },
    ],
    diagramKind: 'concave-flank',
    drillChallenge: {
      question:
        'Your scout spots zero expansion bases and two early high-tech gas refineries in your opponent’s main. What should you prepare immediately?',
      options: [
        'Static defense and anti-tech units against an imminent one-base timing attack',
        'Build three unprotected greedy expansions',
        'Pull all workers off minerals',
      ],
      correctIndex: 0,
      explanation:
        'Double early gas with no natural expansion signals an aggressive tech timing push—defend first, then counter-expand.',
    },
    simConfig: {
      variant: 'scout-denial',
      objectiveLabel: 'Intercept 4 enemy scouts & scan 2 hidden tech beacons',
      controlsHint: 'Click Fast Scouts to Snipe · Space Launch Recon Pulse',
      standardGoal: 5,
      hardGoal: 7,
      nightmareGoal: 9,
      standardDurationSec: 28,
      hardDurationSec: 22,
      nightmareDurationSec: 18,
      timeAttackGoal: 7,
      timeAttackSec: 17,
      cameraLabel: 'Isometric Command Cam',
    },
  },
  {
    id: 'plat-coyote-jump',
    index: '22',
    title: 'Exploit Coyote Time and Jump Input Buffering',
    genre: 'Platformer',
    difficulty: 'Foundations',
    readTime: '3 min drill',
    impact: 'Gap Consistency',
    summary:
      'Modern precision platformers grant ~100ms of coyote grace off ledges and buffer early presses before landing—letting you stretch maximum horizontal jump distance cleanly.',
    steps: [
      'Sprint all the way to the very lip of a voxel ledge instead of jumping two steps early.',
      'Trigger jump inside the final edge/coyote slice to clear wide gaps without burning air dashes.',
      'Buffer your next jump a split-second before touching tiny stepping blocks so you rebound immediately.',
    ],
    commonMistake:
      'Jumping too early from mid-platform out of panic and falling short of the opposite landing edge.',
    drill:
      'Clear five consecutive wide chasm jumps by taking off strictly from the outer lip or coyote window.',
    inputs: ['A / D Sprint', 'Space Edge Jump'],
    metrics: [
      { label: 'Coyote Window', value: '110 ms' },
      { label: 'Jump Buffer', value: '120 ms' },
      { label: 'Gap Gain', value: '+1.4 blocks' },
    ],
    diagramKind: 'coyote-arc',
    drillChallenge: {
      question:
        'What happens when you press Jump right at the outer edge (or within 100ms after stepping off a ledge) compared to jumping early mid-block?',
      options: [
        'Your jump arc shifts forward and clears wider chasms cleanly',
        'Gravity doubles immediately',
        'Your horizontal speed drops to zero',
      ],
      correctIndex: 0,
      explanation:
        'Delaying takeoff to the ledge lip maximizes horizontal runway before gravity pulls you downward.',
    },
    simConfig: {
      variant: 'coyote-jump',
      objectiveLabel: 'Clear 4 wide sky chasms using edge & coyote jumps',
      controlsHint: 'Auto-Run / A-D Speed · Space Jump at Ledge Edge',
      standardGoal: 4,
      hardGoal: 6,
      nightmareGoal: 8,
      standardDurationSec: 32,
      hardDurationSec: 26,
      nightmareDurationSec: 22,
      timeAttackGoal: 6,
      timeAttackSec: 18,
      cameraLabel: 'Side-Scroll 3D Course Cam',
    },
  },
  {
    id: 'plat-apex-control',
    index: '23',
    title: 'Feather Variable Jump Height Over Spike Ceilings',
    genre: 'Platformer',
    difficulty: 'Intermediate',
    readTime: '3 min drill',
    impact: 'Obstacle Precision',
    summary:
      'Releasing the jump button early cuts upward velocity cleanly for low hops, while holding through the peak grants near-zero-gravity float time to thread tight hazards.',
    steps: [
      'Tap Jump briefly when passing beneath overhead spike ceilings or low beams.',
      'Hold Jump full-duration when you need extra hang time at the apex to time a moving platform.',
      'Never commit to full-height blind leaps into tight corridors.',
    ],
    commonMistake:
      'Mashing maximum full-hold jumps on every obstacle and bonking straight into overhead hazards.',
    drill:
      'Alternate low tap hops and full-hold apex clears across six mixed hazard gates without taking damage.',
    inputs: ['Tap Space (Low)', 'Hold Space (High)'],
    metrics: [
      { label: 'Tap Cut', value: 'vy × 0.45' },
      { label: 'Apex Float', value: '180 ms' },
      { label: 'Control Gain', value: 'Variable arc' },
    ],
    diagramKind: 'coyote-arc',
    drillChallenge: {
      question:
        'A low beam with ceiling spikes sits ahead, followed immediately by a tall wall jump. How should you clear the low beam?',
      options: [
        'Release Jump early right after leaving the ground to cut upward height',
        'Hold Jump as long as possible',
        'Stand still under the spikes',
      ],
      correctIndex: 0,
      explanation:
        'Variable jump cut drops vertical momentum on release so you skim cleanly beneath ceiling hazards and land sooner.',
    },
    simConfig: {
      variant: 'apex-control',
      objectiveLabel: 'Thread 5 mixed low-ceiling & high-wall gates cleanly',
      controlsHint: 'Tap Space (Low Hop) · Hold Space (High Vault)',
      standardGoal: 5,
      hardGoal: 7,
      nightmareGoal: 9,
      standardDurationSec: 30,
      hardDurationSec: 25,
      nightmareDurationSec: 20,
      timeAttackGoal: 7,
      timeAttackSec: 18,
      cameraLabel: 'Side-Scroll 3D Course Cam',
    },
  },
  {
    id: 'plat-momentum-dash',
    index: '24',
    title: 'Chain Wave-Dash Boosts Through Air Refresh Crystals',
    genre: 'Platformer',
    difficulty: 'Expert',
    readTime: '4 min drill',
    impact: 'Speedrun Flow',
    summary:
      'Jumping right after a diagonal downward dash preserves burst horizontal momentum across platforms, while midair crystals immediately recharge your next dash.',
    steps: [
      'Trigger a forward dash into a grounded slide or right through a floating cyan crystal.',
      'Press Jump immediately as you touch down or grab the crystal to carry dash speed into your jump arc.',
      'Chain consecutive air-crystal dashes without losing height over void stretches.',
    ],
    commonMistake:
      'Dashing horizontally in midair without aiming for refresh crystals and dropping straight into the void on cooldown.',
    drill:
      'Chain six crystal-refreshed dashes across an endless sky chasm without missing a single crystal node.',
    inputs: ['Shift / K Dash', 'Space Jump Boost'],
    metrics: [
      { label: 'Speed Boost', value: '1.75x run' },
      { label: 'Crystal Reset', value: 'Instant' },
      { label: 'Chain Window', value: '140 ms' },
    ],
    diagramKind: 'coyote-arc',
    drillChallenge: {
      question:
        'After dashing diagonally onto flat ground, what preserves that burst horizontal speed into the next jump?',
      options: [
        'Jumping within the first few frames of landing to convert dash speed into momentum',
        'Stopping completely to wait for dash cooldown',
        'Walking backward after landing',
      ],
      correctIndex: 0,
      explanation:
        'A wave-dash jump preserves horizontal velocity across your entire airborne arc and carries you across double-width gaps.',
    },
    simConfig: {
      variant: 'momentum-dash',
      objectiveLabel: 'Chain 5 air-crystal dashes & wave-jumps across sky chasms',
      controlsHint: 'Space Jump · K / Shift Air Dash Through Cyan Crystals',
      standardGoal: 5,
      hardGoal: 7,
      nightmareGoal: 10,
      standardDurationSec: 30,
      hardDurationSec: 24,
      nightmareDurationSec: 20,
      timeAttackGoal: 8,
      timeAttackSec: 17,
      cameraLabel: 'Side-Scroll 3D Course Cam',
    },
  },
];

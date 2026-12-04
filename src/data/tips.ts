import type { GameGenre, GameTip } from '../types/codex';

export const HERO_ARTWORK_SRC = '/src/assets/images/mc_hero_citadel_1796399920266.jpg';

export const GENRE_ARTWORK: Record<GameGenre, string> = {
  'Action RPG': '/src/assets/images/mc_genre_rpg_1796399921010.jpg',
  'Tactical FPS': '/src/assets/images/mc_genre_fps_1796399920461.jpg',
  MOBA: '/src/assets/images/mc_genre_strategy_1796399920844.jpg',
  Fighting: '/src/assets/images/mc_genre_rpg_1796399921010.jpg',
  Roguelike: '/src/assets/images/mc_genre_strategy_1796399920844.jpg',
};

export const GENRES: GameGenre[] = [
  'Action RPG',
  'Tactical FPS',
  'MOBA',
  'Fighting',
  'Roguelike',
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
      controlsHint: 'WASD / Arrows Move · Space Roll Inward',
      standardGoal: 3,
      hardGoal: 5,
      standardDurationSec: 32,
      hardDurationSec: 28,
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
      standardDurationSec: 32,
      hardDurationSec: 28,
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
      standardDurationSec: 30,
      hardDurationSec: 24,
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
      controlsHint: 'Mouse Aim at Head Line · Click Shoot',
      standardGoal: 4,
      hardGoal: 6,
      standardDurationSec: 25,
      hardDurationSec: 20,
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
      standardDurationSec: 28,
      hardDurationSec: 22,
    },
  },
  {
    id: 'fps-counter-strafe',
    index: '06',
    title: 'Deadzone Counter-Strafing for Instant Reset',
    genre: 'Tactical FPS',
    difficulty: 'Advanced',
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
      standardDurationSec: 28,
      hardDurationSec: 22,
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
      standardDurationSec: 26,
      hardDurationSec: 26,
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
      standardDurationSec: 28,
      hardDurationSec: 24,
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
      standardDurationSec: 22,
      hardDurationSec: 16,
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
      standardDurationSec: 30,
      hardDurationSec: 24,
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
      controlsHint: 'J (+2 Setup) · Wait for Green Gap · K Medium Trap',
      standardGoal: 3,
      hardGoal: 5,
      standardDurationSec: 30,
      hardDurationSec: 24,
    },
  },
  {
    id: 'fight-delay-tech',
    index: '12',
    title: 'Delay Throw Tech Against Wakeup Mixups',
    genre: 'Fighting',
    difficulty: 'Advanced',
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
      standardDurationSec: 30,
      hardDurationSec: 24,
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
      controlsHint: 'Draft Synergy Cards or Click Skip Reward / Remove Starter',
      standardGoal: 70,
      hardGoal: 82,
      standardDurationSec: 45,
      hardDurationSec: 35,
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
      controlsHint: 'Pick Node Path · Use Potion on Heavy Elite Turns',
      standardGoal: 3,
      hardGoal: 4,
      standardDurationSec: 45,
      hardDurationSec: 35,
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
      controlsHint: 'Sell 1g Bench to Hit 10g Breakpoints · Avoid Panic Rerolls',
      standardGoal: 50,
      hardGoal: 60,
      standardDurationSec: 45,
      hardDurationSec: 35,
    },
  },
];

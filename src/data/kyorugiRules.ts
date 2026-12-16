import type {
  GamJeomRule,
  KyorugiPointRule,
  KyorugiScenario,
  OlympicWeightClass,
  PoomsaeDeductionGuideItem,
  RefereeCommand,
} from '../types/taekwondo';

/* -------------------------------------------------------------------------- */
/*  WT KYORUGI VALID SCORING VALUES (ARTICLE 12)                              */
/* -------------------------------------------------------------------------- */

export const KYORUGI_POINT_VALUES: KyorugiPointRule[] = [
  {
    id: 'punch',
    points: 1,
    nameEn: 'Valid Punch to Trunk Protector (Hogu)',
    nameKo: '몸통 지르기',
    nameRoman: 'Momtong-jireugi',
    target: 'hogu',
    isTurning: false,
    pssThreshold: 48,
    description:
      'Straight punch delivered with the fore-part of a tightly clenched fist to the colored scoring zone of the Hogu, confirmed by corner judges.',
  },
  {
    id: 'body-kick',
    points: 2,
    nameEn: 'Valid Kick to Trunk Protector (Hogu)',
    nameKo: '몸통 차기 (돌려차기)',
    nameRoman: 'Momtong-chagi (Dollyeo-chagi)',
    target: 'hogu',
    isTurning: false,
    pssThreshold: 58,
    description:
      'Standard non-turning foot technique (Roundhouse, Front, or Side Kick) exceeding calibrated PSS impact threshold on the trunk protector.',
  },
  {
    id: 'cut-kick',
    points: 2,
    nameEn: 'Lead Cut-Kick / Side Kick to Hogu',
    nameKo: '옆차기 / 밀어차기',
    nameRoman: 'Yeop-chagi / Cut-kick',
    target: 'hogu',
    isTurning: false,
    pssThreshold: 58,
    description:
      'Linear lead-leg side kick to the trunk scoring zone (2 pts). Holding the leg raised for more than 3 seconds without attacking incurs a Gam-jeom.',
  },
  {
    id: 'head-kick',
    points: 3,
    nameEn: 'Valid Kick to Head (Headgear)',
    nameKo: '얼굴 차기 (내려차기 / 상단 돌려차기)',
    nameRoman: 'Olgul-chagi',
    target: 'head',
    isTurning: false,
    pssThreshold: 42,
    description:
      'Controlled non-turning kick making clean contact with the electronic headgear scoring zone (crown, cheeks, ears — excluding back of neck).',
  },
  {
    id: 'turn-body-kick',
    points: 4,
    nameEn: 'Turning / Spinning Kick to Hogu',
    nameKo: '회전 몸통 차기 (뒤차기)',
    nameRoman: 'Hoejeon Momtong-chagi (Dwit-chagi)',
    target: 'hogu',
    isTurning: true,
    pssThreshold: 60,
    description:
      'Valid kick to the trunk combined with a minimum 180° rotational turn (e.g., Spinning Back Kick / Dwit-chagi): 2pt base + 2pt technical turning bonus.',
  },
  {
    id: 'turn-head-kick',
    points: 5,
    nameEn: 'Turning / Spinning Kick to Head',
    nameKo: '회전 얼굴 차기 (뒤후려차기)',
    nameRoman: 'Hoejeon Olgul-chagi (Dwi-huryeo-chagi)',
    target: 'head',
    isTurning: true,
    pssThreshold: 44,
    description:
      'Highest single-technique score in Olympic Taekwondo: 3pt head kick + 2pt rotational technical bonus (e.g., Spinning Hook Kick / Tornado Head Kick).',
  },
];

/* -------------------------------------------------------------------------- */
/*  WT GAM-JEOM (PROHIBITED ACTS — ARTICLE 14)                                */
/* -------------------------------------------------------------------------- */

export const GAMJEOM_RULES: GamJeomRule[] = [
  {
    id: 'boundary-out',
    nameEn: 'Crossing the Boundary Line',
    nameKo: '경기장 밖 이탈',
    wtArticle: 'WT Art. 14.3.1',
    description:
      'Declared when BOTH feet completely cross the outer boundary line of the 8m×8m octagonal competition mat (unless forced out by opponent\'s prohibited act).',
    penaltyPointsToOpponent: 1,
  },
  {
    id: 'falling-down',
    nameEn: 'Falling Down',
    nameKo: '넘어짐',
    wtArticle: 'WT Art. 14.3.2',
    description:
      'Any part of the body other than the soles of the feet touches the mat — even after landing a valid kick — unless caused by opponent\'s foul.',
    penaltyPointsToOpponent: 1,
  },
  {
    id: 'avoiding-combat',
    nameEn: 'Avoiding or Delaying the Match (Passivity)',
    nameKo: '경기 회피 / 소극적 경기',
    wtArticle: 'WT Art. 14.3.3',
    description:
      'Retreating continuously without offensive intent, turning one\'s back to evade attack, or failing to engage after the Referee\'s "Fight!" gesture.',
    penaltyPointsToOpponent: 1,
  },
  {
    id: 'grabbing-pushing',
    nameEn: 'Grabbing or Pushing Opponent',
    nameKo: '잡기 / 밀기',
    wtArticle: 'WT Art. 14.3.4',
    description:
      'Holding any part of the opponent\'s body, Dobok, or Hogu, or pushing an opponent out of the boundary line / while kicking.',
    penaltyPointsToOpponent: 1,
  },
  {
    id: 'lifting-leg-3s',
    nameEn: 'Lifting Leg / Cut-Kick Stalling (>3 Seconds)',
    nameKo: '3초 이상 발 들기',
    wtArticle: 'WT Art. 14.3.5',
    description:
      'Lifting the leg to block, check, or stall in mid-air for more than 3 seconds without executing a clear attacking kick, or kicking below waist to impede.',
    penaltyPointsToOpponent: 1,
  },
  {
    id: 'attack-below-waist',
    nameEn: 'Attacking Below the Waist',
    nameKo: '허리 아래 공격',
    wtArticle: 'WT Art. 14.3.6',
    description:
      'Deliberately kicking or sweeping the opponent\'s thighs, knees, shins, or groin below the belt line.',
    penaltyPointsToOpponent: 1,
  },
  {
    id: 'attack-after-kalyeo',
    nameEn: 'Attacking After "Kal-yeo!"',
    nameKo: '갈려 선언 후 공격',
    wtArticle: 'WT Art. 14.3.7',
    description:
      'Executing an attack clearly after the Center Referee calls "Kal-yeo!" (Break). Any points triggered after Kal-yeo are annulled.',
    penaltyPointsToOpponent: 1,
  },
  {
    id: 'attack-fallen-opponent',
    nameEn: 'Attacking a Fallen Opponent',
    nameKo: '넘어진 상대 공격',
    wtArticle: 'WT Art. 14.3.9',
    description:
      'Striking an opponent whose body/knee/hand has already touched the mat. Strictly penalized to protect athlete safety.',
    penaltyPointsToOpponent: 1,
  },
  {
    id: 'face-punch',
    nameEn: 'Punching the Face / Hand Attack to Head',
    nameKo: '손으로 얼굴 공격',
    wtArticle: 'WT Art. 14.3.8',
    description:
      'Striking the opponent\'s face or headgear with the fist, palm, or elbow. Only legal foot techniques may score to the head.',
    penaltyPointsToOpponent: 1,
  },
  {
    id: 'misconduct',
    nameEn: 'Unsportsmanlike Misconduct',
    nameKo: '비신사적 행위',
    wtArticle: 'WT Art. 14.3.10',
    description:
      'Protesting Referee rulings, provoking the opponent, throwing headgear/mouthguard, or failing to follow Referee commands.',
    penaltyPointsToOpponent: 1,
  },
];

/* -------------------------------------------------------------------------- */
/*  8 OLYMPIC WEIGHT CLASSES (PARIS / LA GAMES OFFICIAL DIVISIONS)            */
/* -------------------------------------------------------------------------- */

export const OLYMPIC_WEIGHT_CLASSES: OlympicWeightClass[] = [
  {
    id: 'm-58',
    division: 'men',
    label: 'Men -58 kg (Flyweight)',
    maxKg: 58,
    pssHoguThreshold: 54,
    pssHeadThreshold: 40,
    archetypeNote: 'Blistering footwork, rapid double-kicks, and lightning head-kick exchanges.',
  },
  {
    id: 'm-68',
    division: 'men',
    label: 'Men -68 kg (Featherweight)',
    maxKg: 68,
    pssHoguThreshold: 58,
    pssHeadThreshold: 42,
    archetypeNote: 'Premier tactical balance of speed, cut-kick fencing, and 4–5pt spinning counters.',
  },
  {
    id: 'm-80',
    division: 'men',
    label: 'Men -80 kg (Welterweight)',
    maxKg: 80,
    pssHoguThreshold: 63,
    pssHeadThreshold: 44,
    archetypeNote: 'Explosive athletic reach combined with punishing Dwit-chagi body power.',
  },
  {
    id: 'm-plus80',
    division: 'men',
    label: 'Men +80 kg (Heavyweight)',
    maxKg: null,
    minKg: 80,
    pssHoguThreshold: 68,
    pssHeadThreshold: 46,
    archetypeNote: 'Heavyweight impact thresholds rewarding precision timing and colossal knockout kicks.',
  },
  {
    id: 'w-49',
    division: 'women',
    label: 'Women -49 kg (Flyweight)',
    maxKg: 49,
    pssHoguThreshold: 48,
    pssHeadThreshold: 38,
    archetypeNote: 'Hyper-agile lead-leg exchanges, feints, and surgical close-range head kicks.',
  },
  {
    id: 'w-57',
    division: 'women',
    label: 'Women -57 kg (Featherweight)',
    maxKg: 57,
    pssHoguThreshold: 52,
    pssHeadThreshold: 40,
    archetypeNote: 'Dynamic combination kicking, high-guard counter traps, and relentless pace.',
  },
  {
    id: 'w-67',
    division: 'women',
    label: 'Women -67 kg (Welterweight)',
    maxKg: 67,
    pssHoguThreshold: 57,
    pssHeadThreshold: 42,
    archetypeNote: 'Long-range axe kicks, forceful cut-kicks, and decisive late-round comebacks.',
  },
  {
    id: 'w-plus67',
    division: 'women',
    label: 'Women +67 kg (Heavyweight)',
    maxKg: null,
    minKg: 67,
    pssHoguThreshold: 62,
    pssHeadThreshold: 44,
    archetypeNote: 'Commanding reach, heavy Hogu collisions, and dominant octagon control.',
  },
];

/* -------------------------------------------------------------------------- */
/*  OFFICIAL KOREAN REFEREE COMMANDS (WT COMPETITION PROTOCOL)                */
/* -------------------------------------------------------------------------- */

export const REFEREE_COMMANDS: RefereeCommand[] = [
  {
    id: 'charyeot',
    hangul: '차렷',
    romanization: 'Charyeot',
    english: 'Attention',
    context: 'Called at contestant marks before bowing to the Referee and opponent.',
    handSignal: 'Arms straight at sides, palms flat against thighs.',
  },
  {
    id: 'kyeong-rye',
    hangul: '경례',
    romanization: 'Kyeong-rye',
    english: 'Bow',
    context: 'Mandatory formal bow of courtesy (Ye-ui) before and after every bout.',
    handSignal: 'Both palms sweep inward in front of abdomen inviting the bow.',
  },
  {
    id: 'junbi',
    hangul: '준비',
    romanization: 'Junbi',
    english: 'Ready',
    context: 'Contestants assume fighting stance (Gyeorugi-junbi) at starting marks.',
    handSignal: 'Right arm raised forward at 45° with open palm before lowering.',
  },
  {
    id: 'si-jak',
    hangul: '시작',
    romanization: 'Si-jak',
    english: 'Begin / Fight',
    context: 'Starts the round clock and authorizes active combat.',
    handSignal: 'Brisk downward slicing motion of right arm between both fighters.',
  },
  {
    id: 'kal-yeo',
    hangul: '갈려',
    romanization: 'Kal-yeo',
    english: 'Break / Separate',
    context: 'Pauses action immediately during clinch, foul, boundary exit, or fall.',
    handSignal: 'Knife-hand slices downward between fighters; both step back to combat stance.',
  },
  {
    id: 'gye-sok',
    hangul: '계속',
    romanization: 'Gye-sok',
    english: 'Continue',
    context: 'Resumes live sparring immediately following a brief Kal-yeo break.',
    handSignal: 'Horizontal sweeping wave bringing both fighters back into action.',
  },
  {
    id: 'gye-shi',
    hangul: '계시',
    romanization: 'Gye-shi',
    english: 'Stop Time (Injury / 1-Min Recovery)',
    context: 'Halts match clock to begin the 1-minute medical/injury inspection countdown.',
    handSignal: 'Right hand sweeps diagonally across left wrist indicating clock hold.',
  },
  {
    id: 'shi-gan',
    hangul: '시간',
    romanization: 'Shi-gan',
    english: 'Time Out (Equipment / IVR)',
    context: 'Stops the match clock for PSS check, protector adjustment, or IVR Video Replay.',
    handSignal: 'Index fingers form a sharp "T" sign overhead toward the Recorder desk.',
  },
  {
    id: 'gam-jeom',
    hangul: '감점',
    romanization: 'Gam-jeom',
    english: 'Deduction Penalty (+1 Pt to Opponent)',
    context: 'Assessed for any WT Article 14 prohibited act; awards +1 point to opposing corner.',
    handSignal: 'Point toward penalized fighter, then raise right index finger straight skyward.',
  },
  {
    id: 'geuman',
    hangul: '그만',
    romanization: 'Geuman',
    english: 'Stop / End of Round or Match',
    context: 'Terminates the round immediately upon clock expiration, PTG (12 pts), or 5 Gam-jeom.',
    handSignal: 'Both arms sweep down from chest level outward to sides.',
  },
  {
    id: 'chung-seung',
    hangul: '청 승 / 홍 승',
    romanization: 'Chung Seung / Hong Seung',
    english: 'Blue Wins / Red Wins',
    context: 'Official declaration of the Round or Match Winner at center mat.',
    handSignal: 'Raise arm clearly on the winning corner\'s side (Blue=Chung, Red=Hong).',
  },
];

/* -------------------------------------------------------------------------- */
/*  16 REALISTIC WT CENTER REFEREE LAB SCENARIOS                              */
/* -------------------------------------------------------------------------- */

export const REFEREE_SCENARIOS: KyorugiScenario[] = [
  {
    id: 'scen-spin-head-vs-punch',
    title: 'Spinning Hook Kick vs. Counter Body Punch',
    difficulty: 'cadet',
    wtArticle: 'WT Art. 12.2 (Valid Points)',
    situation:
      'Chung (Blue) pivots cleanly into a 180° Dwi-huryeo-chagi (Spinning Hook Kick) that triggers Hong\'s electronic headgear sensor. Almost simultaneously, Hong lands a valid straight punch to Chung\'s Hogu.',
    round: 1,
    clock: '1:14',
    scoreBefore: { chung: 4, hong: 5 },
    gamJeomBefore: { chung: 0, hong: 1 },
    visualCue: {
      chungPos: { x: 46, y: 50 },
      hongPos: { x: 56, y: 50 },
      actionLabel: 'Chung 5pt Spin Head vs Hong 1pt Punch',
      zoneHighlight: 'head',
    },
    question: 'What is the official WT score update after this simultaneous exchange?',
    options: [
      { id: 'a', label: 'Chung +5 pts, Hong +1 pt (Score becomes 9–6 Chung)', sublabel: '3pt head + 2pt turning bonus vs 1pt valid punch' },
      { id: 'b', label: 'Chung +3 pts, Hong +1 pt (Score becomes 7–6 Chung)', sublabel: 'No turning bonus allowed on head kicks' },
      { id: 'c', label: 'Chung +5 pts only (Punch cancelled by higher kick)', sublabel: 'Only highest technique scores' },
      { id: 'd', label: 'Chung +4 pts, Hong +2 pts', sublabel: '4pt turning kick vs 2pt counter' },
    ],
    correctOptionId: 'a',
    explanation:
      'Under WT Article 12, a valid turning kick to the head awards 5 points (3pt head + 2pt rotational bonus), and a valid straight punch to the Hogu awards 1 point. Simultaneous valid scores from both athletes are awarded independently, moving the score to 9–6 Chung.',
    xpReward: 35,
  },
  {
    id: 'scen-boundary-both-feet',
    title: 'Boundary Crossing While Kicking',
    difficulty: 'cadet',
    wtArticle: 'WT Art. 14.3.1 (Boundary Line)',
    situation:
      'Pressured near the red warning zone, Hong (Red) leaps backward throwing a defensive roundhouse kick that misses, and BOTH of Hong\'s feet land completely outside the 8m×8m octagonal boundary line.',
    round: 1,
    clock: '0:42',
    scoreBefore: { chung: 6, hong: 6 },
    gamJeomBefore: { chung: 1, hong: 2 },
    visualCue: {
      chungPos: { x: 74, y: 50 },
      hongPos: { x: 92, y: 50 },
      actionLabel: 'Hong BOTH feet past outer white line',
      zoneHighlight: 'boundary',
    },
    question: 'What must the Center Referee (Joo-shim) call immediately?',
    options: [
      { id: 'a', label: 'Kal-yeo! Gam-jeom to Hong (+1 pt to Chung -> 7–6)', sublabel: 'Both feet exited the boundary voluntarily' },
      { id: 'b', label: 'No penalty — only warning since Hong was kicking', sublabel: 'Kicking exempts boundary exits' },
      { id: 'c', label: 'Gam-jeom to Chung for pressuring Hong out', sublabel: 'Pushing violation automatically assumed' },
      { id: 'd', label: 'Kal-yeo and reset at center with zero points awarded', sublabel: 'Restart only' },
    ],
    correctOptionId: 'a',
    explanation:
      'WT Article 14.3.1 strictly defines boundary-out as BOTH feet completely crossing the outer boundary line (not caused by an opponent\'s illegal push). The Referee calls Kal-yeo and declares Gam-jeom on Hong, awarding +1 point to Chung (7–6).',
    xpReward: 35,
  },
  {
    id: 'scen-fifth-gamjeom',
    title: 'The 5th Gam-jeom Penalty in a Round',
    difficulty: 'cadet',
    wtArticle: 'WT Art. 14.4 (5 Gam-jeom Round Forfeiture)',
    situation:
      'Round 2 is intense: Hong leads 11–7 on the scoreboard but already carries 4 Gam-jeom penalties in this round. With 18 seconds left, Hong grabs Chung\'s Hogu during a clinch to halt a body kick.',
    round: 2,
    clock: '0:18',
    scoreBefore: { chung: 7, hong: 11 },
    gamJeomBefore: { chung: 1, hong: 4 },
    visualCue: {
      chungPos: { x: 48, y: 52 },
      hongPos: { x: 54, y: 52 },
      actionLabel: 'Hong grabs Hogu -> 5th Gam-jeom!',
      zoneHighlight: 'clinch',
    },
    question: 'What is the immediate consequence of Hong\'s 5th Gam-jeom in Round 2?',
    options: [
      { id: 'a', label: 'Chung wins Round 2 IMMEDIATELY by PUN (Punitive Declaration)!', sublabel: '5 Gam-jeom in one round forfeits the round regardless of score' },
      { id: 'b', label: 'Chung receives +1 pt (8–11) and Round 2 continues until 0:00', sublabel: 'Disqualification only happens at 10 Gam-jeom' },
      { id: 'c', label: 'Chung wins the ENTIRE MATCH immediately by DSQ', sublabel: '5 penalties ends the whole Best-of-3 match' },
      { id: 'd', label: 'Hong loses 1 point (7–10) and receives a final warning', sublabel: 'Deduct from Hong instead' },
    ],
    correctOptionId: 'a',
    explanation:
      'Under WT Best-of-3 rules, accumulating 5 Gam-jeom in a SINGLE round immediately ends that round and declares the opponent (Chung) the winner of that round by PUN — even though Hong was leading 11–7! The Gam-jeom counter resets to 0 for the next round (if the match isn\'t already won 2–0).',
    xpReward: 40,
  },
  {
    id: 'scen-ptg-12-gap',
    title: '12-Point Point Gap (PTG) Mercy Stoppage',
    difficulty: 'cadet',
    wtArticle: 'WT Art. 15.2 (Point Gap — PTG)',
    situation:
      'Midway through Round 1 (0:55 left), Chung leads 10–2. Chung counter-times Hong\'s roundhouse with a razor-sharp 4-point Dwit-chagi (Spinning Back Kick) that cleanly passes the PSS Hogu threshold.',
    round: 1,
    clock: '0:55',
    scoreBefore: { chung: 10, hong: 2 },
    gamJeomBefore: { chung: 0, hong: 1 },
    visualCue: {
      chungPos: { x: 44, y: 50 },
      hongPos: { x: 58, y: 50 },
      actionLabel: 'Chung lands 4pt Dwit-chagi -> 14–2 (+12 gap!)',
      zoneHighlight: 'hogu',
    },
    question: 'Score jumps to 14–2 (12-point difference). What happens next?',
    options: [
      { id: 'a', label: 'Referee calls Geuman! Chung wins Round 1 immediately by PTG (12-pt gap)', sublabel: '12-point spread ends the round right away' },
      { id: 'b', label: 'Round 1 continues — PTG only triggers at the end of Round 2', sublabel: 'Wait until round clock expires' },
      { id: 'c', label: 'Match ends immediately — Chung wins the entire bout 2–0', sublabel: 'PTG ends all rounds at once' },
      { id: 'd', label: 'Round continues until gap reaches 20 points', sublabel: 'Old 20-point rule' },
    ],
    correctOptionId: 'a',
    explanation:
      'In WT Best-of-3 competition, reaching a 12-point gap in any individual round immediately halts THAT round and awards the round to the leader by Point Gap (PTG). The match then proceeds to Round 2 (with scores reset to 0–0) unless the leader just won their 2nd round.',
    xpReward: 40,
  },
  {
    id: 'scen-tiebreaker-1-turning',
    title: 'Round Tie-Breaker #1: Turning Kick Points',
    difficulty: 'national',
    wtArticle: 'WT Art. 15.3 (Round Tie-Breaker Hierarchy)',
    situation:
      'Round 1 ends tied 8–8. Chung scored one 4pt Spinning Back Kick and two 2pt body kicks (4 turning pts). Hong scored two 3pt non-turning head kicks and one 2pt body kick (0 turning pts). Both have 1 Gam-jeom.',
    round: 1,
    clock: '0:00',
    scoreBefore: { chung: 8, hong: 8 },
    gamJeomBefore: { chung: 1, hong: 1 },
    visualCue: {
      chungPos: { x: 40, y: 50 },
      hongPos: { x: 60, y: 50 },
      actionLabel: '8–8 Tie: 4pt Turning vs 3pt+3pt Head',
      zoneHighlight: 'center',
    },
    question: 'Who wins Round 1 under the official WT Best-of-3 Tie-Breaker hierarchy?',
    options: [
      { id: 'a', label: 'Chung wins Round 1 (More points scored by Turning Kicks: 4 vs 0)', sublabel: 'Criterion #1: Most turning kick points' },
      { id: 'b', label: 'Hong wins Round 1 (More head kicks landed: 2 vs 0)', sublabel: 'Head kicks always beat body kicks' },
      { id: 'c', label: 'Golden Point overtime begins immediately', sublabel: 'Extra 1-minute sudden death' },
      { id: 'd', label: 'Referee and Judges vote by Superiority (Woo-se-girok)', sublabel: 'Skip to subjective decision' },
    ],
    correctOptionId: 'a',
    explanation:
      'In WT Best-of-3 scoring, there is NO Golden Round for tied individual rounds! Tied rounds are resolved strictly in order: (1) Most points scored by turning kicks (Chung 4 > Hong 0), (2) Highest single technique value (5>4>3>2>1), (3) Most PSS sensor hits, (4) Fewer Gam-jeom / Referee Superiority.',
    xpReward: 45,
  },
  {
    id: 'scen-tiebreaker-2-highest-tech',
    title: 'Round Tie-Breaker #2: Highest Value Technique',
    difficulty: 'national',
    wtArticle: 'WT Art. 15.3 (Tie-Breaker Criterion 2)',
    situation:
      'Round 2 ends tied 6–6 with ZERO turning kicks from either fighter. Chung scored two 3pt head kicks (2 hits). Hong scored three 2pt body kicks (3 hits). Both fighters have 0 Gam-jeom.',
    round: 2,
    clock: '0:00',
    scoreBefore: { chung: 6, hong: 6 },
    gamJeomBefore: { chung: 0, hong: 0 },
    visualCue: {
      chungPos: { x: 42, y: 50 },
      hongPos: { x: 58, y: 50 },
      actionLabel: '6–6 Tie: Chung (3+3) vs Hong (2+2+2)',
      zoneHighlight: 'head',
    },
    question: 'Turning kick points are tied 0–0. Who wins Round 2?',
    options: [
      { id: 'a', label: 'Chung wins Round 2 (Higher value techniques: two 3pt vs zero 3pt)', sublabel: 'Criterion #2: Highest value technique 5 > 4 > 3 > 2 > 1' },
      { id: 'b', label: 'Hong wins Round 2 (More total PSS hits: 3 vs 2)', sublabel: 'Hit volume comes before technique value' },
      { id: 'c', label: 'Round is declared a Draw (0–0 rounds)', sublabel: 'Both fighters get half a round' },
      { id: 'd', label: 'Center Referee chooses the more aggressive athlete', sublabel: 'Jump straight to Superiority' },
    ],
    correctOptionId: 'a',
    explanation:
      'Turning kick points are tied (0–0), so Criterion #2 applies: compare counts of highest-value techniques in descending order (5pt, 4pt, 3pt, 2pt, 1pt). Chung has two 3-point kicks while Hong has zero 3-point kicks — Chung wins Round 2 before PSS hit count is even reached!',
    xpReward: 45,
  },
  {
    id: 'scen-tiebreaker-3-pss-hits',
    title: 'Round Tie-Breaker #3: PSS Registered Hits',
    difficulty: 'olympic',
    wtArticle: 'WT Art. 15.3 (Tie-Breaker Criterion 3)',
    situation:
      'Round 3 finishes tied 5–5. Both fighters scored identical valid techniques (zero turning kicks, one 2pt body kick, one 1pt punch, plus +2 pts from opponent Gam-jeom). However, PSS telemetry recorded 9 registered sensor contacts for Hong vs. 6 for Chung.',
    round: 3,
    clock: '0:00',
    scoreBefore: { chung: 5, hong: 5 },
    gamJeomBefore: { chung: 2, hong: 2 },
    visualCue: {
      chungPos: { x: 44, y: 50 },
      hongPos: { x: 56, y: 50 },
      actionLabel: '5–5 Exact Tech Tie | PSS Hits: Hong 9 vs Chung 6',
      zoneHighlight: 'hogu',
    },
    question: 'Turning points and technique breakdowns are 100% identical. Who takes the Olympic Gold?',
    options: [
      { id: 'a', label: 'Hong wins Round 3 & the Match (More PSS sensor hits: 9 vs 6)', sublabel: 'Criterion #3: Higher number of PSS registered hits' },
      { id: 'b', label: 'Chung wins because Chung scored first in Round 3', sublabel: 'First-to-score tiebreaker' },
      { id: 'c', label: 'Play a 4th Sudden-Death round', sublabel: 'Golden Point tiebreak' },
      { id: 'd', label: 'Coin toss / weigh-in tiebreaker', sublabel: 'Lighter athlete wins' },
    ],
    correctOptionId: 'a',
    explanation:
      'When both turning kick points AND technique value distributions (5pt down to 1pt) are completely tied, WT Criterion #3 awards the round to the fighter with the higher total number of hits registered by the Protector and Scoring System (PSS) — Hong (9 vs 6)!',
    xpReward: 50,
  },
  {
    id: 'scen-cutkick-3s',
    title: 'Cut-Kick Stalling Over 3 Seconds',
    difficulty: 'cadet',
    wtArticle: 'WT Art. 14.3.5 (Lifting Leg >3 Seconds)',
    situation:
      'Chung raises their lead left leg in a chambered cut-kick fence and hops forward for 4 full seconds without extending an actual kick toward Hong\'s Hogu, merely using the elevated knee to block Hong\'s entry.',
    round: 1,
    clock: '1:28',
    scoreBefore: { chung: 2, hong: 0 },
    gamJeomBefore: { chung: 0, hong: 0 },
    visualCue: {
      chungPos: { x: 47, y: 50 },
      hongPos: { x: 58, y: 50 },
      actionLabel: 'Chung leg held up 4.0s — no kick thrown',
      zoneHighlight: 'center',
    },
    question: 'How must the Referee handle Chung\'s prolonged raised leg?',
    options: [
      { id: 'a', label: 'Kal-yeo! Gam-jeom to Chung for lifting leg >3s (+1 pt to Hong)', sublabel: 'Illegal leg-block stalling' },
      { id: 'b', label: 'Allow play to continue — hopping forward counts as attacking', sublabel: 'No limit on cut-kick fencing' },
      { id: 'c', label: 'Gam-jeom to Hong for avoiding the raised leg', sublabel: 'Penalize defender instead' },
      { id: 'd', label: 'Give Chung a verbal Kyong-go (half-point warning)', sublabel: 'Legacy half-point penalty' },
    ],
    correctOptionId: 'a',
    explanation:
      'WT abolished Kyong-go (half-point warnings) years ago — every penalty is a full Gam-jeom (+1 pt to opponent). Under Art. 14.3.5, lifting a leg to impede or stalling in mid-air for more than 3 seconds without executing an attack incurs an immediate Gam-jeom!',
    xpReward: 35,
  },
  {
    id: 'scen-ivr-upheld',
    title: 'IVR Video Replay Appeal — Successful Overturn',
    difficulty: 'national',
    wtArticle: 'WT Art. 21 (Instant Video Replay Quota)',
    situation:
      'Chung lands a dazzling spinning head kick that grazes Hong\'s headgear, yet the PSS headgear fails to register. Chung\'s coach immediately raises the Blue IVR Quota Card within 5 seconds. The Video Replay Jury confirms clean foot contact to the headgear.',
    round: 2,
    clock: '0:27',
    scoreBefore: { chung: 4, hong: 7 },
    gamJeomBefore: { chung: 1, hong: 0 },
    visualCue: {
      chungPos: { x: 46, y: 48 },
      hongPos: { x: 56, y: 48 },
      actionLabel: 'IVR Review: Confirmed 5pt Spin Head Contact!',
      zoneHighlight: 'head',
    },
    question: 'What happens to BOTH the score AND Chung\'s IVR Quota Card?',
    options: [
      { id: 'a', label: 'Chung receives +5 pts (9–7 Chung) AND retains their IVR Card!', sublabel: 'Successful appeal keeps quota intact' },
      { id: 'b', label: 'Chung receives +5 pts (9–7 Chung), but loses the IVR Card for the match', sublabel: 'Card is always spent on use' },
      { id: 'c', label: 'Chung receives +3 pts only (Turning bonus cannot be added by IVR)', sublabel: 'Base head points only' },
      { id: 'd', label: 'No change — PSS sensor readout can never be overridden by IVR', sublabel: 'PSS is absolute' },
    ],
    correctOptionId: 'a',
    explanation:
      'Under WT Article 21, coaches may request IVR for missed head kicks and rotational technical bonuses. When the Review Jury upholds the appeal, the full +5 points are awarded AND the coach RETAINS their IVR Quota Card for future use!',
    xpReward: 45,
  },
  {
    id: 'scen-ivr-rejected',
    title: 'IVR Video Replay Appeal — Rejected Request',
    difficulty: 'national',
    wtArticle: 'WT Art. 21 (IVR Quota Forfeiture)',
    situation:
      'Hong\'s coach raises their sole Red IVR Card claiming Chung crossed the boundary line during an exchange. Slow-motion replay proves Chung\'s back heel stayed 2 centimeters inside the white line.',
    round: 1,
    clock: '0:33',
    scoreBefore: { chung: 5, hong: 3 },
    gamJeomBefore: { chung: 0, hong: 1 },
    visualCue: {
      chungPos: { x: 20, y: 50 },
      hongPos: { x: 34, y: 50 },
      actionLabel: 'IVR Slow-Mo: Chung back heel INSIDE line',
      zoneHighlight: 'boundary',
    },
    question: 'What is the official result of this rejected IVR appeal?',
    options: [
      { id: 'a', label: 'No Gam-jeom on Chung; Hong forfeits their IVR Card for the rest of the match', sublabel: 'Unsuccessful appeal consumes quota' },
      { id: 'b', label: 'No Gam-jeom on Chung, and Hong gets their IVR Card back for Round 2', sublabel: 'IVR resets every round' },
      { id: 'c', label: 'Hong receives a Gam-jeom penalty (+1 pt to Chung) for false appeal', sublabel: 'Automatic misconduct Gam-jeom' },
      { id: 'd', label: 'Chung gets Gam-jeom anyway because front foot crossed', sublabel: 'One foot is enough' },
    ],
    correctOptionId: 'a',
    explanation:
      'Boundary-out requires BOTH feet completely outside the line; with one heel inside, no Gam-jeom occurred. Because Hong\'s appeal was rejected, Hong forfeits their IVR Quota Card for the remainder of the match (no extra Gam-jeom is assessed for a respectful rejected IVR).',
    xpReward: 40,
  },
  {
    id: 'scen-fall-after-kick',
    title: 'Landing a Valid Head Kick — Then Falling Down',
    difficulty: 'olympic',
    wtArticle: 'WT Art. 14.3.2 & Art. 12',
    situation:
      'Chung launches a blistering 3-point Axe Kick that squarely connects with Hong\'s headgear (PSS registers 3 pts). Over-committing their balance, Chung immediately collapses onto one knee and hand right after impact.',
    round: 2,
    clock: '0:51',
    scoreBefore: { chung: 3, hong: 4 },
    gamJeomBefore: { chung: 1, hong: 0 },
    visualCue: {
      chungPos: { x: 49, y: 54 },
      hongPos: { x: 56, y: 50 },
      actionLabel: 'Chung scores 3pt Head Kick, then falls to mat',
      zoneHighlight: 'head',
    },
    question: 'How should the Referee score the valid kick AND Chung\'s subsequent fall?',
    options: [
      { id: 'a', label: 'Chung keeps +3 pts, AND receives Gam-jeom (+1 pt to Hong -> 6–5 Chung)', sublabel: 'Valid prior score stands; fall incurs separate Gam-jeom' },
      { id: 'b', label: 'Cancel Chung\'s 3 pts AND award Gam-jeom to Chung (3–5 Hong)', sublabel: 'Falling nullifies the kick' },
      { id: 'c', label: 'Chung keeps +3 pts with NO Gam-jeom because kick scored cleanly', sublabel: 'Scoring exempts falling' },
      { id: 'd', label: 'Cancel both — restart at 3–4', sublabel: 'Offsetting events' },
    ],
    correctOptionId: 'a',
    explanation:
      'Crucial Olympic rule nuance! When a fighter scores a valid technique BEFORE committing a prohibited act like falling down, the valid points (+3 to Chung) STAND, and the Referee separately calls Gam-jeom on Chung for falling (+1 to Hong). Net result: 6–5 Chung!',
    xpReward: 50,
  },
  {
    id: 'scen-attack-after-kalyeo',
    title: 'Head Kick Landed After "Kal-yeo!"',
    difficulty: 'cadet',
    wtArticle: 'WT Art. 14.3.7 (Attack After Kal-yeo)',
    situation:
      'The Referee shouts "Kal-yeo!" and slices between the fighters to break a prolonged clinch. A full second later, as Chung drops their guard and steps back, Hong fires a roundhouse kick to Chung\'s headgear triggering 3 points on the PSS.',
    round: 1,
    clock: '1:02',
    scoreBefore: { chung: 4, hong: 2 },
    gamJeomBefore: { chung: 0, hong: 0 },
    visualCue: {
      chungPos: { x: 43, y: 50 },
      hongPos: { x: 55, y: 50 },
      actionLabel: 'KAL-YEO! called -> Hong kicks 1s later',
      zoneHighlight: 'head',
    },
    question: 'What action must the Center Referee take?',
    options: [
      { id: 'a', label: 'Annul Hong\'s 3 pts AND declare Gam-jeom on Hong (+1 pt to Chung -> 5–2)', sublabel: 'Void post-Kal-yeo score + safety penalty' },
      { id: 'b', label: 'Allow Hong\'s 3 pts but issue a Gam-jeom (+1 pt to Chung -> 5–5)', sublabel: 'Keep PSS points' },
      { id: 'c', label: 'Annul Hong\'s 3 pts only with a verbal warning', sublabel: 'No Gam-jeom needed' },
      { id: 'd', label: 'Keep Hong\'s 3 pts because Chung shouldn\'t drop guard', sublabel: 'Protect yourself at all times' },
    ],
    correctOptionId: 'a',
    explanation:
      'All combat halts instantaneously at "Kal-yeo!". Any technique delivered clearly after Kal-yeo is illegal (Art. 14.3.7): the Referee MUST invalidate any points triggered on the PSS AND assess a Gam-jeom on Hong (+1 pt to Chung, 5–2).',
    xpReward: 40,
  },
  {
    id: 'scen-face-punch',
    title: 'Direct Fist Strike to the Face',
    difficulty: 'cadet',
    wtArticle: 'WT Art. 14.3.8 (Hand Attack to Face)',
    situation:
      'Closing distance aggressively, Chung throws a straight punch aimed at Hong\'s chest, but Hong ducks low and Chung\'s fist connects squarely with Hong\'s jaw/faceguard.',
    round: 2,
    clock: '1:35',
    scoreBefore: { chung: 2, hong: 2 },
    gamJeomBefore: { chung: 0, hong: 0 },
    visualCue: {
      chungPos: { x: 48, y: 50 },
      hongPos: { x: 55, y: 50 },
      actionLabel: 'Chung fist contacts Hong\'s face',
      zoneHighlight: 'head',
    },
    question: 'What is the proper WT Referee ruling?',
    options: [
      { id: 'a', label: 'Kal-yeo! Zero points for Chung; Gam-jeom on Chung (+1 pt to Hong -> 2–3)', sublabel: 'Hand attacks to the face are strictly prohibited' },
      { id: 'b', label: 'Award 1 point to Chung — Hong ducked into the punch', sublabel: 'Valid punch' },
      { id: 'c', label: 'Award 3 points to Chung for head contact', sublabel: 'All head strikes = 3 pts' },
      { id: 'd', label: 'Play on — accidental face punches carry no penalty', sublabel: 'No call' },
    ],
    correctOptionId: 'a',
    explanation:
      'In World Taekwondo Kyorugi, punches are ONLY permitted to the colored trunk protector (Hogu). Any hand attack striking the opponent\'s face incurs an immediate Gam-jeom (+1 pt to opponent) and zero points.',
    xpReward: 35,
  },
  {
    id: 'scen-attack-fallen',
    title: 'Kicking a Fallen Opponent',
    difficulty: 'national',
    wtArticle: 'WT Art. 14.3.2 & 14.3.9',
    situation:
      'Hong slips on the mat and drops flat onto one knee. Seeing Hong down, Chung immediately swings a follow-up body kick that strikes Hong\'s Hogu for 2 PSS points.',
    round: 3,
    clock: '0:49',
    scoreBefore: { chung: 6, hong: 6 },
    gamJeomBefore: { chung: 1, hong: 1 },
    visualCue: {
      chungPos: { x: 47, y: 50 },
      hongPos: { x: 56, y: 58 },
      actionLabel: 'Hong kneels on mat -> Chung kicks Hogu',
      zoneHighlight: 'hogu',
    },
    question: 'What is the exact official dual ruling here?',
    options: [
      { id: 'a', label: 'Cancel Chung\'s 2 pts; Gam-jeom to Hong (falling) AND Gam-jeom to Chung (striking fallen) -> 7–7', sublabel: 'Both violations penalized independently; illegal kick voided' },
      { id: 'b', label: 'Keep Chung\'s 2 pts and Gam-jeom Hong only (9–6 Chung)', sublabel: 'Hong fell first' },
      { id: 'c', label: 'Gam-jeom Chung only — cancel Hong\'s fall penalty (6–7 Hong)', sublabel: 'Only second foul counts' },
      { id: 'd', label: 'Immediate RSC stoppage for Chung', sublabel: 'Knockdown victory' },
    ],
    correctOptionId: 'a',
    explanation:
      'Both prohibited acts occurred: Hong receives Gam-jeom for falling down (+1 to Chung), Chung\'s kick after Hong hit the mat is invalidated, and Chung receives Gam-jeom for attacking a fallen opponent (+1 to Hong). Score advances symmetrically to 7–7!',
    xpReward: 50,
  },
  {
    id: 'scen-best-of-3-sweep',
    title: 'Best-of-3 Format — Straight 2–0 Sweep',
    difficulty: 'cadet',
    wtArticle: 'WT Art. 15.1 (Best-of-3 Match Winner)',
    situation:
      'Chung won Round 1 (9–4) and just won Round 2 (6–6 by Turning Kick Tie-Breaker). Hong\'s coach asks for Round 3 to begin so Hong can catch up on cumulative points (15–10).',
    round: 2,
    clock: '0:00',
    scoreBefore: { chung: 6, hong: 6 },
    gamJeomBefore: { chung: 0, hong: 1 },
    visualCue: {
      chungPos: { x: 40, y: 50 },
      hongPos: { x: 60, y: 50 },
      actionLabel: 'Rounds Won: Chung 2 – 0 Hong',
      zoneHighlight: 'center',
    },
    question: 'Does Round 3 get contested?',
    options: [
      { id: 'a', label: 'NO — Chung wins the match 2–0 immediately! Round 3 is not played', sublabel: 'First athlete to win 2 rounds wins the Best-of-3 bout' },
      { id: 'b', label: 'YES — All 3 rounds are always fought for cumulative score', sublabel: 'Total points decide the match' },
      { id: 'c', label: 'YES — Because Round 2 was won by tie-breaker instead of clear points', sublabel: 'Tie-breaker rounds require Round 3' },
      { id: 'd', label: 'Only if Hong\'s coach spends their IVR card', sublabel: 'IVR forces Round 3' },
    ],
    correctOptionId: 'a',
    explanation:
      'Since 2022, WT Kyorugi operates strictly on a Best-of-3 Rounds system where each round starts 0–0 and counts independently. The first athlete to win 2 rounds wins the match immediately — Round 3 is only contested if tied 1–1!',
    xpReward: 35,
  },
  {
    id: 'scen-tiebreaker-4-gamjeom',
    title: 'Round Tie-Breaker #4: Fewer Gam-jeom & Superiority',
    difficulty: 'olympic',
    wtArticle: 'WT Art. 15.3 (Final Round Tie-Breaker)',
    situation:
      'In a razor-tight defensive Round 3, the clock hits 0:00 tied 4–4. Neither fighter landed a turning kick; both scored identical highest-value techniques (one 2pt body kick plus valid punches/penalties); and PSS telemetry registered exactly 6 sensor hits for each. However, Chung received 1 Gam-jeom while Hong received 2 Gam-jeom.',
    round: 3,
    clock: '0:00',
    scoreBefore: { chung: 4, hong: 4 },
    gamJeomBefore: { chung: 1, hong: 2 },
    visualCue: {
      chungPos: { x: 44, y: 50 },
      hongPos: { x: 56, y: 50 },
      actionLabel: '4–4 Tie (Identical Kicks & PSS) | Gam-jeom: Chung 1 vs Hong 2',
      zoneHighlight: 'center',
    },
    question: 'When turning kicks, highest-value techniques, AND PSS hits are all dead even, what breaks the tie?',
    options: [
      { id: 'a', label: 'Chung wins Round 3 (Fewer Gam-jeom: 1 vs 2; if still equal, Referee Superiority)', sublabel: 'Criterion #4: Fewer Gam-jeom / Superiority' },
      { id: 'b', label: 'Hong wins Round 3 for absorbing more penalties', sublabel: 'Higher penalty count' },
      { id: 'c', label: 'Match ends in a rare official Draw', sublabel: 'Both advance' },
      { id: 'd', label: 'Replay the entire 2-minute Round 3 from 0–0', sublabel: 'Full round restart' },
    ],
    correctOptionId: 'a',
    explanation:
      'Criterion #4 in the WT Best-of-3 tiebreaker checks fewer Gam-jeom penalties received (Chung 1 < Hong 2), followed by Center Referee & Judges Superiority (Woo-se-girok) if even Gam-jeom are equal — guaranteeing a decisive Olympic winner every round!',
    xpReward: 50,
  },
];

/* -------------------------------------------------------------------------- */
/*  WT RECOGNIZED POOMSAE 10.00-POINT SCORING & DEDUCTION GUIDE               */
/* -------------------------------------------------------------------------- */

export const POOMSAE_DEDUCTION_GUIDE: PoomsaeDeductionGuideItem[] = [
  {
    id: 'acc-minor',
    category: 'accuracy',
    severity: 'minor',
    points: '-0.1 per fault',
    title: 'Minor Accuracy Deduction (Basic Movement Precision)',
    description:
      'Deducted from the 4.00 Accuracy pool each time a movement deviates slightly from official Kukkiwon technical standards.',
    examples: [
      'Front stance (Ap-kubi) slightly too short or rear foot rotated past 30°.',
      'Blocking wrist finishes slightly above/below target zone or off centerline.',
      'Minor balance tremor on single-leg kick chamber or Hakdari-seogi.',
      'Slight timing rush or hesitation between linked techniques.',
    ],
  },
  {
    id: 'acc-major',
    category: 'accuracy',
    severity: 'major',
    points: '-0.3 per fault',
    title: 'Major Accuracy Deduction (Substantial Technical Error)',
    description:
      'Deducted from the 4.00 Accuracy pool for clearly incorrect techniques, wrong stances, missing Kihap, or major balance breaks.',
    examples: [
      'Executing wrong stance (e.g., Ap-seogi instead of Ap-kubi or Dwit-kubi).',
      'Using wrong arm/foot, wrong block height, or turning the wrong direction.',
      'Missing an official Kihap (or shouting Kihap on the wrong step, e.g., Taegeuk 6 move 19).',
      'Visible stumble, hop during Crane Stance, or pausing >3 seconds forgetting the sequence.',
    ],
  },
  {
    id: 'pres-speed-power',
    category: 'presentation',
    severity: 'criterion',
    points: '0.0 – 2.0 pts',
    title: 'Speed & Power (속도와 힘)',
    description:
      'Evaluates explosive snap acceleration at the moment of impact, crisp hip-to-limb kinetic transfer, and crisp stillness immediately upon locking each movement.',
    examples: [
      'Maximum velocity concentrated into the final 15% of every punch, block, and kick.',
      'Firm grounded rooting with zero spongy rebound on stance stops.',
    ],
  },
  {
    id: 'pres-rhythm-tempo',
    category: 'presentation',
    severity: 'criterion',
    points: '0.0 – 2.0 pts',
    title: 'Rhythm, Tempo & Strength Control (강약 · 완급)',
    description:
      'Evaluates authentic Kukkiwon cadence — contrasting fluid slow-tension movements (e.g., 5s Arae-hechyeo-makgi, 8s Koryo hammerfist) with lightning-fast combination volleys.',
    examples: [
      'Smooth breathing cadence and exact pauses between sections without mechanical stiffness.',
      'Clear distinction between fast staccato double punches and serene slow blocks.',
    ],
  },
  {
    id: 'pres-expression',
    category: 'presentation',
    severity: 'criterion',
    points: '0.0 – 2.0 pts',
    title: 'Expression of Energy & Spirit (기의 표현)',
    description:
      'Evaluates commanding gaze (Si-seon), proud posture, resonant Kihap projection from the diaphragm, and embodiment of the form\'s Trigram or Dan philosophy.',
    examples: [
      'Eyes lock onto each new direction BEFORE the body turns.',
      'Crisp, confident presence from Charyeot/Junbi through final Baro return.',
    ],
  },
];

import type {
  PalgwaeTrigram,
  TaekwondoTenet,
  TechniqueCategoryMeta,
  TechniqueCodexEntry,
} from '../types/taekwondo';

export const TECHNIQUE_CATEGORIES: TechniqueCategoryMeta[] = [
  {
    id: 'seogi',
    hangul: '서기',
    romanization: 'Seogi',
    english: 'Stances',
    description:
      'Rooted biomechanical foundations governing balance, center-of-gravity control, weight distribution, and kinetic power transfer.',
  },
  {
    id: 'makgi',
    hangul: '막기',
    romanization: 'Makgi',
    english: 'Blocks',
    description:
      'Defensive forearm, knifehand, and palm-heel trajectories that deflect incoming attacks across low, middle, and high target zones.',
  },
  {
    id: 'jireugi',
    hangul: '지르기',
    romanization: 'Jireugi',
    english: 'Punches & Thrusts',
    description:
      'Linear penetrating attacks powered by rotational hip torque, hikite reaction force, and precise wrist snap on impact.',
  },
  {
    id: 'chigi',
    hangul: '치기',
    romanization: 'Chigi',
    english: 'Strikes',
    description:
      'Angular, whipping, and close-quarter impacts utilizing knifehand, backfist, hammerfist, elbow, arc-hand, and knee.',
  },
  {
    id: 'chagi',
    hangul: '차기',
    romanization: 'Chagi',
    english: 'Kicks',
    description:
      'Signature Taekwondo lower-limb weapons spanning linear thrusts, rotational whips, crescent target kicks, and 4–5pt Olympic spinning strikes.',
  },
];

export const TECHNIQUES: TechniqueCodexEntry[] = [
  /* ------------------------------------------------------------------------ */
  /*  SEOGI (STANCES) — 10 ENTRIES                                            */
  /* ------------------------------------------------------------------------ */
  {
    id: 'naranhi-seogi',
    category: 'seogi',
    hangul: '나란히서기',
    romanization: 'Naranhi-seogi',
    english: 'Parallel Ready Stance',
    beltLevel: '10-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Feet parallel and pointing straight forward, spaced exactly one foot-length apart (inside edges).',
      'Weight distributed evenly 50/50 across both soles; knees unlocked but straight.',
      'In Kibon-junbi, fists rest one fist-width in front of lower abdomen (Danjon) with elbows relaxed.',
    ],
    commonErrors: [
      'Toes flared outward into a V-shape instead of strictly parallel.',
      'Stance wider than one shoulder width.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-6', 'keumgang', 'pyongwon'],
    description:
      'The universal Kukkiwon ready stance (Junbi) establishing centered breathing, symmetry, and calm readiness before every Poomsae.',
  },
  {
    id: 'ap-seogi',
    category: 'seogi',
    hangul: '앞서기',
    romanization: 'Ap-seogi',
    english: 'Walking Stance',
    beltLevel: '10-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Length of one natural walking pace (~3 foot lengths from rear heel to front toes).',
      'Width equals one fist-width laterally between inside foot edges; rear foot turned outward 30°.',
      'Weight split evenly 50/50 with both legs straight yet supple for rapid transitions.',
    ],
    commonErrors: [
      'Stretching too long into a shallow Ap-kubi.',
      'Standing on a single straight tightrope line (zero lateral width).',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-4', 'taegeuk-7'],
    description:
      'Agile upright walking stance prized for rapid directional changes, brisk strikes, and effortless kicks.',
  },
  {
    id: 'ap-kubi',
    category: 'seogi',
    hangul: '앞굽이',
    romanization: 'Ap-kubi',
    english: 'Forward / Front Stance',
    beltLevel: '9-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Length equals 4.5 foot lengths (1.5 natural paces); width equals 1 shoulder width between centers of feet.',
      'Front knee deeply bent vertically over front toes (plumb line hits big toe); rear leg locked completely straight.',
      'Rear foot angled outward precisely 30° with entire heel pressed firmly to floor; 60% front / 40% rear weight.',
    ],
    commonErrors: [
      'Rear knee slightly bent or rear heel lifting during impact.',
      'Rear foot rotated outward past 45°–60°, opening hips prematurely.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-4', 'taegeuk-5', 'taegeuk-6', 'taegeuk-7', 'taegeuk-8', 'koryo'],
    description:
      'The signature power stance of Kukkiwon Taekwondo, channeling forward ground-reaction force into devastating punches and blocks.',
  },
  {
    id: 'dwit-kubi',
    category: 'seogi',
    hangul: '뒷굽이',
    romanization: 'Dwit-kubi',
    english: 'Back Stance (L-Stance)',
    beltLevel: '6-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Length of 3 foot lengths with both heels aligned along a single straight axis (L-formation).',
      'Front foot points straight ahead (0°); rear foot points strictly perpendicular (90°).',
      '70% of body weight anchored over the deeply bent rear leg; 30% on the slightly bent front leg; torso upright.',
    ],
    commonErrors: [
      'Shifting weight 50/50 instead of anchoring 70% over the rear hip.',
      'Allowing rear knee to collapse inward instead of tracking directly over rear toes.',
    ],
    featuredInPoomsae: ['taegeuk-3', 'taegeuk-4', 'taegeuk-5', 'taegeuk-6', 'taegeuk-7', 'taegeuk-8', 'koryo', 'keumgang', 'taebaek'],
    description:
      'A poised defensive counter-stance that protects the center mass while coiling the lead leg for instantaneous snapping kicks or forward lunges.',
  },
  {
    id: 'juchum-seogi',
    category: 'seogi',
    hangul: '주춤서기',
    romanization: 'Juchum-seogi',
    english: 'Horse-Riding Stance',
    beltLevel: '8-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Feet spaced 2 shoulder-widths apart (approx. 2.5–3 foot lengths) with outer edges strictly parallel pointing straight ahead.',
      'Hips dropped low with knees pressed outward directly over the middle toes; shins nearly vertical.',
      'Spine held completely upright with 50/50 weight distribution and glutes tucked under.',
    ],
    commonErrors: [
      'Toes duck-footed outward instead of parallel.',
      'Torso leaning forward or knees buckling inward.',
    ],
    featuredInPoomsae: ['taegeuk-7', 'koryo', 'keumgang', 'taebaek', 'pyongwon', 'sipjin'],
    description:
      'An immovable lateral foundation building lower-body endurance, rooting strength, and explosive sideways power.',
  },
  {
    id: 'beom-seogi',
    category: 'seogi',
    hangul: '범서기',
    romanization: 'Beom-seogi',
    english: 'Tiger Stance',
    beltLevel: '2-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Compact 1.5–2 foot lengths with ~90% weight loaded on the bent rear leg (rear foot angled ~30°).',
      'Front foot rests lightly on the ball of the foot (Ap-chuk) with the heel elevated high off the mat.',
      'Both knees bent and spring-loaded for instant lead-leg kicking or explosive forward pounce.',
    ],
    commonErrors: [
      'Setting the front heel down flat onto the floor.',
      'Over-rotating rear foot to 90° like Dwit-kubi.',
    ],
    featuredInPoomsae: ['taegeuk-7', 'taegeuk-8', 'taebaek', 'jitae', 'hansoo'],
    description:
      'Modeled on a coiled tiger ready to spring, balancing extreme agility with effortless front-leg kick initiation.',
  },
  {
    id: 'kkoa-seogi',
    category: 'seogi',
    hangul: '꼬아서기',
    romanization: 'Kkoa-seogi',
    english: 'Cross Stance (Ap / Dwi)',
    beltLevel: '4-geup',
    targetZone: 'neutral',
    biomechanics: [
      'One foot crosses tightly in front (Ap-kkoa) or behind (Dwi-kkoa) the primary weight-bearing foot.',
      'Primary foot plants flat supporting ~80% weight; crossed foot rests briskly on ball of foot with heel raised.',
      'Knees nested close together and flexed to absorb landing shock cleanly.',
    ],
    commonErrors: [
      'Standing straight-legged or planting both heels flat.',
      'Spacing the feet too far apart laterally, sacrificing balance.',
    ],
    featuredInPoomsae: ['taegeuk-5', 'taegeuk-7', 'koryo', 'keumgang'],
    description:
      'Dynamic transitional landing stance absorbing kinetic momentum after leaping kicks, spins, and knee strikes.',
  },
  {
    id: 'hakdari-seogi',
    category: 'seogi',
    hangul: '학다리서기',
    romanization: 'Hakdari-seogi',
    english: 'Crane One-Leg Stance',
    beltLevel: '2-dan',
    targetZone: 'neutral',
    biomechanics: [
      '100% weight rooted through a slightly flexed standing leg (knee unlocked for micro-stability).',
      'Elevated foot\'s sole/instep presses snugly against the inner knee hollow of the standing leg.',
      'Hips level and spine tall; gaze fixed calmly on target without ankle wobble.',
    ],
    commonErrors: [
      'Locking standing knee rigid, causing rapid balance oscillation.',
      'Dropping lifted foot down toward the shin/ankle instead of knee level.',
    ],
    featuredInPoomsae: ['keumgang', 'pyongwon', 'jitae', 'chonkwon', 'ilyeo'],
    description:
      'Signature Black Belt balance stance of Poomsae Keumgang, embodying stillness like a crane perched atop Diamond Mountain.',
  },
  {
    id: 'moa-seogi',
    category: 'seogi',
    hangul: '모아서기',
    romanization: 'Moa-seogi',
    english: 'Closed Stance',
    beltLevel: '2-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Inside edges of both feet pressed flush together from big toes through heels.',
      'Legs straight, core braced, pelvis neutral, and crown lifted tall.',
      'Frequently paired with slow meditative tension moves (Bojumeok-junbi, Koryo slow hammerfist).',
    ],
    commonErrors: [
      'Leaving an unintended gap between heels or balls of feet.',
    ],
    featuredInPoomsae: ['taegeuk-7', 'koryo', 'chonkwon', 'ilyeo'],
    description:
      'Centered vertical alignment stance uniting stillness, meditation, and controlled breathing transitions.',
  },
  {
    id: 'wen-oreun-seogi',
    category: 'seogi',
    hangul: '왼서기 / 오른서기',
    romanization: 'Wen-seogi / Oreun-seogi',
    english: 'Left / Right Compact Stance',
    beltLevel: '4-geup',
    targetZone: 'neutral',
    biomechanics: [
      'Feet spaced one foot-length apart with lead foot facing 90° toward the target and rear foot facing straight ahead.',
      'Weight balanced evenly 50/50 with natural upright posture.',
    ],
    commonErrors: [
      'Staying overly wide like Ap-kubi after pulling back from a low block.',
    ],
    featuredInPoomsae: ['taegeuk-5'],
    description:
      'Compact 90°-angled natural stance introduced in Taegeuk 5 Jang to pair with downward hammerfist strikes.',
  },

  /* ------------------------------------------------------------------------ */
  /*  MAKGI (BLOCKS) — 10 ENTRIES                                             */
  /* ------------------------------------------------------------------------ */
  {
    id: 'arae-makgi',
    category: 'makgi',
    hangul: '아래막기',
    romanization: 'Arae-makgi',
    english: 'Low Block',
    beltLevel: '10-geup',
    targetZone: 'low',
    biomechanics: [
      'Chamber blocking fist palm-in above opposite shoulder; guiding arm extends forward at abdomen height.',
      'Sweep outer forearm (Bakkat-palmok) sharply downward, snapping wrist 180° at final 15% of travel.',
      'Terminate one fist-width above the front knee/thigh with elbow slightly unlocked; reaction hand snaps to hip.',
    ],
    commonErrors: [
      'Stopping fist directly on the leg or letting arm sweep too far outside the thigh.',
      'Failing to chamber high enough over the opposite shoulder.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-5', 'taegeuk-6', 'koryo'],
    description:
      'Foundational lower-gate deflection sweeping kicks and groin attacks safely off the centerline.',
  },
  {
    id: 'momtong-an-makgi',
    category: 'makgi',
    hangul: '몸통안막기',
    romanization: 'Momtong-an-makgi',
    english: 'Middle Inside Block',
    beltLevel: '9-geup',
    targetZone: 'middle',
    biomechanics: [
      'Chamber blocking fist outside ear/shoulder with palm facing outward; opposite hand reaches forward.',
      'Sweep outer forearm inward across torso, snapping palm inward at solar-plexus centerline.',
      'Fist finishes at exact shoulder height with 90°–110° elbow bend, one palm-width clear of torso.',
    ],
    commonErrors: [
      'Overshooting the centerline past the opposite shoulder.',
      'Dropping elbow down against ribs instead of floating cleanly.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-4', 'taegeuk-5', 'taegeuk-7', 'koryo'],
    description:
      'Core trunk-level deflection sweeping linear punches inward across the centerline.',
  },
  {
    id: 'momtong-bakkat-makgi',
    category: 'makgi',
    hangul: '몸통바깥막기',
    romanization: 'Momtong-bakkat-makgi',
    english: 'Middle Outward Block',
    beltLevel: '5-geup',
    targetZone: 'middle',
    biomechanics: [
      'Chamber blocking fist beneath opposite elbow/ribcage with palm facing inward.',
      'Drive outer forearm outward across the body, rotating wrist crisply so palm faces inward at outer shoulder line.',
      'Elbow remains flexed 90°–110° at one fist distance from torso.',
    ],
    commonErrors: [
      'Sweeping fist way outside shoulder line, leaving torso unguarded.',
    ],
    featuredInPoomsae: ['taegeuk-4', 'taegeuk-6'],
    description:
      'Lateral outer-forearm sweep clearing middle attacks outward to open counter-punching angles.',
  },
  {
    id: 'olgul-makgi',
    category: 'makgi',
    hangul: '얼굴막기',
    romanization: 'Olgul-makgi',
    english: 'High Rising Block',
    beltLevel: '8-geup',
    targetZone: 'high',
    biomechanics: [
      'Cross blocking forearm under opposite forearm at chest level before driving upward.',
      'Finish one fist-width above forehead centerline, forearm angled upward ~15° so strikes glance off cleanly.',
      'Outer forearm faces forward with knuckles rotated downward/outward.',
    ],
    commonErrors: [
      'Holding forearm flat horizontally or resting it directly against the forehead.',
      'Allowing blocking hand to drift behind the hairline.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-5'],
    description:
      'Overhead rising roof deflection protecting the cranium against downward strikes and axe kicks.',
  },
  {
    id: 'sonnal-momtong-makgi',
    category: 'makgi',
    hangul: '손날 몸통막기',
    romanization: 'Sonnal-momtong-makgi',
    english: 'Double Knifehand Middle Block',
    beltLevel: '5-geup',
    targetZone: 'middle',
    biomechanics: [
      'Both hands taut in knifehand (fingers pressed tightly together, thumbs folded cleanly across palms).',
      'Lead knifehand blocks outward to shoulder height (110° elbow); rear knifehand hovers horizontally 5cm off solar plexus.',
      'Paired almost universally with 70/30 Dwit-kubi (Back Stance).',
    ],
    commonErrors: [
      'Splayed fingers or protruding thumbs.',
      'Pressing rear supporting palm flat against the dobok chest.',
    ],
    featuredInPoomsae: ['taegeuk-4', 'taegeuk-6', 'taegeuk-8', 'koryo', 'taebaek', 'sipjin', 'ilyeo'],
    description:
      'Hallmark open-hand double guard combining outer deflection with immediate centerline chest protection.',
  },
  {
    id: 'hansonnal-olgul-biteureo-makgi',
    category: 'makgi',
    hangul: '한손날 얼굴비틀어막기',
    romanization: 'Hansonnal-olgul-biteureo-makgi',
    english: 'Single Knifehand High Twisting Block',
    beltLevel: '3-geup',
    targetZone: 'high',
    biomechanics: [
      'Executed with opposite hand to front leg in Ap-kubi, inducing a crisp 30° reverse torso twist.',
      'Knifehand slices upward and outward to temple height while opposite fist pulls cleanly to hip.',
    ],
    commonErrors: [
      'Failing to twist upper torso into the opposite-hand block.',
    ],
    featuredInPoomsae: ['taegeuk-6'],
    description:
      'Signature twisting deflection of Taegeuk 6 Jang that coils the hips to unleash an immediate Dollyeo-chagi.',
  },
  {
    id: 'batangson-momtong-makgi',
    category: 'makgi',
    hangul: '바탕손 몸통막기',
    romanization: 'Batangson-momtong-makgi',
    english: 'Palm-Heel Middle Block',
    beltLevel: '3-geup',
    targetZone: 'middle',
    biomechanics: [
      'Fingers slightly curled back with wrist cocked to present the firm meaty base of the palm (Batangson).',
      'Press diagonally inward-downward across solar plexus stopping at centerline.',
    ],
    commonErrors: [
      'Floppy flat hand slapping sideways instead of firm palm-heel push.',
    ],
    featuredInPoomsae: ['taegeuk-6', 'taegeuk-7', 'taegeuk-8', 'koryo'],
    description:
      'Supple yet rigid palm-heel check that stifles punches and immediately traps for reverse counter-strikes.',
  },
  {
    id: 'gawi-makgi',
    category: 'makgi',
    hangul: '가위막기',
    romanization: 'Gawi-makgi',
    english: 'Scissor Block',
    beltLevel: '2-geup',
    targetZone: 'middle',
    biomechanics: [
      'Simultaneous execution of Arae-makgi (Low Block) with one arm and Momtong-bakkat-makgi (Middle Outward Block) with the other.',
      'Arms cross cleanly at chest before snapping simultaneously into opposing vertical gates.',
    ],
    commonErrors: [
      'Staggering arrival timing so low block finishes before middle block.',
    ],
    featuredInPoomsae: ['taegeuk-7', 'taebaek'],
    description:
      'Dual-gate synchronized defense neutralizing simultaneous high/middle and low attacks like shears.',
  },
  {
    id: 'arae-hechyeo-makgi',
    category: 'makgi',
    hangul: '아래 헤쳐막기',
    romanization: 'Arae-hechyeo-makgi',
    english: 'Low Wedging / Spreading Block',
    beltLevel: '3-geup',
    targetZone: 'low',
    biomechanics: [
      'Cross wrists cleanly in front of sternum, then press both outer forearms steadily downward and outward.',
      'Finish symmetrically one fist outside each thigh with tension maintained throughout a 5-second exhale.',
    ],
    commonErrors: [
      'Rushing the slow breathing cadence or raising shoulders.',
    ],
    featuredInPoomsae: ['taegeuk-6', 'keumgang', 'hansoo'],
    description:
      'Two-arm wedging release breaking wrist grabs or dual-arm clinches with meditative slow-tension control.',
  },
  {
    id: 'keumgang-makgi',
    category: 'makgi',
    hangul: '금강막기',
    romanization: 'Keumgang-makgi',
    english: 'Diamond Block (High + Low)',
    beltLevel: '2-dan',
    targetZone: 'high',
    biomechanics: [
      'Simultaneous Olgul-makgi overhead and Arae-makgi across lower thigh while standing poised in Hakdari-seogi or Ap-kubi.',
      'Embodies unbreakable diamond symmetry protecting crown and lower gate simultaneously.',
    ],
    commonErrors: [
      'Letting upper block drift too low while concentrating on one-leg balance.',
    ],
    featuredInPoomsae: ['keumgang', 'pyongwon', 'jitae', 'chonkwon', 'hansoo', 'ilyeo'],
    description:
      'Iconic Black Belt dual-level fortress block named after Diamond Mountain (Mt. Keumgang).',
  },

  /* ------------------------------------------------------------------------ */
  /*  JIREUGI (PUNCHES & THRUSTS) — 6 ENTRIES                                 */
  /* ------------------------------------------------------------------------ */
  {
    id: 'momtong-jireugi',
    category: 'jireugi',
    hangul: '몸통지르기',
    romanization: 'Momtong-jireugi',
    english: 'Middle Straight Punch',
    beltLevel: '10-geup',
    targetZone: 'middle',
    kyorugiPoints: 1,
    biomechanics: [
      'Drive fist straight along solar-plexus centerline from hip chamber; rotate forearm 180° in final 15% of extension.',
      'Impact squarely with first two knuckles (Jeong-gwon) keeping wrist completely straight.',
      'Opposite reaction fist (Hikite) pulls explosively back above pelvic crest to double rotational torque.',
    ],
    commonErrors: [
      'Flaring elbow outward before extending or bending wrist upward.',
      'Punching toward own shoulder instead of center solar plexus.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-4', 'taegeuk-6', 'taegeuk-8', 'koryo', 'taebaek'],
    description:
      'The fundamental linear punch of Kukkiwon Taekwondo — and a valid 1-point Hogu scoring strike in Olympic Kyorugi.',
  },
  {
    id: 'olgul-jireugi',
    category: 'jireugi',
    hangul: '얼굴지르기',
    romanization: 'Olgul-jireugi',
    english: 'High Straight Punch',
    beltLevel: '7-geup',
    targetZone: 'high',
    biomechanics: [
      'Angle linear thrust cleanly upward from ribcage straight to philtrum (between nose and upper lip) height.',
      'Keep punching shoulder dropped and relaxed despite elevated target trajectory.',
    ],
    commonErrors: [
      'Punching wildly above top of head or shrugging shoulders.',
    ],
    featuredInPoomsae: ['taegeuk-2', 'jitae'],
    description:
      'Precise face-level punch targeting the philtrum centerline in Poomsae (note: face punches are prohibited Gam-jeom in WT Kyorugi!).',
  },
  {
    id: 'dubeon-momtong-jireugi',
    category: 'jireugi',
    hangul: '두번 몸통지르기',
    romanization: 'Dubeon-momtong-jireugi',
    english: 'Double Middle Punch',
    beltLevel: '6-geup',
    targetZone: 'middle',
    biomechanics: [
      'Rapid two-beat combination (Baro + Bandae) launched within a single grounded stance.',
      'First punch locks with full hip twist, instantaneously cycling into opposite hip torque for second strike.',
    ],
    commonErrors: [
      'Shortening the first punch to rush the second.',
    ],
    featuredInPoomsae: ['taegeuk-3', 'taegeuk-4', 'taegeuk-8', 'taebaek', 'sipjin', 'hansoo'],
    description:
      'Staccato twin-punch volley testing rhythmic hip-snap elasticity without lifting center of gravity.',
  },
  {
    id: 'yeop-jireugi',
    category: 'jireugi',
    hangul: '옆지르기',
    romanization: 'Yeop-jireugi',
    english: 'Side Punch',
    beltLevel: '2-geup',
    targetZone: 'middle',
    biomechanics: [
      'Executed from deep Juchum-seogi (Horse Stance) shooting fist laterally along shoulder plane.',
      'Spine stays strictly vertical; head turns 90° sharply toward punching target.',
    ],
    commonErrors: [
      'Leaning upper torso sideways over the knee toward the target.',
    ],
    featuredInPoomsae: ['taegeuk-5', 'taegeuk-7', 'koryo', 'taebaek', 'pyongwon'],
    description:
      'Commanding lateral punch anchoring Juchum-seogi finales including the Kihap of Taegeuk 7 Jang.',
  },
  {
    id: 'danggyeo-teok-jireugi',
    category: 'jireugi',
    hangul: '당겨 턱지르기',
    romanization: 'Danggyeo-teok-jireugi',
    english: 'Pulling Jaw Uppercut Punch',
    beltLevel: '1-geup',
    targetZone: 'high',
    biomechanics: [
      'Lead hand grasps and pulls opponent\'s lapel/shoulder steadily back to chest while rear fist drives upward in a tight palm-up uppercut.',
      'In Taegeuk 8 Jang, performed over 5 seconds of controlled dynamic tension.',
    ],
    commonErrors: [
      'Swinging a wide looping hook instead of a tight vertical-axis uppercut.',
    ],
    featuredInPoomsae: ['taegeuk-8', 'taebaek', 'pyongwon'],
    description:
      'Close-quarter pull-and-uppercut generating crushing opposing-force impact against an opponent\'s chin.',
  },
  {
    id: 'pyeonsonkkeut-sewo-jireugi',
    category: 'jireugi',
    hangul: '편손끝 세워찌르기',
    romanization: 'Pyeonsonkkeut-sewo-jireugi',
    english: 'Vertical Spearhand Thrust',
    beltLevel: '5-geup',
    targetZone: 'middle',
    biomechanics: [
      'Slightly bend middle finger so index, middle, and ring tips align as a unified spear point; thumb tucked tightly.',
      'Palm faces strictly vertical (thumb edge up); supporting open hand braces underneath striking elbow.',
    ],
    commonErrors: [
      'Thrusting with palm horizontal instead of vertical (Sewo).',
    ],
    featuredInPoomsae: ['taegeuk-4', 'taebaek', 'sipjin'],
    description:
      'Precision piercing thrust aimed at the solar plexus, introduced in Taegeuk 4 Jang.',
  },

  /* ------------------------------------------------------------------------ */
  /*  CHIGI (STRIKES) — 7 ENTRIES                                             */
  /* ------------------------------------------------------------------------ */
  {
    id: 'sonnal-mok-chigi',
    category: 'chigi',
    hangul: '손날 목치기',
    romanization: 'Sonnal-mok-chigi',
    english: 'Knifehand Neck Strike',
    beltLevel: '6-geup',
    targetZone: 'high',
    biomechanics: [
      'Chamber striking knifehand palm-in beside opposite ear; non-striking open hand reaches forward.',
      'Whip fleshy outer blade of hand horizontally inward to neck height, finishing palm-up while guard hand covers solar plexus.',
    ],
    commonErrors: [
      'Pulling non-striking hand into a fist at hip instead of open solar-plexus guard.',
    ],
    featuredInPoomsae: ['taegeuk-3', 'koryo', 'chonkwon', 'ilyeo'],
    description:
      'Crisp rotational strike targeting the carotid/neck line with hardened outer blade of the hand.',
  },
  {
    id: 'jebipoom-mok-chigi',
    category: 'chigi',
    hangul: '제비품 목치기',
    romanization: 'Jebipoom-mok-chigi',
    english: 'Swallow-Form Neck Strike',
    beltLevel: '5-geup',
    targetZone: 'high',
    biomechanics: [
      'Simultaneous open-knifehand high outer block overhead paired with opposite knifehand inward strike to neck.',
      'Resembles the angled wings of a diving swallow in flight.',
    ],
    commonErrors: [
      'Closing high blocking hand into a fist instead of keeping both hands open.',
    ],
    featuredInPoomsae: ['taegeuk-4', 'taebaek'],
    description:
      'Graceful simultaneous defense-and-counter epitomizing Taekwondo efficiency.',
  },
  {
    id: 'deungjumeok-ap-chigi',
    category: 'chigi',
    hangul: '등주먹 앞치기',
    romanization: 'Deungjumeok-ap-chigi',
    english: 'Backfist Front Strike',
    beltLevel: '5-geup',
    targetZone: 'high',
    biomechanics: [
      'Fold elbow tightly near shoulder, then snap back of first two knuckles straight forward to philtrum height.',
      'Instantaneous wrist snap at apex prevents overextension and maximizes whip velocity.',
    ],
    commonErrors: [
      'Swinging arm in a wide horizontal arc instead of snapping straight ahead.',
    ],
    featuredInPoomsae: ['taegeuk-4', 'taegeuk-5', 'taegeuk-7', 'taegeuk-8', 'keumgang'],
    description:
      'Lightning-fast whip strike targeting the bridge of the nose or philtrum.',
  },
  {
    id: 'mejumeok-naeryeo-chigi',
    category: 'chigi',
    hangul: '메주먹 내려치기',
    romanization: 'Mejumeok-naeryeo-chigi',
    english: 'Downward Hammerfist Strike',
    beltLevel: '4-geup',
    targetZone: 'middle',
    biomechanics: [
      'Raise clenched fist smoothly above opposite ear, then drive fleshy base of fist downward in a heavy vertical arc.',
      'Stop crisply at solar-plexus height without bouncing.',
    ],
    commonErrors: [
      'Dropping strike down to knee height or letting wrist bend.',
    ],
    featuredInPoomsae: ['taegeuk-5', 'koryo', 'hansoo'],
    description:
      'Heavy bludgeoning strike channeling gravity and core compression like an iron mallet.',
  },
  {
    id: 'palkup-dollyeo-chigi',
    category: 'chigi',
    hangul: '팔굽 돌려치기',
    romanization: 'Palkup-dollyeo-chigi',
    english: 'Elbow Turning Strike',
    beltLevel: '4-geup',
    targetZone: 'high',
    biomechanics: [
      'Lead hand grasps and pulls target inward while rear elbow sweeps horizontally to chin/jaw height.',
      'Striking fist rests palm-down near chest; opposite open palm wraps cleanly over striking fist.',
    ],
    commonErrors: [
      'Allowing elbow tip to drop below shoulder level.',
    ],
    featuredInPoomsae: ['taegeuk-5', 'taegeuk-8', 'pyongwon'],
    description:
      'Devastating close-range rotational elbow strike shattering clinch distance.',
  },
  {
    id: 'mureup-chigi',
    category: 'chigi',
    hangul: '무릎치기',
    romanization: 'Mureup-chigi',
    english: 'Upward Knee Strike',
    beltLevel: '2-geup',
    targetZone: 'middle',
    biomechanics: [
      'Both hands pull imaginary opponent\'s shoulders downward toward hip while rear knee drives explosively upward above belt.',
      'Point toes sharply downward to tighten hamstring and expose bony patella impact point.',
    ],
    commonErrors: [
      'Flexing foot upward (dorsiflexion) or dropping torso backward.',
    ],
    featuredInPoomsae: ['taegeuk-7'],
    description:
      'Close-quarter grappling counter unifying dual-arm pulling force with rising knee impact.',
  },
  {
    id: 'agwison-kaljaebi',
    category: 'chigi',
    hangul: '아귀손 칼재비',
    romanization: 'Agwison-kaljaebi',
    english: 'Arc-Hand Throat Strike',
    beltLevel: '1-dan',
    targetZone: 'high',
    biomechanics: [
      'Press four fingers tightly together while abducting thumb straight outward to form a rigid U-shaped web (Agwison).',
      'Thrust directly forward at throat height from hip chamber with crisp forearm rotation.',
    ],
    commonErrors: [
      'Leaving fingers spread apart or thumb drooping downward.',
    ],
    featuredInPoomsae: ['koryo', 'hansoo'],
    description:
      'Signature Black Belt strike of Poomsae Koryo demonstrating precise control and Dan-level focus.',
  },

  /* ------------------------------------------------------------------------ */
  /*  CHAGI (KICKS) — 8 ENTRIES (WITH WT OLYMPIC KYORUGI POINT VALUES!)       */
  /* ------------------------------------------------------------------------ */
  {
    id: 'ap-chagi',
    category: 'chagi',
    hangul: '앞차기',
    romanization: 'Ap-chagi',
    english: 'Front Snap Kick',
    beltLevel: '10-geup',
    targetZone: 'middle',
    kyorugiPoints: 2,
    biomechanics: [
      '4-phase Kukkiwon mechanics: High vertical knee chamber -> Explosive snap extension -> Instant re-chamber -> Controlled placement.',
      'Extend ankle fully while pulling toes sharply back to strike strictly with ball of foot (Ap-chuk).',
      'Keep upper torso upright with fists in compact guard.',
    ],
    commonErrors: [
      'Swinging straight leg upward like a pendulum instead of chambering the knee.',
      'Dropping foot straight to mat without re-chambering.',
    ],
    featuredInPoomsae: ['taegeuk-1', 'taegeuk-2', 'taegeuk-3', 'taegeuk-4', 'taegeuk-5', 'taegeuk-6', 'taegeuk-7', 'taegeuk-8', 'koryo', 'taebaek'],
    description:
      'The foundational linear kick of Taekwondo — rapid, deceptive, and valid for 2 points to the Hogu (or 3 to the head) in Kyorugi.',
  },
  {
    id: 'dollyeo-chagi',
    category: 'chagi',
    hangul: '돌려차기',
    romanization: 'Dollyeo-chagi',
    english: 'Roundhouse Kick',
    beltLevel: '8-geup',
    targetZone: 'middle',
    kyorugiPoints: 2,
    biomechanics: [
      'Pivot supporting foot 180° away from target so hip turns completely over into horizontal plane.',
      'Whip tightly chambered shin horizontally, striking cleanly with instep (Baldeung) on PSS Hogu sensor.',
      'Instant re-chamber preserves guard and prevents counter-kick exposure.',
    ],
    commonErrors: [
      'Failing to pivot standing foot, causing knee torque and weak upward slapping angle.',
    ],
    featuredInPoomsae: ['taegeuk-6', 'chonkwon'],
    description:
      'The workhorse kick of Olympic Kyorugi (2 points Hogu / 3 points Head) and the Kihap centerpiece of Taegeuk 6 Jang.',
  },
  {
    id: 'yeop-chagi',
    category: 'chagi',
    hangul: '옆차기',
    romanization: 'Yeop-chagi',
    english: 'Side Thrust Kick / Cut-Kick',
    beltLevel: '6-geup',
    targetZone: 'middle',
    kyorugiPoints: 2,
    biomechanics: [
      'Chamber knee deeply across chest while pivoting base foot 180° away from target.',
      'Thrust straight along heel-hip-shoulder line striking with outer footsword (Balnal) or heel (Dwikumchi); toes horizontal or slightly downward.',
      'In Olympic Kyorugi, lead-leg Cut-Kick controls distance (must not hold leg up >3s without attacking — Gam-jeom!).',
    ],
    commonErrors: [
      'Pointing kicking toes upward toward ceiling instead of turning foot blade sideways.',
    ],
    featuredInPoomsae: ['taegeuk-4', 'taegeuk-5', 'koryo', 'taebaek', 'pyongwon', 'jitae', 'hansoo', 'ilyeo'],
    description:
      'Devastating linear piston kick dominating both Kukkiwon Poomsae scoring and modern WT Kyorugi spacing.',
  },
  {
    id: 'naeryeo-chagi',
    category: 'chagi',
    hangul: '내려차기',
    romanization: 'Naeryeo-chagi',
    english: 'Axe Kick (Head Kick)',
    beltLevel: '5-geup',
    targetZone: 'high',
    kyorugiPoints: 3,
    biomechanics: [
      'Lift leg rapidly past opponent\'s guard in an inside-out or straight-up crescent arc past crown height.',
      'Snap straight heel violently downward onto headgear crown or clavicle to trigger 3-point head PSS sensor.',
    ],
    commonErrors: [
      'Dropping hands during high chamber, exposing body to counter-punch.',
    ],
    featuredInPoomsae: [],
    description:
      'Iconic 3-point Olympic head kick slicing vertically over high guards to strike the headgear.',
  },
  {
    id: 'dwit-chagi',
    category: 'chagi',
    hangul: '뒤차기',
    romanization: 'Dwit-chagi',
    english: 'Spinning Back Kick',
    beltLevel: '4-geup',
    targetZone: 'middle',
    kyorugiPoints: 4,
    biomechanics: [
      'Pivot 180° looking sharply over kicking shoulder BEFORE extending leg; knees pass tightly brushing together.',
      'Drive heel directly backward like a piston with toes pointing downward to clear PSS Hogu threshold.',
      'Awards 4 points in WT Kyorugi (2pt Hogu + 2pt Turning Technical Bonus)!',
    ],
    commonErrors: [
      'Opening hip sideways into a slow spinning side kick instead of tight linear thrust.',
      'Kicking blind without spotting target over shoulder.',
    ],
    featuredInPoomsae: ['chonkwon'],
    description:
      'The premier 4-point Olympic counter-weapon punishing over-aggressive roundhouse kickers with massive PSS power.',
  },
  {
    id: 'dwi-huryeo-chagi',
    category: 'chagi',
    hangul: '뒤후려차기',
    romanization: 'Dwi-huryeo-chagi',
    english: 'Spinning Hook Kick',
    beltLevel: '1-geup',
    targetZone: 'high',
    kyorugiPoints: 5,
    biomechanics: [
      'Explosive 180°–360° back-spin spotting opponent\'s headgear over shoulder.',
      'Extend leg past target face line then whip heel violently across headgear in a tight horizontal hook.',
      'Highest single-technique score in Olympic Taekwondo: 5 points (3pt Head + 2pt Turning Bonus)!',
    ],
    commonErrors: [
      'Over-spinning off balance and falling down (causing a Gam-jeom penalty!).',
    ],
    featuredInPoomsae: [],
    description:
      'The breathtaking 5-point crown jewel of World Taekwondo Olympic Kyorugi — instant round-turner when timed clean.',
  },
  {
    id: 'pyojeok-chagi',
    category: 'chagi',
    hangul: '표적차기',
    romanization: 'Pyojeok-chagi',
    english: 'Crescent Target Kick',
    beltLevel: '2-geup',
    targetZone: 'high',
    biomechanics: [
      'Hold target open palm stationary at chest/head height while swinging foot in a rapid inward crescent arc.',
      'Strike sole cleanly against stationary palm creating a crisp snap without swatting the hand toward the foot.',
    ],
    commonErrors: [
      'Swinging target hand downward to meet a low kick.',
    ],
    featuredInPoomsae: ['taegeuk-7', 'taebaek', 'ilyeo'],
    description:
      'Showpiece Poomsae accuracy kick pairing audible focus with immediate Juchum-seogi elbow follow-up.',
  },
  {
    id: 'dubal-dangsang-ap-chagi',
    category: 'chagi',
    hangul: '두발당성 앞차기',
    romanization: 'Dubal-dangsang-ap-chagi',
    english: 'Double Jumping Front Kick',
    beltLevel: '1-geup',
    targetZone: 'high',
    biomechanics: [
      'Launch powerfully off rear leg driving lead knee upward for maximum hangtime.',
      'Execute crisp lower front kick with first leg then scissor explosively into high front kick with second leg while fully airborne.',
      'Land softly and balanced directly into Ap-kubi without stumbling.',
    ],
    commonErrors: [
      'Executing first kick before leaving the floor or landing off-balance.',
    ],
    featuredInPoomsae: ['taegeuk-8', 'ilyeo'],
    description:
      'Gravity-defying double aerial kick crowning Taegeuk 8 Jang and demonstrating Black-Belt-ready athleticism.',
  },
];

/* -------------------------------------------------------------------------- */
/*  PALGWAE — THE 8 TRIGRAMS OF TAEGEUK POOMSAE                               */
/* -------------------------------------------------------------------------- */

export const PALGWAE_TRIGRAMS: PalgwaeTrigram[] = [
  {
    id: 'geon',
    number: 1,
    symbol: '☰',
    lines: [true, true, true],
    hangul: '건',
    romanization: 'Geon',
    hanja: '乾',
    element: 'Heaven & Light',
    meaning: 'Creation, vitality, and pure Yang strength',
    philosophy:
      'Geon represents Heaven — the radiant origin of all things. Just as daylight illuminates every path, Taegeuk 1 Jang establishes clarity, upright posture, and foundational discipline.',
    poomsaeId: 'taegeuk-1',
    poomsaeName: 'Taegeuk 1 Jang (Il Jang)',
    accentColor: '#F0B93A',
  },
  {
    id: 'tae',
    number: 2,
    symbol: '☱',
    lines: [true, true, false],
    hangul: '태',
    romanization: 'Tae',
    hanja: '兌',
    element: 'Lake & Joyfulness',
    meaning: 'Inner firmness veiled by outer calm and joy',
    philosophy:
      'Like a serene alpine lake reflecting the sky above deep bedrock, Tae teaches the martial artist to cultivate gentle grace outwardly while remaining unshakably strong within.',
    poomsaeId: 'taegeuk-2',
    poomsaeName: 'Taegeuk 2 Jang (I Jang)',
    accentColor: '#38BDF8',
  },
  {
    id: 'ri',
    number: 3,
    symbol: '☲',
    lines: [true, false, true],
    hangul: '리',
    romanization: 'Ri',
    hanja: '離',
    element: 'Fire & Sun',
    meaning: 'Warmth, radiance, passion, and sharp focus',
    philosophy:
      'Fire brings light, warmth, and swift transformation. Taegeuk 3 Jang channels disciplined passion into rapid double punches and razor-sharp knifehand strikes.',
    poomsaeId: 'taegeuk-3',
    poomsaeName: 'Taegeuk 3 Jang (Sam Jang)',
    accentColor: '#EF4444',
  },
  {
    id: 'jin',
    number: 4,
    symbol: '☳',
    lines: [true, false, false],
    hangul: '진',
    romanization: 'Jin',
    hanja: '震',
    element: 'Thunder',
    meaning: 'Awesome power paired with fearless composure',
    philosophy:
      'Thunder shakes the earth yet passes leaving clear air. Taegeuk 4 Jang teaches the practitioner to remain tranquil under sudden pressure while answering with decisive force.',
    poomsaeId: 'taegeuk-4',
    poomsaeName: 'Taegeuk 4 Jang (Sa Jang)',
    accentColor: '#A855F7',
  },
  {
    id: 'seon',
    number: 5,
    symbol: '☴',
    lines: [false, true, true],
    hangul: '선',
    romanization: 'Seon',
    hanja: '巽',
    element: 'Wind',
    meaning: 'Adaptable energy — gentle breeze or mighty gale',
    philosophy:
      'Wind bends reeds gently yet uproots ancient oaks when gathered. Taegeuk 5 Jang masters rhythm contrast between calm hammerfists and tempestuous elbow/cross-stance attacks.',
    poomsaeId: 'taegeuk-5',
    poomsaeName: 'Taegeuk 5 Jang (O Jang)',
    accentColor: '#10B981',
  },
  {
    id: 'gam',
    number: 6,
    symbol: '☵',
    lines: [false, true, false],
    hangul: '감',
    romanization: 'Gam',
    hanja: '坎',
    element: 'Water',
    meaning: 'Fluid adaptability and relentless perseverance',
    philosophy:
      'Water never fights an obstacle head-on; it flows around, persists patiently, and ultimately shapes valleys. Taegeuk 6 Jang blends flowing roundhouse kicks with calm backward poise.',
    poomsaeId: 'taegeuk-6',
    poomsaeName: 'Taegeuk 6 Jang (Yuk Jang)',
    accentColor: '#1E6BFF',
  },
  {
    id: 'gan',
    number: 7,
    symbol: '☶',
    lines: [false, false, true],
    hangul: '간',
    romanization: 'Gan',
    hanja: '艮',
    element: 'Mountain',
    meaning: 'Ponderous stillness, dignity, and knowing when to halt',
    philosophy:
      'A mountain stands serene through every storm. Taegeuk 7 Jang embodies majestic weight and restraint through Tiger Stance, Scissor Blocks, and grounded Horse Stance.',
    poomsaeId: 'taegeuk-7',
    poomsaeName: 'Taegeuk 7 Jang (Chil Jang)',
    accentColor: '#F59E0B',
  },
  {
    id: 'gon',
    number: 8,
    symbol: '☷',
    lines: [false, false, false],
    hangul: '곤',
    romanization: 'Gon',
    hanja: '坤',
    element: 'Earth',
    meaning: 'Pure Yin foundation — completion and rebirth into Black Belt',
    philosophy:
      'Earth receives the light of Heaven and brings all life to fruition. Taegeuk 8 Jang synthesizes the entire color-belt journey, preparing the student to cross the threshold to 1st Dan.',
    poomsaeId: 'taegeuk-8',
    poomsaeName: 'Taegeuk 8 Jang (Pal Jang)',
    accentColor: '#D97706',
  },
];

/* -------------------------------------------------------------------------- */
/*  FIVE TENETS OF TAEKWONDO (태권도 5대 정신)                                */
/* -------------------------------------------------------------------------- */

export const TAEKWONDO_TENETS: TaekwondoTenet[] = [
  {
    id: 'ye-ui',
    hangul: '예의',
    romanization: 'Ye-ui',
    hanja: '禮儀',
    english: 'Courtesy',
    meaning: 'Profound respect for instructors, opponents, rules, and every living being.',
    dojangApplication:
      'Always bow (Kyeong-rye) upon entering the Dojang, greeting Sabumnim, and before/after every Kyorugi bout regardless of outcome.',
  },
  {
    id: 'yeom-chi',
    hangul: '염치',
    romanization: 'Yeom-chi',
    hanja: '廉恥',
    english: 'Integrity',
    meaning: 'Distinguishing right from wrong with honesty and owning every action without excuse.',
    dojangApplication:
      'Honor Referee rulings, accept honest Gam-jeom calls gracefully, and never falsify Poomsae effort or score.',
  },
  {
    id: 'in-nae',
    hangul: '인내',
    romanization: 'In-nae',
    hanja: '忍耐',
    english: 'Perseverance',
    meaning: 'Relentless patience and steadfast repetition toward true mastery.',
    dojangApplication:
      'Refine every Ap-kubi angle, stance transition, and kicking chamber thousands of times until excellence becomes effortless.',
  },
  {
    id: 'geuk-gi',
    hangul: '극기',
    romanization: 'Geuk-gi',
    hanja: '克己',
    english: 'Self-Control',
    meaning: 'Commanding one\'s emotions, temper, and martial power both inside and outside the arena.',
    dojangApplication:
      'Stop instantaneously at Kal-yeo, maintain calm tactical breathing in Round 3 tiebreakers, and never misuse strength.',
  },
  {
    id: 'baek-jeol-bul-gul',
    hangul: '백절불굴',
    romanization: 'Baek-jeol-bul-gul',
    hanja: '百折不屈',
    english: 'Indomitable Spirit',
    meaning: 'Courage that refuses to yield even when bent a hundred times against overwhelming odds.',
    dojangApplication:
      'Face Olympic-tier opponents and Black Belt Simsa boards with unwavering gaze, crisp Kihap, and fearless determination.',
  },
];

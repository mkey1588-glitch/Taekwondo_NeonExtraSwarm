import type { PoomsaeForm, PoomsaeStep, StanceId, TargetZone, HandOrFoot, StepTempo } from '../../types/taekwondo';

interface StepSpec {
  n: number;
  act?: number;
  dir: number;
  x: number;
  y: number;
  stance: StanceId;
  sKo: string;
  sRom: string;
  sEn: string;
  tech: string;
  tKo: string;
  tRom: string;
  tEn: string;
  secId?: string;
  secEn?: string;
  zone: TargetZone;
  side: HandOrFoot;
  kihap?: boolean;
  tempo?: StepTempo;
  checks: string[];
  err?: { type: 'minor' | 'major'; desc: string };
}

function buildSteps(specs: StepSpec[]): PoomsaeStep[] {
  return specs.map((s) => ({
    stepNumber: s.n,
    actionCount: s.act ?? 1,
    directionDeg: s.dir,
    floorX: s.x,
    floorY: s.y,
    stanceId: s.stance,
    stanceKo: s.sKo,
    stanceRoman: s.sRom,
    stanceEn: s.sEn,
    techniqueId: s.tech,
    techniqueKo: s.tKo,
    techniqueRoman: s.tRom,
    techniqueEn: s.tEn,
    ...(s.secId ? { secondaryTechniqueId: s.secId } : {}),
    ...(s.secEn ? { secondaryTechniqueEn: s.secEn } : {}),
    targetZone: s.zone,
    handOrFoot: s.side,
    isKihap: Boolean(s.kihap),
    tempo: s.tempo ?? 'normal',
    keyCheckpoints: s.checks,
    commonErrors: [
      s.err ?? { type: 'minor', desc: 'Maintain crisp Kukkiwon Dan-level posture, gaze, and hip timing.' },
    ],
  }));
}

/**
 * Official Kukkiwon Black Belt (Yudanja) Poomsae: Koryo (1st Dan) through Ilyeo (9th Dan).
 * Koryo (30), Keumgang (27), and Taebaek (26) contain complete official sequences.
 * Pyongwon through Ilyeo provide navigable, playable signature master sequences (10–12 movements)
 * accurately preserving their Yeonmuseon floor glyph, official Kukkiwon movement counts, and philosophy.
 */
export const DAN_FORMS: PoomsaeForm[] = [
  /* ------------------------------------------------------------------------ */
  /*  KORYO (고려) — 1ST DAN — 30 MOVEMENTS — YEONMUSEON 士 — KIHAP 16 & 30   */
  /* ------------------------------------------------------------------------ */
  {
    id: 'koryo',
    order: 9,
    tier: 'dan',
    nameEn: 'Koryo',
    nameKo: '고려',
    nameRoman: 'Goryeo / Koryo',
    beltRankId: '1-dan',
    requiredBeltLabel: '1st Dan Black Belt (Chodan)',
    yeonmuseonGlyph: '士',
    yeonmuseonName: 'Seonbi / Scholar Character (士)',
    movementCount: 30,
    kihapSteps: [16, 30],
    durationSec: 78,
    difficulty: 4,
    philosophy:
      'Named after the historic Korean Koryo Dynasty (origin of the name "Korea"), Koryo embodies the spirit of the Seonbi — a virtuous martial scholar combining unyielding bravery with refined intellect. Its Yeonmuseon traces the Hanja 士 (scholar/gentleman), uniting Tongmilgi breathing with explosive Geodeup-yeop-chagi double side kicks and Agwison throat strikes.',
    summary:
      '30-movement 1st Dan flagship form opening with Tongmilgi Junbi and featuring Geodeup-yeop-chagi (double side kicks), Agwison-kaljaebi (arc-hand strikes), Mureup-kkeokgi (knee breaks), low turnover spearhands, and 8-second slow hammerfist tension.',
    judgeFocus: [
      'Open with solemn 5-second Tongmilgi Junbi (pushing hands centered at solar plexus).',
      'Execute Geodeup-yeop-chagi (Moves 2 & 5) as a distinct low-knee check into high side kick without dropping the chamber.',
      'Hold deliberate 8-second tension on Move 28 slow low hammerfist pull before explosive finale.',
      'Deliver resonant Black Belt Kihaps on Movement 16 and concluding Movement 30.',
    ],
    isFullSequence: true,
    steps: buildSteps([
      {
        n: 1, dir: 270, x: 34, y: 80, stance: 'dwit-kubi', sKo: '왼 뒷굽이', sRom: 'Oen Dwit-kubi', sEn: 'Left Back Stance',
        tech: 'sonnal-momtong-makgi', tKo: '손날 몸통막기', tRom: 'Sonnal-momtong-makgi', tEn: 'Left Double Knifehand Middle Block',
        zone: 'middle', side: 'both',
        checks: ['From Tongmilgi Junbi, pivot 90° left into deep Left Dwit-kubi with crisp Double Knifehand Block.'],
        err: { type: 'minor', desc: 'Rushing out of Tongmilgi breathing posture.' },
      },
      {
        n: 2, act: 3, dir: 270, x: 18, y: 80, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance',
        tech: 'geodeup-yeop-chagi', tKo: '거듭 옆차기 후 손날 목치기', tRom: 'Geodeup-yeop-chagi & Sonnal-mok-chigi', tEn: 'Right Double Side Kick (Low-High) & Knifehand Strike',
        secId: 'sonnal-mok-chigi', secEn: 'Right Knifehand Neck Strike',
        zone: 'high', side: 'right', tempo: 'explosive',
        checks: ['Snap low knee-level side kick immediately into high head-level side kick without dropping leg.', 'Land smoothly in Right Ap-kubi slicing Right Knifehand outward to neck.'],
        err: { type: 'major', desc: 'Touching floor between low and high side kicks.' },
      },
      {
        n: 3, dir: 270, x: 18, y: 80, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance',
        tech: 'momtong-jireugi', tKo: '왼 몸통바로지르기', tRom: 'Oen Momtong-baro-jireugi', tEn: 'Left Reverse Middle Punch',
        zone: 'middle', side: 'left', tempo: 'fast',
        checks: ['Fire crisp Left Reverse Punch without elevating stance height.'],
      },
      {
        n: 4, dir: 90, x: 66, y: 80, stance: 'dwit-kubi', sKo: '오른 뒷굽이', sRom: 'Oreun Dwit-kubi', sEn: 'Right Back Stance',
        tech: 'sonnal-momtong-makgi', tKo: '손날 몸통막기', tRom: 'Sonnal-momtong-makgi', tEn: 'Right Double Knifehand Middle Block',
        zone: 'middle', side: 'both',
        checks: ['Pivot 180° clockwise into Right Dwit-kubi with Double Knifehand Block.'],
      },
      {
        n: 5, act: 3, dir: 90, x: 82, y: 80, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance',
        tech: 'geodeup-yeop-chagi', tKo: '거듭 옆차기 후 손날 목치기', tRom: 'Geodeup-yeop-chagi & Sonnal-mok-chigi', tEn: 'Left Double Side Kick (Low-High) & Knifehand Strike',
        secId: 'sonnal-mok-chigi', secEn: 'Left Knifehand Neck Strike',
        zone: 'high', side: 'left', tempo: 'explosive',
        checks: ['Mirror Step 2 East: Low-to-High Left Geodeup-yeop-chagi landing in Left Ap-kubi + Left Knifehand Neck Strike.'],
        err: { type: 'major', desc: 'Insufficient height separation between low and high kicks.' },
      },
      {
        n: 6, dir: 90, x: 82, y: 80, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance',
        tech: 'momtong-jireugi', tKo: '오른 몸통바로지르기', tRom: 'Oreun Momtong-baro-jireugi', tEn: 'Right Reverse Middle Punch',
        zone: 'middle', side: 'right', tempo: 'fast',
        checks: ['Drive Right Reverse Punch solidly to centerline while keeping rear leg locked.'],
      },
      {
        n: 7, dir: 90, x: 74, y: 80, stance: 'dwit-kubi', sKo: '오른 뒷굽이', sRom: 'Oreun Dwit-kubi', sEn: 'Right Back Stance',
        tech: 'momtong-an-makgi', tKo: '오른 몸통안막기', tRom: 'Oreun Momtong-an-makgi', tEn: 'Right Middle Inside Block',
        zone: 'middle', side: 'right',
        checks: ['Retract smoothly into Right Dwit-kubi along East axis preparing to turn onto the Scholar vertical spine.'],
      },
      {
        n: 8, act: 2, dir: 0, x: 50, y: 68, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance',
        tech: 'agwison-kaljaebi', tKo: '한손날 아래막기 후 아귀손 칼재비', tRom: 'Sonnal-arae-makgi & Agwison-kaljaebi', tEn: 'Left Low Knifehand Block & Right Arc-Hand Throat Strike',
        secId: 'sonnal-arae-makgi', secEn: 'Left Low Knifehand Block',
        zone: 'high', side: 'right', tempo: 'fast',
        checks: ['Turn 90° left facing North onto center spine.', 'Left knifehand sweeps low block, then Right Agwison (arc-hand web) strikes sharply to throat height.'],
        err: { type: 'minor', desc: 'Thumb not abducted into a sharp U-shaped arc-hand.' },
      },
      {
        n: 9, act: 3, dir: 0, x: 50, y: 56, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance',
        tech: 'ap-chagi', tKo: '앞차기, 한손날 아래막기, 왼 아귀손 칼재비', tRom: 'Ap-chagi, Arae-makgi & Agwison-kaljaebi', tEn: 'Right Front Kick, Low Knifehand Block & Left Arc-Hand Strike',
        secId: 'agwison-kaljaebi', secEn: 'Left Arc-Hand Throat Strike',
        zone: 'high', side: 'right', tempo: 'fast',
        checks: ['Advance North: Right Ap-chagi -> Right Low Knifehand Block -> Left Agwison Throat Strike.'],
      },
      {
        n: 10, act: 3, dir: 0, x: 50, y: 44, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance',
        tech: 'ap-chagi', tKo: '앞차기, 한손날 아래막기, 오른 아귀손 칼재비', tRom: 'Ap-chagi, Arae-makgi & Agwison-kaljaebi', tEn: 'Left Front Kick, Low Knifehand Block & Right Arc-Hand Strike',
        secId: 'agwison-kaljaebi', secEn: 'Right Arc-Hand Throat Strike',
        zone: 'high', side: 'left', tempo: 'fast',
        checks: ['Continue North spine: Left Ap-chagi -> Left Low Knifehand Block -> Right Agwison Strike.'],
      },
      {
        n: 11, act: 2, dir: 0, x: 50, y: 32, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance',
        tech: 'ap-chagi', tKo: '앞차기 후 무릎꺾기', tRom: 'Ap-chagi & Mureup-kkeokgi', tEn: 'Right Front Kick & Pressing Knee-Break Block',
        secId: 'batangson-momtong-makgi', secEn: 'Downward Palm Knee Break',
        zone: 'low', side: 'right', tempo: 'fast',
        checks: ['After Right Ap-chagi, land in Right Ap-kubi pressing right palm sharply downward over knee with left fist chambered.'],
      },
      {
        n: 12, dir: 180, x: 50, y: 36, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance',
        tech: 'momtong-hechyeo-makgi', tKo: '안팔목 몸통헤쳐막기', tRom: 'Momtong-hechyeo-makgi', tEn: 'Inner Forearm Middle Wedging Block',
        zone: 'middle', side: 'both',
        checks: ['Turn 180° left facing South down the vertical spine; spread both inner forearms powerfully apart.'],
      },
      {
        n: 13, act: 2, dir: 180, x: 50, y: 48, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance',
        tech: 'ap-chagi', tKo: '오른 앞차기 후 무릎꺾기', tRom: 'Oreun Ap-chagi & Mureup-kkeokgi', tEn: 'Right Front Kick & Knee-Break Press',
        secId: 'batangson-momtong-makgi', secEn: 'Downward Palm Knee Break',
        zone: 'low', side: 'right', tempo: 'fast',
        checks: ['Execute Right Ap-chagi South then press decisively downward into knee-break lock.'],
      },
      {
        n: 14, dir: 180, x: 50, y: 58, stance: 'ap-seogi', sKo: '왼 앞서기', sRom: 'Oen Ap-seogi', sEn: 'Left Walking Stance',
        tech: 'momtong-hechyeo-makgi', tKo: '몸통 헤쳐막기', tRom: 'Momtong-hechyeo-makgi', tEn: 'Middle Wedging Block',
        zone: 'middle', side: 'both',
        checks: ['Step South into compact Left Walking Stance opening forearms crisply outward.'],
      },
      {
        n: 15, dir: 90, x: 64, y: 58, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance',
        tech: 'hansonnal-momtong-bakkat-makgi', tKo: '한손날 옆막기', tRom: 'Hansonnal-yeop-makgi', tEn: 'Left Single Knifehand Side Block',
        zone: 'middle', side: 'left',
        checks: ['Pivot 90° onto upper crossbar of 士 into deep Juchum-seogi; look West and block cleanly.'],
      },
      {
        n: 16, dir: 90, x: 74, y: 58, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance',
        tech: 'yeop-jireugi', tKo: '표적 옆지르기 (기합!)', tRom: 'Pyojeok-yeop-jireugi (Kihap!)', tEn: 'Right Target Side Punch (KIHAP!)',
        zone: 'middle', side: 'right', kihap: true, tempo: 'explosive',
        checks: ['Drive explosive Right Target Side Punch across chest into open left target palm with KIHAP #1!'],
        err: { type: 'major', desc: 'Missing Kihap #1 on Movement 16.' },
      },
      {
        n: 17, dir: 270, x: 60, y: 58, stance: 'kkoa-seogi', sKo: '앞꼬아서기', sRom: 'Ap-kkoa-seogi', sEn: 'Front Cross Stance',
        tech: 'momtong-makgi', tKo: '교차 예비동작', tRom: 'Chamber Cross-Step', tEn: 'Cross-Step Chamber for Side Kick',
        zone: 'middle', side: 'both', tempo: 'fast',
        checks: ['Step cleanly behind into tight cross-step preparing the sweeping side kick along crossbar.'],
      },
      {
        n: 18, act: 2, dir: 270, x: 40, y: 58, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance',
        tech: 'yeop-chagi', tKo: '옆차기 후 아래 편손끝 제쳐찌르기', tRom: 'Yeop-chagi & Pyeonsonkkeut-arae-jireugi', tEn: 'Left Side Kick & Low Turnover Spearhand Thrust',
        secId: 'pyeonsonkkeut-arae-jireugi', secEn: 'Low Turnover Spearhand',
        zone: 'low', side: 'left', tempo: 'explosive',
        checks: ['Thrust razor-sharp Left Yeop-chagi West, land in Left Ap-kubi piercing low palm-up spearhand (Arae-pyeonsonkkeut).'],
      },
      {
        n: 19, dir: 270, x: 28, y: 58, stance: 'ap-seogi', sKo: '오른 앞서기', sRom: 'Oreun Ap-seogi', sEn: 'Right Walking Stance',
        tech: 'arae-makgi', tKo: '오른 아래막기', tRom: 'Oreun Arae-makgi', tEn: 'Right Low Block',
        zone: 'low', side: 'right',
        checks: ['Pull back cleanly into Right Walking Stance sweeping Right Low Block.'],
      },
      {
        n: 20, dir: 270, x: 20, y: 58, stance: 'ap-seogi', sKo: '왼 앞서기', sRom: 'Oen Ap-seogi', sEn: 'Left Walking Stance',
        tech: 'batangson-momtong-makgi', tKo: '바탕손 눌러막기', tRom: 'Batangson-nulleo-makgi', tEn: 'Left Pressing Palm Block',
        zone: 'middle', side: 'left',
        checks: ['Press left palm sharply downward to stifle incoming middle strike.'],
      },
      {
        n: 21, dir: 270, x: 20, y: 58, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance',
        tech: 'palkup-yeop-chigi', tKo: '오른 팔굽 옆치기', tRom: 'Oreun Palkup-yeop-chigi', tEn: 'Right Side Elbow Strike',
        zone: 'middle', side: 'right', tempo: 'fast',
        checks: ['Drop deeply into Juchum-seogi firing Right Side Elbow cleanly into left fist cover.'],
      },
      {
        n: 22, dir: 90, x: 34, y: 58, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance',
        tech: 'hansonnal-momtong-bakkat-makgi', tKo: '오른 한손날 옆막기', tRom: 'Oreun Hansonnal-yeop-makgi', tEn: 'Right Single Knifehand Side Block',
        zone: 'middle', side: 'right',
        checks: ['Turn head East across crossbar in deep Juchum-seogi snapping Right Single Knifehand Side Block.'],
      },
      {
        n: 23, dir: 90, x: 44, y: 58, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance',
        tech: 'yeop-jireugi', tKo: '왼 표적 옆지르기', tRom: 'Oen Pyojeok-yeop-jireugi', tEn: 'Left Target Side Punch',
        zone: 'middle', side: 'left', tempo: 'fast',
        checks: ['Strike Left Side Punch forcefully into open right palm target.'],
      },
      {
        n: 24, act: 2, dir: 90, x: 64, y: 58, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance',
        tech: 'yeop-chagi', tKo: '오른 옆차기 후 아래 편손끝 제쳐찌르기', tRom: 'Oreun Yeop-chagi & Pyeonsonkkeut-arae-jireugi', tEn: 'Right Side Kick & Low Turnover Spearhand Thrust',
        secId: 'pyeonsonkkeut-arae-jireugi', secEn: 'Low Turnover Spearhand',
        zone: 'low', side: 'right', tempo: 'explosive',
        checks: ['Cross-step into explosive Right Yeop-chagi East -> land in Right Ap-kubi with Low Turnover Spearhand.'],
      },
      {
        n: 25, dir: 90, x: 74, y: 58, stance: 'ap-seogi', sKo: '왼 앞서기', sRom: 'Oen Ap-seogi', sEn: 'Left Walking Stance',
        tech: 'arae-makgi', tKo: '왼 아래막기', tRom: 'Oen Arae-makgi', tEn: 'Left Low Block',
        zone: 'low', side: 'left',
        checks: ['Retract cleanly into Left Walking Stance with crisp Left Low Block.'],
      },
      {
        n: 26, dir: 90, x: 82, y: 58, stance: 'ap-seogi', sKo: '오른 앞서기', sRom: 'Oreun Ap-seogi', sEn: 'Right Walking Stance',
        tech: 'batangson-momtong-makgi', tKo: '바탕손 눌러막기', tRom: 'Batangson-nulleo-makgi', tEn: 'Right Pressing Palm Block',
        zone: 'middle', side: 'right',
        checks: ['Press right palm downward cleanly to check opponent strike.'],
      },
      {
        n: 27, dir: 90, x: 82, y: 58, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance',
        tech: 'palkup-yeop-chigi', tKo: '왼 팔굽 옆치기', tRom: 'Oen Palkup-yeop-chigi', tEn: 'Left Side Elbow Strike',
        zone: 'middle', side: 'left', tempo: 'fast',
        checks: ['Sink solidly into Juchum-seogi with Left Side Elbow Strike.'],
      },
      {
        n: 28, dir: 180, x: 50, y: 68, stance: 'moa-seogi', sKo: '모아서기', sRom: 'Moa-seogi', sEn: 'Closed Stance',
        tech: 'mejumeok-naeryeo-chigi', tKo: '메주먹 아래 표적치기 (천천히 8초)', tRom: 'Mejumeok-arae-pyojeok-chigi', tEn: 'Slow Low Hammerfist Target Pull (8 sec)',
        zone: 'low', side: 'both', tempo: 'slow',
        checks: ['Return to center spine facing South in Moa-seogi.', 'Draw right hammerfist slowly downward over 8 controlled seconds into left palm — iconic Koryo tension moment!'],
        err: { type: 'major', desc: 'Rushing the 8-second slow hammerfist draw.' },
      },
      {
        n: 29, dir: 180, x: 50, y: 74, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance',
        tech: 'sonnal-mok-chigi', tKo: '손날 바깥치기 후 아래막기', tRom: 'Sonnal-bakkat-chigi & Arae-makgi', tEn: 'Left Knifehand Strike & Low Knifehand Block',
        zone: 'high', side: 'left', tempo: 'fast',
        checks: ['Explode out of slow tension into Left Ap-kubi with crisp Knifehand Strike -> Low Block.'],
      },
      {
        n: 30, dir: 180, x: 50, y: 80, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance',
        tech: 'agwison-kaljaebi', tKo: '오른 아귀손 칼재비 (기합!)', tRom: 'Oreun Agwison-kaljaebi (Kihap!)', tEn: 'Right Arc-Hand Throat Strike (KIHAP!)',
        zone: 'high', side: 'right', kihap: true, tempo: 'explosive',
        checks: ['Conclude Koryo at starting point with razor-sharp Agwison Throat Strike and commanding KIHAP #2!'],
        err: { type: 'major', desc: 'Missing Kihap #2 on Movement 30.' },
      },
    ]),
  },

  /* ------------------------------------------------------------------------ */
  /*  KEUMGANG (금강) — 2ND DAN — 27 MOVEMENTS — YEONMUSEON 山 — KIHAP 13 & 27 */
  /* ------------------------------------------------------------------------ */
  {
    id: 'keumgang',
    order: 10,
    tier: 'dan',
    nameEn: 'Keumgang',
    nameKo: '금강',
    nameRoman: 'Geumgang / Keumgang',
    beltRankId: '2-dan',
    requiredBeltLabel: '2nd Dan Black Belt (Idan)',
    yeonmuseonGlyph: '山',
    yeonmuseonName: 'Mountain Character (山)',
    movementCount: 27,
    kihapSteps: [13, 27],
    durationSec: 75,
    difficulty: 5,
    philosophy:
      'Keumgang means "Diamond" — too hard to be broken — and evokes Korea\'s majestic Mt. Keumgang. Tracing the Hanja 山 (Mountain), this 2nd Dan masterpiece unites serene one-leg balance in Hakdari-seogi (Crane Stance) with earth-shaking Santeul-makgi (Mountain Block) stomps and dynamic 360° Keun-doltzeogi hinges.',
    summary:
      '27-movement 2nd Dan powerhouse showcasing Hakdari-seogi (Crane Stance), Keumgang-makgi (Diamond Block), Keun-doltzeogi (Large Hinge with 360° spins), and thunderous Santeul-makgi (Twin Mountain Block) stomps.',
    judgeFocus: [
      'Hold rock-solid Hakdari-seogi (Crane Stance) balance for 5 seconds with tucked foot firmly pressed against inner knee.',
      'Execute 360° rotational spins between Keun-doltzeogi hinges smoothly without hopping or wobbling.',
      'Deliver resonant Juchum-seogi floor stamp synchronized with Santeul-makgi (Twin Mountain Block).',
      'Commanding dual Kihaps on Movement 13 and concluding Movement 27.',
    ],
    isFullSequence: true,
    steps: buildSteps([
      { n: 1, dir: 0, x: 50, y: 76, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'momtong-hechyeo-makgi', tKo: '몸통 헤쳐막기 (천천히)', tRom: 'Momtong-hechyeo-makgi', tEn: 'Slow Middle Wedging Block', zone: 'middle', side: 'both', tempo: 'slow', checks: ['Step straight North into deep Left Ap-kubi opening inner forearms slowly with heavy mountain presence.'] },
      { n: 2, dir: 0, x: 50, y: 66, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'batangson-momtong-makgi', tKo: '바탕손 턱치기', tRom: 'Batangson-teok-chigi', tEn: 'Right Palm-Heel Chin Strike', zone: 'high', side: 'right', checks: ['Drive right palm heel smoothly upward to chin height.'] },
      { n: 3, dir: 0, x: 50, y: 56, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'batangson-momtong-makgi', tKo: '바탕손 턱치기', tRom: 'Batangson-teok-chigi', tEn: 'Left Palm-Heel Chin Strike', zone: 'high', side: 'left', checks: ['Advance North along mountain peak axis with Left Palm-Heel Chin Strike.'] },
      { n: 4, dir: 0, x: 50, y: 46, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'batangson-momtong-makgi', tKo: '바탕손 턱치기', tRom: 'Batangson-teok-chigi', tEn: 'Right Palm-Heel Chin Strike', zone: 'high', side: 'right', checks: ['Third consecutive chin strike anchoring center vertical ridge of 山.'] },
      { n: 5, dir: 0, x: 50, y: 54, stance: 'dwit-kubi', sKo: '왼 뒷굽이', sRom: 'Oen Dwit-kubi', sEn: 'Left Back Stance', tech: 'hansonnal-momtong-bakkat-makgi', tKo: '한손날 몸통안막기', tRom: 'Hansonnal-momtong-an-makgi', tEn: 'Right Single Knifehand Inside Block (Step Back)', zone: 'middle', side: 'right', checks: ['Retreat step back into Left Dwit-kubi blocking crisply with opposite right knifehand.'] },
      { n: 6, dir: 0, x: 50, y: 62, stance: 'dwit-kubi', sKo: '오른 뒷굽이', sRom: 'Oreun Dwit-kubi', sEn: 'Right Back Stance', tech: 'hansonnal-momtong-bakkat-makgi', tKo: '한손날 몸통안막기', tRom: 'Hansonnal-momtong-an-makgi', tEn: 'Left Single Knifehand Inside Block (Step Back)', zone: 'middle', side: 'left', checks: ['Second controlled backward retreat into Right Dwit-kubi.'] },
      { n: 7, dir: 0, x: 50, y: 70, stance: 'dwit-kubi', sKo: '왼 뒷굽이', sRom: 'Oen Dwit-kubi', sEn: 'Left Back Stance', tech: 'hansonnal-momtong-bakkat-makgi', tKo: '한손날 몸통안막기', tRom: 'Hansonnal-momtong-an-makgi', tEn: 'Right Single Knifehand Inside Block (Step Back)', zone: 'middle', side: 'right', checks: ['Third retreat returning to base of center mountain ridge.'] },
      { n: 8, dir: 270, x: 38, y: 70, stance: 'hakdari-seogi', sKo: '왼 학다리서기', sRom: 'Oen Hakdari-seogi', sEn: 'Left Crane One-Leg Stance', tech: 'keumgang-makgi', tKo: '금강막기 (천천히 5초)', tRom: 'Keumgang-makgi', tEn: 'Diamond Block in Crane Stance (5 sec)', zone: 'high', side: 'both', tempo: 'slow', checks: ['Stand unwavering on left leg, tuck right sole cleanly against inner left knee.', 'Execute simultaneous Left High Block + Right Low Block with unshakable balance.'], err: { type: 'major', desc: 'Hopping or wobbling on supporting leg during Hakdari-seogi.' } },
      { n: 9, dir: 270, x: 26, y: 70, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'keun-doltzeogi', tKo: '큰돌쩌귀', tRom: 'Keun-doltzeogi', tEn: 'Large Hinge Push-Pull', zone: 'middle', side: 'both', tempo: 'fast', checks: ['Step decisively West into deep Juchum-seogi sweeping wide Large Hinge arc.'] },
      { n: 10, dir: 270, x: 20, y: 60, stance: 'juchum-seogi', sKo: '주춤서기 (360° 회전)', sRom: 'Juchum-seogi (360° Spin)', sEn: 'Horse-Riding Stance (360° Spin)', tech: 'keun-doltzeogi', tKo: '360° 회전 큰돌쩌귀', tRom: '360° Keun-doltzeogi', tEn: '360° Spinning Large Hinge', zone: 'middle', side: 'both', tempo: 'explosive', checks: ['Whip balanced 360° spin along West vertical ridge landing solidly in Juchum-seogi.'] },
      { n: 11, dir: 0, x: 20, y: 46, stance: 'juchum-seogi', sKo: '주춤서기 (발구르기)', sRom: 'Juchum-seogi (Stomp)', sEn: 'Horse-Riding Stance (Stomp)', tech: 'santeul-makgi', tKo: '산틀막기', tRom: 'Santeul-makgi', tEn: 'Twin Mountain Block with Stomp', zone: 'high', side: 'both', tempo: 'explosive', checks: ['Stomp crisply into Juchum-seogi raising symmetrical Twin Mountain Block (Santeul-makgi).'] },
      { n: 12, dir: 0, x: 20, y: 34, stance: 'naranhi-seogi', sKo: '나란히서기', sRom: 'Naranhi-seogi', sEn: 'Parallel Stance', tech: 'arae-hechyeo-makgi', tKo: '아래 헤쳐막기 (천천히)', tRom: 'Arae-hechyeo-makgi', tEn: 'Slow Low Wedging Block', zone: 'low', side: 'both', tempo: 'slow', checks: ['Gather feet parallel on West peak; press forearms slowly downward/outward.'] },
      { n: 13, dir: 180, x: 20, y: 50, stance: 'juchum-seogi', sKo: '주춤서기 (발구르기)', sRom: 'Juchum-seogi (Stomp)', sEn: 'Horse-Riding Stance (Stomp)', tech: 'santeul-makgi', tKo: '산틀막기 (기합!)', tRom: 'Santeul-makgi (Kihap!)', tEn: 'Twin Mountain Block with Stomp (KIHAP!)', zone: 'high', side: 'both', kihap: true, tempo: 'explosive', checks: ['Pivot cleanly into commanding Juchum-seogi stomp + Twin Mountain Block with KIHAP #1!'], err: { type: 'major', desc: 'Missing Kihap #1 on Movement 13.' } },
      { n: 14, dir: 90, x: 38, y: 70, stance: 'hakdari-seogi', sKo: '오른 학다리서기', sRom: 'Oreun Hakdari-seogi', sEn: 'Right Crane One-Leg Stance', tech: 'keumgang-makgi', tKo: '금강막기 (천천히 5초)', tRom: 'Keumgang-makgi', tEn: 'Diamond Block in Right Crane Stance', zone: 'high', side: 'both', tempo: 'slow', checks: ['Return along bottom base of 山 rising smoothly onto right leg in poised Hakdari-seogi.'] },
      { n: 15, dir: 90, x: 64, y: 70, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'keun-doltzeogi', tKo: '큰돌쩌귀', tRom: 'Keun-doltzeogi', tEn: 'Large Hinge Push-Pull (East)', zone: 'middle', side: 'both', tempo: 'fast', checks: ['Drive East along mountain base landing deeply in Juchum-seogi.'] },
      { n: 16, dir: 90, x: 80, y: 60, stance: 'juchum-seogi', sKo: '주춤서기 (360° 회전)', sRom: 'Juchum-seogi (360° Spin)', sEn: 'Horse-Riding Stance (360° Spin)', tech: 'keun-doltzeogi', tKo: '360° 회전 큰돌쩌귀', tRom: '360° Keun-doltzeogi', tEn: '360° Spinning Large Hinge', zone: 'middle', side: 'both', tempo: 'explosive', checks: ['Execute crisp 360° pivot along East vertical ridge without losing vertical spine alignment.'] },
      { n: 17, dir: 0, x: 80, y: 46, stance: 'juchum-seogi', sKo: '주춤서기 (발구르기)', sRom: 'Juchum-seogi (Stomp)', sEn: 'Horse-Riding Stance (Stomp)', tech: 'santeul-makgi', tKo: '산틀막기', tRom: 'Santeul-makgi', tEn: 'Twin Mountain Block with Stomp', zone: 'high', side: 'both', tempo: 'explosive', checks: ['Authoritative floor stamp into East Twin Mountain Block.'] },
      { n: 18, dir: 0, x: 80, y: 34, stance: 'naranhi-seogi', sKo: '나란히서기', sRom: 'Naranhi-seogi', sEn: 'Parallel Stance', tech: 'arae-hechyeo-makgi', tKo: '아래 헤쳐막기 (천천히)', tRom: 'Arae-hechyeo-makgi', tEn: 'Slow Low Wedging Block', zone: 'low', side: 'both', tempo: 'slow', checks: ['Calm 5-second breathing contrast at East mountain peak.'] },
      { n: 19, dir: 180, x: 80, y: 50, stance: 'juchum-seogi', sKo: '주춤서기 (발구르기)', sRom: 'Juchum-seogi (Stomp)', sEn: 'Horse-Riding Stance (Stomp)', tech: 'santeul-makgi', tKo: '산틀막기', tRom: 'Santeul-makgi', tEn: 'Twin Mountain Block with Stomp', zone: 'high', side: 'both', tempo: 'explosive', checks: ['Mirror East descent stamp into commanding Santeul-makgi.'] },
      { n: 20, dir: 270, x: 64, y: 70, stance: 'hakdari-seogi', sKo: '왼 학다리서기', sRom: 'Oen Hakdari-seogi', sEn: 'Left Crane One-Leg Stance', tech: 'keumgang-makgi', tKo: '금강막기 (천천히)', tRom: 'Keumgang-makgi', tEn: 'Diamond Block in Left Crane Stance', zone: 'high', side: 'both', tempo: 'slow', checks: ['Draw back toward center base in composed Left Crane Stance.'] },
      { n: 21, dir: 270, x: 54, y: 70, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'keun-doltzeogi', tKo: '큰돌쩌귀', tRom: 'Keun-doltzeogi', tEn: 'Large Hinge Push-Pull', zone: 'middle', side: 'both', tempo: 'fast', checks: ['Snap powerfully into Juchum-seogi along mountain base.'] },
      { n: 22, dir: 180, x: 50, y: 60, stance: 'juchum-seogi', sKo: '주춤서기 (360° 회전)', sRom: 'Juchum-seogi (360° Spin)', sEn: 'Horse-Riding Stance (360° Spin)', tech: 'keun-doltzeogi', tKo: '360° 회전 큰돌쩌귀', tRom: '360° Keun-doltzeogi', tEn: 'Final 360° Spinning Large Hinge', zone: 'middle', side: 'both', tempo: 'explosive', checks: ['Third and final 360° rotational hinge returning onto center mountain ridge.'] },
      { n: 23, dir: 180, x: 50, y: 54, stance: 'hakdari-seogi', sKo: '오른 학다리서기', sRom: 'Oreun Hakdari-seogi', sEn: 'Right Crane Stance', tech: 'keumgang-makgi', tKo: '금강막기', tRom: 'Keumgang-makgi', tEn: 'Diamond Block (Center Ridge)', zone: 'high', side: 'both', tempo: 'slow', checks: ['Hold balanced Right Crane Stance facing South along central axis.'] },
      { n: 24, dir: 180, x: 50, y: 64, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'santeul-makgi', tKo: '산틀막기', tRom: 'Santeul-makgi', tEn: 'Twin Mountain Block', zone: 'high', side: 'both', tempo: 'fast', checks: ['Drop firmly from Crane Stance into grounded Juchum-seogi Mountain Block.'] },
      { n: 25, dir: 180, x: 50, y: 70, stance: 'kkoa-seogi', sKo: '뒤꼬아서기', sRom: 'Dwi-kkoa-seogi', sEn: 'Back Cross Stance', tech: 'deungjumeok-ap-chigi', tKo: '등주먹 앞치기', tRom: 'Deungjumeok-ap-chigi', tEn: 'Left Backfist Front Strike', zone: 'high', side: 'left', tempo: 'fast', checks: ['Whip into Back Cross Stance snapping Backfist to philtrum height.'] },
      { n: 26, dir: 180, x: 50, y: 74, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'sonnal-mok-chigi', tKo: '한손날 바깥치기', tRom: 'Hansonnal-bakkat-chigi', tEn: 'Right Knifehand Outward Strike', zone: 'high', side: 'right', tempo: 'fast', checks: ['Open back into Juchum-seogi slashing Right Knifehand outward cleanly.'] },
      { n: 27, act: 2, dir: 180, x: 50, y: 80, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'palkup-pyojeok-chigi', tKo: '팔굽 표적치기 (기합!)', tRom: 'Palkup-pyojeok-chigi (Kihap!)', tEn: 'Elbow Target Strike Finale (KIHAP!)', zone: 'middle', side: 'right', kihap: true, tempo: 'explosive', checks: ['Conclude Keumgang on starting center line with thunderous Elbow Target Strike and KIHAP #2!'], err: { type: 'major', desc: 'Missing Kihap #2 on Movement 27.' } },
    ]),
  },

  /* ------------------------------------------------------------------------ */
  /*  TAEBAEK (태백) — 3RD DAN — 26 MOVEMENTS — YEONMUSEON 工 — KIHAP 12 & 26 */
  /* ------------------------------------------------------------------------ */
  {
    id: 'taebaek',
    order: 11,
    tier: 'dan',
    nameEn: 'Taebaek',
    nameKo: '태백',
    nameRoman: 'Taebaek',
    beltRankId: '3-dan',
    requiredBeltLabel: '3rd Dan Black Belt (Samdan)',
    yeonmuseonGlyph: '工',
    yeonmuseonName: 'Heaven-Earth Bridge Character (工)',
    movementCount: 26,
    kihapSteps: [12, 26],
    durationSec: 72,
    difficulty: 5,
    philosophy:
      'Named after sacred Mt. Taebaek (Mt. Baekdu), legendary birthplace of the first Korean nation Gojoseon and the humanitarian ideal of Hongik Ingan ("benefit all humanity"). Tracing the Hanja 工 — uniting Heaven above with Earth below — Taebaek demands swift lightness, razor-clean Jebipoom-mok-chigi, Geumgang-momtong-makgi, and explosive Pyojeok-chagi.',
    summary:
      '26-movement 3rd Dan form blending swift Beom-seogi Sonnal-arae-hechyeo-makgi, Jebipoom-mok-chigi, Geumgang-momtong-makgi, Danggyeo-teok-jireugi, Pyojeok-chagi, and Gawi-makgi along the 工 Yeonmuseon.',
    judgeFocus: [
      'Demonstrate swift, buoyant footwork and sharp contrast between Beom-seogi openings and deep Ap-kubi drives.',
      'Execute clean Geumgang-momtong-makgi (Diamond Middle Block) on the upper 工 wing.',
      'Land thunderous Pyojeok-chagi crescent kick into open palm on the closing sequence.',
      'Deliver sharp dual Kihaps on Movement 12 and concluding Movement 26.',
    ],
    isFullSequence: true,
    steps: buildSteps([
      { n: 1, dir: 270, x: 36, y: 78, stance: 'beom-seogi', sKo: '왼 범서기', sRom: 'Oen Beom-seogi', sEn: 'Left Tiger Stance', tech: 'sonnal-arae-hechyeo-makgi', tKo: '손날 아래헤쳐막기', tRom: 'Sonnal-arae-hechyeo-makgi', tEn: 'Knifehand Low Spreading Block', zone: 'low', side: 'both', checks: ['Turn 90° left into crisp Left Beom-seogi spreading both knifehands low and wide.'] },
      { n: 2, act: 3, dir: 270, x: 20, y: 78, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'ap-chagi', tKo: '오른 앞차기 후 몸통두번지르기', tRom: 'Ap-chagi & Dubeon-momtong-jireugi', tEn: 'Right Front Kick & Double Middle Punch', secId: 'dubeon-momtong-jireugi', secEn: 'Double Middle Punch', zone: 'middle', side: 'right', tempo: 'fast', checks: ['Snap Right Ap-chagi West landing in Right Ap-kubi with rapid R-L double punch.'] },
      { n: 3, dir: 90, x: 64, y: 78, stance: 'beom-seogi', sKo: '오른 범서기', sRom: 'Oreun Beom-seogi', sEn: 'Right Tiger Stance', tech: 'sonnal-arae-hechyeo-makgi', tKo: '손날 아래헤쳐막기', tRom: 'Sonnal-arae-hechyeo-makgi', tEn: 'Knifehand Low Spreading Block', zone: 'low', side: 'both', checks: ['Pivot 180° clockwise into Right Beom-seogi with Knifehand Low Spreading Block.'] },
      { n: 4, act: 3, dir: 90, x: 80, y: 78, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'ap-chagi', tKo: '왼 앞차기 후 몸통두번지르기', tRom: 'Ap-chagi & Dubeon-momtong-jireugi', tEn: 'Left Front Kick & Double Middle Punch', secId: 'dubeon-momtong-jireugi', secEn: 'Double Middle Punch', zone: 'middle', side: 'left', tempo: 'fast', checks: ['Left Ap-chagi East into Left Ap-kubi with crisp L-R double punch.'] },
      { n: 5, dir: 0, x: 50, y: 66, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'jebipoom-mok-chigi', tKo: '제비품 목치기', tRom: 'Jebipoom-mok-chigi', tEn: 'Swallow-Form Knifehand Neck Strike', zone: 'high', side: 'both', checks: ['Turn 90° left onto central shaft of 工 executing crisp Jebipoom-mok-chigi.'] },
      { n: 6, dir: 0, x: 50, y: 56, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'momtong-jireugi', tKo: '오른 몸통지르기', tRom: 'Oreun Momtong-jireugi', tEn: 'Right Middle Punch', zone: 'middle', side: 'right', tempo: 'fast', checks: ['Drive forward North into Right Ap-kubi with decisive middle punch.'] },
      { n: 7, dir: 0, x: 50, y: 46, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'momtong-jireugi', tKo: '왼 몸통지르기', tRom: 'Oen Momtong-jireugi', tEn: 'Left Middle Punch', zone: 'middle', side: 'left', tempo: 'fast', checks: ['Second driving punch straight up central spine of 工.'] },
      { n: 8, dir: 0, x: 50, y: 36, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'momtong-jireugi', tKo: '오른 몸통지르기', tRom: 'Oreun Momtong-jireugi', tEn: 'Right Middle Punch', zone: 'middle', side: 'right', tempo: 'fast', checks: ['Third advancing punch locking out hips cleanly.'] },
      { n: 9, dir: 90, x: 64, y: 36, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'keumgang-momtong-makgi', tKo: '금강 몸통막기', tRom: 'Keumgang-momtong-makgi', tEn: 'Diamond Middle Block', zone: 'high', side: 'both', checks: ['Turn 270° counter-clockwise to face East executing Left High Block + Right Middle Outward Block simultaneously.'] },
      { n: 10, dir: 90, x: 74, y: 36, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'danggyeo-teok-jireugi', tKo: '당겨 턱지르기', tRom: 'Danggyeo-teok-jireugi', tEn: 'Right Pulling Jaw Uppercut', zone: 'high', side: 'right', tempo: 'fast', checks: ['Pull opponent into explosive right chin uppercut without raising stance.'] },
      { n: 11, dir: 90, x: 80, y: 36, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'yeop-jireugi', tKo: '오른 옆지르기', tRom: 'Oreun Yeop-jireugi', tEn: 'Right Side Punch', zone: 'middle', side: 'right', tempo: 'fast', checks: ['Drop laterally into Juchum-seogi driving Right Side Punch East.'] },
      { n: 12, dir: 270, x: 36, y: 36, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'keumgang-momtong-makgi', tKo: '금강 몸통막기 (기합!)', tRom: 'Keumgang-momtong-makgi (Kihap!)', tEn: 'Diamond Middle Block (KIHAP!)', zone: 'high', side: 'both', kihap: true, tempo: 'explosive', checks: ['Pivot 180° clockwise across center shaft executing Diamond Middle Block with KIHAP #1!'], err: { type: 'major', desc: 'Missing Kihap #1 on Movement 12.' } },
      { n: 13, dir: 270, x: 26, y: 36, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'danggyeo-teok-jireugi', tKo: '당겨 턱지르기', tRom: 'Danggyeo-teok-jireugi', tEn: 'Left Pulling Jaw Uppercut', zone: 'high', side: 'left', tempo: 'fast', checks: ['Snap Left Pulling Jaw Uppercut while pulling right hand to shoulder.'] },
      { n: 14, dir: 270, x: 20, y: 36, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'yeop-jireugi', tKo: '왼 옆지르기', tRom: 'Oen Yeop-jireugi', tEn: 'Left Side Punch', zone: 'middle', side: 'left', tempo: 'fast', checks: ['Settle solidly into Juchum-seogi firing Left Side Punch West.'] },
      { n: 15, dir: 0, x: 50, y: 24, stance: 'dwit-kubi', sKo: '왼 뒷굽이', sRom: 'Oen Dwit-kubi', sEn: 'Left Back Stance', tech: 'sonnal-momtong-makgi', tKo: '손날 몸통막기', tRom: 'Sonnal-momtong-makgi', tEn: 'Left Double Knifehand Block', zone: 'middle', side: 'both', checks: ['Step onto upper Heaven bar of 工 in poised Left Dwit-kubi.'] },
      { n: 16, dir: 0, x: 50, y: 18, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'pyeonsonkkeut-sewo-jireugi', tKo: '편손끝 세워찌르기', tRom: 'Pyeonsonkkeut-sewo-jireugi', tEn: 'Right Vertical Spearhand Thrust', zone: 'middle', side: 'right', tempo: 'fast', checks: ['Shift into Left Ap-kubi driving vertical spearhand through centerline.'] },
      { n: 17, dir: 180, x: 50, y: 28, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'deungjumeok-bakkat-chigi', tKo: '등주먹 얼굴바깥치기', tRom: 'Deungjumeok-olgul-bakkat-chigi', tEn: 'Right High Outward Backfist Strike', zone: 'high', side: 'right', tempo: 'fast', checks: ['Spin 180° left facing South down the spine snapping high outward backfist.'] },
      { n: 18, dir: 180, x: 50, y: 38, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'momtong-jireugi', tKo: '왼 몸통지르기', tRom: 'Oen Momtong-jireugi', tEn: 'Left Middle Punch', zone: 'middle', side: 'left', tempo: 'fast', checks: ['Drive South down center ridge with crisp Left Middle Punch.'] },
      { n: 19, dir: 90, x: 64, y: 46, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'gawi-makgi', tKo: '가위막기', tRom: 'Gawi-makgi', tEn: 'Scissor Block', zone: 'middle', side: 'both', checks: ['Pivot sharply into deep Ap-kubi locking simultaneous Low + Middle Outward Scissor Block.'] },
      { n: 20, act: 2, dir: 90, x: 76, y: 46, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'yeop-chagi', tKo: '오른 옆차기 후 팔굽 표적치기', tRom: 'Yeop-chagi & Palkup-pyojeok-chigi', tEn: 'Right Side Kick & Elbow Target Strike', secId: 'palkup-pyojeok-chigi', secEn: 'Elbow Target Strike', zone: 'middle', side: 'right', tempo: 'explosive', checks: ['Snap crisp Side Kick then crash elbow firmly into open palm target.'] },
      { n: 21, dir: 270, x: 36, y: 46, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'gawi-makgi', tKo: '가위막기', tRom: 'Gawi-makgi', tEn: 'Reverse Scissor Block', zone: 'middle', side: 'both', checks: ['Pivot 180° clockwise into mirrored West Scissor Block.'] },
      { n: 22, act: 2, dir: 270, x: 24, y: 46, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'yeop-chagi', tKo: '왼 옆차기 후 팔굽 표적치기', tRom: 'Yeop-chagi & Palkup-pyojeok-chigi', tEn: 'Left Side Kick & Elbow Target Strike', secId: 'palkup-pyojeok-chigi', secEn: 'Elbow Target Strike', zone: 'middle', side: 'left', tempo: 'explosive', checks: ['Left Side Kick West landing into powerful Elbow Target Strike.'] },
      { n: 23, dir: 180, x: 50, y: 58, stance: 'dwit-kubi', sKo: '왼 뒷굽이', sRom: 'Oen Dwit-kubi', sEn: 'Left Back Stance', tech: 'geodeureo-momtong-makgi', tKo: '거들어 몸통막기', tRom: 'Geodeureo-momtong-makgi', tEn: 'Assisted Middle Forearm Block', zone: 'middle', side: 'both', checks: ['Return to central axis facing South in tight Left Dwit-kubi.'] },
      { n: 24, dir: 180, x: 50, y: 66, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'momtong-jireugi', tKo: '오른 몸통지르기', tRom: 'Oreun Momtong-jireugi', tEn: 'Right Middle Punch', zone: 'middle', side: 'right', tempo: 'fast', checks: ['Drive South toward base line in Right Ap-kubi.'] },
      { n: 25, act: 2, dir: 180, x: 50, y: 74, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'pyojeok-chagi', tKo: '표적차기 후 팔굽 표적치기', tRom: 'Pyojeok-chagi & Palkup-pyojeok-chigi', tEn: 'Crescent Target Kick & Elbow Target Strike', secId: 'palkup-pyojeok-chigi', secEn: 'Elbow Target Strike', zone: 'high', side: 'right', tempo: 'explosive', checks: ['Slap resounding inside crescent kick into outstretched palm -> drop into deep Juchum-seogi Elbow Target Strike.'] },
      { n: 26, dir: 180, x: 50, y: 78, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'momtong-jireugi', tKo: '오른 몸통지르기 (기합!)', tRom: 'Oreun Momtong-jireugi (Kihap!)', tEn: 'Right Middle Punch Finale (KIHAP!)', zone: 'middle', side: 'right', kihap: true, tempo: 'explosive', checks: ['Lock Taebaek at exact starting mark with thunderous Right Middle Punch and KIHAP #2!'], err: { type: 'major', desc: 'Missing Kihap #2 on Movement 26.' } },
    ]),
  },

  /* ------------------------------------------------------------------------ */
  /*  PYONGWON (평원) — 4TH DAN — 21 OFFICIAL MOVEMENTS (10 SIGNATURE STEPS)  */
  /* ------------------------------------------------------------------------ */
  {
    id: 'pyongwon',
    order: 12,
    tier: 'dan',
    nameEn: 'Pyongwon',
    nameKo: '평원',
    nameRoman: 'Pyeongwon / Pyongwon',
    beltRankId: '4-dan',
    requiredBeltLabel: '4th Dan Master (Sabumnim)',
    yeonmuseonGlyph: '—',
    yeonmuseonName: 'Vast Horizon Line (—)',
    movementCount: 21,
    kihapSteps: [10],
    durationSec: 65,
    difficulty: 5,
    philosophy:
      'Pyongwon means "Vast Plain" — stretching endlessly to the horizon as the nurturing source of human life. Its pure horizontal Yeonmuseon (—) symbolizes serene mastery, expansive awareness, and effortless transition from calm balance into overwhelming force.',
    summary:
      '4th Dan Master form (21 official Kukkiwon movements; 10 signature playable sequence milestones) traversing a single East–West horizon line with Tongmilgi, Palkup-ollyeo-chigi, Hakdari-seogi, and leaping Yeop-chagi.',
    judgeFocus: [
      'Hold unwavering lateral alignment along the single straight horizontal Yeonmuseon (—).',
      'Balance poise in Hakdari-seogi before launching crisp Yeop-chagi along the horizon.',
      'Project mature 4th Dan Master calm (Jeong-jung-dong: stillness in motion).',
    ],
    isFullSequence: false,
    steps: buildSteps([
      { n: 1, dir: 270, x: 38, y: 50, stance: 'naranhi-seogi', sKo: '나란히서기', sRom: 'Naranhi-seogi', sEn: 'Parallel Stance', tech: 'tongmilgi', tKo: '통밀기 준비', tRom: 'Tongmilgi', tEn: 'Slow Pushing Hands Ready', zone: 'middle', side: 'both', tempo: 'slow', checks: ['Establish expansive horizon gaze along the East-West axis.'] },
      { n: 2, dir: 270, x: 26, y: 50, stance: 'dwit-kubi', sKo: '왼 뒷굽이', sRom: 'Oen Dwit-kubi', sEn: 'Left Back Stance', tech: 'sonnal-arae-makgi', tKo: '손날 아래막기', tRom: 'Sonnal-arae-makgi', tEn: 'Double Knifehand Low Block', zone: 'low', side: 'both', checks: ['Step West onto the vast plain in grounded Left Dwit-kubi.'] },
      { n: 3, dir: 270, x: 16, y: 50, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'palkup-dollyeo-chigi', tKo: '팔굽 돌려치기', tRom: 'Palkup-dollyeo-chigi', tEn: 'Right Elbow Turning Strike', zone: 'high', side: 'right', tempo: 'fast', checks: ['Drive powerful close-quarter elbow across West line.'] },
      { n: 4, dir: 270, x: 16, y: 50, stance: 'hakdari-seogi', sKo: '왼 학다리서기', sRom: 'Oen Hakdari-seogi', sEn: 'Left Crane Stance', tech: 'keumgang-makgi', tKo: '금강막기', tRom: 'Keumgang-makgi', tEn: 'Diamond Block in Crane Stance', zone: 'high', side: 'both', tempo: 'slow', checks: ['Pause with total serenity in one-legged Crane balance.'] },
      { n: 5, act: 2, dir: 90, x: 40, y: 50, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'yeop-chagi', tKo: '옆차기 후 팔굽 표적치기', tRom: 'Yeop-chagi & Palkup-pyojeok-chigi', tEn: 'Right Side Kick & Elbow Target Strike', secId: 'palkup-pyojeok-chigi', secEn: 'Elbow Target Strike', zone: 'high', side: 'right', tempo: 'explosive', checks: ['Reverse East across the horizon with crisp Side Kick into Elbow Target Strike.'] },
      { n: 6, dir: 90, x: 56, y: 50, stance: 'dwit-kubi', sKo: '오른 뒷굽이', sRom: 'Oreun Dwit-kubi', sEn: 'Right Back Stance', tech: 'sonnal-arae-makgi', tKo: '손날 아래막기', tRom: 'Sonnal-arae-makgi', tEn: 'Right Double Knifehand Low Block', zone: 'low', side: 'both', checks: ['Maintain smooth hip height gliding East.'] },
      { n: 7, dir: 90, x: 72, y: 50, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'danggyeo-teok-jireugi', tKo: '당겨 턱지르기', tRom: 'Danggyeo-teok-jireugi', tEn: 'Pulling Jaw Uppercut', zone: 'high', side: 'left', tempo: 'fast', checks: ['Synchronize grasping pull with explosive chin uppercut.'] },
      { n: 8, dir: 90, x: 84, y: 50, stance: 'hakdari-seogi', sKo: '오른 학다리서기', sRom: 'Oreun Hakdari-seogi', sEn: 'Right Crane Stance', tech: 'keumgang-makgi', tKo: '금강막기', tRom: 'Keumgang-makgi', tEn: 'Diamond Block in Right Crane Stance', zone: 'high', side: 'both', tempo: 'slow', checks: ['Mirror Crane balance at the Eastern horizon edge.'] },
      { n: 9, act: 2, dir: 270, x: 64, y: 50, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'yeop-chagi', tKo: '왼 옆차기 후 몸통지르기', tRom: 'Oen Yeop-chagi & Momtong-jireugi', tEn: 'Left Side Kick & Middle Punch', secId: 'momtong-jireugi', secEn: 'Middle Punch', zone: 'middle', side: 'left', tempo: 'explosive', checks: ['Drive West returning smoothly toward center point.'] },
      { n: 10, dir: 270, x: 50, y: 50, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'yeop-jireugi', tKo: '멍에치기 / 옆지르기 (기합!)', tRom: 'Meong-e-chigi / Yeop-jireugi (Kihap!)', tEn: 'Twin Yoke / Finishing Side Strike (KIHAP!)', zone: 'middle', side: 'both', kihap: true, tempo: 'explosive', checks: ['Anchor Pyongwon at exact center of the vast plain with resounding Master KIHAP!'] },
    ]),
  },

  /* ------------------------------------------------------------------------ */
  /*  SIPJIN (십진) — 5TH DAN — 28 OFFICIAL MOVEMENTS (10 SIGNATURE STEPS)    */
  /* ------------------------------------------------------------------------ */
  {
    id: 'sipjin',
    order: 13,
    tier: 'dan',
    nameEn: 'Sipjin',
    nameKo: '십진',
    nameRoman: 'Sipjin',
    beltRankId: '5-dan',
    requiredBeltLabel: '5th Dan Master (Odan)',
    yeonmuseonGlyph: '十',
    yeonmuseonName: 'Ten / Decimal Cross Character (十)',
    movementCount: 28,
    kihapSteps: [10],
    durationSec: 72,
    difficulty: 5,
    philosophy:
      'Sipjin derives from the decimal system of infinite orderly progression and the ten Korean symbols of longevity (Sipjangsaeng). Its cross-shaped Yeonmuseon (十) radiates power in all four cardinal directions from an immovable center axis.',
    summary:
      '5th Dan Master form (28 official Kukkiwon movements; 10 signature playable sequence milestones) radiating along the 十 cross with Hwangso-makgi (Ox Block), Sonbadak-geodeureo-makgi, and powerful Juchum-seogi drives.',
    judgeFocus: [
      'Preserve razor-sharp 90° cardinal transitions forming the symmetrical 十 cross.',
      'Project heavy, unyielding stability through deep Juchum-seogi and Ap-kubi anchors.',
    ],
    isFullSequence: false,
    steps: buildSteps([
      { n: 1, dir: 0, x: 50, y: 66, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'momtong-hechyeo-makgi', tKo: '황소막기 / 헤쳐막기', tRom: 'Hwangso-makgi / Hechyeo-makgi', tEn: 'Ox / Wedging High-Middle Guard', zone: 'high', side: 'both', tempo: 'slow', checks: ['Step North establishing the vertical stem of 十 with slow authoritative focus.'] },
      { n: 2, dir: 0, x: 50, y: 50, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'pyeonsonkkeut-sewo-jireugi', tKo: '편손끝 세워찌르기', tRom: 'Pyeonsonkkeut-sewo-jireugi', tEn: 'Right Vertical Spearhand Thrust', zone: 'middle', side: 'right', tempo: 'fast', checks: ['Pierce straight through center intersection of 十.'] },
      { n: 3, dir: 270, x: 34, y: 50, stance: 'dwit-kubi', sKo: '왼 뒷굽이', sRom: 'Oen Dwit-kubi', sEn: 'Left Back Stance', tech: 'sonnal-momtong-makgi', tKo: '손날 몸통막기', tRom: 'Sonnal-momtong-makgi', tEn: 'Left Double Knifehand Block (West)', zone: 'middle', side: 'both', checks: ['Branch 90° West cleanly off the cross intersection.'] },
      { n: 4, dir: 270, x: 18, y: 50, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'jechin-dujumeok-jireugi', tKo: '제친 두주먹 지르기', tRom: 'Jechin-dujumeok-jireugi', tEn: 'Double Turnover Uppercut', zone: 'middle', side: 'both', tempo: 'fast', checks: ['Drive dual uppercuts forcefully along West arm of 十.'] },
      { n: 5, dir: 90, x: 66, y: 50, stance: 'dwit-kubi', sKo: '오른 뒷굽이', sRom: 'Oreun Dwit-kubi', sEn: 'Right Back Stance', tech: 'sonnal-momtong-makgi', tKo: '손날 몸통막기', tRom: 'Sonnal-momtong-makgi', tEn: 'Right Double Knifehand Block (East)', zone: 'middle', side: 'both', checks: ['Reverse 180° cleanly across center toward East horizon.'] },
      { n: 6, dir: 90, x: 82, y: 50, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'jechin-dujumeok-jireugi', tKo: '제친 두주먹 지르기', tRom: 'Jechin-dujumeok-jireugi', tEn: 'Double Turnover Uppercut (East)', zone: 'middle', side: 'both', tempo: 'fast', checks: ['Mirror double uppercut power at East extremity of 十.'] },
      { n: 7, dir: 0, x: 50, y: 34, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'santeul-makgi', tKo: '바위밀기 / 산틀막기', tRom: 'Bawi-milgi / Santeul-makgi', tEn: 'Boulder Push / Mountain Guard', zone: 'high', side: 'both', tempo: 'slow', checks: ['Return to center and press North with heavy boulder-pushing tension.'] },
      { n: 8, act: 2, dir: 0, x: 50, y: 20, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'ap-chagi', tKo: '앞차기 후 두번지르기', tRom: 'Ap-chagi & Dubeon-jireugi', tEn: 'Front Kick & Double Punch (North Apex)', secId: 'dubeon-momtong-jireugi', secEn: 'Double Punch', zone: 'middle', side: 'right', tempo: 'explosive', checks: ['Reach top apex of 十 with crisp kick and double punch.'] },
      { n: 9, dir: 180, x: 50, y: 50, stance: 'dwit-kubi', sKo: '왼 뒷굽이', sRom: 'Oen Dwit-kubi', sEn: 'Left Back Stance', tech: 'geodeureo-arae-makgi', tKo: '거들어 아래막기', tRom: 'Geodeureo-arae-makgi', tEn: 'Assisted Low Forearm Block', zone: 'low', side: 'both', checks: ['Descend South along center stem locking Assisted Low Block.'] },
      { n: 10, dir: 180, x: 50, y: 76, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'momtong-jireugi', tKo: '오른 몸통지르기 (기합!)', tRom: 'Oreun Momtong-jireugi (Kihap!)', tEn: 'Concluding Straight Punch (KIHAP!)', zone: 'middle', side: 'right', kihap: true, tempo: 'explosive', checks: ['Complete the 十 cross with unwavering 5th Dan Master KIHAP!'] },
    ]),
  },

  /* ------------------------------------------------------------------------ */
  /*  JITAE (지태) — 6TH DAN — 28 OFFICIAL MOVEMENTS (10 SIGNATURE STEPS)     */
  /* ------------------------------------------------------------------------ */
  {
    id: 'jitae',
    order: 14,
    tier: 'dan',
    nameEn: 'Jitae',
    nameKo: '지태',
    nameRoman: 'Jitae',
    beltRankId: '6-dan',
    requiredBeltLabel: '6th Dan Master (Yukdan)',
    yeonmuseonGlyph: 'ㅗ',
    yeonmuseonName: 'Earth-Standing Aspiration (ㅗ)',
    movementCount: 28,
    kihapSteps: [10],
    durationSec: 70,
    difficulty: 5,
    philosophy:
      'Jitae depicts a person standing firmly upon the Earth while gazing skyward — symbolizing all earthly life, striving, and spiritual ascent. Its ㅗ Yeonmuseon grounds wide lateral stances along the Earth base before ascending boldly up the central axis.',
    summary:
      '6th Dan Master form (28 official Kukkiwon movements; 10 signature playable sequence milestones) balancing grounded earth stances with dynamic skyward kicks along the ㅗ Yeonmuseon.',
    judgeFocus: [
      'Root lower body deeply into the Earth line before projecting skyward energy on vertical advances.',
      'Combine crisp Keumgang-makgi, Yeop-chagi, and slow controlled breathing transitions.',
    ],
    isFullSequence: false,
    steps: buildSteps([
      { n: 1, dir: 270, x: 34, y: 78, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'hansonnal-momtong-bakkat-makgi', tKo: '한손날 얼굴막기', tRom: 'Hansonnal-olgul-makgi', tEn: 'Single Knifehand Guard', zone: 'high', side: 'left', checks: ['Anchor the Western Earth baseline of ㅗ.'] },
      { n: 2, dir: 270, x: 20, y: 78, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'momtong-jireugi', tKo: '오른 몸통지르기', tRom: 'Oreun Momtong-jireugi', tEn: 'Right Middle Punch', zone: 'middle', side: 'right', tempo: 'fast', checks: ['Solid hip drive along lower baseline.'] },
      { n: 3, dir: 90, x: 66, y: 78, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'hansonnal-momtong-bakkat-makgi', tKo: '한손날 얼굴막기', tRom: 'Hansonnal-olgul-makgi', tEn: 'Right Single Knifehand Guard', zone: 'high', side: 'right', checks: ['Pivot 180° across Earth line to East wing.'] },
      { n: 4, dir: 90, x: 80, y: 78, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'momtong-jireugi', tKo: '왼 몸통지르기', tRom: 'Oen Momtong-jireugi', tEn: 'Left Middle Punch', zone: 'middle', side: 'left', tempo: 'fast', checks: ['Balance symmetrical Earth foundation.'] },
      { n: 5, dir: 0, x: 50, y: 62, stance: 'beom-seogi', sKo: '왼 범서기', sRom: 'Oen Beom-seogi', sEn: 'Left Tiger Stance', tech: 'keumgang-makgi', tKo: '금강막기 (천천히)', tRom: 'Keumgang-makgi', tEn: 'Slow Diamond Block Ascending', zone: 'high', side: 'both', tempo: 'slow', checks: ['Turn North up the vertical ascent of ㅗ with composed gravity.'] },
      { n: 6, act: 2, dir: 0, x: 50, y: 46, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'yeop-chagi', tKo: '오른 옆차기 후 몸통지르기', tRom: 'Yeop-chagi & Momtong-jireugi', tEn: 'Right Side Kick & Reverse Punch', secId: 'momtong-jireugi', secEn: 'Reverse Punch', zone: 'high', side: 'right', tempo: 'explosive', checks: ['Drive high skyward side kick along North vertical axis.'] },
      { n: 7, dir: 0, x: 50, y: 30, stance: 'hakdari-seogi', sKo: '왼 학다리서기', sRom: 'Oen Hakdari-seogi', sEn: 'Left Crane Stance', tech: 'santeul-makgi', tKo: '산틀막기', tRom: 'Santeul-makgi', tEn: 'Mountain Block in Crane Poise', zone: 'high', side: 'both', tempo: 'slow', checks: ['Stand serene atop the vertical summit of ㅗ.'] },
      { n: 8, dir: 180, x: 50, y: 46, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'palkup-yeop-chigi', tKo: '팔굽 옆치기', tRom: 'Palkup-yeop-chigi', tEn: 'Side Elbow Strike', zone: 'middle', side: 'right', tempo: 'fast', checks: ['Turn South descending with decisive side-elbow focus.'] },
      { n: 9, dir: 180, x: 50, y: 64, stance: 'dwit-kubi', sKo: '왼 뒷굽이', sRom: 'Oen Dwit-kubi', sEn: 'Left Back Stance', tech: 'sonnal-momtong-makgi', tKo: '손날 몸통막기', tRom: 'Sonnal-momtong-makgi', tEn: 'Double Knifehand Guard', zone: 'middle', side: 'both', checks: ['Control tempo approaching Earth base line.'] },
      { n: 10, dir: 180, x: 50, y: 78, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'olgul-jireugi', tKo: '얼굴지르기 (기합!)', tRom: 'Olgul-jireugi (Kihap!)', tEn: 'High Punch Finale (KIHAP!)', zone: 'high', side: 'right', kihap: true, tempo: 'explosive', checks: ['Return to Earth anchor with resonant 6th Dan KIHAP!'] },
    ]),
  },

  /* ------------------------------------------------------------------------ */
  /*  CHONKWON (천권) — 7TH DAN — 26 OFFICIAL MOVEMENTS (10 SIGNATURE STEPS)  */
  /* ------------------------------------------------------------------------ */
  {
    id: 'chonkwon',
    order: 15,
    tier: 'dan',
    nameEn: 'Chonkwon',
    nameKo: '천권',
    nameRoman: 'Cheonkwon / Chonkwon',
    beltRankId: '7-dan',
    requiredBeltLabel: '7th Dan Senior Master (Childan)',
    yeonmuseonGlyph: 'ㅜ',
    yeonmuseonName: 'Heavenly Descent Character (ㅜ)',
    movementCount: 26,
    kihapSteps: [10],
    durationSec: 72,
    difficulty: 5,
    philosophy:
      'Chonkwon signifies the vast might of Heaven — cosmic creation, harmony, and the unity of knowledge and action (Jihaeng-ilchi). Its ㅜ Yeonmuseon opens gracefully like an eagle spreading wings (Nalgaepyeogi) before channeling heavenly force down toward earth.',
    summary:
      '7th Dan Senior Master form (26 official Kukkiwon movements; 10 signature playable sequence milestones) opening with soaring Nalgaepyeogi wings, sweeping circular blocks, and spinning kicks along the ㅜ pattern.',
    judgeFocus: [
      'Open with grand, sweeping circular arcs (Nalgaepyeogi) embodying heavenly breadth.',
      'Blend effortless spinning kicks with serene, unhurried Senior Master control.',
    ],
    isFullSequence: false,
    steps: buildSteps([
      { n: 1, dir: 0, x: 50, y: 72, stance: 'moa-seogi', sKo: '모아서기', sRom: 'Moa-seogi', sEn: 'Closed Stance', tech: 'tongmilgi', tKo: '날개펴기 (천천히)', tRom: 'Nalgaepyeogi', tEn: 'Spreading Eagle Wings (Slow)', zone: 'high', side: 'both', tempo: 'slow', checks: ['Sweep arms upward and wide like eagle wings opening across the sky.'] },
      { n: 2, dir: 0, x: 50, y: 56, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'batangson-momtong-makgi', tKo: '바탕손 거들어막기', tRom: 'Batangson-geodeureo-makgi', tEn: 'Assisted Palm Block', zone: 'middle', side: 'both', checks: ['Step North up the stem of ㅜ with calm majesty.'] },
      { n: 3, dir: 0, x: 50, y: 38, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'sonnal-mok-chigi', tKo: '손날 목치기', tRom: 'Sonnal-mok-chigi', tEn: 'Knifehand Neck Strike', zone: 'high', side: 'right', tempo: 'fast', checks: ['Crisp, effortless acceleration to the upper sky bar of ㅜ.'] },
      { n: 4, dir: 270, x: 34, y: 24, stance: 'dwit-kubi', sKo: '왼 뒷굽이', sRom: 'Oen Dwit-kubi', sEn: 'Left Back Stance', tech: 'keumgang-momtong-makgi', tKo: '금강 몸통막기', tRom: 'Keumgang-momtong-makgi', tEn: 'Diamond Middle Block (West)', zone: 'high', side: 'both', checks: ['Sweep West along the upper Heaven canopy of ㅜ.'] },
      { n: 5, act: 2, dir: 270, x: 20, y: 24, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'dollyeo-chagi', tKo: '돌려차기 후 몸통지르기', tRom: 'Dollyeo-chagi & Momtong-jireugi', tEn: 'Roundhouse Kick & Middle Punch', secId: 'momtong-jireugi', secEn: 'Middle Punch', zone: 'high', side: 'right', tempo: 'explosive', checks: ['Whip effortless high Dollyeo-chagi landing softly into deep Ap-kubi.'] },
      { n: 6, dir: 90, x: 66, y: 24, stance: 'dwit-kubi', sKo: '오른 뒷굽이', sRom: 'Oreun Dwit-kubi', sEn: 'Right Back Stance', tech: 'keumgang-momtong-makgi', tKo: '금강 몸통막기', tRom: 'Keumgang-momtong-makgi', tEn: 'Diamond Middle Block (East)', zone: 'high', side: 'both', checks: ['Glide 180° East along the Heaven bar of ㅜ.'] },
      { n: 7, act: 2, dir: 90, x: 80, y: 24, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'dwit-chagi', tKo: '회전 뒤차기 후 손날막기', tRom: 'Dwit-chagi & Sonnal-makgi', tEn: 'Spinning Back Kick & Knifehand Guard', secId: 'sonnal-momtong-makgi', secEn: 'Knifehand Guard', zone: 'middle', side: 'left', tempo: 'explosive', checks: ['Execute crisp spinning back kick demonstrating Senior Master agility.'] },
      { n: 8, dir: 180, x: 50, y: 40, stance: 'hakdari-seogi', sKo: '오른 학다리서기', sRom: 'Oreun Hakdari-seogi', sEn: 'Right Crane Stance', tech: 'keumgang-makgi', tKo: '금강막기', tRom: 'Keumgang-makgi', tEn: 'Diamond Block Descent', zone: 'high', side: 'both', tempo: 'slow', checks: ['Balance calmly before descending the central shaft of ㅜ.'] },
      { n: 9, dir: 180, x: 50, y: 58, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'santeul-makgi', tKo: '태산밀기 / 산틀막기', tRom: 'Taesan-milgi', tEn: 'Pushing Great Mountain', zone: 'high', side: 'both', tempo: 'slow', checks: ['Channel serene slow pressure downward through the spine.'] },
      { n: 10, dir: 180, x: 50, y: 76, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'momtong-jireugi', tKo: '몸통지르기 (기합!)', tRom: 'Momtong-jireugi (Kihap!)', tEn: 'Heavenly Focus Punch (KIHAP!)', zone: 'middle', side: 'right', kihap: true, tempo: 'explosive', checks: ['Conclude Chonkwon with unified sky-earth spirit and commanding KIHAP!'] },
    ]),
  },

  /* ------------------------------------------------------------------------ */
  /*  HANSOO (한수) — 8TH DAN — 27 OFFICIAL MOVEMENTS (10 SIGNATURE STEPS)    */
  /* ------------------------------------------------------------------------ */
  {
    id: 'hansoo',
    order: 16,
    tier: 'dan',
    nameEn: 'Hansoo',
    nameKo: '한수',
    nameRoman: 'Hansu / Hansoo',
    beltRankId: '8-dan',
    requiredBeltLabel: '8th Dan Grandmaster (Paldan)',
    yeonmuseonGlyph: '水',
    yeonmuseonName: 'Water Character (水)',
    movementCount: 27,
    kihapSteps: [10],
    durationSec: 74,
    difficulty: 5,
    philosophy:
      'Hansoo means "Great Water" — the fluid source of life that adapts to every vessel yet reshapes continents. Tracing the Hanja 水 (Water), Hansoo teaches energy accumulation over brute exertion: flowing seamlessly from yielding Sonnal deflections into tidal bursts of power.',
    summary:
      '8th Dan Grandmaster form (27 official Kukkiwon movements; 10 signature playable sequence milestones) flowing along the diagonal branches of 水 with Sonnal-deung-makgi, Me-jumeok strikes, and continuous tidal rhythm.',
    judgeFocus: [
      'Embody water-like continuity — zero jerky stops between linked directional transitions.',
      'Project radiant Grandmaster dignity on diagonal branches of the 水 Yeonmuseon.',
    ],
    isFullSequence: false,
    steps: buildSteps([
      { n: 1, dir: 270, x: 36, y: 74, stance: 'dwit-kubi', sKo: '왼 뒷굽이', sRom: 'Oen Dwit-kubi', sEn: 'Left Back Stance', tech: 'sonnal-momtong-makgi', tKo: '손날 등막기 / 몸통막기', tRom: 'Sonnal-deung-makgi', tEn: 'Flowing Knifehand Guard', zone: 'middle', side: 'both', checks: ['Initiate fluid water momentum along lower West current of 水.'] },
      { n: 2, dir: 270, x: 22, y: 60, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'mejumeok-naeryeo-chigi', tKo: '메주먹 내려치기', tRom: 'Mejumeok-naeryeo-chigi', tEn: 'Hammerfist Cascade Strike', zone: 'middle', side: 'right', tempo: 'fast', checks: ['Drop hammerfist like a waterfall along diagonal branch.'] },
      { n: 3, dir: 90, x: 64, y: 74, stance: 'dwit-kubi', sKo: '오른 뒷굽이', sRom: 'Oreun Dwit-kubi', sEn: 'Right Back Stance', tech: 'sonnal-momtong-makgi', tKo: '손날 몸통막기', tRom: 'Sonnal-momtong-makgi', tEn: 'Right Knifehand Guard', zone: 'middle', side: 'both', checks: ['Flow smoothly across center to East current of 水.'] },
      { n: 4, dir: 90, x: 78, y: 60, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'mejumeok-naeryeo-chigi', tKo: '메주먹 내려치기', tRom: 'Mejumeok-naeryeo-chigi', tEn: 'Left Hammerfist Cascade', zone: 'middle', side: 'left', tempo: 'fast', checks: ['Mirror cascading water force on East diagonal.'] },
      { n: 5, dir: 0, x: 50, y: 50, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'arae-hechyeo-makgi', tKo: '아래 헤쳐막기 (천천히)', tRom: 'Arae-hechyeo-makgi', tEn: 'Tidal Parting Block', zone: 'low', side: 'both', tempo: 'slow', checks: ['Gather calm power at center confluence of 水.'] },
      { n: 6, act: 2, dir: 0, x: 50, y: 34, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'yeop-chagi', tKo: '옆차기 후 아귀손 칼재비', tRom: 'Yeop-chagi & Agwison-kaljaebi', tEn: 'Side Kick & Arc-Hand Surge', secId: 'agwison-kaljaebi', secEn: 'Arc-Hand Strike', zone: 'high', side: 'left', tempo: 'explosive', checks: ['Surge forward along central river axis with explosive precision.'] },
      { n: 7, dir: 315, x: 26, y: 28, stance: 'beom-seogi', sKo: '왼 범서기', sRom: 'Oen Beom-seogi', sEn: 'Left Tiger Stance', tech: 'batangson-geodeureo-makgi', tKo: '바탕손 거들어막기', tRom: 'Batangson-geodeureo-makgi', tEn: 'Yielding Palm Deflection (NW)', zone: 'middle', side: 'both', checks: ['Trace upper-left diagonal stroke of 水 with effortless poise.'] },
      { n: 8, dir: 45, x: 74, y: 28, stance: 'beom-seogi', sKo: '오른 범서기', sRom: 'Oreun Beom-seogi', sEn: 'Right Tiger Stance', tech: 'batangson-geodeureo-makgi', tKo: '바탕손 거들어막기', tRom: 'Batangson-geodeureo-makgi', tEn: 'Yielding Palm Deflection (NE)', zone: 'middle', side: 'both', checks: ['Trace upper-right stroke of 水 balancing energy cleanly.'] },
      { n: 9, dir: 180, x: 50, y: 54, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'keumgang-makgi', tKo: '금강막기', tRom: 'Keumgang-makgi', tEn: 'Diamond River Guard', zone: 'high', side: 'both', tempo: 'slow', checks: ['Return South down main spine with unbroken calm.'] },
      { n: 10, dir: 180, x: 50, y: 78, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'dubeon-momtong-jireugi', tKo: '두번 몸통지르기 (기합!)', tRom: 'Dubeon-momtong-jireugi (Kihap!)', tEn: 'Tidal Double Punch Finale (KIHAP!)', zone: 'middle', side: 'both', kihap: true, tempo: 'explosive', checks: ['Release accumulated tidal energy cleanly with 8th Dan Grandmaster KIHAP!'] },
    ]),
  },

  /* ------------------------------------------------------------------------ */
  /*  ILYEO (일여) — 9TH DAN — 23 OFFICIAL MOVEMENTS (10 SIGNATURE STEPS)     */
  /* ------------------------------------------------------------------------ */
  {
    id: 'ilyeo',
    order: 17,
    tier: 'dan',
    nameEn: 'Ilyeo',
    nameKo: '일여',
    nameRoman: 'Ilyeo',
    beltRankId: '9-dan',
    requiredBeltLabel: '9th Dan Supreme Grandmaster (Gudan)',
    yeonmuseonGlyph: '卍',
    yeonmuseonName: 'Buddhist Oneness Wheel (卍)',
    movementCount: 23,
    kihapSteps: [10],
    durationSec: 70,
    difficulty: 5,
    philosophy:
      'Rooted in the philosophy of Silla Dynasty Great Monk Wonhyo, Ilyeo means "Oneness" — the ultimate enlightenment where mind and body, action and stillness, self and universe merge without duality. Tracing the sacred 卍 cosmic wheel, Ilyeo crowns the entire Kukkiwon curriculum.',
    summary:
      '9th Dan Supreme Grandmaster form (23 official Kukkiwon movements; 10 signature playable sequence milestones) culminating Taekwondo mastery with Bojumeok meditation, Ogeum-seogi, Hakdari-seogi, and leaping kicks along the 卍 Yeonmuseon.',
    judgeFocus: [
      'Radiate complete inner stillness and detachment from ego — effortless technical perfection.',
      'Execute Hakdari-seogi, Pyojeok-chagi, and concluding Bojumeok-junbi with timeless grace.',
    ],
    isFullSequence: false,
    steps: buildSteps([
      { n: 1, dir: 0, x: 50, y: 64, stance: 'moa-seogi', sKo: '모아서기', sRom: 'Moa-seogi', sEn: 'Closed Stance', tech: 'bojumeok-junbi', tKo: '보주먹 준비 (명상)', tRom: 'Bojumeok-junbi', tEn: 'Meditative Covered-Fist Centering', zone: 'high', side: 'both', tempo: 'slow', checks: ['Unite breath, mind, and posture at the center of the 卍 cosmic wheel.'] },
      { n: 2, dir: 270, x: 34, y: 50, stance: 'dwit-kubi', sKo: '왼 뒷굽이', sRom: 'Oen Dwit-kubi', sEn: 'Left Back Stance', tech: 'sonnal-momtong-makgi', tKo: '손날 몸통막기', tRom: 'Sonnal-momtong-makgi', tEn: 'Knifehand Middle Guard (West)', zone: 'middle', side: 'both', checks: ['Step calmly West initiating the four-quadrant wheel.'] },
      { n: 3, act: 2, dir: 0, x: 24, y: 30, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'yeop-chagi', tKo: '옆차기 후 손날 목치기', tRom: 'Yeop-chagi & Sonnal-mok-chigi', tEn: 'Side Kick & Knifehand Strike (NW Arm)', secId: 'sonnal-mok-chigi', secEn: 'Knifehand Neck Strike', zone: 'high', side: 'right', tempo: 'fast', checks: ['Turn cleanly onto first bent spoke of 卍.'] },
      { n: 4, dir: 0, x: 50, y: 24, stance: 'hakdari-seogi', sKo: '왼 학다리서기', sRom: 'Oen Hakdari-seogi', sEn: 'Left Crane Stance', tech: 'keumgang-makgi', tKo: '금강막기', tRom: 'Keumgang-makgi', tEn: 'Diamond Block in Crane Serenity', zone: 'high', side: 'both', tempo: 'slow', checks: ['Hold effortless motionless equilibrium at North quadrant.'] },
      { n: 5, dir: 90, x: 68, y: 24, stance: 'ap-kubi', sKo: '오른 앞굽이', sRom: 'Oreun Ap-kubi', sEn: 'Right Front Stance', tech: 'otgeoreo-arae-makgi', tKo: '엇걸어 아래막기', tRom: 'Otgeoreo-arae-makgi', tEn: 'X-Fist Low Lock (NE Arm)', zone: 'low', side: 'both', tempo: 'fast', checks: ['Sweep East along upper wheel spoke with clean focus.'] },
      { n: 6, act: 2, dir: 180, x: 76, y: 50, stance: 'ogeum-seogi', sKo: '오금서기', sRom: 'Ogeum-seogi', sEn: 'Rear-Knee-Tuck Crane Stance', tech: 'pyojeok-chagi', tKo: '표적차기 후 오금서기', tRom: 'Pyojeok-chagi & Ogeum-seogi', tEn: 'Target Kick into Ogeum-seogi', zone: 'high', side: 'right', tempo: 'explosive', checks: ['Execute crisp target kick settling gracefully into rare 9th Dan Ogeum-seogi.'] },
      { n: 7, dir: 180, x: 76, y: 74, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'palkup-pyojeok-chigi', tKo: '팔굽 표적치기', tRom: 'Palkup-pyojeok-chigi', tEn: 'Elbow Target Strike (SE Arm)', zone: 'middle', side: 'left', tempo: 'fast', checks: ['Anchor Southeast arm of 卍 with effortless timing.'] },
      { n: 8, dir: 270, x: 50, y: 76, stance: 'juchum-seogi', sKo: '주춤서기', sRom: 'Juchum-seogi', sEn: 'Horse-Riding Stance', tech: 'santeul-makgi', tKo: '산틀막기', tRom: 'Santeul-makgi', tEn: 'Twin Mountain Oneness Guard', zone: 'high', side: 'both', tempo: 'slow', checks: ['Pass South quadrant uniting Heaven and Earth posture.'] },
      { n: 9, act: 2, dir: 0, x: 50, y: 56, stance: 'ap-kubi', sKo: '왼 앞굽이', sRom: 'Oen Ap-kubi', sEn: 'Left Front Stance', tech: 'dubal-dangsang-ap-chagi', tKo: '뛰어 앞차기 후 몸통막기', tRom: 'Twieo-ap-chagi & Momtong-makgi', tEn: 'Soaring Jumping Front Kick & Block', secId: 'momtong-makgi', secEn: 'Middle Block', zone: 'high', side: 'both', tempo: 'explosive', checks: ['Float cleanly back to center point demonstrating ageless martial vitality.'] },
      { n: 10, dir: 0, x: 50, y: 50, stance: 'moa-seogi', sKo: '모아서기 (일여 합장)', sRom: 'Moa-seogi (Ilyeo Finish)', sEn: 'Closed Stance (Oneness Finale)', tech: 'bojumeok-junbi', tKo: '일여 마무리 기합 (기합!)', tRom: 'Ilyeo Finale (Kihap!)', tEn: 'Supreme Oneness Finale (KIHAP!)', zone: 'middle', side: 'both', kihap: true, tempo: 'explosive', checks: ['Complete the entire 17-form Kukkiwon journey at center in supreme mind-body oneness!'] },
    ]),
  },
];

import type {
  BeltDrillDefinition,
  BeltRankId,
  BlockDef,
  BlockMoveId,
  CombatMoveId,
  ComboDefinition,
  FeintDef,
  FeintId,
  FootworkDef,
  FootworkId,
  LocalizedText,
} from '../types/taekwondo';
import { createComboVideoRef, getCombatMoveVideoRef } from './kukkiwonVideos';

/* -------------------------------------------------------------------------- */
/*  9 TAEKWONDO OLYMPIC FOOTWORK MOVES (태권도 9대 실전 스텝)                   */
/* -------------------------------------------------------------------------- */

const RAW_FOOTWORK_MOVES: FootworkDef[] = [
  {
    id: 'forward-slide-1',
    name: {
      zh: '1次前滑步',
      en: 'Single Forward Slide',
      ko: '1회 전진 미끄럼 스텝',
    },
    hangul: '전진 미끄럼 스텝',
    romanization: 'Jeonjin Mikkeureom Seutep',
    hotkey: 'D / →',
    beltLevel: '10-geup',
    distanceDeltaM: 0.72,
    lateralDeltaM: 0,
    durationMs: 220,
    staminaCost: 6,
    purpose: {
      zh: '保持实战架势不变，快速拉近半步至一步距离，瞬间进入中近腿法打击范围。',
      en: 'Closes distance cleanly without switching stance to enter prime kicking range immediately.',
      ko: '겨루기 자세를 유지한 채 빠르게 전진하여 발차기 사거리에 진입합니다.',
    },
    tacticalTip: {
      zh: '后脚蹬地推送重心，脚掌贴地轻滑避免腾空过高；落地即衔接横踢或前踢。',
      en: 'Drive off the rear ball of foot while gliding low; cancel the landing straight into a roundhouse or front kick.',
      ko: '뒷발로 지면을 강하게 밀며 낮게 미끄러져 착지 즉시 발차기로 연결하세요.',
    },
  },
  {
    id: 'forward-slide-2',
    name: {
      zh: '2次连续前滑步',
      en: 'Double Forward Slide',
      ko: '이단 전진 미끄럼 스텝',
    },
    hangul: '이단 전진 미끄럼',
    romanization: 'Idan Jeonjin Mikkeureom',
    hotkey: 'D+D / Shift+D',
    beltLevel: '8-geup',
    distanceDeltaM: 1.42,
    lateralDeltaM: 0,
    durationMs: 370,
    staminaCost: 12,
    purpose: {
      zh: '连续两次爆发式前滑突进，专门用于追击后撤对手或长距离突袭抢点。',
      en: 'Explosive two-beat forward burst designed to chase retreating opponents and close long range.',
      ko: '연속 두 번의 폭발적 전진으로 물러나는 상대를 추격하며 장거리에서 단숨에 거리를 좁힙니다.',
    },
    tacticalTip: {
      zh: '第一滑诱导对手起阻击腿，第二滑加速贴近护具，直接取消接双飞踢或旋风踢。',
      en: 'Use slide #1 to trigger a reactive check, then accelerate on slide #2 into Double Roundhouse or Tornado Kick.',
      ko: '첫 슬라이드로 상대를 흔들고 두 번째 슬라이드로 가속해 이단 돌려차기로 마무리하세요.',
    },
  },
  {
    id: 'back-slide-1',
    name: {
      zh: '1次后滑步',
      en: 'Single Back Slide',
      ko: '1회 후진 미끄럼 스텝',
    },
    hangul: '후진 미끄럼 스텝',
    romanization: 'Hujin Mikkeureom Seutep',
    hotkey: 'A / ←',
    beltLevel: '10-geup',
    distanceDeltaM: -0.72,
    lateralDeltaM: 0,
    durationMs: 220,
    staminaCost: 6,
    purpose: {
      zh: '前脚蹬地瞬间向后拉出安全距离，让对手踢空后立即打迎击防反。',
      en: 'Pushes cleanly backward out of strike range to force an opponent whiff and trigger a counter kick.',
      ko: '앞발로 밀어내며 빠르게 거리를 벌려 상대 공격을 헛치게 만든 뒤 반격을 노립니다.',
    },
    tacticalTip: {
      zh: '保持护手高度与重心稳定，后滑落地的瞬间正是迎击横踢或后踢的黄金时机！',
      en: 'Keep your guard crisp and torso upright; the exact instant you land is the golden counter-kick window!',
      ko: '상체가 뒤로 눕지 않게 유지하며 착지 순간 바로 반격 발차기를 꽂으세요.',
    },
  },
  {
    id: 'back-slide-2',
    name: {
      zh: '2次连续后滑步',
      en: 'Double Back Slide',
      ko: '이단 후진 미끄럼 스텝',
    },
    hangul: '이단 후진 미끄럼',
    romanization: 'Idan Hujin Mikkeureom',
    hotkey: 'A+A / Shift+A',
    beltLevel: '7-geup',
    distanceDeltaM: -1.42,
    lateralDeltaM: 0,
    durationMs: 370,
    staminaCost: 12,
    purpose: {
      zh: '连续两次大幅度后滑，彻底化解对手双飞踢等连续追击组合，同时注意身后八角边界线！',
      en: 'Two-beat rapid retreat escaping multi-kick rush combos — watch the red boundary warning zone behind you!',
      ko: '상대의 연속 발차기 러시를 완전히 회피하는 2단 후진 스텝입니다. 경계선 이탈에 주의하세요!',
    },
    tacticalTip: {
      zh: '遇到对手连续前滑追击时使用2次后滑，诱使对手扑空失衡后立刻接4分后踢（Dwit-chagi）反杀。',
      en: 'Escape rushing combinations with Double Back Slide, then punish the over-extended whiff with a 4pt Spinning Back Kick.',
      ko: '상대의 연타를 2단 후진으로 흘린 직후 4점 뒤차기로 카운터를 완성하세요.',
    },
  },
  {
    id: 'forward-step',
    name: {
      zh: '前上步',
      en: 'Forward Step-Through',
      ko: '앞 나가기 스텝',
    },
    hangul: '앞 나가기 스텝',
    romanization: 'Ap Nagagi Seutep',
    hotkey: 'W / ↑',
    beltLevel: '9-geup',
    distanceDeltaM: 0.96,
    lateralDeltaM: 0,
    durationMs: 260,
    staminaCost: 7,
    purpose: {
      zh: '后脚跨过前脚迈步向前并顺势换架，大幅度推进并隐藏后腿重踢或下劈腿。',
      en: 'Steps the rear foot through into an opposite-lead stance, covering deep ground while disguising heavy rear kicks.',
      ko: '뒷발을 앞으로 크게 내디디며 스탠스를 전환해 깊은 거리 진입과 강력한 후속 발차기를 준비합니다.',
    },
    tacticalTip: {
      zh: '前上步能自然带动髋部前冲动量，最适合衔接高段下劈腿（Naeryeo-chagi）或360°旋风踢。',
      en: 'Channel forward hip momentum seamlessly into an Axe Kick (3pt) or 360° Tornado Kick.',
      ko: '전진 탄력을 그대로 실어 내려차기나 나래차기로 연결하면 위력이 배가됩니다.',
    },
  },
  {
    id: 'back-step',
    name: {
      zh: '后撤步',
      en: 'Back Retreat Step',
      ko: '뒤 물러나기 스텝',
    },
    hangul: '뒤 물러나기 스텝',
    romanization: 'Dwi Mulleonagi Seutep',
    hotkey: 'S / ↓',
    beltLevel: '9-geup',
    distanceDeltaM: -0.96,
    lateralDeltaM: 0,
    durationMs: 260,
    staminaCost: 7,
    purpose: {
      zh: '前脚向后大步撤回并转换站架，同时避开直线推踢并顺势蓄力反击后踢。',
      en: 'Pulls the lead leg back behind the rear leg to switch stance, evading linear thrusts while loading a spinning counter.',
      ko: '앞발을 뒤로 크게 빼며 스탠스를 전환해 직선 공격을 피하고 회전 반격을 준비합니다.',
    },
    tacticalTip: {
      zh: '后撤步自然将身体转成侧背角度，是衔接待机后踢（4分）与后摆踢（5分）的经典起手步。',
      en: 'Retreat stepping naturally coils your hips for an explosive 4pt Spinning Back Kick or 5pt Spinning Hook Kick.',
      ko: '앞발을 빼며 만들어지는 회전 각도를 이용해 곧바로 뒤차기·뒤후려차기로 반격하세요.',
    },
  },
  {
    id: 'switch-hop',
    name: {
      zh: '跳换步',
      en: 'Switch-Stance Hop',
      ko: '발바꾸기 스텝',
    },
    hangul: '발바꾸기 스텝',
    romanization: 'Balbakkugi Seutep',
    hotkey: 'Space',
    beltLevel: '8-geup',
    distanceDeltaM: 0.08,
    lateralDeltaM: 0,
    durationMs: 210,
    staminaCost: 8,
    purpose: {
      zh: '原地轻快弹跳瞬间互换左右前脚站架，打乱对手攻击节奏并瞬间打开开闭架角度。',
      en: 'Explosive in-place scissor hop switching left/right lead stance to disrupt timing and open fresh kicking angles.',
      ko: '제자리에서 가볍게 도약해 앞뒤 발을 순간 교차 전환하며 상대 타이밍을 흔듭니다.',
    },
    tacticalTip: {
      zh: '跳换步可实现“零距离蓄力”——落地前脚立刻转变成高速前腿横踢或阻击侧踢！',
      en: 'Use Switch-Hop to load explosive elastic energy on landing — cancel immediately into lead-leg Roundhouse or Cut-Kick!',
      ko: '발을 바꾼 착지 탄성을 이용해 앞발 돌려차기나 밀어차기를 번개처럼 연결하세요.',
    },
  },
  {
    id: 'diag-advance',
    name: {
      zh: '斜上步',
      en: 'Diagonal Angle-In',
      ko: '사선 전진 스텝',
    },
    hangul: '사선 전진 스텝',
    romanization: 'Saseon Jeonjin Seutep',
    hotkey: 'E',
    beltLevel: '6-geup',
    distanceDeltaM: 0.62,
    lateralDeltaM: 0.88,
    durationMs: 250,
    staminaCost: 9,
    purpose: {
      zh: '向45°侧前方切入，绕开对手正面中线阻击腿，抢占侧翼空门护具得分角度！',
      en: 'Cuts forward at a 45° angle off the centerline, slipping past straight cut-kicks to attack the exposed flank.',
      ko: '45도 사선 앞쪽으로 파고들어 상대의 직선 앞발 견제를 피하고 빈 옆구리를 공략합니다.',
    },
    tacticalTip: {
      zh: '斜上步切角是破除“前腿阻击流”的核心战术——切入外侧后直接起横踢或高位上段踢！',
      en: 'Diagonal Angle-In destroys linear cut-kick spammers — step off-line and fire a clean body or head kick into the open side!',
      ko: '상대가 앞발을 들 때 사선으로 파고들어 빈 틈에 돌려차기나 얼굴차기를 꽂으세요.',
    },
  },
  {
    id: 'diag-retreat',
    name: {
      zh: '斜撤步',
      en: 'Diagonal Angle-Out',
      ko: '사선 후퇴 스텝',
    },
    hangul: '사선 후퇴 스텝',
    romanization: 'Saseon Hutoe Seutep',
    hotkey: 'Q',
    beltLevel: '5-geup',
    distanceDeltaM: -0.58,
    lateralDeltaM: -0.88,
    durationMs: 250,
    staminaCost: 9,
    purpose: {
      zh: '向45°侧后方滑步闪避并重新回到八角赛场中心，避免被压迫出界吃到扣分（Gam-jeom）！',
      en: 'Pivots diagonally backward off the boundary line back toward octagon center while creating a lethal counter angle.',
      ko: '45도 사선 뒤로 빠져나가며 경계선 압박을 탈출하고 경기장 중앙과 반격 각도를 확보합니다.',
    },
    tacticalTip: {
      zh: '被逼近红区警示带时切勿直线后退！用斜撤步绕回中心并顺势衔接反击后踢或高位横踢。',
      en: 'Never retreat straight into the red boundary zone — cut diagonally out toward center and counter!',
      ko: '경계선 근처에서는 직선 후진 대신 사선 후퇴로 중앙을 회복하며 반격하세요.',
    },
  },
];

export const FOOTWORK_MOVES: FootworkDef[] = RAW_FOOTWORK_MOVES.map((move) => ({
  ...move,
  kukkiwonVideo: getCombatMoveVideoRef(move.id),
}));

/* -------------------------------------------------------------------------- */
/*  3 RHYTHM & FEINT MOVES (리듬 바운싱 및 페인트 동작)                         */
/* -------------------------------------------------------------------------- */

const RAW_FEINT_MOVES: FeintDef[] = [
  {
    id: 'bounce-feint',
    name: {
      zh: '步伐晃动 (节奏弹跳)',
      en: 'Rhythm Bounce Feint',
      ko: '스텝 바운싱 페이크',
    },
    hangul: '스텝 바운싱',
    romanization: 'Seutep Baunsing',
    hotkey: 'Z',
    beltLevel: '9-geup',
    durationMs: 320,
    staminaCost: 5,
    baitWindowMs: 650,
    counterBonusPct: 12,
    purpose: {
      zh: '通过快慢变速的弹性踮步破坏对手距离判断，为突发前滑攻击制造启动掩护。',
      en: 'Broken-tempo rhythmic bounce disrupting opponent distance reads and masking sudden forward bursts.',
      ko: '강약 리듬 바운싱으로 상대의 거리 감각을 흔들고 기습 전진 타이밍을 숨깁니다.',
    },
    tacticalTip: {
      zh: '晃动后0.6秒内立即接前滑步或踢腿，可触发“节奏突袭加成”提升护具击打力度！',
      en: 'Launch an attack within 0.65s of a Rhythm Bounce to trigger a Timing Counter PSS power boost!',
      ko: '바운싱 직후 0.6초 이내 기습 공격 시 타이밍 보너스로 전자호구 타격력이 상승합니다.',
    },
  },
  {
    id: 'knee-feint',
    name: {
      zh: '提膝假动作',
      en: 'Lead-Knee Check Feint',
      ko: '무릎 페이크',
    },
    hangul: '무릎 페이크',
    romanization: 'Mureup Peikeu',
    hotkey: 'X',
    beltLevel: '6-geup',
    durationMs: 340,
    staminaCost: 7,
    baitWindowMs: 750,
    counterBonusPct: 18,
    purpose: {
      zh: '快速高位提膝佯攻中段，诱导对手提前做中/下格挡或后滑，随即变线攻击上段头部！',
      en: 'Snaps lead knee high to bait a premature mid/low block or retreat, immediately opening a 3–5pt head strike.',
      ko: '앞무릎을 빠르게 들어 올려 상대의 중단 방어나 후진을 유도한 뒤 상단 공격으로 전환합니다.',
    },
    tacticalTip: {
      zh: '提膝诱骗对手放低防守后，立刻取消接高段横踢、下劈腿（3分）或双飞踢！注意提膝别超3秒以免扣分。',
      en: 'Once the opponent drops guard on your knee chamber, cancel straight into Axe Kick (3pt) or Double Roundhouse!',
      ko: '상대가 무릎 페이크에 반응해 가드가 흔들리는 순간 3점 얼굴차기로 연결하세요.',
    },
  },
  {
    id: 'shoulder-feint',
    name: {
      zh: '晃肩转髋假动作',
      en: 'Shoulder-Hip Twist Feint',
      ko: '상체 페이크',
    },
    hangul: '상체 페이크',
    romanization: 'Sangche Peikeu',
    hotkey: 'C',
    beltLevel: '4-geup',
    durationMs: 330,
    staminaCost: 7,
    baitWindowMs: 800,
    counterBonusPct: 22,
    purpose: {
      zh: '瞬间压肩拧髋佯装启动后腿重击或转身踢，骗出对手反击动作后再打精准二次迎击！',
      en: 'Explosive torso/hip snap feinting a heavy spinning kick, baiting a reactive whiff to punish with a high-value counter.',
      ko: '어깨와 골반을 순간 비틀어 회전 공격을 위장해 상대의 섣부른 반격을 유도한 뒤 카운터를 넣습니다.',
    },
    tacticalTip: {
      zh: '高段实战核心假动作：晃肩诱使对手前扑，直接取消接4分后踢或5分后摆踢锁定胜局！',
      en: 'Elite Grand Prix bait: trigger opponent step-in with Shoulder Feint, then cancel into 4pt Dwit-chagi or 5pt Dwi-huryeo-chagi!',
      ko: '상체 페이크로 상대의 진입을 유도한 직후 4점 뒤차기나 5점 뒤후려차기로 결정타를 노리세요.',
    },
  },
];

export const FEINT_MOVES: FeintDef[] = RAW_FEINT_MOVES.map((feint) => ({
  ...feint,
  kukkiwonVideo: getCombatMoveVideoRef(feint.id),
}));

/* -------------------------------------------------------------------------- */
/*  3-ZONE ACTIVE BLOCKING SYSTEM (상·중·하 3구역 방어 체계)                     */
/* -------------------------------------------------------------------------- */

const RAW_BLOCK_MOVES: BlockDef[] = [
  {
    id: 'block-high',
    zone: 'high',
    name: {
      zh: '上格挡 (头部防御)',
      en: 'High Block (Olgul Guard)',
      ko: '얼굴막기 (상단 방어)',
    },
    hangul: '얼굴막기',
    romanization: 'Olgul-makgi',
    hotkey: '1 / R',
    beltLevel: '10-geup',
    countersAttacks: ['naeryeo-chagi', 'dwi-huryeo-chagi', 'tornado-kick'],
    justBlockWindowMs: 220,
    description: {
      zh: '高举前臂严密保护太阳穴与头顶护头传感器，完全化解3分上段下劈、旋风踢与5分后摆踢。',
      en: 'Raises angled forearm tight across temple and headgear sensor to negate 3pt Head Kicks, Tornado Kicks, and 5pt Spinning Hook Kicks.',
      ko: '팔뚝을 머리 위로 올려 3점 얼굴차기, 나래차기, 5점 뒤후려차기를 완벽히 차단합니다.',
    },
    biomechanics: {
      zh: '小臂距额头一拳距离呈约15°斜坡卸力，下巴内收护紧颈部；受击前0.22秒内按下触发【完美格挡】零扣血并获得反击硬直！',
      en: 'Angle forearm 15° off brow to deflect downward energy; press within 220ms of impact for a JUST BLOCK counter window!',
      ko: '팔목을 이마 앞 한 주먹 거리에 15° 각도로 세워 충격을 흘리고, 0.22초 직전 방어 시 저스트 블록 반격 기회를 얻습니다.',
    },
  },
  {
    id: 'block-mid',
    zone: 'mid',
    name: {
      zh: '中格挡 (护具躯干防御)',
      en: 'Middle Block (Momtong Guard)',
      ko: '몸통막기 (중단 방어)',
    },
    hangul: '몸통막기',
    romanization: 'Momtong-makgi',
    hotkey: '2 / F',
    beltLevel: '10-geup',
    countersAttacks: ['punch', 'dollyeo-chagi', 'double-roundhouse', 'dwit-chagi'],
    justBlockWindowMs: 220,
    description: {
      zh: '双臂沉肘夹紧肋部护具感应区，化解1分直拳、2分横踢、双飞踢与4分后踢得分！',
      en: 'Anchors elbows and outer forearms tight across Hogu ribs to absorb 1pt Punches, 2pt Roundhouse, Double Roundhouse, and 4pt Spinning Back Kicks.',
      ko: '팔꿈치와 바깥팔목으로 전자호구 몸통 구역을 밀착 방어해 1점 주먹, 2점 돌려차기, 4점 뒤차기를 막아냅니다.',
    },
    biomechanics: {
      zh: '肘尖贴肋不外翻，小臂略微外旋迎向来腿方向；若误用上格挡去防中段踢将直接漏防失分！',
      en: 'Keep elbows tucked tight to the ribs; blocking the wrong zone exposes your Hogu sensor to full PSS points!',
      ko: '팔꿈치를 갈비뼈에 밀착해 충격을 흡수하며, 구역이 틀리면 호구 점수를 그대로 허용하게 됩니다.',
    },
  },
  {
    id: 'block-low',
    zone: 'low',
    name: {
      zh: '下格挡 (下段阻击拦截)',
      en: 'Low Block (Arae Deflection)',
      ko: '아래막기 (하단 방어)',
    },
    hangul: '아래막기',
    romanization: 'Arae-makgi',
    hotkey: '3 / V',
    beltLevel: '10-geup',
    countersAttacks: ['cut-kick', 'ap-chagi'],
    justBlockWindowMs: 220,
    description: {
      zh: '外腕向下斜劈拨开对手前腿阻击侧踢（Cut-Kick）与下中段前踢，瞬间破除对手控距！',
      en: 'Sweeps outer forearm diagonally downward to deflect incoming Cut-Kicks and Front Snap Kicks, shattering opponent spacing.',
      ko: '바깥팔목으로 상대의 밀어차기(커트킥)와 앞차기를 아래로 쳐내며 거리 장악을 무너뜨립니다.',
    },
    biomechanics: {
      zh: '拨腿后重心不后仰，手腕轻快拨离中线并立刻顺势前滑贴近打近身反击。',
      en: 'Sweep the incoming shin off-center without leaning back, then surge forward immediately into close range!',
      ko: '상대 정강이를 바깥으로 쳐낸 뒤 곧바로 전진 스텝으로 근접 반격을 연결하세요.',
    },
  },
];

export const BLOCK_MOVES: BlockDef[] = RAW_BLOCK_MOVES.map((block) => ({
  ...block,
  kukkiwonVideo: getCombatMoveVideoRef(block.id),
}));

/* -------------------------------------------------------------------------- */
/*  14 BELT-EXAM KICK COMBINATIONS (白带10级 -> 黑带段位全阶段腿法组合)          */
/* -------------------------------------------------------------------------- */

const RAW_COMBO_CATALOG: ComboDefinition[] = [
  {
    id: 'combo-10g-slide-front',
    beltLevel: '10-geup',
    difficulty: 1,
    name: {
      zh: '白带基础：前滑步 → 前踢',
      en: 'White Belt Entry: Forward Slide → Front Kick',
      ko: '흰띠 기초: 전진 슬라이드 → 앞차기',
    },
    hangul: '전진 앞차기',
    romanization: 'Jeonjin Ap-chagi',
    sequence: ['forward-slide-1', 'ap-chagi'],
    targetDistance: 'mid',
    maxPoints: 2,
    cancelWindowMs: 650,
    tacticalGoal: {
      zh: '掌握最基础的步法拉近距离与直线前踢衔接。',
      en: 'Master fundamental distance closing directly into a clean linear Front Snap Kick.',
      ko: '가장 기본적인 전진 스텝 거리 조절과 직선 앞차기 연결을 익힙니다.',
    },
    coachingCue: {
      zh: '先按 D 前滑拉近距离，落地瞬间紧接前踢，感受步法驱动腿法的流畅感。',
      en: 'Glide in with Forward Slide, then snap Front Kick immediately on touchdown.',
      ko: '전진 슬라이드 착지와 동시에 무릎을 높게 들어 앞차기를 뻗으세요.',
    },
  },
  {
    id: 'combo-9g-step-punch',
    beltLevel: '9-geup',
    difficulty: 1,
    name: {
      zh: '白黄带进阶：前上步 → 前踢 → 直拳补击',
      en: 'White-Yellow Drive: Step-In → Front Kick → Hogu Punch',
      ko: '흰노랑띠: 앞 나가기 → 앞차기 → 몸통 지르기',
    },
    hangul: '앞차기 후 몸통지르기',
    romanization: 'Ap-chagi hu Momtong-jireugi',
    sequence: ['forward-step', 'ap-chagi', 'punch'],
    targetDistance: 'close',
    maxPoints: 3,
    cancelWindowMs: 620,
    tacticalGoal: {
      zh: '踢完前踢顺势前落贴近，用1分护具直拳补点压制。',
      en: 'Land forward off a Front Kick into close range to finish with a crisp 1pt Hogu punch.',
      ko: '앞차기 후 앞으로 착지하며 근접 1점 몸통 지르기로 추가 득점을 노립니다.',
    },
    coachingCue: {
      zh: '前上步拉近 → 前踢压退 → 落地瞬间出拳直击护具中心！',
      en: 'Step through, snap Front Kick, and fire your straight punch as the kicking foot lands.',
      ko: '발이 바닥에 닿는 순간 골반 회전과 함께 몸통 지르기를 완성하세요.',
    },
  },
  {
    id: 'combo-8g-switch-roundhouse',
    beltLevel: '8-geup',
    difficulty: 2,
    name: {
      zh: '黄带考级：跳换步 → 护具横踢',
      en: 'Yellow Belt Classic: Switch-Hop → Roundhouse Kick',
      ko: '노랑띠: 발바꾸기 → 돌려차기',
    },
    hangul: '발바꾸기 돌려차기',
    romanization: 'Balbakkugi Dollyeo-chagi',
    sequence: ['switch-hop', 'dollyeo-chagi'],
    targetDistance: 'mid',
    maxPoints: 2,
    cancelWindowMs: 580,
    tacticalGoal: {
      zh: '利用跳换步瞬间转换进攻腿，打出快节奏隐蔽横踢。',
      en: 'Use Switch-Stance Hop to disguise your kicking leg and snap a fast 2pt Roundhouse Kick.',
      ko: '발바꾸기 탄성을 이용해 빠르고 기습적인 2점 돌려차기를 구사합니다.',
    },
    coachingCue: {
      zh: '按 Space 跳换步落地即转胯甩出横踢，支撑脚务必充分外旋！',
      en: 'Pivot your support foot fully as you explode out of Switch-Hop into Roundhouse!',
      ko: '착지 탄력을 버리지 말고 즉시 축발을 돌려 돌려차기를 연결하세요.',
    },
  },
  {
    id: 'combo-7g-backslide-counter',
    beltLevel: '7-geup',
    difficulty: 2,
    name: {
      zh: '黄绿带防反：后滑步闪避 → 迎击横踢',
      en: 'Yellow-Green Counter: Back Slide → Counter Roundhouse',
      ko: '노랑초록띠: 후진 슬라이드 → 반격 돌려차기',
    },
    hangul: '후진 반격 돌려차기',
    romanization: 'Hujin Bangyeok Dollyeo-chagi',
    sequence: ['back-slide-1', 'dollyeo-chagi'],
    targetDistance: 'mid',
    maxPoints: 2,
    cancelWindowMs: 560,
    tacticalGoal: {
      zh: '掌握“以退为进”的跆拳道核心距离感：后滑让对手落空，瞬间原地起腿反击！',
      en: 'Core Taekwondo spacing art: pull just outside enemy reach with Back Slide and punish immediately.',
      ko: '한 스텝 뒤로 빠져 상대 공격을 무력화한 즉시 반격 돌려차기로 득점합니다.',
    },
    coachingCue: {
      zh: '后滑步不要过远，落在1.9m中距离黄金区立刻反击横踢！',
      en: 'Slide just outside impact range (~1.9m) and fire your Roundhouse immediately on landing.',
      ko: '너무 멀리 빠지지 말고 반격 사거리를 유지한 채 곧바로 차세요.',
    },
  },
  {
    id: 'combo-6g-diag-cut-roundhouse',
    beltLevel: '6-geup',
    difficulty: 3,
    name: {
      zh: '绿带切角：斜上步 → 前腿阻击踢 → 横踢',
      en: 'Green Belt Angle: Diagonal Step-In → Cut-Kick → Roundhouse',
      ko: '초록띠: 사선 전진 → 밀어차기 → 돌려차기',
    },
    hangul: '사선 밀어차기 돌려차기',
    romanization: 'Saseon Mireo-chagi Dollyeo-chagi',
    sequence: ['diag-advance', 'cut-kick', 'dollyeo-chagi'],
    targetDistance: 'mid',
    maxPoints: 4,
    cancelWindowMs: 540,
    tacticalGoal: {
      zh: '先斜向切离对手中线，再以阻击侧踢破坏重心并连续衔接横踢连击！',
      en: 'Angle off the centerline, jam opponent posture with a Cut-Kick, and chain straight into Roundhouse!',
      ko: '사선으로 각도를 바꾼 뒤 밀어차기로 중심을 무너뜨리고 돌려차기를 연속 적중시킵니다.',
    },
    coachingCue: {
      zh: '按 E 斜上步切角 → K 前腿侧踢控距 → 取消窗口内迅速按 L 接横踢！',
      en: 'Angle in (E), fire Cut-Kick (K), then cancel cleanly into Roundhouse (L) before recovery ends!',
      ko: '사선 진입 후 밀어차기 회수 직전 캔슬 타이밍에 돌려차기를 이어가세요.',
    },
  },
  {
    id: 'combo-6g-double-roundhouse',
    beltLevel: '6-geup',
    difficulty: 3,
    name: {
      zh: '绿带王牌：前滑步 → 双飞踢 (连续双横踢)',
      en: 'Green Belt Blitz: Forward Slide → Double Roundhouse',
      ko: '초록띠 핵심: 전진 스텝 → 이단 돌려차기',
    },
    hangul: '이단 돌려차기',
    romanization: 'Idan Dollyeo-chagi',
    sequence: ['forward-slide-1', 'double-roundhouse'],
    targetDistance: 'long',
    maxPoints: 4,
    cancelWindowMs: 520,
    tacticalGoal: {
      zh: '以左右交替高速腾空双飞踢连续轰击护具两侧，瞬间打穿单一格挡！',
      en: 'Overwhelm static guards with rapid alternating left-right airborne kicks scoring up to 4 points.',
      ko: '좌우 발을 공중에서 연속 교차하며 전자호구 양측을 연타해 가드를 돌파합니다.',
    },
    coachingCue: {
      zh: '前滑步贴入2.2m中远距直接发动双飞踢，第一脚虚实结合，第二脚全力贯通护具！',
      en: 'Enter at 2.2m and explode into Double Roundhouse — snap leg #1 briskly to open leg #2 power!',
      ko: '첫 발을 빠르게 차며 체공 탄력으로 두 번째 돌려차기에 최대 파워를 실으세요.',
    },
  },
  {
    id: 'combo-5g-feint-head',
    beltLevel: '5-geup',
    difficulty: 3,
    name: {
      zh: '绿蓝带佯攻：提膝假动作 → 下劈上段踢 (3分)',
      en: 'Green-Blue Bait: Knee Feint → Axe Head Kick (3pt)',
      ko: '초록파랑띠: 무릎 페이크 → 내려차기 (3점)',
    },
    hangul: '무릎 페이크 내려차기',
    romanization: 'Mureup Peikeu Naeryeo-chagi',
    sequence: ['knee-feint', 'forward-slide-1', 'naeryeo-chagi'],
    targetDistance: 'mid',
    maxPoints: 3,
    cancelWindowMs: 520,
    tacticalGoal: {
      zh: '用提膝骗出对手中段护胸动作，紧接前滑高位下劈越过双臂直击头盔！',
      en: 'Draw opponent guard down with Knee Feint, slide in, and chop vertically over the top for 3 headgear points.',
      ko: '무릎 페이크로 가드를 아래로 끌어내린 뒤 전진 내려차기로 머리 3점을 획득합니다.',
    },
    coachingCue: {
      zh: 'X 提膝假动作 → D 前滑压进 → U 下劈腿，触发假动作计时加成！',
      en: 'Knee Feint (X) -> Slide (D) -> Axe Kick (U) inside the bait window for bonus PSS impact!',
      ko: '무릎 페이크 직후 상대 가드가 내려오는 순간 내려차기로 상단을 찍어내세요.',
    },
  },
  {
    id: 'combo-4g-block-backkick',
    beltLevel: '4-geup',
    difficulty: 4,
    name: {
      zh: '蓝带反杀：中格挡 → 4分转身背踢 (后踢)',
      en: 'Blue Belt Counter: Middle Block → Spinning Back Kick (4pt)',
      ko: '파랑띠 반격: 몸통막기 → 회전 뒤차기 (4점)',
    },
    hangul: '몸통막기 후 뒤차기',
    romanization: 'Momtong-makgi hu Dwit-chagi',
    sequence: ['block-mid', 'dwit-chagi'],
    targetDistance: 'close',
    maxPoints: 4,
    cancelWindowMs: 480,
    tacticalGoal: {
      zh: '稳稳防住对手中段进攻，借对手收腿硬直瞬间转身直线爆射4分后踢！',
      en: 'Absorb a mid-zone strike with Middle Block and punish opponent recovery with a devastating 4pt Spinning Back Kick.',
      ko: '중단 방어로 상대 공격을 차단한 즉시 4점 회전 뒤차기로 강력한 카운터를 꽂습니다.',
    },
    coachingCue: {
      zh: 'F 精准中格挡触发防反窗口 → 立即按 I 转头瞄准后直线蹬出后踢！',
      en: 'Nail Middle Block (F), look over your kicking shoulder, and piston-drive Dwit-chagi (I)!',
      ko: '방어 직후 어깨 너머로 목표를 확인하며 직선으로 뒤꿈치를 꽂아 넣으세요.',
    },
  },
  {
    id: 'combo-3g-double-back-spin',
    beltLevel: '3-geup',
    difficulty: 4,
    name: {
      zh: '蓝红带大招：2次后滑步 → 4分后踢逆转',
      en: 'Blue-Red Trap: Double Back Slide → Spinning Back Kick (4pt)',
      ko: '파랑빨강띠: 이단 후진 → 4점 뒤차기',
    },
    hangul: '이단 후진 뒤차기',
    romanization: 'Idan Hujin Dwit-chagi',
    sequence: ['back-slide-2', 'dwit-chagi'],
    targetDistance: 'mid',
    maxPoints: 4,
    cancelWindowMs: 480,
    tacticalGoal: {
      zh: '连续后滑诱敌深入追击，在对手重心前冲的一刹那爆发高穿透后踢终结回合！',
      en: 'Lure an aggressive rusher forward with Double Back Slide, then intercept their momentum with a 4pt Back Kick.',
      ko: '2단 후진으로 상대 추격을 유도한 뒤 진입하는 타이밍에 정확히 4점 뒤차기를 적중시킵니다.',
    },
    coachingCue: {
      zh: '后滑两步留出转身空间，切忌贴边出界，瞄准对手迎面护具瞬间出脚！',
      en: 'Create space with Double Back Slide (watch the boundary!), then intercept the incoming Hogu with Dwit-chagi.',
      ko: '상대가 쫓아 들어오는 속도를 역이용해 4점 뒤차기의 전자호구 강도를 극대화하세요.',
    },
  },
  {
    id: 'combo-2g-tornado-surge',
    beltLevel: '2-geup',
    difficulty: 4,
    name: {
      zh: '红带必杀：斜撤步切角 → 360°旋风踢 (4分)',
      en: 'Red Belt Cyclone: Diagonal Angle-Out → 360° Tornado Kick',
      ko: '빨강띠 필살: 사선 후퇴 → 360° 나래차기',
    },
    hangul: '사선 나래차기',
    romanization: 'Saseon Narae-chagi',
    sequence: ['diag-retreat', 'tornado-kick'],
    targetDistance: 'long',
    maxPoints: 4,
    cancelWindowMs: 470,
    tacticalGoal: {
      zh: '斜撤脱离红区压迫的同时蓄积360°旋转扭矩，腾空旋风踢直破护具！',
      en: 'Pivot off the red zone diagonally and unleash a soaring 360° rotational Tornado Kick for 4 turning points.',
      ko: '사선 후퇴로 각도를 열며 회전 추진력을 모아 360도 나래차기로 4점을 득점합니다.',
    },
    coachingCue: {
      zh: '按 Q 斜撤拉出旋转轴空间，立刻接旋风踢完成华丽外绕反攻！',
      en: 'Cut diagonally out (Q), then whip your hips through a full 360° Tornado Kick!',
      ko: '사선 후퇴와 동시에 고개를 먼저 돌려 회전축을 유지하며 뛰어 차세요.',
    },
  },
  {
    id: 'combo-1g-feint-double-hook',
    beltLevel: '1-geup',
    difficulty: 5,
    name: {
      zh: '红黑带考段：晃肩假动作 → 双飞踢 → 5分后摆踢',
      en: 'Bo-Dan Capstone: Shoulder Feint → Double Roundhouse → Spinning Hook (5pt)',
      ko: '품띠 최종: 상체 페이크 → 이단 돌려차기 → 5점 뒤후려차기',
    },
    hangul: '이단 돌려차기 후 뒤후려차기',
    romanization: 'Idan Dollyeo-chagi hu Dwi-huryeo-chagi',
    sequence: ['shoulder-feint', 'double-roundhouse', 'dwi-huryeo-chagi'],
    targetDistance: 'mid',
    maxPoints: 9,
    cancelWindowMs: 450,
    tacticalGoal: {
      zh: '假动作起手、中段双飞压低双臂，最终接奥运最高单技5分转身鞭头后摆踢！',
      en: 'Bait with Shoulder Feint, drop opponent arms with Double Roundhouse, then crown with a 5pt Spinning Hook Kick!',
      ko: '상체 페이크와 이단 돌려차기로 시선을 몸통에 묶은 뒤 5점 뒤후려차기로 헤드기어를 강타합니다.',
    },
    coachingCue: {
      zh: '高难9分超级连招：双飞踢第二脚落地即顺势背转，紧盯头盔甩出鞭打式后摆踢！',
      en: 'Use the landing momentum of Double Roundhouse to spin directly into a whipping 5pt Spinning Hook Kick!',
      ko: '이단 돌려차기 착지 반동을 그대로 회전력으로 전환해 5점 뒤후려차기를 완성하세요.',
    },
  },
  {
    id: 'combo-1d-olympic-counter',
    beltLevel: '1-dan',
    difficulty: 5,
    name: {
      zh: '黑带一段奥运连击：上格挡完美防反 → 跳换步 → 5分后摆踢',
      en: '1st Dan Olympic Counter: High Block → Switch-Hop → Spinning Hook (5pt)',
      ko: '1단 올림픽 카운터: 얼굴막기 → 발바꾸기 → 5점 뒤후려차기',
    },
    hangul: '얼굴막기 반격 뒤후려차기',
    romanization: 'Olgul-makgi Bangyeok Dwi-huryeo-chagi',
    sequence: ['block-high', 'switch-hop', 'dwi-huryeo-chagi'],
    targetDistance: 'mid',
    maxPoints: 5,
    cancelWindowMs: 440,
    tacticalGoal: {
      zh: '正面完美挡下对手上段重踢后瞬间跳换架，打出奥运决赛级5分转身反杀！',
      en: 'Parry a lethal high kick with High Block, reset angle via Switch-Hop, and answer with a 5pt Spinning Hook!',
      ko: '상단 방어 성공 직후 발바꾸기로 회전 각을 잡아 5점 뒤후려차기로 역전합니다.',
    },
    coachingCue: {
      zh: 'R 完美上格挡 → Space 跳换调整距离 → O 5分后摆踢一击制胜！',
      en: 'Just-Block High (R) -> Switch-Hop (Space) -> Spinning Hook Kick (O)!',
      ko: '얼굴막기 직후 흔들림 없이 발바꾸기와 뒤후려차기를 한 호흡에 연결하세요.',
    },
  },
  {
    id: 'combo-2d-chase-cyclone',
    beltLevel: '2-dan',
    difficulty: 5,
    name: {
      zh: '黑带二段追击：2次前滑 → 提膝佯攻 → 旋风踢 → 4分后踢',
      en: '2nd Dan Grand Prix Rush: Double Slide → Knee Feint → Tornado → Back Kick',
      ko: '2단 그랑프리 연타: 이단 전진 → 무릎 페이크 → 나래차기 → 뒤차기',
    },
    hangul: '연속 전진 나래·뒤차기',
    romanization: 'Yeonsok Jeonjin Narae-Dwit-chagi',
    sequence: ['forward-slide-2', 'knee-feint', 'tornado-kick', 'dwit-chagi'],
    targetDistance: 'long',
    maxPoints: 8,
    cancelWindowMs: 430,
    tacticalGoal: {
      zh: '跨越半场长距高速压迫，连贯衔接360°旋风踢与防反截击后踢！',
      en: 'Close full octagon range, bait guard with Knee Feint, and chain twin turning kicks for 8 turning points!',
      ko: '장거리 2단 전진과 무릎 페이크 후 나래차기·뒤차기 연속 회전 콤보로 8점을 노립니다.',
    },
    coachingCue: {
      zh: '注意体能条管理！确保体能充足再发动双旋转终结组合，落地稳住重心防摔倒扣分。',
      en: 'Watch your stamina gauge before launching double-spin chains — stick the landing to avoid a falling Gam-jeom!',
      ko: '체력을 확인한 뒤 연속 회전 콤보를 전개하고 착지 균형을 잃지 마세요.',
    },
  },
  {
    id: 'combo-3d-master-feint-chain',
    beltLevel: '3-dan',
    difficulty: 5,
    name: {
      zh: '黑带三段宗师连招：节奏晃动 → 斜上步 → 双飞踢 → 下劈 → 5分后摆踢',
      en: '3rd Dan Master Symphony: Bounce → Angle-In → Double Roundhouse → Axe → Spinning Hook',
      ko: '3단 사범 마스터 체인: 바운싱 → 사선 전진 → 이단 돌려차기 → 내려차기 → 뒤후려차기',
    },
    hangul: '마스터 복합 연속 발차기',
    romanization: 'Maseuteo Bokhap Yeonsok Balchagi',
    sequence: [
      'bounce-feint',
      'diag-advance',
      'double-roundhouse',
      'naeryeo-chagi',
      'dwi-huryeo-chagi',
    ],
    targetDistance: 'mid',
    maxPoints: 12,
    cancelWindowMs: 420,
    tacticalGoal: {
      zh: '一气呵成打满12分直接触发PTG分差胜！融合节奏、切角、中上段转换与终极旋转腿。',
      en: 'A 12-point PTG-worthy symphony fusing bounce timing, diagonal angle-cutting, mid-to-high shifts, and a 5pt finish!',
      ko: '리듬·사선각도·중상단 전환·5점 회전까지 결합한 12점 PTG 완성 콤보입니다.',
    },
    coachingCue: {
      zh: '每一击都在取消窗口的最后30%衔接，享受行云流水的世界冠军级打击节奏！',
      en: 'Chain every technique cleanly inside the cancel window to unleash championship flow!',
      ko: '각 발차기의 캔슬 타이밍에 맞춰 끊김 없이 연속 연결하세요!',
    },
  },
];

export const COMBO_CATALOG: ComboDefinition[] = RAW_COMBO_CATALOG.map((combo) => ({
  ...combo,
  kukkiwonVideo:
    getCombatMoveVideoRef(combo.id) ??
    createComboVideoRef(combo.hangul, combo.name.en, combo.name.zh, combo.beltLevel),
}));

/* -------------------------------------------------------------------------- */
/*  18 PROGRESSIVE BELT DRILLS (10TH GEUP WHITE -> 1ST GEUP -> DAN BLACK)     */
/*  Covers ALL 10 Geup ranks + Dan ranks across Footwork, Blocking, & Combos  */
/* -------------------------------------------------------------------------- */

export const BELT_DRILLS: BeltDrillDefinition[] = [
  // 10th Geup (White Belt — 白带)
  {
    id: 'drill-10g-footwork',
    beltLevel: '10-geup',
    order: 1,
    pillar: 'footwork',
    name: {
      zh: '10级白带：前后滑步与中距控距',
      en: '10th Geup: Forward & Back Slide Spacing',
      ko: '10급 흰띠: 전·후진 슬라이드 거리 조절',
    },
    hangul: '전후 미끄럼 스텝 훈련',
    romanization: 'Jeonhu Mikkeureom Seutep',
    description: {
      zh: '学习最核心的1次前滑步与1次后滑步，在八角场上精准进出最佳出腿距离。',
      en: 'Master crisp single Forward and Back Slides to enter and exit optimal mid kicking distance on the octagon.',
      ko: '전진·후진 미끄럼 스텝으로 옥타곤 위 최적의 발차기 거리를 정확히 잡습니다.',
    },
    objective: {
      zh: '连续完成 4 次「1次前滑步」与「1次后滑步」并精准停在中距离环内。',
      en: 'Execute 4 crisp Forward/Back Slides hitting the Mid Kick distance zone cleanly.',
      ko: '전진·후진 슬라이드 4회를 수행하며 중단 사거리 구역에 정확히 안착하세요.',
    },
    requiredMoves: ['forward-slide-1', 'back-slide-1'],
    targetReps: 4,
    targetDistance: 'mid',
    xpReward: 70,
  },
  {
    id: 'drill-10g-blocking',
    beltLevel: '10-geup',
    order: 2,
    pillar: 'blocking',
    name: {
      zh: '10级白带：上·中·下三区基础格挡',
      en: '10th Geup: High / Mid / Low 3-Zone Blocks',
      ko: '10급 흰띠: 상·중·하 3구역 기본 막기',
    },
    hangul: '얼굴·몸통·아래 막기',
    romanization: 'Olgul · Momtong · Arae-makgi',
    description: {
      zh: '识别陪练高、中、低三路来袭动作，按下对应上格挡(R/1)、中格挡(F/2)或下格挡(V/3)成功拦截！',
      en: 'Read telegraphed High, Mid, and Low strikes from your 3D sparring partner and match the exact blocking zone!',
      ko: '스파링 파트너의 상·중·하 공격을 읽고 정확한 구역 막기로 방어하세요!',
    },
    objective: {
      zh: '准确识别并成功格挡全部 6 次三区来袭攻击（上/中/下各2次）。',
      en: 'Successfully block 6 incoming attacks matching High, Mid, and Low zones.',
      ko: '상·중·하 공격 6회를 정확한 구역 막기로 모두 차단하세요.',
    },
    requiredMoves: ['block-high', 'block-mid', 'block-low'],
    incomingAttackSequence: [
      'cut-kick',
      'dollyeo-chagi',
      'naeryeo-chagi',
      'ap-chagi',
      'punch',
      'naeryeo-chagi',
    ],
    targetReps: 6,
    xpReward: 85,
  },

  // 9th Geup (White-Yellow Stripe — 白黄带)
  {
    id: 'drill-9g-steps-feint',
    beltLevel: '9-geup',
    order: 3,
    pillar: 'footwork',
    name: {
      zh: '9级白黄带：前上步·后撤步与节奏晃动',
      en: '9th Geup: Step-Through, Retreat Step & Bounce Rhythm',
      ko: '9급 흰노랑띠: 앞 나가기·뒤 물러나기·바운싱',
    },
    hangul: '스텝 전환 및 바운싱',
    romanization: 'Seutep Jeonhwan & Baunsing',
    description: {
      zh: '掌握换架推进的前上步(W)、后撤步(S)与节奏弹跳晃动(Z)，建立灵动比赛步伐。',
      en: 'Combine Forward Step-Through, Back Retreat Step, and Rhythm Bounce Feint to flow smoothly across distance zones.',
      ko: '앞 나가기, 뒤 물러나기, 리듬 바운싱을 결합해 유연한 경기 스텝을 완성합니다.',
    },
    objective: {
      zh: '完成 4 组「节奏晃动 → 前上步 → 后撤步」循环控距训练。',
      en: 'Complete 4 cycles of Bounce Feint → Forward Step → Back Step cleanly.',
      ko: '바운싱 → 앞 나가기 → 뒤 물러나기 순환 훈련을 4회 완수하세요.',
    },
    requiredMoves: ['bounce-feint', 'forward-step', 'back-step'],
    targetReps: 4,
    targetDistance: 'close',
    xpReward: 90,
  },
  {
    id: 'drill-9g-combo',
    beltLevel: '9-geup',
    order: 4,
    pillar: 'combo',
    name: {
      zh: '9级白黄带：前上步前踢直拳连击',
      en: '9th Geup Combo: Step-In Front Kick → Punch',
      ko: '9급 흰노랑띠 콤보: 앞 나가기 → 앞차기 → 지르기',
    },
    hangul: '전진 앞차기 지르기',
    romanization: 'Jeonjin Ap-chagi Jireugi',
    description: {
      zh: '白黄带核心考级组合：步法拉近衔接前踢并顺势以直拳补击护具得分。',
      en: 'Execute the White-Yellow promotion combination chaining Step-In, Front Kick, and Hogu Punch in one fluid sequence.',
      ko: '흰노랑띠 승급 필수 조합: 앞 나가기 후 앞차기와 몸통 지르기를 끊김 없이 연결합니다.',
    },
    objective: {
      zh: '连续 3 次完整打出「前上步 → 前踢 → 直拳」考级连击。',
      en: 'Complete 3 clean reps of Step-In → Front Kick → Straight Punch.',
      ko: '앞 나가기 → 앞차기 → 몸통 지르기 콤보를 3회 성공시키세요.',
    },
    requiredMoves: ['forward-step', 'ap-chagi', 'punch'],
    comboId: 'combo-9g-step-punch',
    targetReps: 3,
    targetDistance: 'close',
    xpReward: 100,
  },

  // 8th Geup (Yellow Belt — 黄带)
  {
    id: 'drill-8g-switch-double',
    beltLevel: '8-geup',
    order: 5,
    pillar: 'footwork',
    name: {
      zh: '8级黄带：跳换步与2次连续前滑突进',
      en: '8th Geup: Switch-Hop & Double Forward Slide Surge',
      ko: '8급 노랑띠: 발바꾸기 및 이단 전진 슬라이드',
    },
    hangul: '발바꾸기 · 이단 전진',
    romanization: 'Balbakkugi · Idan Jeonjin',
    description: {
      zh: '训练跳换步(Space)快速切换进攻脚与2次连续前滑(Shift+D/双击D)跨距离爆发突袭。',
      en: 'Build rapid stance switches with Switch-Hop and long-range explosive bursts using Double Forward Slide.',
      ko: '발바꾸기로 앞뒤 발을 전환하고 이단 전진 슬라이드로 단숨에 장거리를 돌파합니다.',
    },
    objective: {
      zh: '成功完成 4 组「跳换步 → 2次连续前滑步」远距突入练习。',
      en: 'Execute 4 reps of Switch-Hop → Double Forward Slide from long range.',
      ko: '장거리에서 발바꾸기 → 이단 전진 슬라이드를 4회 수행하세요.',
    },
    requiredMoves: ['switch-hop', 'forward-slide-2'],
    targetReps: 4,
    targetDistance: 'long',
    xpReward: 105,
  },
  {
    id: 'drill-8g-combo',
    beltLevel: '8-geup',
    order: 6,
    pillar: 'combo',
    name: {
      zh: '8级黄带：跳换步高速横踢',
      en: '8th Geup Combo: Switch-Hop → Roundhouse Kick',
      ko: '8급 노랑띠 콤보: 발바꾸기 → 돌려차기',
    },
    hangul: '발바꾸기 돌려차기',
    romanization: 'Balbakkugi Dollyeo-chagi',
    description: {
      zh: '黄带最具代表性的竞技入门腿法：跳换落地瞬间起横踢直击护具得分！',
      en: 'Signature Yellow Belt scoring entry: snap a crisp 2pt Roundhouse immediately upon Switch-Hop landing.',
      ko: '발바꾸기 착지 탄력을 곧바로 2점 몸통 돌려차기로 전환하는 황띠 핵심 조합입니다.',
    },
    objective: {
      zh: '在取消窗口内完成 4 次「跳换步 → 横踢」连贯得分。',
      en: 'Nail 4 clean Switch-Hop → Roundhouse chains inside the cancel window.',
      ko: '발바꾸기 → 돌려차기 연계 공격을 4회 성공시키세요.',
    },
    requiredMoves: ['switch-hop', 'dollyeo-chagi'],
    comboId: 'combo-8g-switch-roundhouse',
    targetReps: 4,
    targetDistance: 'mid',
    xpReward: 110,
  },

  // 7th Geup (Yellow-Green Stripe — 黄绿带)
  {
    id: 'drill-7g-retreat-counter',
    beltLevel: '7-geup',
    order: 7,
    pillar: 'combo',
    name: {
      zh: '7级黄绿带：后滑步闪避与2次后滑防反',
      en: '7th Geup: Back-Slide Escape & Counter Roundhouse',
      ko: '7급 노랑초록띠: 후진 회피 및 반격 돌려차기',
    },
    hangul: '후진 슬라이드 반격',
    romanization: 'Hujin Seullaideu Bangyeok',
    description: {
      zh: '熟练运用1次与2次后滑步躲开对手进攻，第一时间用迎击横踢反打得分！',
      en: 'Evade incoming pressure cleanly with Single/Double Back Slides and fire an immediate Counter Roundhouse!',
      ko: '1·2회 후진 슬라이드로 상대 공격을 흘린 즉시 반격 돌려차기로 득점합니다.',
    },
    objective: {
      zh: '完成 4 次「后滑步 → 迎击横踢」距离防反演练。',
      en: 'Execute 4 crisp Back Slide → Counter Roundhouse sequences.',
      ko: '후진 슬라이드 → 반격 돌려차기를 4회 완수하세요.',
    },
    requiredMoves: ['back-slide-1', 'back-slide-2', 'dollyeo-chagi'],
    comboId: 'combo-7g-backslide-counter',
    targetReps: 4,
    targetDistance: 'mid',
    xpReward: 115,
  },

  // 6th Geup (Green Belt — 绿带)
  {
    id: 'drill-6g-diagonal',
    beltLevel: '6-geup',
    order: 8,
    pillar: 'footwork',
    name: {
      zh: '6级绿带：斜上步切角与双飞踢连击',
      en: '6th Geup: Diagonal Angle-In & Double Roundhouse',
      ko: '6급 초록띠: 사선 전진 각도 전환 및 이단 돌려차기',
    },
    hangul: '사선 전진 · 이단 돌려차기',
    romanization: 'Saseon Jeonjin · Idan Dollyeo-chagi',
    description: {
      zh: '告别单调直线对攻！学习斜上步(E)45°外切绕开阻击腿，衔接阻击侧踢与双飞踢！',
      en: 'Break out of linear fighting with Diagonal Angle-In (E), chaining Cut-Kick and Double Roundhouse!',
      ko: '사선 전진으로 직선 견제를 무력화하고 밀어차기와 이단 돌려차기를 연결합니다.',
    },
    objective: {
      zh: '完成 3 组「斜上步 → 阻击侧踢 → 横踢」切角组合。',
      en: 'Complete 3 clean Diagonal Angle-In → Cut-Kick → Roundhouse combos.',
      ko: '사선 전진 → 밀어차기 → 돌려차기 콤보를 3회 성공시키세요.',
    },
    requiredMoves: ['diag-advance', 'cut-kick', 'dollyeo-chagi'],
    comboId: 'combo-6g-diag-cut-roundhouse',
    targetReps: 3,
    targetDistance: 'mid',
    xpReward: 125,
  },

  // 5th Geup (Green-Blue Stripe — 绿蓝带)
  {
    id: 'drill-5g-feint-head',
    beltLevel: '5-geup',
    order: 9,
    pillar: 'combo',
    name: {
      zh: '5级绿蓝带：斜撤脱困与提膝假动作上段踢',
      en: '5th Geup: Diagonal Retreat & Knee Feint → Axe Kick (3pt)',
      ko: '5급 초록파랑띠: 사선 후퇴 및 무릎 페이크 내려차기',
    },
    hangul: '무릎 페이크 내려차기',
    romanization: 'Mureup Peikeu Naeryeo-chagi',
    description: {
      zh: '结合提膝假动作(X)诱骗对手防守下移，瞬间前滑轰出3分高位下劈头盔踢！',
      en: 'Bait lower guard using Knee Feint (X), surge in, and chop vertically for 3 head points!',
      ko: '무릎 페이크로 상대를 속인 뒤 전진 내려차기로 3점 헤드기어를 공략합니다.',
    },
    objective: {
      zh: '完成 3 次「提膝假动作 → 前滑步 → 下劈踢」3分欺骗组合。',
      en: 'Execute 3 Knee Feint → Forward Slide → Axe Kick sequences.',
      ko: '무릎 페이크 → 전진 슬라이드 → 내려차기 3회를 성공하세요.',
    },
    requiredMoves: ['knee-feint', 'forward-slide-1', 'naeryeo-chagi'],
    comboId: 'combo-5g-feint-head',
    targetReps: 3,
    targetDistance: 'mid',
    xpReward: 135,
  },

  // 4th Geup (Blue Belt — 蓝带)
  {
    id: 'drill-4g-just-block-backkick',
    beltLevel: '4-geup',
    order: 10,
    pillar: 'blocking',
    name: {
      zh: '4级蓝带：三区快读完美格挡 → 4分后踢防反',
      en: '4th Geup: Fast 3-Zone Just-Block & 4pt Back Kick Counter',
      ko: '4급 파랑띠: 3구역 저스트 블록 및 4점 뒤차기 반격',
    },
    hangul: '완벽 방어 후 뒤차기',
    romanization: 'Wanbyeok Bangeo hu Dwit-chagi',
    description: {
      zh: '蓝带核心防反试炼：精准判断高/中/低来腿完成完美格挡，抓住硬直轰出4分后踢！',
      en: 'Read rapid mixed High/Mid/Low kicks to trigger Just-Blocks, then counter-strike with 4pt Dwit-chagi!',
      ko: '고속 상·중·하 공격을 정확히 방어한 뒤 4점 회전 뒤차기로 카운터하세요.',
    },
    objective: {
      zh: '成功拦截全部 6 次高速混合来腿（含双飞踢与下劈）。',
      en: 'Successfully defend 6 fast mixed-height attacks across all 3 guard zones.',
      ko: '이단 돌려차기와 내려차기가 섞인 6회 고속 공격을 모두 막아내세요.',
    },
    requiredMoves: ['block-high', 'block-mid', 'block-low', 'dwit-chagi'],
    incomingAttackSequence: [
      'dollyeo-chagi',
      'naeryeo-chagi',
      'cut-kick',
      'double-roundhouse',
      'dwit-chagi',
      'dwi-huryeo-chagi',
    ],
    targetReps: 6,
    xpReward: 150,
  },
  {
    id: 'drill-4g-shoulder-feint',
    beltLevel: '4-geup',
    order: 11,
    pillar: 'combo',
    name: {
      zh: '4级蓝带：晃肩假动作与4分旋转后踢',
      en: '4th Geup Combo: Middle Block → 4pt Spinning Back Kick',
      ko: '4급 파랑띠 콤보: 몸통막기 → 4점 뒤차기',
    },
    hangul: '몸통막기 뒤차기',
    romanization: 'Momtong-makgi Dwit-chagi',
    description: {
      zh: '专项强化中格挡接后踢的转体收膝爆发力，体验奥运4分防反威力。',
      en: 'Drill tight shoulder-spotting and linear hip thrust from Middle Block into 4pt Dwit-chagi.',
      ko: '몸통막기 직후 어깨 너머 시선 고정과 직선 회전 뒤차기 연결을 집중 훈련합니다.',
    },
    objective: {
      zh: '完成 3 次「中格挡 → 4分后踢」精准防反。',
      en: 'Complete 3 clean Middle Block → Spinning Back Kick counter reps.',
      ko: '몸통막기 → 뒤차기 반격 콤보를 3회 성공하세요.',
    },
    requiredMoves: ['block-mid', 'dwit-chagi'],
    comboId: 'combo-4g-block-backkick',
    targetReps: 3,
    targetDistance: 'close',
    xpReward: 150,
  },

  // 3rd Geup (Blue-Red Stripe — 蓝红带)
  {
    id: 'drill-3g-double-back-trap',
    beltLevel: '3-geup',
    order: 12,
    pillar: 'combo',
    name: {
      zh: '3级蓝红带：2次后滑诱敌 → 4分后踢反杀',
      en: '3rd Geup Trap: Double Back Slide → 4pt Spinning Back Kick',
      ko: '3급 파랑빨강띠: 이단 후진 유인 → 4점 뒤차기',
    },
    hangul: '이단 후진 반격 뒤차기',
    romanization: 'Idan Hujin Bangyeok Dwit-chagi',
    description: {
      zh: '高级赛场距离陷阱：2次连续后滑诱使对手冒进追击，随即转身直线后踢一锤定音！',
      en: 'Master Grand Prix spacing traps: pull back twice to draw over-extension, then strike with 4pt Back Kick.',
      ko: '2단 후진으로 상대의 무리한 추격을 유도해 4점 뒤차기로 제압합니다.',
    },
    objective: {
      zh: '在不出界的前提下完成 3 次「2次后滑步 → 4分后踢」。',
      en: 'Land 3 Double Back Slide → Spinning Back Kick traps without crossing the boundary.',
      ko: '경계선 이탈 없이 이단 후진 → 뒤차기 콤보를 3회 성공시키세요.',
    },
    requiredMoves: ['back-slide-2', 'dwit-chagi'],
    comboId: 'combo-3g-double-back-spin',
    targetReps: 3,
    targetDistance: 'mid',
    xpReward: 165,
  },

  // 2nd Geup (Red Belt — 红带)
  {
    id: 'drill-2g-cyclone-angle',
    beltLevel: '2-geup',
    order: 13,
    pillar: 'combo',
    name: {
      zh: '2级红带：斜撤步切角 → 360°旋风踢',
      en: '2nd Geup Cyclone: Diagonal Angle-Out → 360° Tornado Kick',
      ko: '2급 빨강띠: 사선 후퇴 → 360° 나래차기',
    },
    hangul: '사선 후퇴 나래차기',
    romanization: 'Saseon Hutoe Narae-chagi',
    description: {
      zh: '红带标志性旋转攻防：用斜撤步(Q)迅速绕离边界危机，腾空360°旋风踢反抢4分！',
      en: 'Escape boundary pressure with Diagonal Angle-Out (Q) and counter with an explosive 360° Tornado Kick!',
      ko: '사선 후퇴로 위기를 벗어나며 360도 나래차기로 역전 4점을 획득합니다.',
    },
    objective: {
      zh: '完成 3 次「斜撤步 → 360°旋风踢」外绕反攻。',
      en: 'Complete 3 clean Diagonal Angle-Out → Tornado Kick sequences.',
      ko: '사선 후퇴 → 나래차기 3회를 깔끔하게 성공시키세요.',
    },
    requiredMoves: ['diag-retreat', 'tornado-kick'],
    comboId: 'combo-2g-tornado-surge',
    targetReps: 3,
    targetDistance: 'long',
    xpReward: 180,
  },

  // 1st Geup (Red-Black Belt — 红黑带)
  {
    id: 'drill-1g-bodan-capstone',
    beltLevel: '1-geup',
    order: 14,
    pillar: 'combo',
    name: {
      zh: '1级红黑带：晃肩佯攻 → 双飞踢 → 5分后摆踢',
      en: '1st Geup Bo-Dan Trial: Shoulder Feint → Double Roundhouse → 5pt Hook',
      ko: '1급 품띠 최종: 상체 페이크 → 이단 돌려차기 → 5점 뒤후려차기',
    },
    hangul: '상체 페이크 · 이단 · 뒤후려차기',
    romanization: 'Sangche Peikeu · Idan · Dwi-huryeo-chagi',
    description: {
      zh: '晋升黑带前的终极腿法试炼！集假动作、连续双飞压制与5分转身鞭头踢于一体！',
      en: 'The ultimate pre-Black-Belt examination combining Shoulder Feint, Double Roundhouse, and a 5pt Spinning Hook!',
      ko: '검은띠 승단 전 최종 콤보 시련: 페이크, 이단 돌려차기, 5점 뒤후려차기를 완성하세요.',
    },
    objective: {
      zh: '完成 3 次完整 9 分潜力的三段连招「晃肩 → 双飞踢 → 5分后摆踢」。',
      en: 'Nail 3 complete Shoulder Feint → Double Roundhouse → Spinning Hook chains.',
      ko: '상체 페이크 → 이단 돌려차기 → 뒤후려차기 3회를 성공하세요.',
    },
    requiredMoves: ['shoulder-feint', 'double-roundhouse', 'dwi-huryeo-chagi'],
    comboId: 'combo-1g-feint-double-hook',
    targetReps: 3,
    targetDistance: 'mid',
    xpReward: 210,
  },

  // 1st Dan (Black Belt Chodan — 黑带一段)
  {
    id: 'drill-1d-olympic-footwork',
    beltLevel: '1-dan',
    order: 15,
    pillar: 'footwork',
    name: {
      zh: '黑带一段：全9大实战步法八角场拉扯考核',
      en: '1st Dan Footwork Mastery: All-Angle Octagon Control',
      ko: '1단 초단: 9대 실전 스텝 옥타곤 거리 장악',
    },
    hangul: '옥타곤 종합 스텝',
    romanization: 'Oktagon Jonghap Seutep',
    description: {
      zh: '融合斜上、斜撤、2次前滑与跳换步，像奥运金牌选手一样掌控八角赛场每一厘米空间！',
      en: 'Weave Diagonal Angle-In, Diagonal Angle-Out, Double Slide, and Switch-Hop with Olympic ring-generalship.',
      ko: '사선 전진·후퇴, 이단 슬라이드, 발바꾸기를 자유자재로 조합해 옥타곤을 지배합니다.',
    },
    objective: {
      zh: '流畅完成 5 组多方向切角步法切换训练。',
      en: 'Complete 5 fluid multi-directional angle-cutting footwork cycles.',
      ko: '다방향 각도 전환 스텝 사이클을 5회 완수하세요.',
    },
    requiredMoves: ['diag-advance', 'diag-retreat', 'switch-hop', 'forward-slide-2'],
    targetReps: 5,
    targetDistance: 'mid',
    xpReward: 220,
  },
  {
    id: 'drill-1d-olympic-counter',
    beltLevel: '1-dan',
    order: 16,
    pillar: 'blocking',
    name: {
      zh: '黑带一段：奥运决赛高段防反 (上格挡 → 5分后摆)',
      en: '1st Dan Olympic Defense: High Just-Block → 5pt Spinning Hook',
      ko: '1단 올림픽 방어: 얼굴막기 → 5점 뒤후려차기 카운터',
    },
    hangul: '얼굴막기 5점 카운터',
    romanization: 'Olgul-makgi 5-jeom Kaunteo',
    description: {
      zh: '在极限攻速下精确拦截对手3分下劈、4分后踢与5分后摆踢，以完美防御守住胜局！',
      en: 'Survive an Olympic gold-finalist barrage of spinning head & body kicks with zero wrong-zone blocks!',
      ko: '올림픽 결승급 회전 얼굴·몸통 연타를 완벽한 3구역 방어로 막아내세요.',
    },
    objective: {
      zh: '成功精准格挡全部 8 次奥运级高/中/低混合重击。',
      en: 'Block all 8 Olympic-pace mixed strikes accurately across High, Mid, and Low zones.',
      ko: '올림픽급 8연속 혼합 공격을 한 번의 구역 실수 없이 방어하세요.',
    },
    requiredMoves: ['block-high', 'block-mid', 'block-low', 'dwi-huryeo-chagi'],
    incomingAttackSequence: [
      'naeryeo-chagi',
      'dwit-chagi',
      'dwi-huryeo-chagi',
      'cut-kick',
      'tornado-kick',
      'double-roundhouse',
      'dwi-huryeo-chagi',
      'naeryeo-chagi',
    ],
    targetReps: 8,
    xpReward: 250,
  },

  // 2nd Dan & 3rd Dan+ (Master Combos)
  {
    id: 'drill-2d-grandprix-chain',
    beltLevel: '2-dan',
    order: 17,
    pillar: 'combo',
    name: {
      zh: '黑带二段：大奖赛双旋转8分连击',
      en: '2nd Dan Grand Prix: Double-Spin 8pt Turning Chain',
      ko: '2단 그랑프리: 나래차기·뒤차기 8점 회전 콤보',
    },
    hangul: '그랑프리 연속 회전 콤보',
    romanization: 'Geurangpeuri Yeonsok Hoejeon Kombo',
    description: {
      zh: '以2次前滑与提膝假动作开路，连续衔接360°旋风踢与4分后踢震撼全场！',
      en: 'Chain Double Forward Slide, Knee Feint, Tornado Kick, and Spinning Back Kick in one relentless sequence.',
      ko: '이단 전진과 무릎 페이크 후 나래차기와 뒤차기를 연속 회전으로 연결합니다.',
    },
    objective: {
      zh: '完成 2 次完整四段大奖赛级双旋转连击。',
      en: 'Execute 2 complete 4-move Grand Prix double-spin chains.',
      ko: '4단계 그랑프리 연속 회전 콤보를 2회 완수하세요.',
    },
    requiredMoves: ['forward-slide-2', 'knee-feint', 'tornado-kick', 'dwit-chagi'],
    comboId: 'combo-2d-chase-cyclone',
    targetReps: 2,
    targetDistance: 'long',
    xpReward: 280,
  },
  {
    id: 'drill-3d-master-symphony',
    beltLevel: '3-dan',
    order: 18,
    pillar: 'combo',
    name: {
      zh: '黑带三段+宗师：12分 PTG 终极连招交响曲',
      en: '3rd Dan+ Master Trial: 12-Point PTG Ultimate Symphony',
      ko: '3단 이상 사범: 12점 PTG 최종 마스터 콤보',
    },
    hangul: '마스터 12점 최종 콤보',
    romanization: 'Maseuteo 12-jeom Choejong Kombo',
    description: {
      zh: '巅峰综合试炼：节奏晃动、斜上步、双飞踢、下劈头踢与5分后摆踢五段无缝取消！',
      en: 'The pinnacle 5-move combat chain uniting Bounce Feint, Diagonal Angle-In, Double Roundhouse, Axe Kick, and 5pt Hook!',
      ko: '바운싱, 사선 전진, 이단 돌려차기, 내려차기, 5점 뒤후려차기를 한 호흡에 완성하는 최고 난도 훈련입니다.',
    },
    objective: {
      zh: '完成 2 次完整的五段宗师终极连招。',
      en: 'Complete 2 flawless 5-move Master Symphony combos.',
      ko: '5단계 마스터 최종 콤보를 2회 완벽히 완수하세요.',
    },
    requiredMoves: [
      'bounce-feint',
      'diag-advance',
      'double-roundhouse',
      'naeryeo-chagi',
      'dwi-huryeo-chagi',
    ],
    comboId: 'combo-3d-master-feint-chain',
    targetReps: 2,
    targetDistance: 'mid',
    xpReward: 350,
  },
];

/* -------------------------------------------------------------------------- */
/*  UNIVERSAL COMBAT MOVE DISPLAY DICTIONARY & LOOKUP HELPERS                 */
/* -------------------------------------------------------------------------- */

export const COMBAT_MOVE_LABELS: Record<
  CombatMoveId,
  { name: LocalizedText; hangul: string; romanization: string }
> = {
  // Attacks (9)
  punch: {
    name: { zh: '直拳击护具 (1分)', en: 'Hogu Punch (1pt)', ko: '몸통 지르기 (1점)' },
    hangul: '몸통 지르기',
    romanization: 'Momtong-jireugi',
  },
  'ap-chagi': {
    name: { zh: '前踢 (2分)', en: 'Front Snap Kick (2pt)', ko: '앞차기 (2점)' },
    hangul: '앞차기',
    romanization: 'Ap-chagi',
  },
  'cut-kick': {
    name: { zh: '阻击侧踢 (2分)', en: 'Lead Cut-Kick (2pt)', ko: '밀어차기 / 옆차기 (2점)' },
    hangul: '옆차기',
    romanization: 'Yeop-chagi',
  },
  'dollyeo-chagi': {
    name: { zh: '横踢 (2分)', en: 'Roundhouse Kick (2pt)', ko: '돌려차기 (2점)' },
    hangul: '돌려차기',
    romanization: 'Dollyeo-chagi',
  },
  'double-roundhouse': {
    name: { zh: '双飞踢 (连击4分)', en: 'Double Roundhouse (4pt)', ko: '이단 돌려차기 (4점)' },
    hangul: '이단 돌려차기',
    romanization: 'Idan Dollyeo-chagi',
  },
  'naeryeo-chagi': {
    name: { zh: '下劈上段踢 (3分)', en: 'Axe Head Kick (3pt)', ko: '내려차기 (3점)' },
    hangul: '내려차기',
    romanization: 'Naeryeo-chagi',
  },
  'dwit-chagi': {
    name: { zh: '后踢 (4分旋转)', en: 'Spinning Back Kick (4pt)', ko: '뒤차기 (4점 회전)' },
    hangul: '뒤차기',
    romanization: 'Dwit-chagi',
  },
  'tornado-kick': {
    name: { zh: '360°旋风踢 (4分旋转)', en: '360° Tornado Kick (4pt)', ko: '나래차기 (4점 회전)' },
    hangul: '나래차기',
    romanization: 'Narae-chagi',
  },
  'dwi-huryeo-chagi': {
    name: { zh: '后摆踢 (5分旋转爆头)', en: 'Spinning Hook Kick (5pt)', ko: '뒤후려차기 (5점 회전)' },
    hangul: '뒤후려차기',
    romanization: 'Dwi-huryeo-chagi',
  },
  // Footworks (9)
  'forward-slide-1': {
    name: FOOTWORK_MOVES[0].name,
    hangul: FOOTWORK_MOVES[0].hangul,
    romanization: FOOTWORK_MOVES[0].romanization,
  },
  'forward-slide-2': {
    name: FOOTWORK_MOVES[1].name,
    hangul: FOOTWORK_MOVES[1].hangul,
    romanization: FOOTWORK_MOVES[1].romanization,
  },
  'back-slide-1': {
    name: FOOTWORK_MOVES[2].name,
    hangul: FOOTWORK_MOVES[2].hangul,
    romanization: FOOTWORK_MOVES[2].romanization,
  },
  'back-slide-2': {
    name: FOOTWORK_MOVES[3].name,
    hangul: FOOTWORK_MOVES[3].hangul,
    romanization: FOOTWORK_MOVES[3].romanization,
  },
  'forward-step': {
    name: FOOTWORK_MOVES[4].name,
    hangul: FOOTWORK_MOVES[4].hangul,
    romanization: FOOTWORK_MOVES[4].romanization,
  },
  'back-step': {
    name: FOOTWORK_MOVES[5].name,
    hangul: FOOTWORK_MOVES[5].hangul,
    romanization: FOOTWORK_MOVES[5].romanization,
  },
  'switch-hop': {
    name: FOOTWORK_MOVES[6].name,
    hangul: FOOTWORK_MOVES[6].hangul,
    romanization: FOOTWORK_MOVES[6].romanization,
  },
  'diag-advance': {
    name: FOOTWORK_MOVES[7].name,
    hangul: FOOTWORK_MOVES[7].hangul,
    romanization: FOOTWORK_MOVES[7].romanization,
  },
  'diag-retreat': {
    name: FOOTWORK_MOVES[8].name,
    hangul: FOOTWORK_MOVES[8].hangul,
    romanization: FOOTWORK_MOVES[8].romanization,
  },
  // Feints (3)
  'bounce-feint': {
    name: FEINT_MOVES[0].name,
    hangul: FEINT_MOVES[0].hangul,
    romanization: FEINT_MOVES[0].romanization,
  },
  'knee-feint': {
    name: FEINT_MOVES[1].name,
    hangul: FEINT_MOVES[1].hangul,
    romanization: FEINT_MOVES[1].romanization,
  },
  'shoulder-feint': {
    name: FEINT_MOVES[2].name,
    hangul: FEINT_MOVES[2].hangul,
    romanization: FEINT_MOVES[2].romanization,
  },
  // Blocks (3)
  'block-high': {
    name: BLOCK_MOVES[0].name,
    hangul: BLOCK_MOVES[0].hangul,
    romanization: BLOCK_MOVES[0].romanization,
  },
  'block-mid': {
    name: BLOCK_MOVES[1].name,
    hangul: BLOCK_MOVES[1].hangul,
    romanization: BLOCK_MOVES[1].romanization,
  },
  'block-low': {
    name: BLOCK_MOVES[2].name,
    hangul: BLOCK_MOVES[2].hangul,
    romanization: BLOCK_MOVES[2].romanization,
  },
};

const FOOTWORK_BY_ID = new Map<FootworkId, FootworkDef>(
  FOOTWORK_MOVES.map((m) => [m.id, m])
);
const FEINT_BY_ID = new Map<FeintId, FeintDef>(FEINT_MOVES.map((m) => [m.id, m]));
const BLOCK_BY_ID = new Map<BlockMoveId, BlockDef>(
  BLOCK_MOVES.map((m) => [m.id, m])
);
const COMBO_BY_ID = new Map<string, ComboDefinition>(
  COMBO_CATALOG.map((c) => [c.id, c])
);
const DRILL_BY_ID = new Map<string, BeltDrillDefinition>(
  BELT_DRILLS.map((d) => [d.id, d])
);

export function getFootworkById(id: FootworkId): FootworkDef | undefined {
  return FOOTWORK_BY_ID.get(id);
}

export function getFeintById(id: FeintId): FeintDef | undefined {
  return FEINT_BY_ID.get(id);
}

export function getBlockById(id: BlockMoveId): BlockDef | undefined {
  return BLOCK_BY_ID.get(id);
}

export function getComboById(id: string): ComboDefinition | undefined {
  return COMBO_BY_ID.get(id);
}

export function getDrillById(id: string): BeltDrillDefinition | undefined {
  return DRILL_BY_ID.get(id);
}

export function getDrillsByBelt(beltId: BeltRankId): BeltDrillDefinition[] {
  return BELT_DRILLS.filter((d) => d.beltLevel === beltId);
}

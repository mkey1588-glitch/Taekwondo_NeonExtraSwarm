import type {
  BlockZone,
  CombatAttackId,
  CombatMoveId,
  DistanceZone,
  FeintId,
  FootworkId,
  KyorugiTechniqueId,
  LocalizedText,
} from '../../types/taekwondo';
import type { CombatAttackSpec } from './combatTypes';

/**
 * Full v2.0 Authentic Kukkiwon / World Taekwondo (WT) Combat Attack Arsenal (9 Strikes).
 * Strictly aligned with WT Competition Rules (1/2/3/4/5 pts) AND 3-Zone Active Blocking!
 */
export const COMBAT_ATTACKS: Record<CombatAttackId, CombatAttackSpec> = {
  punch: {
    id: 'punch',
    wtScoreId: 'punch',
    hotkey: 'J',
    hangul: '몸통 지르기',
    romanization: 'Momtong Jireugi',
    name: { zh: '中段直拳', en: 'Straight Body Punch', ko: '몸통 지르기' },
    shortName: { zh: '直拳', en: 'Punch', ko: '지르기' },
    points: 1,
    target: 'body',
    blockZoneRequired: 'mid',
    isTurning: false,
    range: 1.12,
    minOptimalRange: 0.48,
    sweetSpotRange: 0.88,
    windup: 0.085,
    active: 0.11,
    recovery: 0.16,
    cancelableAfter: 0.56,
    staminaCost: 8,
    basePower: 58,
    pushback: 0.38,
    lungeSpeed: 1.8,
    hitstun: 0.16,
    fallRisk: 0,
    accentColor: '#38BDF8',
    tacticalNote: {
      zh: '近距最快起手，破缠斗并在中段打开连招窗口 (1分)。',
      en: 'Fastest close-range starter. Breaks clinch and links into kicks (1 pt).',
      ko: '근거리 최속 선공 기술. 클린치를 깨고 콤보를 엽니다 (1점).',
    },
  },
  'ap-chagi': {
    id: 'ap-chagi',
    wtScoreId: 'body-kick',
    hotkey: 'H',
    hangul: '앞차기',
    romanization: 'Ap-chagi',
    name: { zh: '前踢', en: 'Front Snap Kick', ko: '앞차기' },
    shortName: { zh: '前踢', en: 'Front Kick', ko: '앞차기' },
    points: 2,
    target: 'body',
    blockZoneRequired: 'low',
    isTurning: false,
    range: 1.56,
    minOptimalRange: 0.72,
    sweetSpotRange: 1.24,
    windup: 0.11,
    active: 0.14,
    recovery: 0.2,
    cancelableAfter: 0.58,
    staminaCost: 11,
    basePower: 68,
    pushback: 0.85,
    lungeSpeed: 1.6,
    hitstun: 0.2,
    fallRisk: 0.03,
    accentColor: '#34D399',
    tacticalNote: {
      zh: '白带至黄带核心直线腿法，提膝快速弹踢胸腹，需用下格挡防守 (2分)。',
      en: 'Foundational linear snap kick targeting trunk; countered by Low Block (2 pts).',
      ko: '기초 직선 탄력 발차기. 몸통 득점 및 아래막기 대응 (2점).',
    },
  },
  'cut-kick': {
    id: 'cut-kick',
    wtScoreId: 'cut-kick',
    hotkey: 'K',
    hangul: '앞발 옆차기',
    romanization: 'Yeop-chagi (Cut-Kick)',
    name: { zh: '前脚侧截踢', en: 'Lead Cut-Kick', ko: '앞발 옆차기' },
    shortName: { zh: '侧截踢', en: 'Cut-Kick', ko: '커트킥' },
    points: 2,
    target: 'body',
    blockZoneRequired: 'low',
    isTurning: false,
    range: 1.88,
    minOptimalRange: 0.94,
    sweetSpotRange: 1.54,
    windup: 0.13,
    active: 0.17,
    recovery: 0.22,
    cancelableAfter: 0.62,
    staminaCost: 13,
    basePower: 69,
    pushback: 1.18,
    lungeSpeed: 1.3,
    hitstun: 0.22,
    fallRisk: 0.04,
    accentColor: '#22D3EE',
    tacticalNote: {
      zh: '长距离距离控制利器，强推力逼近红线；持续举腿超3秒判感点 (2分)。',
      en: 'Long-range spacing piston with heavy pushback; holding >3s incurs Gam-jeom (2 pts).',
      ko: '장거리 거리 제어 핵심 기술. 3초 이상 발 들기 시 감점 주의 (2점).',
    },
  },
  'dollyeo-chagi': {
    id: 'dollyeo-chagi',
    wtScoreId: 'body-kick',
    hotkey: 'L',
    hangul: '돌려차기',
    romanization: 'Dollyeo-chagi',
    name: { zh: '中段横踢', en: 'Roundhouse Kick', ko: '돌려차기' },
    shortName: { zh: '横踢', en: 'Roundhouse', ko: '돌려차기' },
    points: 2,
    target: 'body',
    blockZoneRequired: 'mid',
    isTurning: false,
    range: 1.7,
    minOptimalRange: 0.78,
    sweetSpotRange: 1.35,
    windup: 0.12,
    active: 0.14,
    recovery: 0.2,
    cancelableAfter: 0.56,
    staminaCost: 13,
    basePower: 74,
    pushback: 0.64,
    lungeSpeed: 2.05,
    hitstun: 0.22,
    fallRisk: 0.05,
    accentColor: '#3B82F6',
    tacticalNote: {
      zh: '跆拳道实战王牌中段鞭打横踢，极佳电子护具穿透率与连招衔接 (2分)。',
      en: 'Signature whipping Hogu kick with crisp PSS penetration and fast cancel flow (2 pts).',
      ko: '태권도 겨루기 주력 몸통 발차기. 빠른 콤보 연계 가능 (2점).',
    },
  },
  'double-roundhouse': {
    id: 'double-roundhouse',
    wtScoreId: 'body-kick',
    hotkey: 'M',
    hangul: '이단 돌려차기',
    romanization: 'Idan Dollyeo-chagi',
    name: { zh: '双飞踢 (二连横踢)', en: 'Double Roundhouse', ko: '이단 돌려차기' },
    shortName: { zh: '双飞踢', en: 'Double Kick', ko: '이단차기' },
    points: 2,
    multiHitCount: 2,
    target: 'body',
    blockZoneRequired: 'mid',
    isTurning: false,
    range: 1.76,
    minOptimalRange: 0.8,
    sweetSpotRange: 1.38,
    windup: 0.14,
    active: 0.28,
    recovery: 0.26,
    cancelableAfter: 0.72,
    staminaCost: 22,
    basePower: 72,
    pushback: 0.72,
    lungeSpeed: 2.35,
    hitstun: 0.28,
    fallRisk: 0.1,
    accentColor: '#6366F1',
    tacticalNote: {
      zh: '凌空连续左右横踢，可触发两次2分电子护具得分，中段压制极强 (2+2分)。',
      en: 'Rapid airborne left-right roundhouse flurry capable of scoring two 2pt hits (2+2 pts).',
      ko: '연속 좌우 돌려차기로 최대 2+2점 연속 몸통 득점을 노립니다.',
    },
  },
  'naeryeo-chagi': {
    id: 'naeryeo-chagi',
    wtScoreId: 'head-kick',
    hotkey: 'U',
    hangul: '내려차기 / 얼굴차기',
    romanization: 'Naeryeo-chagi',
    name: { zh: '下劈 / 高位击头', en: 'Axe / Head Kick', ko: '내려차기' },
    shortName: { zh: '击头下劈', en: 'Head Kick', ko: '얼굴차기' },
    points: 3,
    target: 'head',
    blockZoneRequired: 'high',
    isTurning: false,
    range: 1.62,
    minOptimalRange: 0.72,
    sweetSpotRange: 1.28,
    windup: 0.18,
    active: 0.15,
    recovery: 0.3,
    cancelableAfter: 0.66,
    staminaCost: 20,
    basePower: 58,
    pushback: 0.5,
    lungeSpeed: 1.95,
    hitstun: 0.28,
    fallRisk: 0.15,
    accentColor: '#A855F7',
    tacticalNote: {
      zh: '高弧度直击电子护头（门槛仅42），假动作诱骗对手护胸后极易得手 (3分)。',
      en: 'High axe/head arc targeting sensitive Headgear PSS (threshold 42) — deadly after feints (3 pts).',
      ko: '민감한 전자 헤드기어를 노리는 상단 공격. 페이크 후 연계가 강력합니다 (3점).',
    },
  },
  'dwit-chagi': {
    id: 'dwit-chagi',
    wtScoreId: 'turn-body-kick',
    hotkey: 'I',
    hangul: '뒤차기',
    romanization: 'Dwit-chagi',
    name: { zh: '后踢 (转身中段)', en: 'Spinning Back Kick', ko: '뒤차기' },
    shortName: { zh: '后踢', en: 'Back Kick', ko: '뒤차기' },
    points: 4,
    target: 'body',
    blockZoneRequired: 'high',
    isTurning: true,
    range: 1.74,
    minOptimalRange: 0.72,
    sweetSpotRange: 1.38,
    windup: 0.2,
    active: 0.16,
    recovery: 0.3,
    cancelableAfter: 0.7,
    staminaCost: 23,
    basePower: 88,
    pushback: 1.4,
    lungeSpeed: 1.55,
    hitstun: 0.34,
    fallRisk: 0.16,
    accentColor: '#F59E0B',
    tacticalNote: {
      zh: '180°转身直线迎击神技（2+2分转身加分），完美格挡后反击威力爆表 (4分)。',
      en: '180° counter-specialist thrust (2+2 turning bonus). Devastating off a Just Block (4 pts).',
      ko: '180도 회전 반격의 정석(2+2점). 저스트 블록 직후 강력한 파워를 냅니다 (4점).',
    },
  },
  'tornado-kick': {
    id: 'tornado-kick',
    wtScoreId: 'turn-body-kick',
    hotkey: 'Y',
    hangul: '나래차기 / 360° 회전차기',
    romanization: 'Narae / Tornado Kick',
    name: { zh: '360° 旋风踢', en: '360° Tornado Kick', ko: '나래차기' },
    shortName: { zh: '旋风踢', en: 'Tornado', ko: '회전차기' },
    points: 4,
    target: 'body',
    blockZoneRequired: 'high',
    isTurning: true,
    range: 1.82,
    minOptimalRange: 0.85,
    sweetSpotRange: 1.44,
    windup: 0.23,
    active: 0.16,
    recovery: 0.32,
    cancelableAfter: 0.72,
    staminaCost: 26,
    basePower: 84,
    pushback: 1.15,
    lungeSpeed: 2.45,
    hitstun: 0.32,
    fallRisk: 0.2,
    accentColor: '#FB923C',
    tacticalNote: {
      zh: '腾空360°转身突进横踢，长距离突袭并享受转身+2技术分 (4分)。',
      en: 'Explosive 360° leaping spin roundhouse closing long distance for turning bonus (4 pts).',
      ko: '360도 공중 회전 돌진 발차기로 장거리 회전 득점을 노립니다 (4점).',
    },
  },
  'dwi-huryeo-chagi': {
    id: 'dwi-huryeo-chagi',
    wtScoreId: 'turn-head-kick',
    hotkey: 'O',
    hangul: '뒤후려차기',
    romanization: 'Dwi-huryeo-chagi',
    name: { zh: '后旋踢 (转身击头)', en: 'Spinning Hook Kick', ko: '뒤후려차기' },
    shortName: { zh: '后旋踢', en: 'Spin Hook', ko: '뒤후려차기' },
    points: 5,
    target: 'head',
    blockZoneRequired: 'high',
    isTurning: true,
    range: 1.66,
    minOptimalRange: 0.76,
    sweetSpotRange: 1.32,
    windup: 0.24,
    active: 0.16,
    recovery: 0.36,
    cancelableAfter: 0.75,
    staminaCost: 28,
    basePower: 76,
    pushback: 0.82,
    lungeSpeed: 1.8,
    hitstun: 0.38,
    fallRisk: 0.25,
    accentColor: '#F43F5E',
    tacticalNote: {
      zh: '奥运单招最高5分绝杀（3分击头+2分转身）！高风险高回报，黑带终结技。',
      en: 'Highest single Olympic score (3 head + 2 turning = 5 pts!). High risk, highlight finisher.',
      ko: '올림픽 최고 단일 득점(5점)! 리스크가 크지만 경기 흐름을 단번에 뒤집습니다.',
    },
  },
};

export const ORDERED_ATTACK_IDS: CombatAttackId[] = [
  'punch',
  'ap-chagi',
  'cut-kick',
  'dollyeo-chagi',
  'double-roundhouse',
  'naeryeo-chagi',
  'dwit-chagi',
  'tornado-kick',
  'dwi-huryeo-chagi',
];

/** Backwards-compatible map from legacy KyorugiTechniqueId to CombatAttackSpec */
export const KYORUGI_TECHNIQUES: Record<KyorugiTechniqueId, CombatAttackSpec> = {
  punch: COMBAT_ATTACKS.punch,
  'cut-kick': COMBAT_ATTACKS['cut-kick'],
  'body-kick': COMBAT_ATTACKS['dollyeo-chagi'],
  'head-kick': COMBAT_ATTACKS['naeryeo-chagi'],
  'turn-body-kick': COMBAT_ATTACKS['dwit-chagi'],
  'turn-head-kick': COMBAT_ATTACKS['dwi-huryeo-chagi'],
};

export function toCombatAttackId(id: CombatAttackId | KyorugiTechniqueId): CombatAttackId {
  if (id in COMBAT_ATTACKS) return id as CombatAttackId;
  switch (id) {
    case 'body-kick':
      return 'dollyeo-chagi';
    case 'head-kick':
      return 'naeryeo-chagi';
    case 'turn-body-kick':
      return 'dwit-chagi';
    case 'turn-head-kick':
      return 'dwi-huryeo-chagi';
    default:
      return 'dollyeo-chagi';
  }
}

export const HOTKEY_TO_ATTACK: Record<string, CombatAttackId> = {
  j: 'punch',
  h: 'ap-chagi',
  k: 'cut-kick',
  l: 'dollyeo-chagi',
  m: 'double-roundhouse',
  u: 'naeryeo-chagi',
  i: 'dwit-chagi',
  y: 'tornado-kick',
  o: 'dwi-huryeo-chagi',
};

/** 9 Footwork movement physics profiles (meters & duration seconds) */
export const FOOTWORK_PHYSICS: Record<
  FootworkId,
  {
    distanceDelta: number;
    lateralDelta: number;
    duration: number;
    staminaCost: number;
    flipsStance: boolean;
    hangul: string;
    name: LocalizedText;
    shortName: LocalizedText;
    hotkey: string;
  }
> = {
  'forward-slide-1': {
    distanceDelta: 0.72,
    lateralDelta: 0,
    duration: 0.22,
    staminaCost: 6,
    flipsStance: false,
    hangul: '전진 미끄럼 스텝',
    name: { zh: '1次前滑步', en: 'Single Forward Slide', ko: '전진 미끄럼 스텝' },
    shortName: { zh: '前滑步', en: 'Fwd Slide', ko: '전진슬라이드' },
    hotkey: 'D',
  },
  'forward-slide-2': {
    distanceDelta: 1.38,
    lateralDelta: 0,
    duration: 0.34,
    staminaCost: 11,
    flipsStance: false,
    hangul: '이단 전진 미끄럼',
    name: { zh: '2次连续前滑步', en: 'Double Forward Slide', ko: '이단 전진 미끄럼' },
    shortName: { zh: '2×前滑', en: '2× Fwd Slide', ko: '2단전진' },
    hotkey: 'D+D',
  },
  'back-slide-1': {
    distanceDelta: -0.72,
    lateralDelta: 0,
    duration: 0.22,
    staminaCost: 6,
    flipsStance: false,
    hangul: '후진 미끄럼 스텝',
    name: { zh: '1次后滑步', en: 'Single Back Slide', ko: '후진 미끄럼 스텝' },
    shortName: { zh: '后滑步', en: 'Back Slide', ko: '후진슬라이드' },
    hotkey: 'A',
  },
  'back-slide-2': {
    distanceDelta: -1.36,
    lateralDelta: 0,
    duration: 0.34,
    staminaCost: 11,
    flipsStance: false,
    hangul: '이단 후진 미끄럼',
    name: { zh: '2次连续后滑步', en: 'Double Back Slide', ko: '이단 후진 미끄럼' },
    shortName: { zh: '2×后滑', en: '2× Back Slide', ko: '2단후진' },
    hotkey: 'A+A',
  },
  'forward-step': {
    distanceDelta: 0.88,
    lateralDelta: 0.08,
    duration: 0.26,
    staminaCost: 7,
    flipsStance: true,
    hangul: '앞 나가기 스텝',
    name: { zh: '前上步 (换架推进)', en: 'Forward Step-Through', ko: '앞 나가기 스텝' },
    shortName: { zh: '前上步', en: 'Fwd Step', ko: '앞스텝' },
    hotkey: 'W',
  },
  'back-step': {
    distanceDelta: -0.84,
    lateralDelta: 0.08,
    duration: 0.26,
    staminaCost: 7,
    flipsStance: true,
    hangul: '뒤 물러나기 스텝',
    name: { zh: '后撤步 (换架脱身)', en: 'Back Retreat Step', ko: '뒤 물러나기 스텝' },
    shortName: { zh: '后撤步', en: 'Back Step', ko: '뒤스텝' },
    hotkey: 'S',
  },
  'switch-hop': {
    distanceDelta: 0.08,
    lateralDelta: 0,
    duration: 0.2,
    staminaCost: 5,
    flipsStance: true,
    hangul: '발바꾸기 스텝',
    name: { zh: '跳换步', en: 'Switch-Stance Hop', ko: '발바꾸기 스텝' },
    shortName: { zh: '跳换步', en: 'Switch Hop', ko: '발바꾸기' },
    hotkey: 'Space',
  },
  'diag-advance': {
    distanceDelta: 0.64,
    lateralDelta: 0.86,
    duration: 0.28,
    staminaCost: 9,
    flipsStance: false,
    hangul: '사선 전진 스텝',
    name: { zh: '斜上步 (侧翼切角)', en: 'Diagonal Step-In', ko: '사선 전진 스텝' },
    shortName: { zh: '斜上步', en: 'Diag In', ko: '사선전진' },
    hotkey: 'E',
  },
  'diag-retreat': {
    distanceDelta: -0.58,
    lateralDelta: 0.9,
    duration: 0.28,
    staminaCost: 9,
    flipsStance: false,
    hangul: '사선 후퇴 스텝',
    name: { zh: '斜撤步 (脱线拉角)', en: 'Diagonal Angle-Out', ko: '사선 후퇴 스텝' },
    shortName: { zh: '斜撤步', en: 'Diag Out', ko: '사선후퇴' },
    hotkey: 'Q',
  },
};

export const ORDERED_FOOTWORK_IDS: FootworkId[] = [
  'forward-slide-1',
  'forward-slide-2',
  'back-slide-1',
  'back-slide-2',
  'forward-step',
  'back-step',
  'switch-hop',
  'diag-advance',
  'diag-retreat',
];

/** 3 Feints physics & timing bonuses */
export const FEINT_PHYSICS: Record<
  FeintId,
  {
    duration: number;
    staminaCost: number;
    baitWindowSec: number;
    counterPowerBonus: number;
    hangul: string;
    name: LocalizedText;
    shortName: LocalizedText;
    hotkey: string;
  }
> = {
  'bounce-feint': {
    duration: 0.24,
    staminaCost: 5,
    baitWindowSec: 1.05,
    counterPowerBonus: 9,
    hangul: '스텝 바운싱',
    name: { zh: '步伐节奏晃动', en: 'Rhythm Bounce Feint', ko: '스텝 바운싱' },
    shortName: { zh: '步伐晃动', en: 'Bounce', ko: '바운싱' },
    hotkey: 'Z',
  },
  'knee-feint': {
    duration: 0.28,
    staminaCost: 7,
    baitWindowSec: 1.25,
    counterPowerBonus: 14,
    hangul: '무릎 페이크',
    name: { zh: '提膝假动作', en: 'Lead-Knee Check Feint', ko: '무릎 페이크' },
    shortName: { zh: '提膝假动作', en: 'Knee Feint', ko: '무릎페이크' },
    hotkey: 'X',
  },
  'shoulder-feint': {
    duration: 0.26,
    staminaCost: 7,
    baitWindowSec: 1.2,
    counterPowerBonus: 16,
    hangul: '상체 페이크',
    name: { zh: '晃肩转髋假动作', en: 'Shoulder/Hip Twist Feint', ko: '상체 페이크' },
    shortName: { zh: '晃肩假动作', en: 'Shoulder Feint', ko: '상체페이크' },
    hotkey: 'C',
  },
};

export const ORDERED_FEINT_IDS: FeintId[] = [
  'bounce-feint',
  'knee-feint',
  'shoulder-feint',
];

export const JUST_BLOCK_WINDOW_SEC = 0.24;

export function getMoveDisplayMeta(moveId: CombatMoveId): {
  name: LocalizedText;
  hangul: string;
  hotkey: string;
} {
  if (moveId in COMBAT_ATTACKS) {
    const a = COMBAT_ATTACKS[moveId as CombatAttackId];
    return { name: a.shortName, hangul: a.hangul, hotkey: a.hotkey };
  }
  if (moveId in FOOTWORK_PHYSICS) {
    const f = FOOTWORK_PHYSICS[moveId as FootworkId];
    return { name: f.shortName, hangul: f.hangul, hotkey: f.hotkey };
  }
  if (moveId in FEINT_PHYSICS) {
    const fe = FEINT_PHYSICS[moveId as FeintId];
    return { name: fe.shortName, hangul: fe.hangul, hotkey: fe.hotkey };
  }
  if (moveId === 'block-high') {
    return {
      name: { zh: '上格挡', en: 'High Block', ko: '얼굴막기' },
      hangul: '얼굴막기',
      hotkey: '1',
    };
  }
  if (moveId === 'block-mid') {
    return {
      name: { zh: '中格挡', en: 'Mid Block', ko: '몸통막기' },
      hangul: '몸통막기',
      hotkey: '2',
    };
  }
  return {
    name: { zh: '下格挡', en: 'Low Block', ko: '아래막기' },
    hangul: '아래막기',
    hotkey: '3',
  };
}

/**
 * Computes realistic PSS strike power (0..100) factoring distance sweet-spot,
 * momentum, timing counter / feint / Just-Block bonuses, stamina, and 3-Zone Active Blocking!
 */
export function computePssStrikePower(params: {
  spec: CombatAttackSpec;
  distance: number;
  closingSpeed: number;
  isCounter: boolean;
  fromFeintBait?: boolean;
  fromJustBlock?: boolean;
  comboIndex?: number;
  attackerStamina: number;
  defenderBlockZone: BlockZone | null;
  isJustBlockTiming?: boolean;
  deterministicJitter?: number;
}): {
  power: number;
  sweetSpotRatio: number;
  blocked: boolean;
  justBlocked: boolean;
  wrongZoneBlock: boolean;
} {
  const {
    spec,
    distance,
    closingSpeed,
    isCounter,
    fromFeintBait = false,
    fromJustBlock = false,
    comboIndex = 0,
    attackerStamina,
    defenderBlockZone,
    isJustBlockTiming = false,
    deterministicJitter = 0,
  } = params;

  let sweetSpotRatio = 1.0;
  if (distance < spec.minOptimalRange) {
    const jamRatio = Math.max(0.35, distance / spec.minOptimalRange);
    sweetSpotRatio = 0.52 + 0.48 * jamRatio;
  } else if (distance > spec.sweetSpotRange) {
    const over =
      (distance - spec.sweetSpotRange) /
      Math.max(0.18, spec.range - spec.sweetSpotRange);
    sweetSpotRatio = Math.max(0.58, 1.0 - over * 0.36);
  } else {
    sweetSpotRatio =
      0.94 +
      0.06 * (1 - Math.abs(distance - spec.sweetSpotRange) / spec.sweetSpotRange);
  }

  let power = spec.basePower * sweetSpotRatio;
  power += Math.max(-6, Math.min(15, closingSpeed * 4.2));

  if (isCounter) {
    power += spec.isTurning ? 16 : 13;
  }
  if (fromFeintBait) {
    power += 12;
  }
  if (fromJustBlock) {
    power += 18;
  }
  if (comboIndex >= 1) {
    power += Math.min(10, comboIndex * 4);
  }
  if (attackerStamina < 20) {
    power -= (20 - attackerStamina) * 0.45;
  }

  // 3-Zone Active Blocking evaluation:
  // Matching zone = solid deflection (-32) OR JUST BLOCK (0 score leakage!)
  // Wrong zone = leaves target exposed (no mitigation; logs wrongZoneBlock!)
  let blocked = false;
  let justBlocked = false;
  let wrongZoneBlock = false;

  if (defenderBlockZone !== null) {
    const matchesZone = defenderBlockZone === spec.blockZoneRequired;
    if (matchesZone) {
      blocked = true;
      if (isJustBlockTiming) {
        justBlocked = true;
        power = Math.min(16, power * 0.18);
      } else {
        power -= spec.isTurning ? 28 : 34;
      }
    } else {
      wrongZoneBlock = true;
      // Wrong guard leaves target wide open (+4 clean opening bonus)
      power += 4;
    }
  }

  power += deterministicJitter;

  return {
    power: Math.round(Math.max(8, Math.min(100, power))),
    sweetSpotRatio,
    blocked,
    justBlocked,
    wrongZoneBlock,
  };
}

export function classifyDistanceZone(distance: number): DistanceZone {
  if (distance < 0.72) return 'clinch';
  if (distance < 1.24) return 'close';
  if (distance < 1.72) return 'mid';
  if (distance < 2.45) return 'long';
  return 'out-of-range';
}

export const DISTANCE_ZONE_META: Record<
  DistanceZone,
  { label: LocalizedText; color: string; hint: LocalizedText }
> = {
  clinch: {
    label: { zh: '贴身缠斗区', en: 'CLINCH RANGE', ko: '근접 클린치' },
    color: '#F59E0B',
    hint: {
      zh: '距离过近：用直拳(J)、跳换步(F)或后滑步(A)拉出腿法空间',
      en: 'Too close for full kicks — Punch (J), Switch-Hop (F), or Back Slide (A)',
      ko: '너무 가깝습니다 — 지르기(J), 발바꾸기(F) 또는 후진 스텝(A)',
    },
  },
  close: {
    label: { zh: '近距拳/截踢区', en: 'CLOSE / PUNCH-CUT', ko: '근거리 타격권' },
    color: '#38BDF8',
    hint: {
      zh: '直拳(J)、前踢(H)、提膝假动作(T)衔接击头下劈(U)的黄金距离',
      en: 'Prime for Punch (J), Front Kick (H), or Knee Feint (T) → Head Kick (U)',
      ko: '지르기(J), 앞차기(H), 무릎 페이크(T)→얼굴차기(U) 최적 구간',
    },
  },
  mid: {
    label: { zh: '中距横踢黄金区', en: 'MID KICK SWEET SPOT', ko: '중거리 발차기 적정권' },
    color: '#10B981',
    hint: {
      zh: '横踢(L)、双飞踢(M)、后踢(I)、后旋踢(O)峰值电子护具触发区！',
      en: 'Peak PSS zone for Roundhouse (L), Double Kick (M), Back Kick (I) & Spin Hook (O)!',
      ko: '돌려차기(L), 이단차기(M), 뒤차기(I), 뒤후려차기(O) 최고 PSS 구간!',
    },
  },
  long: {
    label: { zh: '远距滑步突进区', en: 'LONG SLIDE RANGE', ko: '장거리 스텝권' },
    color: '#22D3EE',
    hint: {
      zh: '用前脚侧截踢(K)控距，或以1×/2×前滑步、斜上步(W)突入中距连招！',
      en: 'Check with Cut-Kick (K) or close rapidly via Forward Slide / Diagonal Step-In (W)!',
      ko: '앞발 옆차기(K)로 견제하거나 전진 슬라이드·사선 스텝(W)으로 파고드세요!',
    },
  },
  'out-of-range': {
    label: { zh: '安全游走区', en: 'OUT OF RANGE', ko: '안전 원거리' },
    color: '#94A3B8',
    hint: {
      zh: '使用2次前滑步(D·D)或步伐晃动(R)迫近并掌握先机',
      en: 'Close with Double Forward Slide (D·D) or Rhythm Bounce (R) to dictate tempo',
      ko: '2단 전진 스텝(D·D)이나 바운싱(R)으로 거리를 좁히세요',
    },
  },
};

import type { CombatTechniqueId, DistanceZone, TechniqueSpec } from './combatTypes';

/**
 * Authentic Kukkiwon / World Taekwondo (WT) Olympic Kyorugi Technique Arsenal.
 * Point values strictly match current WT Competition Rules:
 * - 1 pt: Valid punch to the trunk protector (Hogu)
 * - 2 pts: Valid kick to the trunk protector (Hogu)
 * - 3 pts: Valid kick to the head (Headgear)
 * - 4 pts: Valid turning/spinning kick to the trunk protector (2 + 2 bonus)
 * - 5 pts: Valid turning/spinning kick to the head (3 + 2 bonus)
 */
export const KYORUGI_TECHNIQUES: Record<CombatTechniqueId, TechniqueSpec> = {
  punch: {
    id: 'punch',
    hotkey: 'J',
    hangul: '몸통 지르기',
    romanization: 'Momtong Jireugi',
    english: 'Straight Body Punch',
    shortLabel: 'Body Punch',
    points: 1,
    target: 'body',
    isTurning: false,
    range: 1.08,
    minOptimalRange: 0.48,
    sweetSpotRange: 0.85,
    windup: 0.09,
    active: 0.11,
    recovery: 0.16,
    staminaCost: 9,
    basePower: 57,
    pushback: 0.4,
    lungeSpeed: 1.8,
    hitstun: 0.16,
    fallRisk: 0.0,
    accentColor: '#38BDF8',
    tacticalNote: 'Fastest startup in close range. Breaks clinch & scores 1pt on unguarded Hogu.',
  },
  'cut-kick': {
    id: 'cut-kick',
    hotkey: 'K',
    hangul: '앞발 옆차기',
    romanization: 'Yeop-chagi (Cut-Kick)',
    english: 'Lead Cut-Kick',
    shortLabel: 'Cut-Kick',
    points: 2,
    target: 'body',
    isTurning: false,
    range: 1.82,
    minOptimalRange: 0.92,
    sweetSpotRange: 1.5,
    windup: 0.13,
    active: 0.17,
    recovery: 0.23,
    staminaCost: 13,
    basePower: 68,
    pushback: 1.12,
    lungeSpeed: 1.25,
    hitstun: 0.22,
    fallRisk: 0.04,
    accentColor: '#22D3EE',
    tacticalNote: 'Long-range spacing piston with heavy pushback. Over-holding >3s risks Gam-jeom!',
  },
  'body-kick': {
    id: 'body-kick',
    hotkey: 'L',
    hangul: '돌려차기',
    romanization: 'Dollyeo-chagi',
    english: 'Roundhouse Kick',
    shortLabel: 'Roundhouse',
    points: 2,
    target: 'body',
    isTurning: false,
    range: 1.66,
    minOptimalRange: 0.78,
    sweetSpotRange: 1.32,
    windup: 0.12,
    active: 0.14,
    recovery: 0.21,
    staminaCost: 14,
    basePower: 74,
    pushback: 0.62,
    lungeSpeed: 2.1,
    hitstun: 0.21,
    fallRisk: 0.05,
    accentColor: '#3B82F6',
    tacticalNote: 'Signature whipping Hogu kick. Reliable PSS penetration and fast recovery.',
  },
  'head-kick': {
    id: 'head-kick',
    hotkey: 'U',
    hangul: '얼굴 돌려/내려차기',
    romanization: 'Naeryeo / High Kick',
    english: 'Olympic Head Kick',
    shortLabel: 'Head Kick',
    points: 3,
    target: 'head',
    isTurning: false,
    range: 1.58,
    minOptimalRange: 0.74,
    sweetSpotRange: 1.26,
    windup: 0.18,
    active: 0.15,
    recovery: 0.31,
    staminaCost: 21,
    basePower: 56,
    pushback: 0.5,
    lungeSpeed: 1.95,
    hitstun: 0.28,
    fallRisk: 0.16,
    accentColor: '#A855F7',
    tacticalNote: 'High arc targeting sensitive Headgear PSS (threshold 42). Risky whiff recovery.',
  },
  'turn-body-kick': {
    id: 'turn-body-kick',
    hotkey: 'I',
    hangul: '뒤차기',
    romanization: 'Dwit-chagi',
    english: 'Spinning Back Kick',
    shortLabel: 'Back Kick',
    points: 4,
    target: 'body',
    isTurning: true,
    range: 1.72,
    minOptimalRange: 0.72,
    sweetSpotRange: 1.36,
    windup: 0.21,
    active: 0.16,
    recovery: 0.32,
    staminaCost: 24,
    basePower: 88,
    pushback: 1.38,
    lungeSpeed: 1.5,
    hitstun: 0.34,
    fallRisk: 0.18,
    accentColor: '#F59E0B',
    tacticalNote: 'Devastating 180° counter-kick (2+2 turning bonus). Massive PSS impact & knockback!',
  },
  'turn-head-kick': {
    id: 'turn-head-kick',
    hotkey: 'O',
    hangul: '뒤후려차기',
    romanization: 'Dwi-huryeo-chagi',
    english: 'Spinning Hook Kick',
    shortLabel: 'Spin Hook',
    points: 5,
    target: 'head',
    isTurning: true,
    range: 1.62,
    minOptimalRange: 0.76,
    sweetSpotRange: 1.28,
    windup: 0.25,
    active: 0.15,
    recovery: 0.38,
    staminaCost: 29,
    basePower: 74,
    pushback: 0.78,
    lungeSpeed: 1.75,
    hitstun: 0.38,
    fallRisk: 0.28,
    accentColor: '#F43F5E',
    tacticalNote: 'Highlight-reel 5-point Olympic spinning head kick (3+2 bonus). High risk, huge reward!',
  },
};

export const ORDERED_TECHNIQUE_IDS: CombatTechniqueId[] = [
  'punch',
  'cut-kick',
  'body-kick',
  'head-kick',
  'turn-body-kick',
  'turn-head-kick',
];

export const HOTKEY_TO_TECHNIQUE: Record<string, CombatTechniqueId> = {
  j: 'punch',
  k: 'cut-kick',
  l: 'body-kick',
  u: 'head-kick',
  i: 'turn-body-kick',
  o: 'turn-head-kick',
};

/**
 * Calibrated Olympic PSS (Protector & Scoring System) thresholds by weight class.
 * Heavier Olympic divisions require slightly higher Hogu impact force; Headgear PSS
 * remains sensitive (light clean foot-sock contact triggers scoring).
 */
export function getPssThresholds(weightClassId?: string): { body: number; head: number } {
  const id = (weightClassId ?? '').toLowerCase();
  if (id.includes('80') || id.includes('+67') || id.includes('heavy')) {
    return { body: 62, head: 43 };
  }
  if (id.includes('68') || id.includes('67') || id.includes('welter') || id.includes('feather')) {
    return { body: 58, head: 42 };
  }
  if (id.includes('58') || id.includes('57') || id.includes('49') || id.includes('fly')) {
    return { body: 54, head: 40 };
  }
  return { body: 58, head: 42 };
}

/**
 * Computes realistic PSS strike power (0..100) factoring distance sweet-spot,
 * forward momentum, counter-hit timing, stamina fatigue, and defender's guard.
 */
export function computePssStrikePower(params: {
  spec: TechniqueSpec;
  distance: number;
  closingSpeed: number;
  isCounter: boolean;
  attackerStamina: number;
  defenderGuard: 'none' | 'body' | 'high';
  deterministicJitter?: number;
}): { power: number; sweetSpotRatio: number; blocked: boolean } {
  const {
    spec,
    distance,
    closingSpeed,
    isCounter,
    attackerStamina,
    defenderGuard,
    deterministicJitter = 0,
  } = params;

  // Sweet spot bell curve: peak at spec.sweetSpotRange, penalized when jammed too close or barely grazing
  let sweetSpotRatio = 1.0;
  if (distance < spec.minOptimalRange) {
    const jamRatio = Math.max(0.35, distance / spec.minOptimalRange);
    sweetSpotRatio = 0.52 + 0.48 * jamRatio;
  } else if (distance > spec.sweetSpotRange) {
    const over = (distance - spec.sweetSpotRange) / Math.max(0.18, spec.range - spec.sweetSpotRange);
    sweetSpotRatio = Math.max(0.58, 1.0 - over * 0.36);
  } else {
    sweetSpotRatio = 0.94 + 0.06 * (1 - Math.abs(distance - spec.sweetSpotRange) / spec.sweetSpotRange);
  }

  let power = spec.basePower * sweetSpotRatio;

  // Attacker forward momentum (or opponent walking into kick) adds crisp kinetic energy
  const momentumBonus = Math.max(-6, Math.min(15, closingSpeed * 4.5));
  power += momentumBonus;

  // Counter-hit bonus (striking opponent during windup or whiff recovery)
  if (isCounter) {
    power += spec.isTurning ? 16 : 13;
  }

  // Fatigue slight penalty below 22 stamina
  if (attackerStamina < 22) {
    power -= (22 - attackerStamina) * 0.45;
  }

  // Guard mitigation: matching zone blocks significantly; wrong zone partially mitigates
  let blocked = false;
  if (defenderGuard !== 'none') {
    if (
      (defenderGuard === 'high' && spec.target === 'head') ||
      (defenderGuard === 'body' && spec.target === 'body')
    ) {
      blocked = true;
      power -= spec.isTurning ? 22 : 28;
    } else {
      power -= 9;
    }
  }

  power += deterministicJitter;

  return {
    power: Math.round(Math.max(8, Math.min(100, power))),
    sweetSpotRatio,
    blocked,
  };
}

export function classifyDistanceZone(distance: number): DistanceZone {
  if (distance < 0.62) return 'clinch';
  if (distance < 1.08) return 'punch';
  if (distance < 1.56) return 'sweet-spot';
  if (distance < 1.88) return 'cut-kick';
  return 'out-of-range';
}

export const DISTANCE_ZONE_META: Record<
  DistanceZone,
  { label: string; korean: string; color: string; hint: string }
> = {
  clinch: {
    label: 'CLINCH',
    korean: '근접',
    color: '#F59E0B',
    hint: 'Too close for kicks — Punch (J) or Dash-Break (Space)',
  },
  punch: {
    label: 'PUNCH / CLOSE',
    korean: '지르기 거리',
    color: '#38BDF8',
    hint: 'Prime Momtong Jireugi (J) or explosive short Dollyeo-chagi',
  },
  'sweet-spot': {
    label: 'KICK SWEET SPOT',
    korean: '발차기 적정거리',
    color: '#10B981',
    hint: 'Peak PSS power for Roundhouse (L), Head (U), Dwit-chagi (I), Spin Hook (O)',
  },
  'cut-kick': {
    label: 'CUT-KICK RANGE',
    korean: '견제 거리',
    color: '#22D3EE',
    hint: 'Lead Yeop-chagi / Cut-Kick (K) checks advance & pushes to boundary',
  },
  'out-of-range': {
    label: 'OUT OF RANGE',
    korean: '원거리',
    color: '#94A3B8',
    hint: 'Step in (D / →) or dash-enter (Space) to engage',
  },
};

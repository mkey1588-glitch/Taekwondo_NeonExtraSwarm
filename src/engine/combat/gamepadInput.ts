import type {
  BlockZone,
  CombatAttackId,
  FeintId,
  FootworkId,
  PlayerInputState,
} from './combatTypes';

/**
 * Pure, DOM-independent snapshot of a standard W3C Gamepad controller
 * (Xbox, PlayStation DualSense/DualShock, Nintendo Switch Pro).
 */
export interface GamepadButtonState {
  pressed: boolean;
  value: number;
}

export interface GamepadSnapshot {
  id: string;
  index: number;
  connected: boolean;
  axes: readonly number[];
  buttons: readonly GamepadButtonState[];
}

export interface GamepadPollMemory {
  prevButtons: boolean[];
  prevRightStickDir: 'none' | 'left' | 'right' | 'up' | 'down';
}

export interface GamepadPollResult {
  p1: PlayerInputState | null;
  p2: PlayerInputState | null;
  connectedCount: number;
  connectedIds: string[];
  nextMemory: Record<number, GamepadPollMemory>;
}

const LEFT_STICK_DEADZONE = 0.28;
const RIGHT_STICK_FLICK_THRESHOLD = 0.62;
const TRIGGER_THRESHOLD = 0.45;

function isBtnPressed(
  buttons: readonly GamepadButtonState[],
  index: number
): boolean {
  const b = buttons[index];
  if (!b) return false;
  return b.pressed || b.value >= TRIGGER_THRESHOLD;
}

function createEmptyMemory(): GamepadPollMemory {
  return {
    prevButtons: new Array<boolean>(18).fill(false),
    prevRightStickDir: 'none',
  };
}

/**
 * Pure W3C standard Gamepad -> Taekwondo Kyorugi combat input mapper.
 *
 * Mapping (Standard Controller):
 * - Left Stick / D-Pad (12..15): Tactical movement (Advance / Retreat / Lateral)
 * - Right Stick flick: Quick footwork impulses (Slide 1× / 2× with RT, Diagonal Angle-In/Out)
 * - LB (4) / LT (6) / RB (5): High / Mid / Low 3-Zone Active Blocks
 * - Face Buttons (Edge-triggered):
 *     A (0) -> Dollyeo-chagi (2pt)        | RT + A -> Double Roundhouse (4pt)
 *     B (1) -> Cut-Kick / Yeop-chagi (2pt)| RT + B -> Dwit-chagi Back Kick (4pt)
 *     X (2) -> Momtong Punch (1pt)        | RT + X -> Tornado Kick (4pt)
 *     Y (3) -> Naeryeo-chagi Head (3pt)   | RT + Y -> Dwi-huryeo-chagi Spin Hook (5pt)
 * - L3 (10) -> Knee Feint | R3 (11) -> Shoulder Feint | Select/Back (8) -> Switch-Hop
 */
export function mapGamepadSnapshotToInput(
  snapshot: GamepadSnapshot,
  prevMemory: GamepadPollMemory | undefined,
  facing: 1 | -1 = 1
): { input: PlayerInputState; nextMemory: GamepadPollMemory } {
  const mem = prevMemory ?? createEmptyMemory();
  const btns = snapshot.buttons;
  const axes = snapshot.axes;

  const currPressed: boolean[] = [];
  for (let i = 0; i < Math.max(18, btns.length); i++) {
    currPressed[i] = isBtnPressed(btns, i);
  }
  const justPressed = (idx: number): boolean =>
    Boolean(currPressed[idx] && !mem.prevButtons[idx]);

  // 1. Footwork directional movement (Left Stick + D-Pad)
  const lx = axes[0] ?? 0;
  const ly = axes[1] ?? 0;
  const dpadUp = currPressed[12];
  const dpadDown = currPressed[13];
  const dpadLeft = currPressed[14];
  const dpadRight = currPressed[15];

  const moveLeft = dpadLeft || lx < -LEFT_STICK_DEADZONE;
  const moveRight = dpadRight || lx > LEFT_STICK_DEADZONE;
  const moveUp = dpadUp || ly < -LEFT_STICK_DEADZONE;
  const moveDown = dpadDown || ly > LEFT_STICK_DEADZONE;

  // 2. 3-Zone Active Blocks (LB = High, LT = Mid, RB = Low)
  let blockZone: BlockZone | null = null;
  if (currPressed[4]) {
    blockZone = 'high';
  } else if (currPressed[6]) {
    blockZone = 'mid';
  } else if (currPressed[5]) {
    blockZone = 'low';
  }

  // 3. RT Modifier for Turning / Heavy Kicks
  const rtHeld = currPressed[7];

  // 4. Edge-triggered Strikes (A / B / X / Y)
  let queuedAttack: CombatAttackId | null = null;
  if (justPressed(0)) {
    queuedAttack = rtHeld ? 'double-roundhouse' : 'dollyeo-chagi';
  } else if (justPressed(1)) {
    queuedAttack = rtHeld ? 'dwit-chagi' : 'cut-kick';
  } else if (justPressed(2)) {
    queuedAttack = rtHeld ? 'tornado-kick' : 'punch';
  } else if (justPressed(3)) {
    queuedAttack = rtHeld ? 'dwi-huryeo-chagi' : 'naeryeo-chagi';
  }

  // 5. Edge-triggered Feints (L3 / R3)
  let queuedFeint: FeintId | null = null;
  if (justPressed(10)) {
    queuedFeint = 'knee-feint';
  } else if (justPressed(11)) {
    queuedFeint = 'shoulder-feint';
  }

  // 6. Edge-triggered Tactical Footwork (Right Stick flick + Select/Back Switch-Hop)
  const rx = axes[2] ?? 0;
  const ry = axes[3] ?? 0;
  let rightStickDir: GamepadPollMemory['prevRightStickDir'] = 'none';
  if (Math.abs(rx) >= Math.abs(ry) && Math.abs(rx) >= RIGHT_STICK_FLICK_THRESHOLD) {
    rightStickDir = rx > 0 ? 'right' : 'left';
  } else if (Math.abs(ry) >= RIGHT_STICK_FLICK_THRESHOLD) {
    rightStickDir = ry < 0 ? 'up' : 'down';
  }

  let queuedFootwork: FootworkId | null = null;
  if (justPressed(8)) {
    queuedFootwork = 'switch-hop';
  } else if (rightStickDir !== 'none' && rightStickDir !== mem.prevRightStickDir) {
    if (rightStickDir === 'up') {
      queuedFootwork = 'diag-advance';
    } else if (rightStickDir === 'down') {
      queuedFootwork = 'diag-retreat';
    } else {
      const movingForward =
        (rightStickDir === 'right' && facing === 1) ||
        (rightStickDir === 'left' && facing === -1);
      if (movingForward) {
        queuedFootwork = rtHeld ? 'forward-slide-2' : 'forward-slide-1';
      } else {
        queuedFootwork = rtHeld ? 'back-slide-2' : 'back-slide-1';
      }
    }
  }

  return {
    input: {
      moveLeft,
      moveRight,
      moveUp,
      moveDown,
      blockZone,
      dash: false,
      queuedAttack,
      queuedFootwork,
      queuedFeint,
    },
    nextMemory: {
      prevButtons: currPressed,
      prevRightStickDir: rightStickDir,
    },
  };
}

/**
 * Merges a gamepad input overlay cleanly onto a keyboard PlayerInputState
 * without discarding keyboard edges or directional holds.
 */
export function mergePlayerInputs(
  keyboard: PlayerInputState,
  gamepad: PlayerInputState | null
): PlayerInputState {
  if (!gamepad) return keyboard;
  return {
    moveLeft: keyboard.moveLeft || gamepad.moveLeft,
    moveRight: keyboard.moveRight || gamepad.moveRight,
    moveUp: keyboard.moveUp || gamepad.moveUp,
    moveDown: keyboard.moveDown || gamepad.moveDown,
    blockZone: keyboard.blockZone ?? gamepad.blockZone,
    dash: keyboard.dash || gamepad.dash,
    queuedAttack: keyboard.queuedAttack ?? gamepad.queuedAttack,
    queuedFootwork: keyboard.queuedFootwork ?? gamepad.queuedFootwork,
    queuedFeint: keyboard.queuedFeint ?? gamepad.queuedFeint,
  };
}

/**
 * Polls browser W3C Gamepad API safely (zero-throw in SSR / Node / headless environments).
 * Assigns first connected pad to Chung (P1) and second connected pad to Hong (P2 in local-2p).
 */
export function pollGamepadInputs(
  prevMemory: Record<number, GamepadPollMemory>,
  facings: { chung: 1 | -1; hong: 1 | -1 } = { chung: 1, hong: -1 }
): GamepadPollResult {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.getGamepads !== 'function'
  ) {
    return {
      p1: null,
      p2: null,
      connectedCount: 0,
      connectedIds: [],
      nextMemory: {},
    };
  }

  let rawPads: (Gamepad | null)[] = [];
  try {
    rawPads = Array.from(navigator.getGamepads() ?? []);
  } catch {
    return {
      p1: null,
      p2: null,
      connectedCount: 0,
      connectedIds: [],
      nextMemory: {},
    };
  }

  const connected = rawPads.filter(
    (pad): pad is Gamepad => pad !== null && pad.connected
  );

  if (connected.length === 0) {
    return {
      p1: null,
      p2: null,
      connectedCount: 0,
      connectedIds: [],
      nextMemory: {},
    };
  }

  const nextMemory: Record<number, GamepadPollMemory> = {};
  let p1: PlayerInputState | null = null;
  let p2: PlayerInputState | null = null;

  const toSnapshot = (pad: Gamepad): GamepadSnapshot => ({
    id: pad.id,
    index: pad.index,
    connected: pad.connected,
    axes: pad.axes,
    buttons: pad.buttons.map((b) => ({ pressed: b.pressed, value: b.value })),
  });

  if (connected[0]) {
    const pad0 = connected[0];
    const mapped = mapGamepadSnapshotToInput(
      toSnapshot(pad0),
      prevMemory[pad0.index],
      facings.chung
    );
    p1 = mapped.input;
    nextMemory[pad0.index] = mapped.nextMemory;
  }

  if (connected[1]) {
    const pad1 = connected[1];
    const mapped = mapGamepadSnapshotToInput(
      toSnapshot(pad1),
      prevMemory[pad1.index],
      facings.hong
    );
    p2 = mapped.input;
    nextMemory[pad1.index] = mapped.nextMemory;
  }

  return {
    p1,
    p2,
    connectedCount: connected.length,
    connectedIds: connected.map((p) => p.id),
    nextMemory,
  };
}

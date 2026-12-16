import type { BlockZone } from '../../types/taekwondo';
import {
  addPoseOffset,
  blendPoses,
  clamp,
  clonePose,
  createNeutralPose,
  easeInOutCubic,
  easeOutExpo,
  easeOutQuart,
  evaluateKeyframes,
  groundPoseToFloor,
  mergePose,
  mirrorPose,
} from './poseMath';
import type { HumanoidPose3D, KyorugiPoseParams, PartialHumanoidPose3D } from './types';

/* -------------------------------------------------------------------------- */
/*  Canonical Olympic Kyorugi Bladed Fighting Guard (Orthodox Left Lead)      */
/* -------------------------------------------------------------------------- */

export const KYORUGI_IDLE_GUARD_POSE: HumanoidPose3D = groundPoseToFloor(
  mergePose(createNeutralPose(), {
    // Classic side-on bladed Olympic stance (~45° hip turn minimizes Hogu target area!)
    pelvisRot: [0.06, -0.78, 0.0],
    spineLower: [0.02, 0.14, 0.0],
    spineUpper: [0.04, 0.20, 0.0],
    chest: [0.02, 0.12, 0.0],
    neck: [-0.04, 0.18, 0.0],
    head: [-0.04, 0.18, 0.0],

    // Front left arm protects lower/mid Hogu flank; rear right fist guards upper Hogu & chin!
    clavicleL: [0, 0.04, -0.02],
    shoulderL: [-0.52, -0.22, 0.18],
    elbowL: [-1.42, 0.72, 0],
    wristL: [0.04, 0, 0],
    handPoseL: 'fist',

    clavicleR: [0, -0.06, 0.02],
    shoulderR: [-0.74, 0.36, -0.14],
    elbowR: [-1.78, -0.82, 0],
    wristR: [0.04, 0, 0],
    handPoseR: 'fist',

    // Springy athletic knees evenly planted on balls of feet (both feet flush on mat!)
    hipL: [-0.46, 0.64, 0.22],
    kneeL: [0.54, 0, 0],
    ankleL: [-0.08, 0, -0.16],

    hipR: [0.24, -0.36, -0.24],
    kneeR: [0.22, 0, 0],
    ankleR: [-0.44, 0, 0.20],

    groundMode: 'both',
    activeLimb: 'none',
  })
);

function buildRhythmicIdlePose(
  timeSec: number,
  moveSpeed: number,
  lateralSpeed: number,
  staminaRatio: number,
  gaitPhase?: number,
  moveDir?: number
): HumanoidPose3D {
  const fatigue = 1 - clamp(staminaRatio, 0, 1);
  const absMove = Math.abs(moveSpeed);
  const effectiveDir =
    moveDir !== undefined && moveDir !== 0
      ? Math.sign(moveDir)
      : absMove > 0.05
        ? Math.sign(moveSpeed)
        : 0;

  // Crisp ~2.75Hz Olympic Taekwondo ball-of-foot bounce cadence
  const w = timeSec * 2.75 * Math.PI * 2;
  const bounce = Math.sin(w);
  const halfBounce = Math.sin(w * 0.5);
  const absLift = Math.max(0, bounce);

  const kneeFlex = 0.10 * (1 - absLift) + fatigue * 0.04;
  const leanForward = clamp(moveSpeed, -1, 1) * 0.09;
  const leanSide = clamp(lateralSpeed, -1, 1) * 0.12;

  // Authentic step-and-gather Taekwondo walking stride when advancing/retreating (eliminates ice-skating glide!)
  const walkBlend = clamp(absMove > 0.05 ? absMove : effectiveDir !== 0 ? 0.75 : 0, 0, 1);
  const gPhase =
    gaitPhase !== undefined && Number.isFinite(gaitPhase)
      ? gaitPhase
      : timeSec * 3.6 * Math.PI * 2;
  const strideSin = Math.sin(gPhase);
  const leadSwing = Math.max(0, strideSin) * walkBlend; // Lead leg lifts & steps out
  const rearGather = Math.max(0, -strideSin) * walkBlend; // Rear leg pushes & gathers in

  // When retreating, rear leg steps first and lead leg gathers second
  const leftLift = effectiveDir >= 0 ? leadSwing : rearGather;
  const rightLift = effectiveDir >= 0 ? rearGather : leadSwing;
  const stepReach = effectiveDir >= 0 ? 1 : -1;

  const posed = addPoseOffset(KYORUGI_IDLE_GUARD_POSE, {
    pelvisRot: [
      leanForward * 0.45 + 0.03 * walkBlend,
      halfBounce * 0.055 + strideSin * 0.08 * walkBlend,
      leanSide - strideSin * 0.03 * walkBlend,
    ],
    spineUpper: [
      0.03 * fatigue + leanForward * 0.35,
      halfBounce * 0.04 - strideSin * 0.06 * walkBlend,
      -leanSide * 0.45,
    ],
    shoulderL: [-0.07 * bounce - strideSin * 0.08 * walkBlend, 0, 0.035 * bounce],
    shoulderR: [0.07 * bounce + strideSin * 0.08 * walkBlend, 0, -0.035 * bounce],

    // Lead leg (L): lifts cleanly 8-10cm during step-out phase, plants firmly during gather phase
    hipL: [-kneeFlex * 0.65 - leftLift * (0.44 + 0.10 * stepReach), 0, leftLift * 0.05],
    kneeL: [kneeFlex * 1.15 + leftLift * 0.84, 0, 0],
    ankleL: [absLift * 0.22 - kneeFlex * 0.40 + leftLift * 0.26, 0, 0],

    // Rear leg (R): pushes off firmly then lifts & gathers cleanly 8-10cm off mat!
    hipR: [-kneeFlex * 0.55 - rightLift * (0.42 - 0.08 * stepReach), 0, -rightLift * 0.05],
    kneeR: [kneeFlex * 1.10 + rightLift * 0.88, 0, 0],
    ankleR: [absLift * 0.26 - kneeFlex * 0.40 + rightLift * 0.30, 0, 0],
  });

  // Ground to whichever foot is currently the planted stance foot during walking gait!
  if (walkBlend > 0.15) {
    posed.groundMode = leftLift > rightLift + 0.05 ? 'right' : rightLift > leftLift + 0.05 ? 'left' : 'both';
  }

  const grounded = groundPoseToFloor(posed);
  // Crisp spring lift on balls of feet during stationary Olympic bounce (~2.8cm)
  const bounceLift = absLift * 0.028 * (1 - walkBlend * 0.45) + Math.abs(strideSin) * 0.022 * walkBlend;
  grounded.pelvisPos[1] += bounceLift;
  return grounded;
}

/* -------------------------------------------------------------------------- */
/*  3-Zone Active Blocking Poses (High Olgul / Mid Momtong / Low Arae)        */
/* -------------------------------------------------------------------------- */

function getBlockOverlay(zone: BlockZone, justBlock: boolean): PartialHumanoidPose3D {
  const brace = justBlock ? 1.18 : 1.0;

  if (zone === 'high') {
    // Olgul-makgi: High rising diagonal forearm shield protecting headgear & temple!
    return {
      pelvisRot: [0.06, -0.64, -0.04],
      spineUpper: [0.06, 0.16, -0.04],
      clavicleL: [0, -0.04, 0.14 * brace],
      shoulderL: [-2.24, -0.28, -0.14],
      elbowL: [-1.42, 1.32, 0],
      handPoseL: 'fist',
      clavicleR: [0, 0.06, 0.08],
      shoulderR: [-1.52, 0.36, 0.12],
      elbowR: [-1.72, -1.12, 0],
      handPoseR: 'fist',
      activeLimb: 'left-arm',
    };
  }

  if (zone === 'low') {
    // Arae-makgi: Low sweeping forearm deflection checking low cut-kicks & front thrusts!
    return {
      pelvisRot: [0.10, -0.82, 0.04],
      spineUpper: [0.08, 0.18, 0],
      clavicleL: [0, 0.08, -0.06],
      shoulderL: [-0.56, -0.22, -0.16],
      elbowL: [-0.34, 1.38 * brace, 0],
      handPoseL: 'fist',
      shoulderR: [-0.88, 0.36, -0.12],
      elbowR: [-1.78, -0.92, 0],
      handPoseR: 'fist',
      activeLimb: 'left-arm',
    };
  }

  // Default 'mid': Momtong-makgi tight trunk fortress shielding Hogu ribs & chest!
  return {
    pelvisRot: [0.08, -0.70, 0],
    spineUpper: [0.08, 0.14, 0],
    clavicleL: [0, -0.06, 0.04],
    shoulderL: [-1.02, -0.44, -0.10],
    elbowL: [-1.68, 0.96, 0],
    handPoseL: 'fist',
    clavicleR: [0, 0.06, 0.04],
    shoulderR: [-0.94, 0.44, 0.10],
    elbowR: [-1.74, -0.96, 0],
    handPoseR: 'fist',
    activeLimb: 'both-arms',
  };
}

function buildBlockPose(
  baseIdle: HumanoidPose3D,
  zone: BlockZone,
  phase: number,
  justBlock: boolean
): HumanoidPose3D {
  const overlay = getBlockOverlay(zone, justBlock);
  const blockPose = groundPoseToFloor(mergePose(baseIdle, overlay));
  if (justBlock) {
    // Crisp fortified squat + micro-parry snap on Just-Block!
    blockPose.kneeL[0] += 0.14;
    blockPose.kneeR[0] += 0.14;
    blockPose.pelvisPos[1] -= 0.03;
  }
  const snapWeight = phase < 0.22 ? easeOutExpo(phase / 0.22) : phase > 0.85 ? 1 - (phase - 0.85) / 0.15 : 1;
  return groundPoseToFloor(blendPoses(baseIdle, blockPose, snapWeight));
}

/* -------------------------------------------------------------------------- */
/*  All 9 Footwork Animations (Genuine Push-Off, Glide Lift & Hip Shift!)     */
/* -------------------------------------------------------------------------- */

function buildSingleSlidePose(
  idle: HumanoidPose3D,
  direction: 'forward' | 'back',
  localPhase: number,
  surgeScale = 1.0
): HumanoidPose3D {
  const dir = direction === 'forward' ? 1 : -1;

  // Stage 1 (0.00–0.18): Anticipation elastic knee load — feet anchored, storing spring energy!
  const anticipationLoad = groundPoseToFloor(
    addPoseOffset(idle, {
      pelvisRot: [0.11 * dir, -0.08 * dir, 0],
      spineUpper: [0.05 * dir, 0.06 * dir, 0],
      hipL: [-0.20, 0, 0],
      kneeL: [0.34, 0, 0],
      ankleL: [-0.14, 0, 0],
      hipR: [-0.18, 0, 0],
      kneeR: [0.36, 0, 0],
      ankleR: [-0.16, 0, 0],
    })
  );

  // Stage 2 (0.18–0.44): Explosive ankle push-off & airborne glide launch!
  const pushLaunch = mergePose(idle, {
    pelvisPos: [0, idle.pelvisPos[1] + 0.095 * surgeScale, 0.06 * dir],
    pelvisRot: [0.13 * dir, -0.74, -0.05 * dir],
    spineUpper: [0.05 * dir, 0.18, 0.03 * dir],
    shoulderL: [-0.66, -0.24, 0.24],
    elbowL: [-1.52, 0.72, 0],
    shoulderR: [-0.78, 0.34, -0.18],
    elbowR: [-1.74, -0.82, 0],
    // Both feet visibly lift cleanly off the mat; lead knee tucks slightly!
    hipL: [-0.68 - 0.14 * dir, 0.64, 0.28],
    kneeL: [0.92, 0, 0],
    ankleL: [0.46, 0, -0.14],
    hipR: [0.28 - 0.14 * dir, -0.42, -0.38],
    kneeR: [0.84, 0, 0],
    ankleR: [0.54, 0, 0.22],
    groundMode: 'none',
    activeLimb: 'none',
  });

  // Stage 3 (0.44–0.70): Peak glide reach extending feet downward to catch the mat!
  const glideCatch = mergePose(idle, {
    pelvisPos: [0, idle.pelvisPos[1] + 0.11 * surgeScale, 0.08 * dir],
    pelvisRot: [0.09 * dir, -0.78, -0.03 * dir],
    hipL: [-0.60 - 0.10 * dir, 0.68, 0.26],
    kneeL: [0.76, 0, 0],
    ankleL: [0.32, 0, -0.16],
    hipR: [0.18 - 0.10 * dir, -0.46, -0.36],
    kneeR: [0.74, 0, 0],
    ankleR: [0.36, 0, 0.24],
    groundMode: 'none',
    activeLimb: 'none',
  });

  // Stage 4 (0.70–0.88): Cushioned split-step two-foot landing absorption (zero sliding!)
  const splitLand = groundPoseToFloor(
    addPoseOffset(idle, {
      pelvisRot: [0.07 * dir, 0, 0],
      hipL: [-0.14, 0, 0],
      kneeL: [0.28, 0, 0],
      ankleL: [-0.12, 0, 0],
      hipR: [-0.12, 0, 0],
      kneeR: [0.26, 0, 0],
      ankleR: [-0.10, 0, 0],
    })
  );

  return evaluateKeyframes(
    [
      { t: 0.0, pose: idle },
      { t: 0.18, pose: anticipationLoad, ease: easeInOutCubic },
      { t: 0.42, pose: pushLaunch, ease: easeOutQuart },
      { t: 0.64, pose: glideCatch, ease: easeInOutCubic },
      { t: 0.80, pose: splitLand, ease: easeOutExpo },
      { t: 1.0, pose: idle, ease: easeInOutCubic },
    ],
    localPhase
  );
}

function buildFootworkPose(
  idle: HumanoidPose3D,
  action: string,
  phase: number
): HumanoidPose3D {
  switch (action) {
    case 'forward-slide-1':
      return buildSingleSlidePose(idle, 'forward', phase, 1.0);

    case 'forward-slide-2': {
      // TWO unmistakable rhythmic push-off -> airborne -> plant -> push-off -> airborne -> land cycles!
      if (phase < 0.48) {
        return buildSingleSlidePose(idle, 'forward', phase / 0.48, 0.92);
      }
      if (phase < 0.52) {
        // Crisp mid-beat ball-of-foot rebound touch!
        return groundPoseToFloor(
          addPoseOffset(idle, {
            pelvisRot: [0.10, -0.06, 0],
            kneeL: [0.32, 0, 0],
            kneeR: [0.34, 0, 0],
          })
        );
      }
      return buildSingleSlidePose(idle, 'forward', (phase - 0.52) / 0.48, 1.15);
    }

    case 'back-slide-1':
      return buildSingleSlidePose(idle, 'back', phase, 1.0);

    case 'back-slide-2': {
      if (phase < 0.48) {
        return buildSingleSlidePose(idle, 'back', phase / 0.48, 0.92);
      }
      if (phase < 0.52) {
        return groundPoseToFloor(
          addPoseOffset(idle, {
            pelvisRot: [-0.08, 0.06, 0],
            kneeL: [0.32, 0, 0],
            kneeR: [0.34, 0, 0],
          })
        );
      }
      return buildSingleSlidePose(idle, 'back', (phase - 0.52) / 0.48, 1.15);
    }

    case 'forward-step': {
      // Rear right leg swings cleanly THROUGH past grounded left pivot leg into swapped southpaw stance!
      const weightLoad = groundPoseToFloor(
        addPoseOffset(idle, {
          pelvisRot: [0.08, 0.16, 0],
          kneeL: [0.20, 0, 0],
          ankleR: [0.32, 0, 0], // Rear heel lifts to push forward
        })
      );
      const passThrough = groundPoseToFloor(
        mergePose(idle, {
          pelvisRot: [0.10, -0.04, -0.04],
          spineLower: [0.03, 0.08, 0],
          spineUpper: [0.04, 0.14, 0.04],
          shoulderL: [-0.42, -0.18, 0.24],
          shoulderR: [-0.88, 0.28, -0.14],
          // Left pivot foot stays anchored on floor
          hipL: [0.24, 0.22, 0.08],
          kneeL: [0.30, 0, 0],
          ankleL: [-0.36, 0, 0],
          // Right leg lifts knee & steps cleanly past left leg!
          hipR: [-1.02, -0.16, -0.08],
          kneeR: [1.38, 0, 0],
          ankleR: [0.34, 0, 0],
          groundMode: 'left',
          activeLimb: 'right-leg',
        })
      );
      const swappedStance = groundPoseToFloor(
        addPoseOffset(mirrorPose(idle), {
          pelvisRot: [0.05, 0, 0],
          kneeL: [0.16, 0, 0],
          kneeR: [0.18, 0, 0],
        })
      );
      const cleanSwapped = groundPoseToFloor(mirrorPose(idle));
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.20, pose: weightLoad, ease: easeInOutCubic },
          { t: 0.50, pose: passThrough, ease: easeOutQuart },
          { t: 0.80, pose: swappedStance, ease: easeOutExpo },
          { t: 1.0, pose: cleanSwapped, ease: easeInOutCubic },
        ],
        phase
      );
    }

    case 'back-step': {
      // Lead left leg withdraws cleanly back past grounded rear right pivot leg into swapped stance!
      const withdraw = groundPoseToFloor(
        mergePose(idle, {
          pelvisRot: [-0.06, -0.06, 0.04],
          spineUpper: [0.04, -0.12, -0.04],
          // Left leg sweeps backward past right leg
          hipL: [0.46, 0.14, 0.12],
          kneeL: [1.24, 0, 0],
          ankleL: [0.36, 0, 0],
          // Right foot stays firmly planted as pivot
          hipR: [-0.38, -0.22, -0.08],
          kneeR: [0.58, 0, 0],
          ankleR: [-0.22, 0, 0],
          groundMode: 'right',
          activeLimb: 'left-leg',
        })
      );
      const swappedBack = groundPoseToFloor(mirrorPose(idle));
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.48, pose: withdraw, ease: easeOutQuart },
          { t: 0.82, pose: swappedBack, ease: easeOutExpo },
          { t: 1.0, pose: swappedBack, ease: easeInOutCubic },
        ],
        phase
      );
    }

    case 'switch-hop': {
      // Crisp vertical airborne Olympic scissor-hop swapping lead legs cleanly mid-air!
      const crouch = groundPoseToFloor(
        addPoseOffset(idle, {
          kneeL: [0.36, 0, 0],
          kneeR: [0.36, 0, 0],
          ankleL: [-0.14, 0, 0],
          ankleR: [-0.14, 0, 0],
          pelvisRot: [0.09, 0, 0],
        })
      );
      const midAirScissor = mergePose(createNeutralPose(), {
        pelvisPos: [0, idle.pelvisPos[1] + 0.18, 0],
        pelvisRot: [0.04, 0.0, 0],
        shoulderL: [-0.68, -0.26, 0.24],
        elbowL: [-1.58, 0.72, 0],
        shoulderR: [-0.68, 0.26, -0.24],
        elbowR: [-1.58, -0.72, 0],
        // Scissor cross mid-air: left leg sweeps back while right knee rises forward!
        hipL: [0.28, 0.12, 0.14],
        kneeL: [0.96, 0, 0],
        ankleL: [0.52, 0, 0],
        hipR: [-0.52, -0.12, -0.14],
        kneeR: [1.06, 0, 0],
        ankleR: [0.52, 0, 0],
        groundMode: 'none',
        activeLimb: 'none',
      });
      const absorbLand = groundPoseToFloor(
        addPoseOffset(mirrorPose(idle), {
          kneeL: [0.24, 0, 0],
          kneeR: [0.24, 0, 0],
        })
      );
      const switchedLand = groundPoseToFloor(mirrorPose(idle));
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.18, pose: crouch, ease: easeInOutCubic },
          { t: 0.50, pose: midAirScissor, ease: easeOutQuart },
          { t: 0.80, pose: absorbLand, ease: easeOutExpo },
          { t: 1.0, pose: switchedLand, ease: easeInOutCubic },
        ],
        phase
      );
    }

    case 'diag-advance': {
      // Authentic 45° Diagonal Angle-In: lead-foot pivot + explosive flank hop + torso tracking opponent!
      const pivotLoad = groundPoseToFloor(
        addPoseOffset(idle, {
          pelvisRot: [0.08, 0.22, -0.08],
          kneeL: [0.28, 0, 0],
          kneeR: [0.26, 0, 0],
        })
      );
      const cutInAir = mergePose(idle, {
        pelvisPos: [0.09, idle.pelvisPos[1] + 0.095, 0.06],
        pelvisRot: [0.10, -0.38, -0.18],
        spineUpper: [0.04, 0.22, 0.12],
        neck: [0, 0.18, 0],
        head: [0, 0.18, 0],
        hipL: [-0.68, 0.50, 0.48],
        kneeL: [0.84, 0, 0],
        ankleL: [0.36, 0, -0.22],
        hipR: [0.16, -0.34, -0.44],
        kneeR: [0.76, 0, 0],
        ankleR: [0.44, 0, 0.24],
        groundMode: 'none',
        activeLimb: 'none',
      });
      const angleLand = groundPoseToFloor(
        addPoseOffset(idle, {
          pelvisRot: [0.06, 0.18, -0.06],
          kneeL: [0.22, 0, 0],
          kneeR: [0.20, 0, 0],
        })
      );
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.18, pose: pivotLoad, ease: easeInOutCubic },
          { t: 0.50, pose: cutInAir, ease: easeOutQuart },
          { t: 0.80, pose: angleLand, ease: easeOutExpo },
          { t: 1.0, pose: idle, ease: easeInOutCubic },
        ],
        phase
      );
    }

    case 'diag-retreat': {
      // Authentic 45° Diagonal Angle-Out: slip off linear attack vector + cushioned flank plant!
      const pivotLoad = groundPoseToFloor(
        addPoseOffset(idle, {
          pelvisRot: [-0.06, -0.18, 0.08],
          kneeL: [0.26, 0, 0],
          kneeR: [0.28, 0, 0],
        })
      );
      const cutOutAir = mergePose(idle, {
        pelvisPos: [-0.09, idle.pelvisPos[1] + 0.095, -0.05],
        pelvisRot: [-0.08, -1.06, 0.18],
        spineUpper: [0.04, 0.36, -0.10],
        neck: [0, 0.28, 0],
        head: [0, 0.28, 0],
        hipL: [-0.36, 0.72, 0.24],
        kneeL: [0.80, 0, 0],
        ankleL: [0.38, 0, -0.14],
        hipR: [0.28, -0.58, -0.54],
        kneeR: [0.86, 0, 0],
        ankleR: [0.44, 0, 0.24],
        groundMode: 'none',
        activeLimb: 'none',
      });
      const angleLand = groundPoseToFloor(
        addPoseOffset(idle, {
          pelvisRot: [-0.04, -0.14, 0.06],
          kneeL: [0.20, 0, 0],
          kneeR: [0.22, 0, 0],
        })
      );
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.18, pose: pivotLoad, ease: easeInOutCubic },
          { t: 0.50, pose: cutOutAir, ease: easeOutQuart },
          { t: 0.80, pose: angleLand, ease: easeOutExpo },
          { t: 1.0, pose: idle, ease: easeInOutCubic },
        ],
        phase
      );
    }

    default:
      return idle;
  }
}

/* -------------------------------------------------------------------------- */
/*  All 3 Feints (Bounce Feint, High Lead-Knee Bait, Shoulder/Hip Twist!)     */
/* -------------------------------------------------------------------------- */

function buildFeintPose(
  idle: HumanoidPose3D,
  feint: string,
  phase: number
): HumanoidPose3D {
  if (feint === 'knee-feint') {
    // High lead-knee chamber bait mimicking incoming cut-kick/roundhouse!
    const kneeUp = groundPoseToFloor(
      mergePose(idle, {
        pelvisRot: [-0.10, -1.08, 0.16],
        spineUpper: [0.04, 0.28, -0.10],
        neck: [0, 0.34, 0],
        head: [0, 0.34, 0],
        shoulderL: [-0.62, -0.22, 0.28],
        elbowL: [-1.52, 0.72, 0],
        shoulderR: [-0.78, 0.34, -0.18],
        elbowR: [-1.72, -0.82, 0],
        // Lead left knee snapped high in chamber!
        hipL: [-1.42, 0.62, 0.56],
        kneeL: [2.14, 0, 0],
        ankleL: [0.46, 0, -0.14],
        // Rear right leg firmly grounded with slight pivot
        hipR: [-0.14, -0.56, -0.12],
        kneeR: [0.26, 0, 0],
        ankleR: [-0.12, 0, 0.10],
        groundMode: 'right',
        activeLimb: 'left-leg',
      })
    );
    return evaluateKeyframes(
      [
        { t: 0.0, pose: idle },
        { t: 0.34, pose: kneeUp, ease: easeOutExpo },
        { t: 0.62, pose: kneeUp },
        { t: 1.0, pose: idle, ease: easeInOutCubic },
      ],
      phase
    );
  }

  if (feint === 'shoulder-feint') {
    // Explosive shoulder & hip fake twist baiting guard reaction!
    const twistBait = groundPoseToFloor(
      addPoseOffset(idle, {
        pelvisRot: [0.12, 0.58, -0.06],
        spineLower: [0.06, 0.22, 0],
        spineUpper: [0.08, 0.26, -0.06],
        neck: [0, -0.44, 0],
        head: [0, -0.42, 0],
        shoulderL: [-0.46, -0.20, 0.16],
        shoulderR: [-0.48, 0.24, -0.22],
        kneeL: [0.18, 0, 0],
        kneeR: [0.16, 0, 0],
      })
    );
    return evaluateKeyframes(
      [
        { t: 0.0, pose: idle },
        { t: 0.36, pose: twistBait, ease: easeOutExpo },
        { t: 0.58, pose: twistBait },
        { t: 1.0, pose: idle, ease: easeInOutCubic },
      ],
      phase
    );
  }

  // 'bounce-feint': rapid deceptive double vertical drop & spring pulse!
  const drop = groundPoseToFloor(
    addPoseOffset(idle, {
      pelvisRot: [0.10, -0.14, 0],
      kneeL: [0.34, 0, 0],
      kneeR: [0.34, 0, 0],
      shoulderL: [-0.22, -0.12, 0.12],
      shoulderR: [-0.24, 0.12, -0.12],
    })
  );
  const pop = mergePose(idle, {
    pelvisPos: [0, idle.pelvisPos[1] + 0.065, 0.04],
    pelvisRot: [0.04, -0.62, 0],
    groundMode: 'none',
  });
  return evaluateKeyframes(
    [
      { t: 0.0, pose: idle },
      { t: 0.24, pose: drop, ease: easeOutQuart },
      { t: 0.52, pose: pop, ease: easeOutExpo },
      { t: 0.78, pose: drop, ease: easeInOutCubic },
      { t: 1.0, pose: idle, ease: easeInOutCubic },
    ],
    phase
  );
}

/* -------------------------------------------------------------------------- */
/*  All Olympic Kyorugi Attacks & Combos (Full Hip Turnover & Pivot!)         */
/* -------------------------------------------------------------------------- */

function buildAttackPose(
  idle: HumanoidPose3D,
  attack: string,
  phase: number
): HumanoidPose3D {
  const guardTight: PartialHumanoidPose3D = {
    shoulderL: [-0.66, -0.24, 0.26],
    elbowL: [-1.62, 0.72, 0],
    handPoseL: 'fist',
    shoulderR: [-0.72, 0.30, -0.22],
    elbowR: [-1.74, -0.78, 0],
    handPoseR: 'fist',
  };

  switch (attack) {
    case 'punch': {
      // Explosive lunging straight right Hogu punch (Momtong Jireugi)
      const windup = groundPoseToFloor(
        addPoseOffset(idle, {
          pelvisRot: [0.06, -0.24, 0],
          shoulderR: [0.64, 0.12, -0.12],
          elbowR: [-1.68, 1.12, 0],
          kneeL: [0.18, 0, 0],
        })
      );
      const impact = groundPoseToFloor(
        mergePose(idle, {
          pelvisRot: [0.14, 0.24, -0.04],
          spineLower: [0.06, 0.16, 0],
          spineUpper: [0.08, 0.22, 0],
          neck: [-0.06, -0.32, 0],
          head: [-0.04, -0.28, 0],
          // Left arm retracts sharply guarding chin
          shoulderL: [-0.52, -0.22, 0.34],
          elbowL: [-1.84, 0.85, 0],
          // Right straight punch fully snapped forward with corkscrew pronation!
          clavicleR: [0, 0.16, 0.02],
          shoulderR: [-1.46, 0.14, 0.10],
          elbowR: [-0.06, -1.56, 0],
          handPoseR: 'fist',
          hipL: [-0.78, 0.08, 0.08],
          kneeL: [0.84, 0, 0],
          ankleL: [-0.06, 0, -0.06],
          hipR: [0.54, -0.34, -0.10],
          kneeR: [0.14, 0, 0],
          ankleR: [-0.52, 0, 0.08],
          groundMode: 'both',
          activeLimb: 'right-arm',
        })
      );
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.20, pose: windup, ease: easeInOutCubic },
          { t: 0.48, pose: impact, ease: easeOutExpo },
          { t: 0.66, pose: impact },
          { t: 1.0, pose: idle, ease: easeInOutCubic },
        ],
        phase
      );
    }

    case 'ap-chagi': {
      // Snapping Olympic Front Kick (Rear Right Leg)
      const chamber = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          pelvisRot: [-0.08, 0.14, -0.04],
          hipL: [-0.14, 0.24, 0.04],
          kneeL: [0.26, 0, 0],
          ankleL: [-0.12, 0, 0],
          hipR: [-1.54, -0.06, -0.06],
          kneeR: [2.22, 0, 0],
          ankleR: [0.56, 0, 0],
          toeR: [-0.54, 0, 0],
          groundMode: 'left',
          activeLimb: 'right-leg',
        })
      );
      const snap = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          pelvisRot: [-0.20, 0.20, -0.08],
          spineUpper: [0.08, -0.10, 0],
          hipL: [-0.08, 0.34, 0.04],
          kneeL: [0.14, 0, 0],
          ankleL: [-0.06, 0, 0],
          hipR: [-1.84, -0.04, -0.04],
          kneeR: [0.05, 0, 0],
          ankleR: [0.68, 0, 0],
          toeR: [-0.62, 0, 0],
          groundMode: 'left',
          activeLimb: 'right-leg',
        })
      );
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.26, pose: chamber, ease: easeOutQuart },
          { t: 0.52, pose: snap, ease: easeOutExpo },
          { t: 0.72, pose: chamber, ease: easeOutQuart },
          { t: 1.0, pose: idle, ease: easeInOutCubic },
        ],
        phase
      );
    }

    case 'cut-kick': {
      // Olympic Lead-Leg Cut-Kick (Yeop-chagi piston off LEFT lead leg, RIGHT support leg pivots!)
      const chamber = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          pelvisRot: [-0.08, -1.16, 0.24],
          spineUpper: [0.04, 0.26, -0.12],
          neck: [0, 0.42, -0.06],
          head: [0, 0.44, -0.06],
          // Supporting rear right leg pivoted ~120°
          hipR: [-0.14, -0.68, -0.14],
          kneeR: [0.24, 0, 0],
          ankleR: [-0.10, 0, 0.12],
          // Lead left knee chambered high sideways
          hipL: [-1.36, -0.22, 0.68],
          kneeL: [2.16, 0, 0],
          ankleL: [-0.36, 0, -0.34],
          groundMode: 'right',
          activeLimb: 'left-leg',
        })
      );
      const thrust = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          pelvisRot: [-0.10, -1.48, 0.48],
          spineLower: [0, 0.18, -0.14],
          spineUpper: [0.04, 0.24, -0.20],
          neck: [0, 0.52, -0.12],
          head: [0, 0.52, -0.12],
          hipR: [-0.06, -0.88, -0.16],
          kneeR: [0.12, 0, 0],
          ankleR: [-0.06, 0, 0.16],
          // Lead leg driven straight out in piston side-blade extension!
          hipL: [-0.16, -0.24, 1.62],
          kneeL: [0.05, 0, 0],
          ankleL: [-0.40, 0, -0.44],
          groundMode: 'right',
          activeLimb: 'left-leg',
        })
      );
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.25, pose: chamber, ease: easeOutQuart },
          { t: 0.52, pose: thrust, ease: easeOutExpo },
          { t: 0.74, pose: chamber, ease: easeOutQuart },
          { t: 1.0, pose: idle, ease: easeInOutCubic },
        ],
        phase
      );
    }

    case 'dollyeo-chagi':
    case 'body-kick': {
      // Signature Olympic Whipping Roundhouse Kick (Dollyeo-chagi, 2pt Hogu!)
      const chamber = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          pelvisRot: [-0.10, 0.74, -0.24],
          spineUpper: [0.04, -0.24, 0.12],
          neck: [0, -0.28, 0.08],
          head: [0, -0.28, 0.08],
          hipL: [-0.14, 0.58, 0.12],
          kneeL: [0.24, 0, 0],
          ankleL: [-0.10, 0, -0.10],
          hipR: [-1.28, -0.46, -0.78],
          kneeR: [2.16, 0, 0],
          ankleR: [0.76, 0, 0],
          groundMode: 'left',
          activeLimb: 'right-leg',
        })
      );
      const snap = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          pelvisRot: [-0.16, 1.38, -0.44],
          spineLower: [0, -0.18, 0.14],
          spineUpper: [0.06, -0.26, 0.18],
          neck: [0, -0.46, 0.10],
          head: [0, -0.46, 0.12],
          // Support foot fully pivoted ~150°!
          hipL: [-0.06, 0.86, 0.16],
          kneeL: [0.12, 0, 0],
          ankleL: [-0.06, 0, -0.14],
          // Full hip turnover & snapping plantarflexed instep whip!
          hipR: [-1.58, -0.34, -0.76],
          kneeR: [0.06, 0, 0],
          ankleR: [0.86, 0, 0],
          toeR: [0.22, 0, 0],
          groundMode: 'left',
          activeLimb: 'right-leg',
        })
      );
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.26, pose: chamber, ease: easeOutQuart },
          { t: 0.52, pose: snap, ease: easeOutExpo },
          { t: 0.72, pose: chamber, ease: easeOutQuart },
          { t: 1.0, pose: idle, ease: easeInOutCubic },
        ],
        phase
      );
    }

    case 'double-roundhouse': {
      // Narae-chagi / Idan Dollyeo-chagi: Rapid alternating airborne Left->Right double whip!
      const whipLeft = mergePose(createNeutralPose(), {
        ...guardTight,
        pelvisPos: [0, 1.08, 0.06],
        pelvisRot: [-0.14, -1.24, 0.38],
        spineUpper: [0.04, 0.24, -0.16],
        neck: [0, 0.44, -0.08],
        head: [0, 0.44, -0.08],
        hipL: [-1.54, 0.34, 0.74],
        kneeL: [0.08, 0, 0],
        ankleL: [0.84, 0, 0],
        hipR: [-0.62, -0.45, -0.28],
        kneeR: [1.46, 0, 0],
        groundMode: 'none',
        activeLimb: 'left-leg',
      });
      const midSwitch = mergePose(createNeutralPose(), {
        ...guardTight,
        pelvisPos: [0, 1.18, 0.12],
        pelvisRot: [-0.12, 0.12, 0],
        hipL: [-0.88, 0.22, 0.36],
        kneeL: [1.86, 0, 0],
        hipR: [-1.22, -0.38, -0.68],
        kneeR: [2.05, 0, 0],
        groundMode: 'none',
        activeLimb: 'right-leg',
      });
      const whipRight = mergePose(createNeutralPose(), {
        ...guardTight,
        pelvisPos: [0, 1.10, 0.18],
        pelvisRot: [-0.16, 1.36, -0.44],
        spineUpper: [0.04, -0.24, 0.18],
        neck: [0, -0.46, 0.10],
        head: [0, -0.46, 0.10],
        hipL: [-0.42, 0.42, 0.24],
        kneeL: [1.38, 0, 0],
        hipR: [-1.62, -0.34, -0.78],
        kneeR: [0.06, 0, 0],
        ankleR: [0.86, 0, 0],
        groundMode: 'none',
        activeLimb: 'right-leg',
      });
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.26, pose: whipLeft, ease: easeOutExpo },
          { t: 0.48, pose: midSwitch, ease: easeInOutCubic },
          { t: 0.72, pose: whipRight, ease: easeOutExpo },
          { t: 1.0, pose: idle, ease: easeInOutCubic },
        ],
        phase
      );
    }

    case 'naeryeo-chagi':
    case 'head-kick': {
      // Olympic High Head Kick / Axe Kick (Naeryeo-chagi, 3pt Headgear!)
      const riseArc = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          pelvisRot: [-0.26, 0.42, -0.22],
          spineLower: [-0.08, -0.14, 0.08],
          spineUpper: [0.06, -0.14, 0.10],
          neck: [0.10, -0.18, 0.04],
          head: [0.08, -0.14, 0.04],
          hipL: [-0.10, 0.42, 0.08],
          kneeL: [0.14, 0, 0],
          ankleL: [-0.04, 0, -0.06],
          // Leg rises vertically skyward past 145°!
          hipR: [-2.42, -0.18, -0.32],
          kneeR: [0.12, 0, 0],
          ankleR: [0.68, 0, 0],
          groundMode: 'left',
          activeLimb: 'right-leg',
        })
      );
      const axeCrash = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          pelvisRot: [-0.14, 0.52, -0.16],
          spineUpper: [0.16, -0.18, 0.08],
          hipL: [-0.12, 0.46, 0.08],
          kneeL: [0.18, 0, 0],
          ankleL: [-0.06, 0, -0.06],
          // Crashing downward heel whip through head target zone!
          hipR: [-1.72, -0.14, -0.12],
          kneeR: [0.06, 0, 0],
          ankleR: [-0.22, 0, 0],
          groundMode: 'left',
          activeLimb: 'right-leg',
        })
      );
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.36, pose: riseArc, ease: easeOutQuart },
          { t: 0.58, pose: axeCrash, ease: easeOutExpo },
          { t: 0.78, pose: axeCrash },
          { t: 1.0, pose: idle, ease: easeInOutCubic },
        ],
        phase
      );
    }

    case 'dwit-chagi':
    case 'turn-body-kick': {
      // Devastating 180° Spinning Back Kick (Dwit-chagi, 4pt Turning Hogu!)
      const spinChamber = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          // Tight 180° back-spin pivot around support foot!
          pelvisRot: [0.22, -Math.PI * 0.92, -0.06],
          spineUpper: [0.12, -0.26, 0.04],
          // Eyes peek sharply back over right shoulder at opponent!
          neck: [-0.08, -0.58, 0],
          head: [-0.08, -0.68, 0],
          hipL: [-0.22, 0.14, 0.06],
          kneeL: [0.36, 0, 0],
          ankleL: [-0.14, 0, 0],
          hipR: [-0.42, 0.06, -0.10],
          kneeR: [2.18, 0, 0],
          ankleR: [-0.32, 0, 0],
          groundMode: 'left',
          activeLimb: 'right-leg',
        })
      );
      const backThrust = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          pelvisRot: [0.54, -Math.PI * 0.96, -0.12],
          spineLower: [0.16, -0.16, 0.06],
          spineUpper: [0.18, -0.24, 0.08],
          neck: [-0.18, -0.62, 0.06],
          head: [-0.14, -0.72, 0.06],
          hipL: [-0.46, 0.18, 0.06],
          kneeL: [0.24, 0, 0],
          ankleL: [0.12, 0, 0],
          // Horse-kick straight rearward heel thrust (positive hip X drives leg toward -Z, which points straight at opponent since pelvis is rotated -180°!)
          hipR: [1.14, 0.06, -0.08],
          kneeR: [0.05, 0, 0],
          ankleR: [-0.42, 0, 0],
          groundMode: 'left',
          activeLimb: 'right-leg',
        })
      );
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.30, pose: spinChamber, ease: easeOutQuart },
          { t: 0.56, pose: backThrust, ease: easeOutExpo },
          { t: 0.76, pose: spinChamber, ease: easeOutQuart },
          { t: 1.0, pose: idle, ease: easeInOutCubic },
        ],
        phase
      );
    }

    case 'tornado-kick': {
      // Electrifying 360° Jumping Tornado Kick (Dolgae-chagi / 旋风踢)!
      const spinStep = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          pelvisRot: [0.08, -Math.PI * 0.95, 0],
          spineUpper: [0.06, -0.35, 0],
          head: [0, -0.62, 0],
          hipL: [-0.36, 0.14, 0.10],
          kneeL: [0.76, 0, 0],
          hipR: [-0.42, -0.14, -0.10],
          kneeR: [0.72, 0, 0],
          groundMode: 'both',
          activeLimb: 'right-leg',
        })
      );
      const liftKnee = mergePose(createNeutralPose(), {
        ...guardTight,
        pelvisPos: [0, 1.24, 0.08],
        pelvisRot: [-0.10, -Math.PI * 1.48, -0.18],
        spineUpper: [0.04, -0.25, 0.10],
        head: [0, -0.45, 0],
        // Pumping left lift knee generates explosive altitude!
        hipL: [-1.52, 0.12, 0.24],
        kneeL: [2.05, 0, 0],
        hipR: [-1.18, -0.40, -0.74],
        kneeR: [2.12, 0, 0],
        groundMode: 'none',
        activeLimb: 'right-leg',
      });
      const airborneWhip = mergePose(createNeutralPose(), {
        ...guardTight,
        pelvisPos: [0, 1.28, 0.16],
        pelvisRot: [-0.18, -Math.PI * 2 + 1.32, -0.48],
        spineUpper: [0.04, -0.28, 0.20],
        neck: [0, -0.44, 0.10],
        head: [0, -0.44, 0.10],
        hipL: [-0.52, 0.35, 0.24],
        kneeL: [1.56, 0, 0],
        // Full airborne whipping roundhouse across high target!
        hipR: [-1.84, -0.36, -0.78],
        kneeR: [0.05, 0, 0],
        ankleR: [0.88, 0, 0],
        groundMode: 'none',
        activeLimb: 'right-leg',
      });
      const landPose = clonePose(idle);
      landPose.pelvisRot[1] -= Math.PI * 2;
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.22, pose: spinStep, ease: easeInOutCubic },
          { t: 0.44, pose: liftKnee, ease: easeOutQuart },
          { t: 0.66, pose: airborneWhip, ease: easeOutExpo },
          { t: 1.0, pose: landPose, ease: easeInOutCubic },
        ],
        phase
      );
    }

    case 'dwi-huryeo-chagi':
    case 'turn-head-kick': {
      // 5-Point Olympic Spinning Hook Kick (Dwi-huryeo-chagi, 3+2 Turning Head!)
      const spinCoil = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          pelvisRot: [0.24, -Math.PI * 0.94, -0.14],
          spineUpper: [0.14, -0.28, 0.08],
          neck: [-0.10, -0.62, 0.06],
          head: [-0.10, -0.72, 0.06],
          hipL: [-0.20, 0.16, 0.06],
          kneeL: [0.34, 0, 0],
          ankleL: [-0.14, 0, 0],
          hipR: [-0.46, 0.14, -0.28],
          kneeR: [1.96, 0, 0],
          groundMode: 'left',
          activeLimb: 'right-leg',
        })
      );
      const wideHighExtension = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          // Dramatic low torso counter-lean driving leg sky-high into spinning hook sweep!
          pelvisRot: [0.46, -Math.PI * 1.18, -0.56],
          spineLower: [0.14, -0.22, 0.22],
          spineUpper: [0.16, -0.28, 0.24],
          neck: [-0.16, -0.58, 0.14],
          head: [-0.12, -0.62, 0.14],
          hipL: [-0.36, 0.24, 0.14],
          kneeL: [0.18, 0, 0],
          ankleL: [0.06, 0, -0.12],
          // Extended high sweep past head level!
          hipR: [0.76, 0.28, -1.74],
          kneeR: [0.06, 0, 0],
          ankleR: [0.56, 0, 0],
          groundMode: 'left',
          activeLimb: 'right-leg',
        })
      );
      const hookWhip = groundPoseToFloor(
        mergePose(createNeutralPose(), {
          ...guardTight,
          pelvisRot: [0.38, -Math.PI * 1.56, -0.46],
          spineLower: [0.10, -0.18, 0.18],
          spineUpper: [0.12, -0.22, 0.18],
          neck: [-0.12, -0.46, 0.10],
          head: [-0.10, -0.48, 0.10],
          hipL: [-0.28, 0.34, 0.12],
          kneeL: [0.22, 0, 0],
          ankleL: [0.02, 0, -0.10],
          // Sharp heel hook snapping across opponent's headgear!
          hipR: [0.42, -0.24, -1.86],
          kneeR: [1.18, 0, 0],
          ankleR: [0.42, 0, 0],
          groundMode: 'left',
          activeLimb: 'right-leg',
        })
      );
      const landFinish = clonePose(idle);
      landFinish.pelvisRot[1] -= Math.PI * 2;
      return evaluateKeyframes(
        [
          { t: 0.0, pose: idle },
          { t: 0.24, pose: spinCoil, ease: easeOutQuart },
          { t: 0.46, pose: wideHighExtension, ease: easeOutExpo },
          { t: 0.66, pose: hookWhip, ease: easeOutExpo },
          { t: 1.0, pose: landFinish, ease: easeInOutCubic },
        ],
        phase
      );
    }

    default:
      return idle;
  }
}

/* -------------------------------------------------------------------------- */
/*  Hitstun, Knockdown, Victory & Kyeong-rye Bow Poses                        */
/* -------------------------------------------------------------------------- */

function buildSpecialStatePose(
  idle: HumanoidPose3D,
  action: string,
  phase: number,
  hitZone: 'head' | 'body' | null | undefined
): HumanoidPose3D {
  if (action === 'hitstun') {
    const isHead = hitZone === 'head';
    const recoil = groundPoseToFloor(
      addPoseOffset(idle, {
        pelvisRot: [isHead ? -0.18 : -0.12, -0.14, isHead ? 0.16 : 0.08],
        spineLower: [isHead ? -0.10 : 0.18, 0, 0],
        spineUpper: [isHead ? -0.18 : 0.24, 0, isHead ? 0.14 : 0.06],
        neck: [isHead ? -0.44 : -0.06, isHead ? 0.24 : 0, 0],
        head: [isHead ? -0.42 : 0.08, isHead ? 0.22 : 0, 0],
        shoulderL: [0.22, 0, 0.36],
        shoulderR: [0.22, 0, -0.36],
        kneeL: [0.16, 0, 0],
        kneeR: [0.14, 0, 0],
      })
    );
    return evaluateKeyframes(
      [
        { t: 0.0, pose: idle },
        { t: 0.26, pose: recoil, ease: easeOutExpo },
        { t: 0.56, pose: recoil },
        { t: 1.0, pose: idle, ease: easeInOutCubic },
      ],
      phase
    );
  }

  if (action === 'knockdown') {
    const falling = mergePose(createNeutralPose(), {
      pelvisPos: [0, 0.54, -0.16],
      pelvisRot: [-0.88, -0.35, 0.28],
      spineUpper: [0.28, 0, 0],
      neck: [0.24, 0, 0],
      shoulderL: [-0.95, 0, 0.85],
      elbowL: [-0.55, 0, 0],
      handPoseL: 'open',
      shoulderR: [-0.75, 0, -0.95],
      elbowR: [-0.45, 0, 0],
      handPoseR: 'open',
      hipL: [-0.85, 0.22, 0.26],
      kneeL: [0.82, 0, 0],
      hipR: [-0.58, -0.18, -0.32],
      kneeR: [0.95, 0, 0],
      groundMode: 'none',
    });
    const downed = mergePose(createNeutralPose(), {
      pelvisPos: [0, 0.16, -0.36],
      pelvisRot: [-1.38, -0.24, 0.16],
      spineUpper: [0.22, 0, 0],
      neck: [0.34, 0, 0],
      head: [0.24, 0, 0],
      shoulderL: [-0.42, 0, 0.76],
      elbowL: [-0.42, 0, 0],
      handPoseL: 'open',
      shoulderR: [-0.34, 0, -0.82],
      elbowR: [-0.38, 0, 0],
      handPoseR: 'open',
      hipL: [-0.22, 0.18, 0.24],
      kneeL: [0.46, 0, 0],
      hipR: [-0.18, -0.18, -0.26],
      kneeR: [0.54, 0, 0],
      groundMode: 'none',
    });
    return evaluateKeyframes(
      [
        { t: 0.0, pose: idle },
        { t: 0.36, pose: falling, ease: easeOutQuart },
        { t: 0.72, pose: downed, ease: easeOutExpo },
        { t: 1.0, pose: downed },
      ],
      phase
    );
  }

  if (action === 'victory') {
    const celebrate = groundPoseToFloor(
      mergePose(createNeutralPose(), {
        pelvisRot: [-0.06, 0, 0],
        spineUpper: [-0.08, 0, 0],
        head: [-0.12, 0, 0],
        clavicleL: [0, 0, 0.18],
        shoulderL: [-2.72, -0.18, 0.42],
        elbowL: [-0.36, 0.4, 0],
        handPoseL: 'fist',
        clavicleR: [0, 0, -0.18],
        shoulderR: [-2.72, 0.18, -0.42],
        elbowR: [-0.36, -0.4, 0],
        handPoseR: 'fist',
        hipL: [-0.06, 0.12, 0.14],
        kneeL: [0.12, 0, 0],
        ankleL: [-0.06, 0, -0.12],
        hipR: [-0.06, -0.12, -0.14],
        kneeR: [0.12, 0, 0],
        ankleR: [-0.06, 0, 0.12],
        activeLimb: 'both-arms',
      })
    );
    return blendPoses(idle, celebrate, easeOutQuart(phase));
  }

  // 'bow' (Kyeong-rye): crisp Kukkiwon Charyeot stance + respectful 35° hip bow!
  const attention = groundPoseToFloor(
    mergePose(createNeutralPose(), {
      hipL: [-0.01, 0.12, -0.02],
      hipR: [-0.01, -0.12, 0.02],
      kneeL: [0.03, 0, 0],
      kneeR: [0.03, 0, 0],
      shoulderL: [0.02, 0, 0.06],
      shoulderR: [0.02, 0, -0.06],
      elbowL: [-0.08, 0, 0],
      elbowR: [-0.08, 0, 0],
      handPoseL: 'open',
      handPoseR: 'open',
    })
  );
  const bowed = groundPoseToFloor(
    addPoseOffset(attention, {
      pelvisRot: [0.42, 0, 0],
      spineLower: [0.14, 0, 0],
      spineUpper: [0.14, 0, 0],
      neck: [0.12, 0, 0],
      head: [0.08, 0, 0],
      // Legs stay upright while hips hinge forward cleanly!
      hipL: [-0.42, 0, 0],
      hipR: [-0.42, 0, 0],
      ankleL: [0.42, 0, 0],
      ankleR: [0.42, 0, 0],
    })
  );
  return evaluateKeyframes(
    [
      { t: 0.0, pose: attention },
      { t: 0.34, pose: bowed, ease: easeInOutCubic },
      { t: 0.66, pose: bowed },
      { t: 1.0, pose: attention, ease: easeInOutCubic },
    ],
    phase
  );
}

/* -------------------------------------------------------------------------- */
/*  Public API: getKyorugiFighterPose3D                                       */
/* -------------------------------------------------------------------------- */

const FOOTWORK_ACTIONS = new Set([
  'forward-slide-1',
  'forward-slide-2',
  'back-slide-1',
  'back-slide-2',
  'forward-step',
  'back-step',
  'switch-hop',
  'diag-advance',
  'diag-retreat',
]);

const FEINT_ACTIONS = new Set(['bounce-feint', 'knee-feint', 'shoulder-feint']);

const ATTACK_ACTIONS = new Set([
  'punch',
  'ap-chagi',
  'cut-kick',
  'dollyeo-chagi',
  'body-kick',
  'double-roundhouse',
  'naeryeo-chagi',
  'head-kick',
  'dwit-chagi',
  'turn-body-kick',
  'tornado-kick',
  'dwi-huryeo-chagi',
  'turn-head-kick',
]);

const SPECIAL_ACTIONS = new Set(['hitstun', 'knockdown', 'victory', 'bow']);

/**
 * Generates a 100% biomechanically faithful 3D Olympic Kyorugi pose for every
 * combat state: rhythmic fighting guard, all 9 footworks, all 3 feints, all 3
 * active blocking zones (+ Just-Block parry), all 9 attacks & spinning combos,
 * hitstun, knockdown, victory, and bow.
 */
export function getKyorugiFighterPose3D(params: KyorugiPoseParams): HumanoidPose3D {
  const action = (params.action || 'fighting-idle').toLowerCase();
  const phase = clamp(Number.isFinite(params.phase) ? (params.phase as number) : 0, 0, 1);
  const timeSec = Number.isFinite(params.timeSec) ? (params.timeSec as number) : 0;
  const stanceSide = params.stanceSide ?? 'left';
  const moveSpeed = Number.isFinite(params.moveSpeed) ? (params.moveSpeed as number) : 0;
  const lateralSpeed = Number.isFinite(params.lateralSpeed) ? (params.lateralSpeed as number) : 0;
  const staminaRatio = Number.isFinite(params.staminaRatio) ? (params.staminaRatio as number) : 1;

  const idle = buildRhythmicIdlePose(
    timeSec,
    moveSpeed,
    lateralSpeed,
    staminaRatio,
    params.gaitPhase,
    params.moveDir
  );
  let pose: HumanoidPose3D;

  if (action === 'block-high') {
    pose = buildBlockPose(idle, 'high', phase, Boolean(params.justBlock));
  } else if (action === 'block-mid') {
    pose = buildBlockPose(idle, 'mid', phase, Boolean(params.justBlock));
  } else if (action === 'block-low') {
    pose = buildBlockPose(idle, 'low', phase, Boolean(params.justBlock));
  } else if (action === 'just-block') {
    pose = buildBlockPose(idle, params.blockZone ?? 'mid', phase, true);
  } else if (FOOTWORK_ACTIONS.has(action)) {
    pose = buildFootworkPose(idle, action, phase);
  } else if (FEINT_ACTIONS.has(action)) {
    pose = buildFeintPose(idle, action, phase);
  } else if (ATTACK_ACTIONS.has(action)) {
    pose = buildAttackPose(idle, action, phase);
  } else if (SPECIAL_ACTIONS.has(action)) {
    pose = buildSpecialStatePose(idle, action, phase, params.hitZone);
  } else {
    pose = idle;
    // Allow optional blockZone or feint overlay while idling / moving!
    if (params.blockZone) {
      pose = buildBlockPose(idle, params.blockZone, 0.5, Boolean(params.justBlock));
    } else if (params.feint) {
      pose = buildFeintPose(idle, params.feint, phase);
    } else if (params.footwork) {
      pose = buildFootworkPose(idle, params.footwork, phase);
    }
  }

  return stanceSide === 'right' ? mirrorPose(pose) : pose;
}

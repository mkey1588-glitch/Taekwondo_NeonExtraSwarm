import type {
  LocalizedText,
  PoseCoachEvaluation,
  PoseCoachMetric,
  PoseCoachTargetId,
  PoseLandmark2D,
} from '../../types/taekwondo';

/* -------------------------------------------------------------------------- */
/*  MediaPipe 33-Landmark Standard Indices & Anatomical Connections           */
/* -------------------------------------------------------------------------- */

export const POSE_LANDMARK = {
  NOSE: 0,
  LEFT_EYE: 2,
  RIGHT_EYE: 5,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_HEEL: 29,
  RIGHT_HEEL: 30,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
} as const;

export const POSE_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  // Torso
  [POSE_LANDMARK.LEFT_SHOULDER, POSE_LANDMARK.RIGHT_SHOULDER],
  [POSE_LANDMARK.LEFT_SHOULDER, POSE_LANDMARK.LEFT_HIP],
  [POSE_LANDMARK.RIGHT_SHOULDER, POSE_LANDMARK.RIGHT_HIP],
  [POSE_LANDMARK.LEFT_HIP, POSE_LANDMARK.RIGHT_HIP],
  // Left Arm
  [POSE_LANDMARK.LEFT_SHOULDER, POSE_LANDMARK.LEFT_ELBOW],
  [POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST],
  // Right Arm
  [POSE_LANDMARK.RIGHT_SHOULDER, POSE_LANDMARK.RIGHT_ELBOW],
  [POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST],
  // Left Leg
  [POSE_LANDMARK.LEFT_HIP, POSE_LANDMARK.LEFT_KNEE],
  [POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE],
  [POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL],
  [POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_FOOT_INDEX],
  // Right Leg
  [POSE_LANDMARK.RIGHT_HIP, POSE_LANDMARK.RIGHT_KNEE],
  [POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE],
  [POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL],
  [POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_FOOT_INDEX],
];

export interface PoseCoachTargetMeta {
  id: PoseCoachTargetId;
  category: 'stance' | 'kick' | 'block' | 'punch';
  hangul: string;
  romanization: string;
  name: LocalizedText;
  summary: LocalizedText;
  /** Triplets [a, vertex, c] to highlight with live degree arcs on the skeletal canvas. */
  angleArcJoints: ReadonlyArray<readonly [number, number, number]>;
}

export const POSE_COACH_TARGETS: readonly PoseCoachTargetMeta[] = [
  {
    id: 'ap-kubi',
    category: 'stance',
    hangul: '앞굽이',
    romanization: 'Ap-kubi',
    name: { zh: '前弓步', en: 'Forward Stance', ko: '앞굽이' },
    summary: {
      zh: '前膝深屈垂直于脚尖正上方，后腿完全蹬直锁定，上体保持端正。',
      en: 'Front knee bent vertically over toes, rear leg locked completely straight, spine upright.',
      ko: '앞무릎을 발끝 수직선까지 굽히고 뒷다리를 완전히 펴며 상체를 곧게 세웁니다.',
    },
    angleArcJoints: [
      [POSE_LANDMARK.LEFT_HIP, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE],
      [POSE_LANDMARK.RIGHT_HIP, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE],
    ],
  },
  {
    id: 'dwit-kubi',
    category: 'stance',
    hangul: '뒷굽이',
    romanization: 'Dwit-kubi',
    name: { zh: '后弓步 (三七步)', en: 'Back L-Stance', ko: '뒷굽이' },
    summary: {
      zh: '70%重心压于后腿深屈膝，前腿微屈弹性支撑，脊柱直立不前倾。',
      en: '70% weight seated over deeply bent rear knee, front knee lightly flexed, upright trunk.',
      ko: '체중 70%를 굽힌 뒷다리에 싣고 앞무릎을 가볍게 굽혀 균형을 유지합니다.',
    },
    angleArcJoints: [
      [POSE_LANDMARK.RIGHT_HIP, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE],
      [POSE_LANDMARK.LEFT_HIP, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE],
    ],
  },
  {
    id: 'juchum-seogi',
    category: 'stance',
    hangul: '주춤서기',
    romanization: 'Juchum-seogi',
    name: { zh: '马步 (骑马势)', en: 'Horse Riding Stance', ko: '주춤서기' },
    summary: {
      zh: '双脚平行开立约两肩宽，双膝对称深屈下沉，骨盆端正稳如磐石。',
      en: 'Wide parallel feet (~2 shoulder widths), symmetrical deep knee bend, centered pelvis.',
      ko: '양발을 평행하게 두 어깨 너비로 벌리고 양 무릎을 대칭으로 깊이 굽힙니다.',
    },
    angleArcJoints: [
      [POSE_LANDMARK.LEFT_HIP, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE],
      [POSE_LANDMARK.RIGHT_HIP, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE],
    ],
  },
  {
    id: 'ap-chagi',
    category: 'kick',
    hangul: '앞차기',
    romanization: 'Ap-chagi',
    name: { zh: '前踢', en: 'Front Snap Kick', ko: '앞차기' },
    summary: {
      zh: '高提膝后小腿弹射伸直过腰胸高度，支撑腿稳固微屈防后仰。',
      en: 'Chamber high then snap lower leg straight above waist/chest while keeping support leg stable.',
      ko: '무릎을 높게 접은 뒤 허리~가슴 높이로 탄력 있게 뻗고 디딤발을 단단히 고정합니다.',
    },
    angleArcJoints: [
      [POSE_LANDMARK.RIGHT_HIP, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE],
      [POSE_LANDMARK.LEFT_HIP, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE],
    ],
  },
  {
    id: 'dollyeo-chagi',
    category: 'kick',
    hangul: '돌려차기',
    romanization: 'Dollyeo-chagi',
    name: { zh: '横踢 (旋踢)', en: 'Roundhouse Kick', ko: '돌려차기' },
    summary: {
      zh: '支撑脚充分轴转翻髋，踢击腿高鞭甩伸直达胸头部，双手紧收护胸。',
      en: 'Pivot support foot, turn hips fully horizontal, extend whip above chest with compact guard.',
      ko: '디딤발을 충분히 회전하고 골반을 눕혀 가슴 이상 높이로 채며 가드를 유지합니다.',
    },
    angleArcJoints: [
      [POSE_LANDMARK.RIGHT_HIP, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE],
      [POSE_LANDMARK.LEFT_SHOULDER, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST],
    ],
  },
  {
    id: 'yeop-chagi',
    category: 'kick',
    hangul: '옆차기',
    romanization: 'Yeop-chagi',
    name: { zh: '侧踢', en: 'Side Kick', ko: '옆차기' },
    summary: {
      zh: '直线蹬伸脚刀成水平活塞发力，躯干适度反向倾倒维持力学平衡。',
      en: 'Drive straight horizontal piston thrust with foot blade while counter-leaning torso cleanly.',
      ko: '발날을 세워 직선으로 밀어 차며 상체를 반대쪽으로 적절히 기울여 균형을 맞춥니다.',
    },
    angleArcJoints: [
      [POSE_LANDMARK.RIGHT_HIP, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE],
      [POSE_LANDMARK.LEFT_HIP, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE],
    ],
  },
  {
    id: 'olgul-makgi',
    category: 'block',
    hangul: '얼굴막기',
    romanization: 'Olgul-makgi',
    name: { zh: '上格挡 (高格挡)', en: 'High Rising Block', ko: '얼굴막기' },
    summary: {
      zh: '格挡腕高于眉额一拳距离，肘角约90°–120°斜挡，另一手紧扣腰侧拉手。',
      en: 'Blocking wrist rises one fist above brow at 85°–125° elbow angle; opposite Hikite tight at waist.',
      ko: '막는 팔목을 이마 위 한 주먹 높이에 85°~125°로 세우고 반대손을 허리에 당깁니다.',
    },
    angleArcJoints: [
      [POSE_LANDMARK.LEFT_SHOULDER, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST],
      [POSE_LANDMARK.RIGHT_SHOULDER, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST],
    ],
  },
  {
    id: 'momtong-jireugi',
    category: 'punch',
    hangul: '몸통지르기',
    romanization: 'Momtong-jireugi',
    name: { zh: '中段直冲拳', en: 'Middle Straight Punch', ko: '몸통지르기' },
    summary: {
      zh: '出拳臂笔直前伸至心窝中线高度，另一拳紧收腰际形成对称反作用力。',
      en: 'Punching arm extends straight to solar plexus height while reaction fist pulls tightly to hip.',
      ko: '지르는 팔을 명치 높이로 곧게 뻗고 반대 주먹을 허리 옆에 힘차게 당겨 고정합니다.',
    },
    angleArcJoints: [
      [POSE_LANDMARK.RIGHT_SHOULDER, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST],
      [POSE_LANDMARK.LEFT_SHOULDER, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST],
    ],
  },
] as const;

export function getPoseCoachTargetMeta(id: PoseCoachTargetId): PoseCoachTargetMeta {
  return POSE_COACH_TARGETS.find((t) => t.id === id) ?? POSE_COACH_TARGETS[0];
}

/* -------------------------------------------------------------------------- */
/*  Safe 2D Geometric Angle Helpers                                           */
/* -------------------------------------------------------------------------- */

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function safeLandmark(landmarks: readonly PoseLandmark2D[], idx: number): PoseLandmark2D {
  const pt = landmarks[idx];
  if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
    return { x: 0.5, y: 0.5, z: 0, visibility: 0 };
  }
  return pt;
}

function midpoint(a: PoseLandmark2D, b: PoseLandmark2D): PoseLandmark2D {
  return {
    x: (a.x + b.x) * 0.5,
    y: (a.y + b.y) * 0.5,
    z: ((a.z ?? 0) + (b.z ?? 0)) * 0.5,
    visibility: Math.min(a.visibility ?? 1, b.visibility ?? 1),
  };
}

/**
 * Computes the interior angle in degrees [0..180] at vertex `b` formed by segments `b->a` and `b->c`.
 * Guaranteed finite (returns 0 on degenerate zero-length vectors).
 */
export function computeJointAngleDeg(
  a: PoseLandmark2D,
  b: PoseLandmark2D,
  c: PoseLandmark2D
): number {
  if (
    !a ||
    !b ||
    !c ||
    !Number.isFinite(a.x) ||
    !Number.isFinite(a.y) ||
    !Number.isFinite(b.x) ||
    !Number.isFinite(b.y) ||
    !Number.isFinite(c.x) ||
    !Number.isFinite(c.y)
  ) {
    return 0;
  }
  const ux = a.x - b.x;
  const uy = a.y - b.y;
  const vx = c.x - b.x;
  const vy = c.y - b.y;
  const magU = Math.hypot(ux, uy);
  const magV = Math.hypot(vx, vy);
  if (magU < 1e-6 || magV < 1e-6) return 0;
  const cosVal = clamp((ux * vx + uy * vy) / (magU * magV), -1, 1);
  return Math.round((Math.acos(cosVal) * 180) / Math.PI);
}

/**
 * Computes angle in degrees from straight downward vertical `(0, +1)` to vector `origin -> target`.
 * 0° = pointing straight down, 90° = horizontal, 180° = pointing straight up.
 */
function computeElevationFromDownDeg(origin: PoseLandmark2D, target: PoseLandmark2D): number {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return 0;
  // Dot with downward unit vector (0, +1) is dy / len
  const cosVal = clamp(dy / len, -1, 1);
  return Math.round((Math.acos(cosVal) * 180) / Math.PI);
}

/**
 * Computes torso lean away from upright vertical `(0, -1)` in degrees [0..90].
 */
function computeSpineLeanDeg(shoulderMid: PoseLandmark2D, hipMid: PoseLandmark2D): number {
  const dx = shoulderMid.x - hipMid.x;
  const dy = shoulderMid.y - hipMid.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return 0;
  // Dot with upward unit vector (0, -1) is -dy / len
  const cosVal = clamp(-dy / len, -1, 1);
  return Math.round((Math.acos(cosVal) * 180) / Math.PI);
}

/**
 * Scores a single metric continuously [0..100] based on target range [minDeg, maxDeg] and grace slope.
 */
function scoreInRange(measured: number, minDeg: number, maxDeg: number, graceDeg = 32): number {
  if (measured >= minDeg && measured <= maxDeg) {
    // Center bonus: 93..100 inside range
    const center = (minDeg + maxDeg) * 0.5;
    const half = Math.max(1, (maxDeg - minDeg) * 0.5);
    const normDist = Math.abs(measured - center) / half;
    return Math.round(100 - normDist * 7);
  }
  const dist = measured < minDeg ? minDeg - measured : measured - maxDeg;
  const penalty = (dist / Math.max(8, graceDeg)) * 66;
  return Math.round(clamp(78 - penalty, 12, 78));
}

/* -------------------------------------------------------------------------- */
/*  Core Kukkiwon 8-Posture Evaluation Engine                                 */
/* -------------------------------------------------------------------------- */

export function evaluateKukkiwonPose(
  targetId: PoseCoachTargetId,
  landmarks: readonly PoseLandmark2D[]
): PoseCoachEvaluation {
  const ls = safeLandmark(landmarks, POSE_LANDMARK.LEFT_SHOULDER);
  const rs = safeLandmark(landmarks, POSE_LANDMARK.RIGHT_SHOULDER);
  const le = safeLandmark(landmarks, POSE_LANDMARK.LEFT_ELBOW);
  const re = safeLandmark(landmarks, POSE_LANDMARK.RIGHT_ELBOW);
  const lw = safeLandmark(landmarks, POSE_LANDMARK.LEFT_WRIST);
  const rw = safeLandmark(landmarks, POSE_LANDMARK.RIGHT_WRIST);
  const lh = safeLandmark(landmarks, POSE_LANDMARK.LEFT_HIP);
  const rh = safeLandmark(landmarks, POSE_LANDMARK.RIGHT_HIP);
  const lk = safeLandmark(landmarks, POSE_LANDMARK.LEFT_KNEE);
  const rk = safeLandmark(landmarks, POSE_LANDMARK.RIGHT_KNEE);
  const la = safeLandmark(landmarks, POSE_LANDMARK.LEFT_ANKLE);
  const ra = safeLandmark(landmarks, POSE_LANDMARK.RIGHT_ANKLE);

  const shoulderMid = midpoint(ls, rs);
  const hipMid = midpoint(lh, rh);

  const kneeL = computeJointAngleDeg(lh, lk, la);
  const kneeR = computeJointAngleDeg(rh, rk, ra);
  const elbowL = computeJointAngleDeg(ls, le, lw);
  const elbowR = computeJointAngleDeg(rs, re, rw);
  const spineLean = computeSpineLeanDeg(shoulderMid, hipMid);

  const metrics: PoseCoachMetric[] = [];
  const metricScores: number[] = [];
  const coachingTips: LocalizedText[] = [];

  const pushMetric = (
    key: string,
    label: LocalizedText,
    measuredDeg: number,
    minDeg: number,
    maxDeg: number,
    targetRange: string,
    failTip: LocalizedText,
    graceDeg = 32
  ) => {
    const safeDeg = Number.isFinite(measuredDeg) ? Math.round(measuredDeg) : 0;
    const passed = safeDeg >= minDeg && safeDeg <= maxDeg;
    metrics.push({ key, label, measuredDeg: safeDeg, targetRange, passed });
    metricScores.push(scoreInRange(safeDeg, minDeg, maxDeg, graceDeg));
    if (!passed) coachingTips.push(failTip);
  };

  switch (targetId) {
    case 'ap-kubi': {
      // Detect which leg is bent deeper (front leg) vs extended straighter (rear leg)
      const frontKnee = Math.min(kneeL, kneeR);
      const rearKnee = Math.max(kneeL, kneeR);
      pushMetric(
        'front-knee',
        { zh: '前膝屈曲角', en: 'Front Knee Bend', ko: '앞무릎 굽힘각' },
        frontKnee,
        100,
        132,
        '100°–132°',
        {
          zh: '前腿继续下沉屈膝，使前膝垂直对准前脚尖正上方（4.5脚长步幅）。',
          en: 'Sink deeper into your front knee until the shin stands vertically above your front toes.',
          ko: '앞무릎을 발끝 수직선까지 더 깊이 굽혀 4.5발 보폭을 유지하세요.',
        }
      );
      pushMetric(
        'rear-knee',
        { zh: '后膝锁直度', en: 'Rear Knee Lock', ko: '뒷무릎 펴짐' },
        rearKnee,
        160,
        180,
        '≥ 160°',
        {
          zh: '后腿必须完全蹬直锁定（≥160°），切忌弯曲后膝或抬起后脚跟！',
          en: 'Lock your rear leg completely straight (≥160°) with the rear heel pressed flat.',
          ko: '뒷다리를 160° 이상 완전히 펴고 뒤꿈치를 바닥에 밀착하세요.',
        },
        26
      );
      pushMetric(
        'spine-lean',
        { zh: '脊柱直立偏差', en: 'Spine Upright Lean', ko: '상체 수직 편차' },
        spineLean,
        0,
        18,
        '≤ 18°',
        {
          zh: '收紧核心保持上体端正，避免随弓步过度前倾或后仰。',
          en: 'Keep your spine vertical (≤18° lean) instead of pitching forward over the front thigh.',
          ko: '허리를 곧게 세워 상체가 앞으로 숙여지지 않게(18° 이내) 유지하세요.',
        },
        22
      );
      break;
    }

    case 'dwit-kubi': {
      const rearKnee = Math.min(kneeL, kneeR);
      const frontKnee = Math.max(kneeL, kneeR);
      pushMetric(
        'rear-knee',
        { zh: '后腿承重屈膝 (70%)', en: 'Rear Knee Bend (70%)', ko: '뒷무릎 굽힘 (70%)' },
        rearKnee,
        95,
        130,
        '95°–130°',
        {
          zh: '将 70% 重心坐沉于后腿，后膝深屈至 95°–130°。',
          en: 'Shift 70% weight back and sink your rear knee cleanly into 95°–130°.',
          ko: '체중 70%를 뒷다리에 싣고 뒷무릎을 95°~130°로 깊이 굽히세요.',
        }
      );
      pushMetric(
        'front-knee',
        { zh: '前膝弹性微屈 (30%)', en: 'Front Knee Micro-Flex', ko: '앞무릎 탄성 굽힘' },
        frontKnee,
        135,
        168,
        '135°–168°',
        {
          zh: '前腿保持 135°–168° 弹性微屈，切勿完全绷直僵硬或过深塌陷。',
          en: 'Keep a slight athletic micro-flex (135°–168°) in the lead knee rather than locking stiff.',
          ko: '앞무릎을 135°~168°로 부드럽게 유지하고 과도하게 펴지 마세요.',
        }
      );
      pushMetric(
        'spine-lean',
        { zh: '上体中心轴稳定', en: 'Upright Trunk Axis', ko: '상체 중심축' },
        spineLean,
        0,
        18,
        '≤ 18°',
        {
          zh: '保持脊柱垂直于地面，重心稳坐后脚正上方。',
          en: 'Keep your torso upright directly stacked over your rear hip.',
          ko: '상체를 수직으로 세워 뒷골반 위에 중심을 안정시키세요.',
        },
        22
      );
      break;
    }

    case 'juchum-seogi': {
      const stanceSpreadDeg = computeJointAngleDeg(la, hipMid, ra);
      pushMetric(
        'knee-left',
        { zh: '左膝马步深蹲', en: 'Left Knee Squat', ko: '왼무릎 굽힘' },
        kneeL,
        95,
        130,
        '95°–130°',
        {
          zh: '左膝向外撑开并下蹲至 95°–130°，大腿尽量接近水平。',
          en: 'Press the left knee outward and sink into 95°–130° squat depth.',
          ko: '왼무릎을 바깥으로 밀며 95°~130°까지 깊이 앉으세요.',
        }
      );
      pushMetric(
        'knee-right',
        { zh: '右膝马步深蹲', en: 'Right Knee Squat', ko: '오른무릎 굽힘' },
        kneeR,
        95,
        130,
        '95°–130°',
        {
          zh: '右膝与左膝保持对称下沉（95°–130°），避免重心偏斜。',
          en: 'Match right knee depth symmetrically (95°–130°) to keep hips level.',
          ko: '오른무릎도 좌우 대칭(95°~130°)으로 균일하게 굽히세요.',
        }
      );
      pushMetric(
        'stance-span',
        { zh: '双脚开立张角', en: 'Wide Stance Span', ko: '양발 보폭 각도' },
        stanceSpreadDeg,
        46,
        88,
        '46°–88°',
        {
          zh: '双脚进一步平行加宽至约两倍肩宽（开立张角 ≥46°）。',
          en: 'Widen your parallel feet to ~2 shoulder widths (stance span ≥46°).',
          ko: '양발을 평행하게 두 어깨 너비 이상으로 넓히세요(46° 이상).',
        },
        24
      );
      break;
    }

    case 'ap-chagi': {
      // Whichever ankle is higher (smaller y in image space) is the kicking leg
      const kickingLeft = la.y < ra.y;
      const kickKnee = kickingLeft ? kneeL : kneeR;
      const supportKnee = kickingLeft ? kneeR : kneeL;
      const kickElev = computeElevationFromDownDeg(
        kickingLeft ? lh : rh,
        kickingLeft ? la : ra
      );
      pushMetric(
        'kick-ext',
        { zh: '踢击腿伸直弹射', en: 'Kicking Knee Extension', ko: '차는 다리 펴짐' },
        kickKnee,
        150,
        180,
        '≥ 150°',
        {
          zh: '前踢瞬间小腿果断弹射伸直（≥150°），以前脚掌蹬击目标。',
          en: 'Snap your kicking knee cleanly past 150° extension with the ball of foot driving forward.',
          ko: '앞차기 정점에서 무릎을 150° 이상 탄력 있게 완전히 펴세요.',
        },
        28
      );
      pushMetric(
        'kick-height',
        { zh: '踢击高度抬升角', en: 'Kick Elevation Angle', ko: '차기 높이 각도' },
        kickElev,
        85,
        155,
        '≥ 85°',
        {
          zh: '提高提膝与出腿高度至腰腹/中段以上（抬升角 ≥85°）。',
          en: 'Chamber your knee higher so the kick clears waist-to-chest height (≥85° elevation).',
          ko: '무릎을 더 높게 접어 허리~명치 이상(85° 이상)으로 차올리세요.',
        },
        30
      );
      pushMetric(
        'support-leg',
        { zh: '支撑腿稳定度', en: 'Support Leg Stability', ko: '디딤다리 안정성' },
        supportKnee,
        150,
        180,
        '≥ 150°',
        {
          zh: '支撑腿稳健伸展（≥150°）以保持起腿平衡，切忌塌膝。',
          en: 'Keep your standing support leg tall and grounded (≥150°) during extension.',
          ko: '디딤다리가 무너지지 않게 150° 이상 탄탄히 지지하세요.',
        },
        28
      );
      break;
    }

    case 'dollyeo-chagi': {
      const kickingLeft = la.y < ra.y;
      const kickKnee = kickingLeft ? kneeL : kneeR;
      const kickElev = computeElevationFromDownDeg(
        kickingLeft ? lh : rh,
        kickingLeft ? la : ra
      );
      const guardElbow = Math.min(elbowL, elbowR);
      pushMetric(
        'kick-ext',
        { zh: '横踢鞭甩伸展', en: 'Roundhouse Extension', ko: '돌려차기 뻗음' },
        kickKnee,
        150,
        180,
        '≥ 150°',
        {
          zh: '翻髋后小腿高速鞭甩伸直（≥150°），绷直脚背击打电子护具区。',
          en: 'Whip the lower leg cleanly past 150° extension with a plantarflexed instep.',
          ko: '골반 회전 후 발등을 펴서 무릎을 150° 이상 시원하게 채세요.',
        },
        28
      );
      pushMetric(
        'kick-height',
        { zh: '横踢中上段高度', en: 'Chest/Head Elevation', ko: '중·상단 높이각' },
        kickElev,
        92,
        160,
        '≥ 92°',
        {
          zh: '抬高旋转膝盖与脚踝，使横踢达到胸部或头部有效得分区（≥92°）。',
          en: 'Lift the chambered knee higher to strike cleanly at chest or head level (≥92°).',
          ko: '접은 무릎을 더 높게 들어 가슴~얼굴 득점 높이(92° 이상)를 확보하세요.',
        },
        30
      );
      pushMetric(
        'guard-arms',
        { zh: '防守护手紧收角', en: 'Compact Guard Hands', ko: '방어 가드 각도' },
        guardElbow,
        35,
        118,
        '35°–118°',
        {
          zh: '出腿时双手保持紧收护胸护头（肘角 35°–118°），切勿甩臂暴露空档。',
          en: 'Keep your guard hands tucked tight (35°–118° elbow) rather than flailing arms outward.',
          ko: '차기 중에도 양팔을 몸통 가까이(35°~118°) 당겨 가드를 지키세요.',
        },
        35
      );
      break;
    }

    case 'yeop-chagi': {
      const kickingLeft = la.y < ra.y;
      const kickKnee = kickingLeft ? kneeL : kneeR;
      const kickElev = computeElevationFromDownDeg(
        kickingLeft ? lh : rh,
        kickingLeft ? la : ra
      );
      pushMetric(
        'piston-ext',
        { zh: '侧踢直线蹬直度', en: 'Linear Piston Extension', ko: '옆차기 직선 뻗음' },
        kickKnee,
        155,
        180,
        '≥ 155°',
        {
          zh: '以脚刀与脚跟直线蹬出并完全锁直膝关节（≥155°）。',
          en: 'Drive heel & foot blade straight out past 155° knee extension like a piston.',
          ko: '발날과 뒤꿈치로 직선 밀어차기하며 무릎을 155° 이상 완전히 펴세요.',
        },
        26
      );
      pushMetric(
        'side-elev',
        { zh: '侧蹬水平高度角', en: 'Side Blade Elevation', ko: '측면 높이각' },
        kickElev,
        88,
        155,
        '≥ 88°',
        {
          zh: '充分侧翻髋部，将侧踢抬高至水平腰胸以上（≥88°）。',
          en: 'Open your hip sideways and drive the foot blade horizontally or higher (≥88°).',
          ko: '골반을 측면으로 완전히 열어 수평(88°) 이상 높이로 밀어 차세요.',
        },
        30
      );
      pushMetric(
        'counter-lean',
        { zh: '躯干力学反倾角', en: 'Counter-Balance Lean', ko: '상체 균형 기울기' },
        spineLean,
        14,
        58,
        '14°–58°',
        {
          zh: '侧踢时上体应适度向支撑腿侧反向倾倒（14°–58°）以实现高侧踢力学平衡。',
          en: 'Counter-lean your torso 14°–58° opposite the kick to align hip, knee, and heel.',
          ko: '상체를 디딤발 쪽으로 14°~58° 자연스럽게 기울여 직선 축을 맞추세요.',
        },
        24
      );
      break;
    }

    case 'olgul-makgi': {
      // Whichever wrist is higher (smaller y) is the rising high-block arm
      const blockLeft = lw.y < rw.y;
      const blockElbow = blockLeft ? elbowL : elbowR;
      const blockElev = computeElevationFromDownDeg(
        blockLeft ? ls : rs,
        blockLeft ? lw : rw
      );
      const hikiteElbow = blockLeft ? elbowR : elbowL;

      pushMetric(
        'block-elev',
        { zh: '上格挡举臂高度', en: 'Rising Shield Height', ko: '얼굴막기 높이각' },
        blockElev,
        125,
        180,
        '≥ 125°',
        {
          zh: '将格挡手腕果断上举至额头上方一拳高度（举臂角 ≥125°）。',
          en: 'Raise your blocking forearm above brow level (elevation ≥125°) to deflect overhead strikes.',
          ko: '막는 팔목을 이마 위 한 주먹 높이(125° 이상)까지 확실히 들어 올리세요.',
        },
        30
      );
      pushMetric(
        'block-elbow',
        { zh: '格挡肘部折角', en: 'Blocking Elbow Angle', ko: '막기 팔꿈치 각도' },
        blockElbow,
        85,
        128,
        '85°–128°',
        {
          zh: '小臂与大臂保持 85°–128° 稳固斜挡角度，既不贴头也不过度伸直。',
          en: 'Set a strong 85°–128° deflecting elbow angle — neither collapsed on your head nor locked flat.',
          ko: '팔꿈치를 85°~128° 사선 각도로 세워 충격을 흘려보내세요.',
        },
        28
      );
      pushMetric(
        'hikite-tuck',
        { zh: '反作用拉手紧扣', en: 'Hikite Pulling Fist', ko: '반대손 허리 당김' },
        hikiteElbow,
        25,
        98,
        '≤ 98°',
        {
          zh: '另一只拳头紧贴腰肋向后拉紧（肘角 ≤98°），切忌松垮下垂！',
          en: 'Pull your opposite reaction fist (Hikite) tightly back to the hip (elbow ≤98°).',
          ko: '반대 주먹을 허리 옆으로 힘차게 당겨(98° 이하) 반작용을 살리세요.',
        },
        32
      );
      break;
    }

    case 'momtong-jireugi':
    default: {
      // Whichever wrist is raised closer to sternum level (higher elevation from straight-down) is the punching arm
      const elevL = computeElevationFromDownDeg(ls, lw);
      const elevR = computeElevationFromDownDeg(rs, rw);
      const punchLeft = elevL >= elevR;
      const punchElbow = punchLeft ? elbowL : elbowR;
      const punchElev = punchLeft ? elevL : elevR;
      const hikiteElbow = punchLeft ? elbowR : elbowL;

      pushMetric(
        'punch-ext',
        { zh: '直拳前伸锁直', en: 'Punch Arm Extension', ko: '지르기 팔 펴짐' },
        punchElbow,
        155,
        180,
        '≥ 155°',
        {
          zh: '出拳臂笔直前伸发力到底（≥155°），末端旋腕寸劲锁定。',
          en: 'Drive your punching arm cleanly past 155° extension with crisp final wrist pronation.',
          ko: '지르는 팔을 155° 이상 곧게 뻗으며 마지막에 주먹을 비틀어 고정하세요.',
        },
        28
      );
      pushMetric(
        'punch-level',
        { zh: '心窝中段水平高度', en: 'Solar Plexus Level', ko: '명치 중단 높이각' },
        punchElev,
        74,
        112,
        '74°–112°',
        {
          zh: '拳面瞄准自身心窝中线保持水平（74°–112°），切勿抬高至肩头或下垂。',
          en: 'Aim squarely at solar plexus level (74°–112° from vertical) instead of punching too high or low.',
          ko: '주먹을 명치 높이(74°~112°) 수평선에 정확히 맞추세요.',
        },
        26
      );
      pushMetric(
        'hikite-tuck',
        { zh: '腰侧拉手紧扣', en: 'Hikite Hip Chamber', ko: '허리 당김 손' },
        hikiteElbow,
        25,
        96,
        '≤ 96°',
        {
          zh: '另一只拳头紧收于腰肋处（肘角 ≤96°），确保双肩端平发力对称。',
          en: 'Lock your opposite pulling fist sharply to the ribcage/hip (elbow ≤96°).',
          ko: '반대쪽 주먹을 허리 옆에 단단히 당겨(96° 이하) 대칭 힘을 만드세요.',
        },
        32
      );
      break;
    }
  }

  const avgScore =
    metricScores.length > 0
      ? Math.round(metricScores.reduce((a, b) => a + b, 0) / metricScores.length)
      : 0;
  const overallScore = clamp(avgScore, 0, 100);
  const allPassed = metrics.every((m) => m.passed);
  const status: PoseCoachEvaluation['status'] =
    overallScore >= 85 && allPassed ? 'excellent' : overallScore >= 68 ? 'good' : 'adjust';

  if (coachingTips.length === 0) {
    coachingTips.push({
      zh: '姿态完全符合国技院标准！关节角度、重心与对称发力无懈可击。',
      en: 'Textbook Kukkiwon alignment! Joint angles, balance, and chamber mechanics are spot-on.',
      ko: '완벽한 국기원 표준 자세입니다! 관절 각도와 중심 균형이 매우 훌륭합니다.',
    });
  }

  return {
    targetId,
    overallScore,
    status,
    metrics,
    coachingTips,
    timestamp: Date.now(),
  };
}

/* -------------------------------------------------------------------------- */
/*  Anatomical 33-Landmark Synthetic Demo Generator (Perfect vs Flawed!)      */
/* -------------------------------------------------------------------------- */

function makeBaseLandmarks(): PoseLandmark2D[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.96 }));
}

function setPt(arr: PoseLandmark2D[], idx: number, x: number, y: number, z = 0) {
  arr[idx] = { x: clamp(x, 0.04, 0.96), y: clamp(y, 0.05, 0.96), z, visibility: 0.98 };
}

function limbFromDeg(origin: PoseLandmark2D, len: number, angleFromDownDeg: number): PoseLandmark2D {
  const rad = (angleFromDownDeg * Math.PI) / 180;
  return {
    x: origin.x + Math.sin(rad) * len,
    y: origin.y + Math.cos(rad) * len,
    z: 0,
    visibility: 0.98,
  };
}

/**
 * Generates an anatomically coherent 33-landmark MediaPipe skeleton in normalized [0..1] space
 * for live Demo Skeleton Mode (so every user & headless environment can test real-time angle grading
 * comparing textbook Kukkiwon posture vs common real-world errors!).
 */
export function generateSyntheticDemoLandmarks(
  targetId: PoseCoachTargetId,
  timeSec: number,
  quality: 'perfect' | 'flawed' = 'perfect'
): PoseLandmark2D[] {
  const lm = makeBaseLandmarks();
  const breathe = Math.sin(timeSec * 2.1) * 0.004;
  const wobble = quality === 'flawed' ? Math.sin(timeSec * 4.5) * 0.012 : 0;

  // Segment proportions in normalized canvas coords (roughly 4:3 frame)
  const torsoLen = 0.22;
  const thighLen = 0.175;
  const shinLen = 0.175;
  const upperArmLen = 0.125;
  const forearmLen = 0.118;

  // Default torso setup (can be customized per posture)
  let hipX = 0.48 + wobble;
  let hipY = 0.54 + breathe;
  let hipHalfW = 0.048;
  let shHalfW = 0.072;
  let spineAngleDeg = 0; // degrees lean right (+x) from straight up

  if (targetId === 'ap-kubi') {
    hipY = quality === 'perfect' ? 0.57 + breathe : 0.49 + breathe;
    hipHalfW = 0.025;
    shHalfW = 0.042;
    spineAngleDeg = quality === 'perfect' ? 5 : 27;
  } else if (targetId === 'dwit-kubi') {
    hipX = 0.42 + wobble;
    hipY = quality === 'perfect' ? 0.57 + breathe : 0.50 + breathe;
    hipHalfW = 0.025;
    shHalfW = 0.045;
    spineAngleDeg = quality === 'perfect' ? -5 : 25;
  } else if (targetId === 'juchum-seogi') {
    hipX = 0.5 + wobble;
    hipY = quality === 'perfect' ? 0.58 + breathe : 0.49 + breathe;
    hipHalfW = 0.068;
    shHalfW = 0.092;
    spineAngleDeg = quality === 'perfect' ? 0 : 12;
  } else if (targetId === 'yeop-chagi') {
    hipX = 0.44 + wobble;
    hipY = 0.51 + breathe;
    hipHalfW = 0.024;
    shHalfW = 0.042;
    spineAngleDeg = quality === 'perfect' ? -34 : -4;
  } else if (targetId === 'ap-chagi' || targetId === 'dollyeo-chagi') {
    hipX = 0.43 + wobble;
    hipY = 0.51 + breathe;
    hipHalfW = 0.026;
    shHalfW = 0.046;
    spineAngleDeg = quality === 'perfect' ? -12 : -2;
  } else {
    // Olgul-makgi & Momtong-jireugi (3/4 front-facing stance!)
    hipX = 0.5 + wobble;
    hipY = 0.54 + breathe;
    hipHalfW = 0.056;
    shHalfW = 0.088;
    spineAngleDeg = quality === 'perfect' ? 2 : 14;
  }

  const spineRad = (spineAngleDeg * Math.PI) / 180;
  const shMidX = hipX + Math.sin(spineRad) * torsoLen;
  const shMidY = hipY - Math.cos(spineRad) * torsoLen;

  // Head & Face
  const headX = shMidX + Math.sin(spineRad) * 0.092;
  const headY = shMidY - Math.cos(spineRad) * 0.092;
  setPt(lm, POSE_LANDMARK.NOSE, headX + 0.008, headY);
  setPt(lm, POSE_LANDMARK.LEFT_EYE, headX - 0.015, headY - 0.012);
  setPt(lm, POSE_LANDMARK.RIGHT_EYE, headX + 0.022, headY - 0.012);
  setPt(lm, POSE_LANDMARK.LEFT_EAR, headX - 0.032, headY);
  setPt(lm, POSE_LANDMARK.RIGHT_EAR, headX + 0.034, headY);

  // Shoulders & Hips
  setPt(lm, POSE_LANDMARK.LEFT_SHOULDER, shMidX - shHalfW, shMidY);
  setPt(lm, POSE_LANDMARK.RIGHT_SHOULDER, shMidX + shHalfW, shMidY);
  setPt(lm, POSE_LANDMARK.LEFT_HIP, hipX - hipHalfW, hipY);
  setPt(lm, POSE_LANDMARK.RIGHT_HIP, hipX + hipHalfW, hipY);

  const lSh = lm[POSE_LANDMARK.LEFT_SHOULDER];
  const rSh = lm[POSE_LANDMARK.RIGHT_SHOULDER];
  const lHip = lm[POSE_LANDMARK.LEFT_HIP];
  const rHip = lm[POSE_LANDMARK.RIGHT_HIP];

  // Helper to place a 2-segment leg by thigh angle & shin angle (from straight down, + = right, - = left)
  const placeLeg = (
    hipPt: PoseLandmark2D,
    kneeIdx: number,
    ankleIdx: number,
    heelIdx: number,
    toeIdx: number,
    thighAngleDeg: number,
    shinAngleDeg: number,
    toeDir = 1
  ) => {
    const knee = limbFromDeg(hipPt, thighLen, thighAngleDeg);
    const ankle = limbFromDeg(knee, shinLen, shinAngleDeg);
    setPt(lm, kneeIdx, knee.x, knee.y);
    setPt(lm, ankleIdx, ankle.x, ankle.y);
    setPt(lm, heelIdx, ankle.x - toeDir * 0.024, ankle.y + 0.018);
    setPt(lm, toeIdx, ankle.x + toeDir * 0.055, ankle.y + 0.018);
  };

  // Helper to place a 2-segment arm by upper-arm angle & forearm angle (from straight down, + = right, - = left)
  const placeArm = (
    shPt: PoseLandmark2D,
    elbowIdx: number,
    wristIdx: number,
    upperDeg: number,
    foreDeg: number
  ) => {
    const elbow = limbFromDeg(shPt, upperArmLen, upperDeg);
    const wrist = limbFromDeg(elbow, forearmLen, foreDeg);
    setPt(lm, elbowIdx, elbow.x, elbow.y);
    setPt(lm, wristIdx, wrist.x, wrist.y);
  };

  switch (targetId) {
    case 'ap-kubi': {
      // Side profile facing RIGHT (+x): Left leg = front bent knee, Right leg = rear locked straight!
      if (quality === 'perfect') {
        // Front knee interior angle: thigh +58°, shin -6° -> interior angle = 180 - 64 = 116° (ideal 100-132!)
        placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, 58, -6, 1);
        // Rear knee straight: thigh -34°, shin -38° -> interior angle = 176° (ideal >= 160!)
        placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, -34, -38, 1);
        // Crisp low block + Hikite
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, 42, 34);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, -28, 72);
      } else {
        // Flawed: classic shallow sloppy Ap-kubi — front knee too straight (146°), rear knee bent (142°), torso leaning 27°
        placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, 32, -2, 1);
        placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, -10, -48, 1);
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, 28, 15);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, -10, 12);
      }
      break;
    }

    case 'dwit-kubi': {
      // Facing RIGHT (+x): Right leg = rear deeply bent (112°), Left leg = front micro-flexed (152°)
      if (quality === 'perfect') {
        placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, 32, -36, 1);
        placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, 46, 18, 1);
        // Double knifehand guarding block
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, 48, 122);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, 14, 96);
      } else {
        // Flawed: weight pitched forward — rear leg locked straight (170°), front knee collapsed/locked, torso leaning 28°
        placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, -22, -32, 1);
        placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, 28, 22, 1);
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, 25, 50);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, -12, 18);
      }
      break;
    }

    case 'juchum-seogi': {
      // Front facing wide horse stance!
      if (quality === 'perfect') {
        // Left thigh -62°, shin +6° -> interior angle = 112°; Right thigh +62°, shin -6° -> 112°; wide span ~64°!
        placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, -62, 6, -1);
        placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, 62, -6, 1);
        // Strong side/middle punch + Hikite
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, -85, -88);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, 28, -58);
      } else {
        // Flawed: narrow standing knees (156° / 154°, stance span ~24°)
        placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, -24, 0, -1);
        placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, 26, 0, 1);
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, -55, -20);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, 18, 10);
      }
      break;
    }

    case 'ap-chagi': {
      // Side profile kicking RIGHT (+x) with right leg; left leg grounded!
      if (quality === 'perfect') {
        placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, 6, -4, 1);
        // Kicking leg extended at 112° elevation (thigh 116°, shin 108° -> knee 172°!)
        placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, 116, 108, 1);
        // Tight Taekwondo guard
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, 22, 118);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, -18, 86);
      } else {
        // Flawed: collapsed support knee (122°), low bent kick (knee 108°, elev 54°)
        placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, 28, -30, 1);
        placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, 84, 12, 1);
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, -35, -55);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, 40, 22);
      }
      break;
    }

    case 'dollyeo-chagi': {
      // High horizontal whipping roundhouse kick!
      if (quality === 'perfect') {
        placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, -6, -8, -1);
        // High roundhouse: thigh 122°, shin 116° -> knee 174°, elevation ~119°!
        placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, 122, 116, 1);
        // Compact fighting guard (elbow ~72°)
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, 16, 124);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, -24, 90);
      } else {
        // Flawed: low bent whip (knee 110°, elev 60°), flailing straight arms (elbow 162°)
        placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, 18, -18, -1);
        placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, 92, 22, 1);
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, -68, -82);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, 58, 72);
      }
      break;
    }

    case 'yeop-chagi': {
      // Straight horizontal/high side kick piston + counter-balanced torso lean (-34°)
      if (quality === 'perfect') {
        placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, -4, -6, -1);
        // Straight piston: thigh 104°, shin 101° -> knee 177°, elevation 102°!
        placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, 104, 101, 1);
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, 12, 112);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, 30, 125);
      } else {
        // Flawed: bent kicking knee (114°), low kick (58°), stiff vertical torso (4°)
        placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, 16, -24, -1);
        placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, 88, 22, 1);
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, -48, -62);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, 42, 20);
      }
      break;
    }

    case 'olgul-makgi': {
      // Front-3/4 crisp rising block with left arm high above brow + right Hikite tight at waist!
      placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, -26, -14, -1);
      placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, 24, 14, 1);
      if (quality === 'perfect') {
        // Left arm rising high: upper -138° (up-left), forearm +146° (angled across forehead -> elbow ~104°, elevation ~166°!)
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, -138, 146);
        // Right arm tight Hikite at waist: upper +34°, forearm -78° -> elbow ~68°!
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, 34, -78);
      } else {
        // Flawed: dropped forearm in front of chest (elev ~84°, elbow 152°), hanging opposite arm (elbow 158°)
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, -68, -96);
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, 14, -8);
      }
      break;
    }

    case 'momtong-jireugi':
    default: {
      // Crisp middle straight punch (right arm extended horizontal at sternum level) + left Hikite tight at hip!
      placeLeg(lHip, POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.LEFT_HEEL, POSE_LANDMARK.LEFT_FOOT_INDEX, -24, -12, -1);
      placeLeg(rHip, POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE, POSE_LANDMARK.RIGHT_HEEL, POSE_LANDMARK.RIGHT_FOOT_INDEX, 26, 12, 1);
      if (quality === 'perfect') {
        // Right punching arm extended cleanly horizontal (upper +92°, forearm +89° -> elbow 177°, elevation 91°!)
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, 92, 89);
        // Left Hikite pulled tight to hip (upper -32°, forearm +82° -> elbow 66°!)
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, -32, 82);
      } else {
        // Flawed: bent punching arm aimed too high (elbow 112°, elev 136°), hanging opposite arm (elbow 154°)
        placeArm(rSh, POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST, 102, 170);
        placeArm(lSh, POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST, -16, 10);
      }
      break;
    }
  }

  return lm;
}

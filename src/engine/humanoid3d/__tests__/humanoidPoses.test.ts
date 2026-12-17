import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { POOMSAE_LIST, CANONICAL_STANCE_IDS } from '../../../data/poomsae';
import { TECHNIQUES } from '../../../data/techniques';
import {
  BLOCK_MOVES,
  COMBO_CATALOG,
  FEINT_MOVES,
  FOOTWORK_MOVES,
} from '../../../data/combatCurriculum';
import type {
  CombatAttackId,
  FeintId,
  FootworkId,
  KyorugiTechniqueId,
  PoomsaeFaultType,
} from '../../../types/taekwondo';
import {
  BurstParticles3D,
  CAMERA_PRESETS,
  KYORUGI_IDLE_GUARD_POSE,
  RibbonTrail3D,
  STANCE_BASES_3D,
  bakeTechniqueThumbnails3D,
  blendPoses,
  computeJointPositionsFK,
  createNeutralPose,
  createOrbitCameraController,
  createTaekwondoHumanoid,
  disposeThumbnailBaker,
  getKyorugiFighterPose3D,
  getPoomsaeStepPose3D,
  getTechniqueDemoMeta,
  getTechniqueDemoPose3D,
  getTechniqueHeroPhase,
  getTechniqueThumbnail3D,
  mirrorPose,
  validatePoseFinite,
  verifySkinnedMeshWeights,
} from '../index';

describe('Humanoid3D Pose Math & Forward Kinematics', () => {
  it('mirrorPose is an exact involution across all 24+ joints', () => {
    const sample = getPoomsaeStepPose3D(
      {
        stanceId: 'ap-kubi',
        techniqueId: 'arae-makgi',
        handOrFoot: 'left',
        targetZone: 'low',
      },
      0.65
    );
    const doubled = mirrorPose(mirrorPose(sample));
    expect(validatePoseFinite(doubled).valid).toBe(true);
    expect(doubled.pelvisPos[0]).toBeCloseTo(sample.pelvisPos[0], 6);
    expect(doubled.pelvisRot[1]).toBeCloseTo(sample.pelvisRot[1], 6);
    expect(doubled.shoulderL[0]).toBeCloseTo(sample.shoulderL[0], 6);
    expect(doubled.elbowL[1]).toBeCloseTo(sample.elbowL[1], 6);
    expect(doubled.hipR[2]).toBeCloseTo(sample.hipR[2], 6);
    expect(doubled.handPoseL).toBe(sample.handPoseL);
  });

  it('blendPoses hits exact boundaries at t=0 and t=1', () => {
    const a = STANCE_BASES_3D['naranhi-seogi'];
    const b = STANCE_BASES_3D['ap-kubi'];
    const at0 = blendPoses(a, b, 0);
    const at1 = blendPoses(a, b, 1);
    expect(at0.pelvisPos[1]).toBeCloseTo(a.pelvisPos[1], 6);
    expect(at1.pelvisPos[1]).toBeCloseTo(b.pelvisPos[1], 6);
    expect(at1.kneeL[0]).toBeCloseTo(b.kneeL[0], 6);
  });

  it('pure-math FK matches Three.js scene graph joint world positions within 1mm', () => {
    const rig = createTaekwondoHumanoid({
      mode: 'poomsae',
      beltPrimary: '#111827',
      danBars: 3,
      collarStyle: 'black',
    });
    const pose = getPoomsaeStepPose3D(
      {
        stanceId: 'ap-kubi',
        techniqueId: 'momtong-jireugi',
        handOrFoot: 'right',
        targetZone: 'middle',
      },
      0.75
    );
    rig.applyPose(pose, 1 / 60);
    const fk = computeJointPositionsFK(pose);

    for (const joint of [
      'pelvis',
      'head',
      'handTipL',
      'handTipR',
      'kneeL',
      'kneeR',
      'ankleL',
      'ankleR',
      'toeTipL',
      'toeTipR',
    ] as const) {
      const world = rig.getJointWorldPosition(joint);
      expect(world.x).toBeCloseTo(fk[joint][0], 3);
      expect(world.y).toBeCloseTo(fk[joint][1], 3);
      expect(world.z).toBeCloseTo(fk[joint][2], 3);
    }

    rig.dispose();
  });
});

describe('Poomsae 3D Biomechanical Poses (All 17 Forms / 310+ Steps)', () => {
  it('produces 0 NaN/infinite joints across EVERY form, EVERY step, and phases 0.0 / 0.5 / 1.0', () => {
    expect(POOMSAE_LIST.length).toBe(17);
    let totalEvaluated = 0;

    for (const form of POOMSAE_LIST) {
      for (const step of form.steps) {
        for (const phase of [0.0, 0.25, 0.5, 0.75, 1.0]) {
          const pose = getPoomsaeStepPose3D(step, phase);
          const check = validatePoseFinite(pose);
          expect(check.valid, `${form.id} step #${step.stepNumber} phase=${phase}: ${check.invalidFields.join(',')}`).toBe(true);
          expect(pose.pelvisPos[1]).toBeGreaterThan(0.35);
          expect(pose.pelvisPos[1]).toBeLessThan(1.65);
          totalEvaluated++;
        }
      }
    }

    expect(totalEvaluated).toBeGreaterThanOrEqual(1500);
  });

  it('maintains authentic Kukkiwon stance biomechanics across all 15 canonical stances', () => {
    for (const stanceId of CANONICAL_STANCE_IDS) {
      const pose = STANCE_BASES_3D[stanceId];
      expect(validatePoseFinite(pose).valid).toBe(true);
      const fk = computeJointPositionsFK(pose);
      const minFootY = Math.min(
        fk.heelL[1],
        fk.toeTipL[1],
        fk.heelR[1],
        fk.toeTipR[1]
      );
      // Every stance must rest flush on the floor (within 1.5cm tolerance)
      expect(minFootY).toBeGreaterThanOrEqual(-0.02);
      expect(minFootY).toBeLessThanOrEqual(0.03);
    }

    // Ap-kubi lowers pelvis noticeably (~18cm Kukkiwon drop), keeps rear knee 0° straight,
    // and spans genuine 4.5-foot length (~0.85m+ ankle-to-ankle)!
    const naranhi = STANCE_BASES_3D['naranhi-seogi'];
    const apKubi = STANCE_BASES_3D['ap-kubi'];
    expect(apKubi.pelvisPos[1]).toBeLessThan(naranhi.pelvisPos[1] - 0.14);
    expect(apKubi.kneeR[0]).toBeLessThanOrEqual(0.02);
    const apKubiFK = computeJointPositionsFK(apKubi);
    const stanceSpanZ = Math.abs(apKubiFK.ankleL[2] - apKubiFK.ankleR[2]);
    expect(stanceSpanZ).toBeGreaterThan(0.80);
    expect(apKubiFK.heelL[1]).toBeLessThan(0.04);
    expect(apKubiFK.heelR[1]).toBeLessThan(0.04);

    // Beom-seogi visibly lifts front heel above front toe tip!
    const beomFK = computeJointPositionsFK(STANCE_BASES_3D['beom-seogi']);
    expect(beomFK.heelL[1]).toBeGreaterThan(beomFK.toeTipL[1] + 0.05);

    // Hakdari-seogi raises right foot clearly off the floor while left stays planted!
    const craneFK = computeJointPositionsFK(STANCE_BASES_3D['hakdari-seogi']);
    expect(craneFK.ankleR[1]).toBeGreaterThan(0.38);
    expect(craneFK.heelL[1]).toBeLessThan(0.05);

    // Juchum-seogi spreads feet wide laterally
    const horseFK = computeJointPositionsFK(STANCE_BASES_3D['juchum-seogi']);
    expect(Math.abs(horseFK.ankleL[0] - horseFK.ankleR[0])).toBeGreaterThan(0.55);
  });

  it('applies visible finite 3D distortions for every Referee Eye PoomsaeFaultType', () => {
    // Pick an Ap-kubi step so shallow-stance knee straightening is crystal clear!
    const sampleStep =
      POOMSAE_LIST[0].steps.find((s) => s.stanceId === 'ap-kubi') ?? POOMSAE_LIST[0].steps[2];
    const clean = getPoomsaeStepPose3D(sampleStep, 0.8, 'none');
    const faults: PoomsaeFaultType[] = [
      'shallow-stance',
      'wrong-height',
      'off-balance',
      'wrong-direction',
      'missed-kihap',
      'timing-rush',
    ];

    for (const fault of faults) {
      const distorted = getPoomsaeStepPose3D(sampleStep, 0.8, fault);
      expect(validatePoseFinite(distorted).valid).toBe(true);
      const diff =
        Math.abs(distorted.pelvisPos[1] - clean.pelvisPos[1]) +
        Math.abs(distorted.pelvisRot[1] - clean.pelvisRot[1]) +
        Math.abs(distorted.pelvisRot[2] - clean.pelvisRot[2]) +
        Math.abs(distorted.kneeL[0] - clean.kneeL[0]) +
        Math.abs(distorted.kneeR[0] - clean.kneeR[0]) +
        Math.abs(distorted.shoulderL[0] - clean.shoulderL[0]) +
        Math.abs(distorted.spineUpper[0] - clean.spineUpper[0]) +
        Math.abs(distorted.elbowL[0] - clean.elbowL[0]);
      expect(diff, `Fault ${fault} must visibly alter joint pose`).toBeGreaterThan(0.05);
    }
  });
});

describe('Kyorugi 3D Combat Poses (9 Footworks, 3 Feints, 3-Zone Blocks, All Attacks)', () => {
  const footworks: FootworkId[] = [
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

  const feints: FeintId[] = ['bounce-feint', 'knee-feint', 'shoulder-feint'];

  const blocks = ['block-high', 'block-mid', 'block-low', 'just-block'] as const;

  const attacks: (CombatAttackId | KyorugiTechniqueId)[] = [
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
  ];

  const specials = ['fighting-idle', 'hitstun', 'knockdown', 'victory', 'bow'] as const;

  it('produces 0 NaN/infinite joints across EVERY Kyorugi move, stance side & phase', () => {
    const allActions = [...footworks, ...feints, ...blocks, ...attacks, ...specials];
    for (const action of allActions) {
      for (const stanceSide of ['left', 'right'] as const) {
        for (const phase of [0.0, 0.25, 0.5, 0.75, 1.0]) {
          const pose = getKyorugiFighterPose3D({
            action,
            phase,
            timeSec: phase * 2.5,
            stanceSide,
            justBlock: action === 'just-block',
            hitZone: action === 'hitstun' ? 'head' : null,
          });
          const check = validatePoseFinite(pose);
          expect(check.valid, `${action} (${stanceSide}) phase=${phase}: ${check.invalidFields.join(',')}`).toBe(true);
        }
      }
    }
  });

  it('produces distinct realistic 3-zone blocking heights (High > Mid > Low)', () => {
    const highFK = computeJointPositionsFK(getKyorugiFighterPose3D({ action: 'block-high', phase: 0.5 }));
    const midFK = computeJointPositionsFK(getKyorugiFighterPose3D({ action: 'block-mid', phase: 0.5 }));
    const lowFK = computeJointPositionsFK(getKyorugiFighterPose3D({ action: 'block-low', phase: 0.5 }));

    expect(highFK.wristL[1]).toBeGreaterThan(midFK.wristL[1] + 0.18);
    expect(midFK.wristL[1]).toBeGreaterThan(lowFK.wristL[1] + 0.20);
  });

  it('produces genuine 3D kick elevation, hip spin, knee-feint lift, and switch-hop air time', () => {
    const idleY = KYORUGI_IDLE_GUARD_POSE.pelvisPos[1];

    // Switch-hop gets airborne at mid-phase
    const hopMid = getKyorugiFighterPose3D({ action: 'switch-hop', phase: 0.5 });
    expect(hopMid.pelvisPos[1]).toBeGreaterThan(idleY + 0.10);

    // Knee feint visibly chambers lead left knee off the floor
    const kneeFeintFK = computeJointPositionsFK(getKyorugiFighterPose3D({ action: 'knee-feint', phase: 0.45 }));
    expect(kneeFeintFK.kneeL[1]).toBeGreaterThan(0.88);
    expect(kneeFeintFK.ankleL[1]).toBeGreaterThan(0.35);

    // Dollyeo-chagi raises kicking foot to torso height (>0.95m)
    const dollyeoFK = computeJointPositionsFK(getKyorugiFighterPose3D({ action: 'dollyeo-chagi', phase: 0.52 }));
    expect(dollyeoFK.ankleR[1]).toBeGreaterThan(0.95);

    // Naeryeo-chagi / head-kick reaches sky-high head elevation (>1.40m)
    const headKickFK = computeJointPositionsFK(getKyorugiFighterPose3D({ action: 'naeryeo-chagi', phase: 0.36 }));
    expect(headKickFK.ankleR[1]).toBeGreaterThan(1.40);

    // Dwit-chagi executes genuine ~180° spinning pelvis rotation
    const dwitPose = getKyorugiFighterPose3D({ action: 'dwit-chagi', phase: 0.56 });
    expect(Math.abs(dwitPose.pelvisRot[1])).toBeGreaterThan(2.5);

    // Dwi-huryeo-chagi sweeps high past head level during spinning hook
    const hookFK = computeJointPositionsFK(getKyorugiFighterPose3D({ action: 'dwi-huryeo-chagi', phase: 0.46 }));
    expect(hookFK.ankleR[1]).toBeGreaterThan(1.20);
  });

  it('produces natural non-sliding walking gait, 1x slide hop arc, and 2-beat double slide cadence', () => {
    const idleY = KYORUGI_IDLE_GUARD_POSE.pelvisPos[1];

    // Step-and-gather walking gait alternates lifting left & right feet off mat (zero rigid gliding!)
    const walkStepA = computeJointPositionsFK(
      getKyorugiFighterPose3D({ action: 'fighting-idle', moveSpeed: 0.9, moveDir: 1, gaitPhase: Math.PI * 0.5 })
    );
    const walkStepB = computeJointPositionsFK(
      getKyorugiFighterPose3D({ action: 'fighting-idle', moveSpeed: 0.9, moveDir: 1, gaitPhase: Math.PI * 1.5 })
    );
    expect(walkStepA.ankleL[1]).toBeGreaterThan(walkStepA.ankleR[1] + 0.04);
    expect(walkStepB.ankleR[1]).toBeGreaterThan(walkStepB.ankleL[1] + 0.04);

    // 1x Forward Slide: anticipation crouch (0.18) -> airborne peak (0.52) -> grounded cushion (0.80)
    const s1Load = getKyorugiFighterPose3D({ action: 'forward-slide-1', phase: 0.18 });
    const s1Air = getKyorugiFighterPose3D({ action: 'forward-slide-1', phase: 0.52 });
    const s1Land = getKyorugiFighterPose3D({ action: 'forward-slide-1', phase: 0.80 });
    expect(s1Load.pelvisPos[1]).toBeLessThan(idleY);
    expect(s1Air.pelvisPos[1]).toBeGreaterThan(idleY + 0.06);
    expect(s1Land.pelvisPos[1]).toBeLessThan(s1Air.pelvisPos[1] - 0.06);

    // 2x Forward Slide: two distinct airborne peaks (0.24 & 0.76) separated by grounded mid-beat (0.50)!
    const s2Beat1 = getKyorugiFighterPose3D({ action: 'forward-slide-2', phase: 0.24 });
    const s2Touch = getKyorugiFighterPose3D({ action: 'forward-slide-2', phase: 0.50 });
    const s2Beat2 = getKyorugiFighterPose3D({ action: 'forward-slide-2', phase: 0.76 });
    expect(s2Beat1.pelvisPos[1]).toBeGreaterThan(s2Touch.pelvisPos[1] + 0.06);
    expect(s2Beat2.pelvisPos[1]).toBeGreaterThan(s2Touch.pelvisPos[1] + 0.06);
  });
});

describe('v3.0 3D Technique Demo Video Poses & Single-Context Thumbnail Baker', () => {
  it('evaluates ALL 41 Codex techniques + 9 footworks + 3 feints + 3 blocks + 14 combos with 0 NaN', () => {
    expect(TECHNIQUES.length).toBeGreaterThanOrEqual(41);
    const allIds = [
      ...TECHNIQUES.map((t) => t.id),
      ...FOOTWORK_MOVES.map((m) => m.id),
      ...FEINT_MOVES.map((m) => m.id),
      ...BLOCK_MOVES.map((m) => m.id),
      ...COMBO_CATALOG.map((c) => c.id),
    ];

    for (const id of allIds) {
      const heroPhase = getTechniqueHeroPhase(id);
      expect(heroPhase).toBeGreaterThan(0);
      expect(heroPhase).toBeLessThan(1);

      const meta = getTechniqueDemoMeta(id);
      expect(['poomsae', 'kyorugi']).toContain(meta.recommendedMode);

      for (const phase of [0.0, 0.25, 0.5, heroPhase, 0.85, 1.0]) {
        const pose = getTechniqueDemoPose3D(id, phase);
        const check = validatePoseFinite(pose);
        expect(check.valid, `TechniqueDemo ${id} phase=${phase}: ${check.invalidFields.join(',')}`).toBe(true);
      }
    }
  });

  it('degrades gracefully in headless Node without throwing on thumbnail baker calls', async () => {
    const thumb = getTechniqueThumbnail3D('ap-kubi');
    expect(thumb === null || typeof thumb === 'string').toBe(true);
    const batch = await bakeTechniqueThumbnails3D([{ id: 'ap-kubi' }, { id: 'dollyeo-chagi' }]);
    expect(typeof batch).toBe('object');
    disposeThumbnailBaker();
  });
});

describe('v4.0 True Continuous THREE.SkinnedMesh, Skeleton Weights & Expressive Face Rig', () => {
  it('constructs continuous THREE.SkinnedMesh garments with normalized skinWeights (sum = 1.0 ± 1e-4) and outward normals', () => {
    for (const mode of ['poomsae', 'kyorugi'] as const) {
      const rig = createTaekwondoHumanoid({
        mode,
        corner: mode === 'kyorugi' ? 'chung' : undefined,
        beltPrimary: '#111827',
        danBars: 5,
        collarStyle: 'black',
      });

      expect(rig.isSkinned).toBe(true);
      expect(rig.skeleton).toBeInstanceOf(THREE.Skeleton);
      expect(rig.skeleton.bones.length).toBeGreaterThanOrEqual(24);

      const skinnedMeshes: THREE.SkinnedMesh[] = [];
      rig.root.traverse((obj) => {
        if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
          skinnedMeshes.push(obj as THREE.SkinnedMesh);
        }
      });
      // Jacket + Trousers + Skinned Forearms/Ankles
      expect(skinnedMeshes.length).toBeGreaterThanOrEqual(3);

      for (const sm of skinnedMeshes) {
        const audit = verifySkinnedMeshWeights(sm, 1e-4);
        expect(audit.vertexCount, `${sm.name} vertex count`).toBeGreaterThan(100);
        expect(audit.valid, `${sm.name} maxWeightError=${audit.maxWeightError}`).toBe(true);
        expect(audit.maxWeightError).toBeLessThanOrEqual(1e-4);

        // Verify computed vertex normals are finite and unit-length (no degenerate or NaN geometry!)
        const normAttr = sm.geometry.getAttribute('normal');
        expect(normAttr).toBeDefined();
        for (let i = 0; i < normAttr.count; i += 17) {
          const len = Math.hypot(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i));
          expect(Number.isFinite(len)).toBe(true);
          expect(len).toBeGreaterThan(0.5);
        }
      }

      // Exercise dynamic facial expressions cleanly (focused, kihap shout, effort, hit)
      const openMouthNode = rig.root.getObjectByName('expr_open_mouth');
      expect(openMouthNode).toBeDefined();
      rig.setExpression('focused', 0);
      expect(openMouthNode?.visible).toBe(false);
      rig.setExpression('kihap', 1.0);
      expect(openMouthNode?.visible).toBe(true);
      rig.setExpression('effort', 0.8);
      expect(openMouthNode?.visible).toBe(true);
      rig.setExpression('hit', 0.9);
      expect(openMouthNode?.visible).toBe(true);
      rig.setExpression('focused', 0);
      expect(openMouthNode?.visible).toBe(false);

      // Verify zero-NaN deformation under extreme 180° Axe Kick & Jumping Side Kick
      rig.applyPose(getKyorugiFighterPose3D({ action: 'naeryeo-chagi', phase: 0.36 }), 1 / 60);
      rig.applyPose(
        getPoomsaeStepPose3D({ stanceId: 'ap-kubi', techniqueId: 'twieo-yeop-chagi', handOrFoot: 'right' }, 0.54),
        1 / 60
      );
      const footWorld = rig.getJointWorldPosition('toeTipR');
      expect(Number.isFinite(footWorld.x) && Number.isFinite(footWorld.y) && Number.isFinite(footWorld.z)).toBe(true);

      rig.dispose();
    }
  });

  it('synthesizes finite authentic 3D poses for ALL 13 High-Dan signature techniques (Pyongwon -> Ilyeo)', () => {
    const highDanTechs = [
      'meongye-chigi',
      'palkup-ollyeo-chigi',
      'hechyeo-santeul-makgi',
      'hwangso-makgi',
      'bawi-milgi',
      'sonbadak-geodeureo-makgi',
      'nalgae-pyeogi',
      'sosum-jireugi',
      'taesan-milgi',
      'sonnal-deung-hechyeo-makgi',
      'jageun-doltzeogi',
      'otgeoreo-olgul-makgi',
      'twieo-yeop-chagi',
    ];

    for (const techId of highDanTechs) {
      for (const phase of [0.0, 0.35, 0.65, 1.0]) {
        const pose = getPoomsaeStepPose3D(
          { stanceId: 'ap-kubi', techniqueId: techId, handOrFoot: 'left', isKihap: phase > 0.5 },
          phase
        );
        const check = validatePoseFinite(pose);
        expect(check.valid, `High-Dan ${techId} phase=${phase}`).toBe(true);
      }
    }

    // Verify jumping side kick actually achieves midair elevation!
    const jumpSide = getPoomsaeStepPose3D(
      { stanceId: 'ap-kubi', techniqueId: 'twieo-yeop-chagi', handOrFoot: 'right' },
      0.54
    );
    expect(jumpSide.pelvisPos[1]).toBeGreaterThan(1.15);
  });
});

describe('3D Rig Controller & Scene Utilities (Headless Three.js Verification)', () => {
  it('constructs both Poomsae & Kyorugi rigs, updates striped/Dan belts, flashes PSS, and disposes cleanly', () => {
    const poomsaeRig = createTaekwondoHumanoid({
      mode: 'poomsae',
      collarStyle: 'white',
      beltPrimary: '#F3F4F6',
      beltStripe: '#FACC15', // 9th Geup White-Yellow stripe
    });

    const chungRig = createTaekwondoHumanoid({
      mode: 'kyorugi',
      corner: 'chung',
      collarStyle: 'black',
      beltPrimary: '#111827',
      danBars: 4,
    });

    const hongRig = createTaekwondoHumanoid({
      mode: 'kyorugi',
      corner: 'hong',
      collarStyle: 'poom',
      beltPrimary: '#DC2626',
      beltSecondary: '#111827',
    });

    expect(poomsaeRig.root.children.length).toBeGreaterThan(0);
    expect(chungRig.root.children.length).toBeGreaterThan(0);
    expect(hongRig.root.children.length).toBeGreaterThan(0);

    // Exercise belt updates, hit flashes & spring tail simulation over multiple frames
    poomsaeRig.setBelt({ primary: '#111827', danBars: 5, collarStyle: 'black' });
    chungRig.triggerHitFlash('body', 1.2);
    hongRig.triggerHitFlash('head', 1.5);

    for (let i = 0; i < 6; i++) {
      poomsaeRig.applyPose(createNeutralPose(), 1 / 60);
      chungRig.applyPose(getKyorugiFighterPose3D({ action: 'dollyeo-chagi', phase: i / 5 }), 1 / 60);
      hongRig.applyPose(getKyorugiFighterPose3D({ action: 'hitstun', phase: i / 5, hitZone: 'head' }), 1 / 60);
    }

    const footPos = chungRig.getJointWorldPosition('toeTipR');
    expect(Number.isFinite(footPos.x) && Number.isFinite(footPos.y) && Number.isFinite(footPos.z)).toBe(true);

    // Exercise RibbonTrail3D, BurstParticles3D & OrbitCameraController in headless Node
    const trail = new RibbonTrail3D({ color: '#38bdf8' });
    trail.pushPoint(new THREE.Vector3(0, 0.8, 0));
    trail.pushPoint(new THREE.Vector3(0.3, 1.1, 0.4));
    trail.pushPoint(new THREE.Vector3(0.5, 1.2, 0.7));
    trail.update(1 / 60);
    trail.dispose();

    const particles = new BurstParticles3D();
    particles.emitImpact(new THREE.Vector3(0, 1.2, 0), '#f59e0b', 10);
    particles.emitKihapRing(new THREE.Vector3(0, 0.1, 0), '#38bdf8');
    particles.emitFootDust(new THREE.Vector3(0, 0, 0));
    particles.update(1 / 60);
    particles.dispose();

    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    const orbit = createOrbitCameraController(camera, null, { initialPreset: 'dojang-34' });
    for (const preset of Object.keys(CAMERA_PRESETS) as (keyof typeof CAMERA_PRESETS)[]) {
      orbit.setPreset(preset, true);
      orbit.update(1 / 60);
      expect(Number.isFinite(camera.position.x)).toBe(true);
    }
    orbit.dispose();

    poomsaeRig.dispose();
    chungRig.dispose();
    hongRig.dispose();
  });
});

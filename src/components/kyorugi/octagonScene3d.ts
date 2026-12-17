import * as THREE from 'three';
import type { FacialExpression } from '../../types/taekwondo';
import type {
  BeltAppearanceUpdate,
  CameraPreset,
  HumanoidPose3D,
  HumanoidRigController,
  KyorugiPoseParams,
} from '../../engine/humanoid3d/types';
import { createTaekwondoHumanoid } from '../../engine/humanoid3d/buildHumanoidMesh';
import { getKyorugiFighterPose3D } from '../../engine/humanoid3d/kyorugiPoses3d';
import { blendPoses, clonePose } from '../../engine/humanoid3d/poseMath';
import {
  BurstParticles3D,
  createManagedRenderer,
  createOrbitCameraController,
  RibbonTrail3D,
  type ManagedRendererController,
  type OrbitCameraController,
} from '../../engine/humanoid3d/sceneUtils';

export interface OctagonFighterRenderInput {
  x: number;
  z: number;
  facing: 1 | -1;
  stanceSide: 'left' | 'right';
  action: string;
  phase: number;
  blockZone: 'high' | 'mid' | 'low' | null;
  justBlock?: boolean;
  feint?: 'bounce-feint' | 'knee-feint' | 'shoulder-feint' | null;
  footwork?: string | null;
  hitZone?: 'head' | 'body' | null;
  hitFlashTimer?: number;
  moveSpeed?: number;
  lateralSpeed?: number;
  gaitPhase?: number;
  moveDir?: number;
  footworkSubBeat?: number;
  staminaRatio?: number;
}

export interface Octagon3DSceneState {
  simTime: number;
  chung: OctagonFighterRenderInput;
  hong: OctagonFighterRenderInput;
  screenShake?: number;
  showDistanceRings?: boolean;
  /** True when scrubbing static replay frames (disables cross-fade lag on manual scrub) */
  isReplayScrub?: boolean;
  footPlantTrigger?: {
    id: number;
    x: number;
    z: number;
    intensity: number;
  } | null;
  impactTrigger?: {
    id: number;
    x: number;
    y: number;
    z: number;
    defender: 'chung' | 'hong';
    targetZone: 'head' | 'body';
    color: string;
    isRing?: boolean;
  } | null;
}

export interface Octagon3DController {
  readonly isFallback: boolean;
  update: (state: Octagon3DSceneState, dt: number) => void;
  setCameraPreset: (preset: CameraPreset, instant?: boolean) => void;
  setChungBelt: (belt: BeltAppearanceUpdate) => void;
  setOrbitEnabled: (enabled: boolean) => void;
  dispose: () => void;
}

function createOctagonShape(apothem: number): THREE.Shape {
  const k = apothem * (Math.SQRT2 - 1);
  const pts: Array<[number, number]> = [
    [-k, -apothem],
    [k, -apothem],
    [apothem, -k],
    [apothem, k],
    [k, apothem],
    [-k, apothem],
    [-apothem, k],
    [-apothem, -k],
  ];
  const shape = new THREE.Shape();
  pts.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  return shape;
}

function createOctagonLoopPoints(apothem: number, y: number): THREE.Vector3[] {
  const k = apothem * (Math.SQRT2 - 1);
  const raw: Array<[number, number]> = [
    [-k, -apothem],
    [k, -apothem],
    [apothem, -k],
    [apothem, k],
    [k, apothem],
    [-k, apothem],
    [-apothem, k],
    [-apothem, -k],
    [-k, -apothem],
  ];
  return raw.map(([x, z]) => new THREE.Vector3(x, y, z));
}

function createEvaMatTexture(baseHex: string, gridHex: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  try {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle EVA diamond foam grain
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let y = 0; y < 256; y += 8) {
      for (let x = (y % 16 === 0 ? 0 : 4); x < 256; x += 8) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // 1m interlocking EVA tile seams
    ctx.strokeStyle = gridHex;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 254, 254);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  } catch {
    return null;
  }
}

function buildOlympicStadiumAndMat(scene: THREE.Scene): {
  boundaryGlowMat: THREE.LineBasicMaterial;
  distanceRingsGroup: THREE.Group;
  distanceLinkLine: THREE.Line;
  disposeArena: () => void;
} {
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. AAA Broadcast 3-Point Lighting Rig (Warm Overhead Key + Chung/Hong Sculpted Rim + Mat Bounce)
  const hemi = new THREE.HemisphereLight(0xdce8ff, 0x1a2642, 1.05);
  scene.add(hemi);

  const mainKey = new THREE.DirectionalLight(0xfff6e8, 2.15);
  mainKey.position.set(2.4, 9.4, 5.8);
  mainKey.castShadow = true;
  mainKey.shadow.mapSize.set(2048, 2048);
  mainKey.shadow.camera.near = 2;
  mainKey.shadow.camera.far = 22;
  const d = 5.4;
  mainKey.shadow.camera.left = -d;
  mainKey.shadow.camera.right = d;
  mainKey.shadow.camera.top = d;
  mainKey.shadow.camera.bottom = -d;
  mainKey.shadow.bias = -0.00045;
  scene.add(mainKey);

  // Sculpted Chung Cobalt & Hong Crimson Rim Spotlights (highlight hair, shoulders & quilted Hogu!)
  const chungRim = new THREE.SpotLight(0x4c8dff, 28, 20, Math.PI * 0.34, 0.52, 1.15);
  chungRim.position.set(-5.8, 4.8, -3.2);
  chungRim.target.position.set(-0.6, 1.0, 0);
  scene.add(chungRim, chungRim.target);

  const hongRim = new THREE.SpotLight(0xff5a67, 28, 20, Math.PI * 0.34, 0.52, 1.15);
  hongRim.position.set(5.8, 4.8, -3.2);
  hongRim.target.position.set(0.6, 1.0, 0);
  scene.add(hongRim, hongRim.target);

  // Subtle crisp overhead rim & warm floor-bounce fill
  const backFill = new THREE.DirectionalLight(0xe4f0ff, 0.85);
  backFill.position.set(0, 4.8, -6.8);
  scene.add(backFill);

  const matBounce = new THREE.PointLight(0x93c5fd, 1.35, 11, 1.6);
  matBounce.position.set(0, 0.55, 1.4);
  scene.add(matBounce);

  // 2. Outer Stadium Floor & Raised Platform Skirt
  const arenaFloorGeo = new THREE.CircleGeometry(24, 48);
  const arenaFloorMat = new THREE.MeshStandardMaterial({
    color: 0x060a14,
    roughness: 0.92,
    metalness: 0.12,
  });
  const arenaFloor = new THREE.Mesh(arenaFloorGeo, arenaFloorMat);
  arenaFloor.rotation.x = -Math.PI * 0.5;
  arenaFloor.position.y = -0.22;
  scene.add(arenaFloor);
  disposables.push(arenaFloorGeo, arenaFloorMat);

  // Raised octagonal stage base (4.65m apothem)
  const stageShape = createOctagonShape(4.65);
  const stageGeo = new THREE.ExtrudeGeometry(stageShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  stageGeo.rotateX(Math.PI * 0.5);
  const stageMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.55,
    metalness: 0.35,
  });
  const stageMesh = new THREE.Mesh(stageGeo, stageMat);
  // Top bevel sits at local y = +0.02; placing at -0.032 puts stage top cleanly at y = -0.012
  stageMesh.position.y = -0.032;
  stageMesh.receiveShadow = true;
  scene.add(stageMesh);
  disposables.push(stageGeo, stageMat);

  // 3. Official 8m × 8m Crimson Red Outer Warning Zone (4.0m apothem)
  const redTex = createEvaMatTexture('#b91c1c', 'rgba(255,255,255,0.08)');
  const redShape = createOctagonShape(4.0);
  const redGeo = new THREE.ShapeGeometry(redShape);
  redGeo.rotateX(-Math.PI * 0.5);
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    map: redTex ?? undefined,
    roughness: 0.78,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const redMatMesh = new THREE.Mesh(redGeo, redMat);
  redMatMesh.position.y = 0.001;
  redMatMesh.receiveShadow = true;
  scene.add(redMatMesh);
  disposables.push(redGeo, redMat);
  if (redTex) disposables.push(redTex);

  // 4. Official Royal Blue Inner Contest Octagon (3.2m apothem)
  const blueTex = createEvaMatTexture('#1d4ed8', 'rgba(255,255,255,0.09)');
  const blueShape = createOctagonShape(3.2);
  const blueGeo = new THREE.ShapeGeometry(blueShape);
  blueGeo.rotateX(-Math.PI * 0.5);
  const blueMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    map: blueTex ?? undefined,
    roughness: 0.74,
    metalness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const blueMatMesh = new THREE.Mesh(blueGeo, blueMat);
  blueMatMesh.position.y = 0.006;
  blueMatMesh.receiveShadow = true;
  scene.add(blueMatMesh);
  disposables.push(blueGeo, blueMat);
  if (blueTex) disposables.push(blueTex);

  // Crisp white inner & outer boundary perimeter loops
  const innerLineGeo = new THREE.BufferGeometry().setFromPoints(
    createOctagonLoopPoints(3.2, 0.014)
  );
  const innerLineMat = new THREE.LineBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.65,
  });
  scene.add(new THREE.Line(innerLineGeo, innerLineMat));
  disposables.push(innerLineGeo, innerLineMat);

  const boundaryLineGeo = new THREE.BufferGeometry().setFromPoints(
    createOctagonLoopPoints(4.0, 0.015)
  );
  const boundaryGlowMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
  });
  scene.add(new THREE.Line(boundaryLineGeo, boundaryGlowMat));
  disposables.push(boundaryLineGeo, boundaryGlowMat);

  // Center Olympic Octagon Ring & Starting Marks (Chung -1.2m / Hong +1.2m)
  const centerRingGeo = new THREE.RingGeometry(0.86, 0.93, 48);
  const centerRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const centerRing = new THREE.Mesh(centerRingGeo, centerRingMat);
  centerRing.rotation.x = -Math.PI * 0.5;
  centerRing.position.y = 0.011;
  scene.add(centerRing);
  disposables.push(centerRingGeo, centerRingMat);

  const markGeo = new THREE.PlaneGeometry(0.11, 0.92);
  const chungMarkMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const hongMarkMat = new THREE.MeshBasicMaterial({
    color: 0xfca5a5,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const chungMark = new THREE.Mesh(markGeo, chungMarkMat);
  chungMark.rotation.x = -Math.PI * 0.5;
  chungMark.position.set(-1.2, 0.012, 0);
  const hongMark = new THREE.Mesh(markGeo, hongMarkMat);
  hongMark.rotation.x = -Math.PI * 0.5;
  hongMark.position.set(1.2, 0.012, 0);
  scene.add(chungMark, hongMark);
  disposables.push(markGeo, chungMarkMat, hongMarkMat);

  // 5. Olympic Stadium LED Perimeter Wall & Overhead Lighting Truss
  const wallGeo = new THREE.CylinderGeometry(11.5, 11.5, 1.4, 32, 1, true);
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x0b1222,
    roughness: 0.85,
    side: THREE.BackSide,
  });
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.y = 0.55;
  scene.add(wall);
  disposables.push(wallGeo, wallMat);

  // Illuminated Gold / Chung / Hong LED Stadium Accent Ring
  const ledRingGeo = new THREE.TorusGeometry(11.2, 0.045, 8, 64);
  const ledRingMat = new THREE.MeshBasicMaterial({
    color: 0xf0b93a,
    transparent: true,
    opacity: 0.45,
  });
  const ledRing = new THREE.Mesh(ledRingGeo, ledRingMat);
  ledRing.rotation.x = Math.PI * 0.5;
  ledRing.position.y = 1.25;
  scene.add(ledRing);
  disposables.push(ledRingGeo, ledRingMat);

  // Overhead Lighting Truss Octagon
  const trussGeo = new THREE.TorusGeometry(4.8, 0.07, 6, 8);
  const trussMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.75,
    roughness: 0.3,
  });
  const truss = new THREE.Mesh(trussGeo, trussMat);
  truss.rotation.x = Math.PI * 0.5;
  truss.position.y = 6.2;
  scene.add(truss);
  disposables.push(trussGeo, trussMat);

  // Volumetric translucent spotlight cones
  const coneGeo = new THREE.ConeGeometry(2.8, 6.2, 24, 1, true);
  const coneColors = [0x3b82f6, 0xf8fafc, 0xef4444];
  const coneXs = [-2.4, 0, 2.4];
  coneXs.forEach((cx, idx) => {
    const cMat = new THREE.MeshBasicMaterial({
      color: coneColors[idx],
      transparent: true,
      opacity: idx === 1 ? 0.045 : 0.038,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(coneGeo, cMat);
    cone.position.set(cx, 3.1, -0.4);
    scene.add(cone);
    disposables.push(cMat);
  });
  disposables.push(coneGeo);

  // 6. Live 3D Floor Distance-Zone Rings (Clinch 0.72m / Close 1.24m / Mid Sweet-Spot 1.72m)
  const distanceRingsGroup = new THREE.Group();
  const ringSpecs = [
    { r: 0.72, color: 0xf59e0b, opacity: 0.28 },
    { r: 1.24, color: 0x38bdf8, opacity: 0.28 },
    { r: 1.72, color: 0x10b981, opacity: 0.34 },
  ];
  for (const rs of ringSpecs) {
    const rGeo = new THREE.RingGeometry(rs.r - 0.022, rs.r + 0.022, 48);
    const rMat = new THREE.MeshBasicMaterial({
      color: rs.color,
      transparent: true,
      opacity: rs.opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(rGeo, rMat);
    rMesh.rotation.x = -Math.PI * 0.5;
    rMesh.position.y = 0.018;
    distanceRingsGroup.add(rMesh);
    disposables.push(rGeo, rMat);
  }
  scene.add(distanceRingsGroup);

  // Dynamic laser floor line connecting Chung & Hong
  const linkGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-1.2, 0.02, 0),
    new THREE.Vector3(1.2, 0.02, 0),
  ]);
  const linkMat = new THREE.LineBasicMaterial({
    color: 0xf0b93a,
    transparent: true,
    opacity: 0.65,
  });
  const distanceLinkLine = new THREE.Line(linkGeo, linkMat);
  scene.add(distanceLinkLine);
  disposables.push(linkGeo, linkMat);

  return {
    boundaryGlowMat,
    distanceRingsGroup,
    distanceLinkLine,
    disposeArena: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/**
 * Creates a fully managed Three.js 3D Olympic Kyorugi Octagon arena scene.
 */
export function createOctagon3DScene(
  container: HTMLElement,
  options: {
    initialPreset?: CameraPreset;
    chungBelt?: BeltAppearanceUpdate;
    hongDanBars?: number;
    orbitEnabled?: boolean;
  } = {}
): Octagon3DController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060a14);
  scene.fog = new THREE.FogExp2(0x060a14, 0.032);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 60);

  const managed: ManagedRendererController = createManagedRenderer(container, {
    antialias: true,
    exposure: 1.15,
    maxPixelRatio: 2,
    shadows: true,
    onResize: (w, h) => {
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    },
  });

  if (managed.isFallback || !managed.renderer) {
    return {
      isFallback: true,
      update: () => {},
      setCameraPreset: () => {},
      setChungBelt: () => {},
      setOrbitEnabled: () => {},
      dispose: () => managed.dispose(),
    };
  }

  camera.aspect = managed.width / Math.max(1, managed.height);
  camera.updateProjectionMatrix();

  let userHasOrbited = false;

  const orbit: OrbitCameraController = createOrbitCameraController(
    camera,
    managed.canvas,
    {
      initialPreset: options.initialPreset ?? 'broadcast',
      minDistance: 2.3,
      maxDistance: 12.5,
      minPolar: 0.18,
      maxPolar: 1.44,
      enabled: options.orbitEnabled ?? true,
      onUserOrbit: () => {
        userHasOrbited = true;
      },
    }
  );

  const arena = buildOlympicStadiumAndMat(scene);

  const chungRig: HumanoidRigController = createTaekwondoHumanoid({
    mode: 'kyorugi',
    corner: 'chung',
    beltPrimary: options.chungBelt?.primary ?? '#F3F4F6',
    beltSecondary: options.chungBelt?.secondary,
    beltStripe: options.chungBelt?.stripe,
    danBars: options.chungBelt?.danBars,
  });

  const hongRig: HumanoidRigController = createTaekwondoHumanoid({
    mode: 'kyorugi',
    corner: 'hong',
    beltPrimary: '#111622',
    danBars: options.hongDanBars ?? 2,
  });

  scene.add(chungRig.root, hongRig.root);

  // 3D Kinetic Limb Trails + Impact Particle System
  const chungTrail = new RibbonTrail3D({
    color: 0x38bdf8,
    width: 0.1,
    lifetime: 0.28,
    maxPoints: 22,
  });
  const hongTrail = new RibbonTrail3D({
    color: 0xfb7185,
    width: 0.1,
    lifetime: 0.28,
    maxPoints: 22,
  });
  const particles = new BurstParticles3D();
  scene.add(chungTrail.mesh, hongTrail.mesh, particles.group);

  const tmpVec = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  let lastImpactId = -1;
  let lastFootPlantId = -1;
  let chungKihapTimer = 0;
  let hongKihapTimer = 0;
  let currentPreset: CameraPreset = options.initialPreset ?? 'broadcast';

  // Smooth ~85ms pose cross-fade buffers eliminating any single-frame transition snaps!
  interface CrossfadeBuffer {
    lastKey: string;
    fromPose: HumanoidPose3D | null;
    lastAppliedPose: HumanoidPose3D | null;
    elapsed: number;
    duration: number;
  }
  const chungBlend: CrossfadeBuffer = {
    lastKey: '',
    fromPose: null,
    lastAppliedPose: null,
    elapsed: 1,
    duration: 0.085,
  };
  const hongBlend: CrossfadeBuffer = {
    lastKey: '',
    fromPose: null,
    lastAppliedPose: null,
    elapsed: 1,
    duration: 0.085,
  };

  const resolveCrossfadedPose = (
    buf: CrossfadeBuffer,
    key: string,
    targetPose: HumanoidPose3D,
    dt: number,
    disableFade: boolean
  ): HumanoidPose3D => {
    if (disableFade) {
      buf.lastKey = key;
      buf.fromPose = null;
      buf.elapsed = buf.duration;
      buf.lastAppliedPose = clonePose(targetPose);
      return targetPose;
    }
    if (buf.lastKey !== key) {
      if (buf.lastAppliedPose) {
        buf.fromPose = clonePose(buf.lastAppliedPose);
        buf.elapsed = 0;
        // Slightly snappier fade on blocks/hits (65ms), silky 90ms on footwork/idle transitions
        buf.duration = key.includes('hitstun') || key.includes('block') ? 0.065 : 0.09;
      }
      buf.lastKey = key;
    }
    let outputPose = targetPose;
    if (buf.fromPose && buf.elapsed < buf.duration) {
      buf.elapsed += dt;
      const t = Math.min(1, buf.elapsed / Math.max(0.001, buf.duration));
      // Smooth ease-out quad blend
      const eased = 1 - (1 - t) * (1 - t);
      outputPose = blendPoses(buf.fromPose, targetPose, eased);
    }
    buf.lastAppliedPose = clonePose(outputPose);
    return outputPose;
  };

  const mapPoseParams = (
    f: OctagonFighterRenderInput,
    simTime: number
  ): KyorugiPoseParams => ({
    action: f.action || 'fighting-idle',
    phase: f.phase,
    timeSec: simTime,
    stanceSide: f.stanceSide,
    blockZone: f.blockZone,
    justBlock: f.justBlock,
    feint: f.feint ?? null,
    hitZone: f.hitZone ?? null,
    moveSpeed: f.moveSpeed ?? 0,
    lateralSpeed: f.lateralSpeed ?? 0,
    gaitPhase: (f.gaitPhase ?? 0) * Math.PI * 2,
    moveDir: f.moveDir ?? 0,
    footworkSubBeat: f.footworkSubBeat ?? 0,
    staminaRatio: f.staminaRatio ?? 1,
  });

  const isStrikingAction = (action: string) =>
    action !== 'idle' &&
    action !== 'fighting-idle' &&
    !action.startsWith('block-') &&
    action !== 'hitstun' &&
    action !== 'knockdown' &&
    action !== 'victory' &&
    !action.includes('slide') &&
    !action.includes('step') &&
    action !== 'switch-hop' &&
    !action.includes('feint');

  const isTurningKickAction = (action: string) =>
    action === 'dwit-chagi' ||
    action === 'tornado-kick' ||
    action === 'dwi-huryeo-chagi' ||
    action === 'turn-body-kick' ||
    action === 'turn-head-kick';

  const resolveFighterExpression = (
    f: OctagonFighterRenderInput,
    kihapTimer: number
  ): { expr: FacialExpression; intensity: number } => {
    // 1. Hitstun / Knockdown / Active Hit Flash -> flinch expression
    if (
      f.action === 'hitstun' ||
      f.action === 'knockdown' ||
      (f.hitFlashTimer ?? 0) > 0.04
    ) {
      return { expr: 'hit', intensity: 1.0 };
    }

    // 2. Kihap shout during explosive 4pt/5pt turning kicks, PSS scoring bursts, or Victory!
    if (
      kihapTimer > 0 ||
      f.action === 'victory' ||
      (isTurningKickAction(f.action) && f.phase >= 0.14 && f.phase <= 0.78)
    ) {
      return { expr: 'kihap', intensity: 1.0 };
    }

    // 3. Effort expression during all kicks/punches, feints, and Just-Block parries
    if (
      f.justBlock ||
      f.feint !== null && f.feint !== undefined ||
      f.action.includes('feint') ||
      (isStrikingAction(f.action) && f.phase >= 0.08 && f.phase <= 0.84)
    ) {
      return { expr: 'effort', intensity: f.justBlock ? 1.0 : 0.88 };
    }

    // 4. Calm martial focus in bouncing guard & footwork
    return { expr: 'focused', intensity: 1.0 };
  };

  const update = (state: Octagon3DSceneState, dt: number) => {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    chungKihapTimer = Math.max(0, chungKihapTimer - safeDt);
    hongKihapTimer = Math.max(0, hongKihapTimer - safeDt);

    // Position fighters flush on top of the 3D 8m×8m octagon mat (y = 0.006) & orient cleanly toward each other
    chungRig.root.position.set(state.chung.x, 0.006, state.chung.z);
    hongRig.root.position.set(state.hong.x, 0.006, state.hong.z);

    const dx = state.hong.x - state.chung.x;
    const dz = state.hong.z - state.chung.z;
    const chungYaw = Math.atan2(dx, dz);
    const hongYaw = Math.atan2(-dx, -dz);
    chungRig.root.rotation.y = chungYaw;
    hongRig.root.rotation.y = hongYaw;

    // Apply anatomically grounded 24+ joint 3D poses with smooth ~85ms cross-fading
    const rawChungPose = getKyorugiFighterPose3D(mapPoseParams(state.chung, state.simTime));
    const rawHongPose = getKyorugiFighterPose3D(mapPoseParams(state.hong, state.simTime));
    const chungKey = `${state.chung.action}|${state.chung.blockZone ?? ''}|${state.chung.stanceSide}`;
    const hongKey = `${state.hong.action}|${state.hong.blockZone ?? ''}|${state.hong.stanceSide}`;
    const disableFade = Boolean(state.isReplayScrub);

    const chungPose = resolveCrossfadedPose(chungBlend, chungKey, rawChungPose, safeDt, disableFade);
    const hongPose = resolveCrossfadedPose(hongBlend, hongKey, rawHongPose, safeDt, disableFade);
    chungRig.applyPose(chungPose, safeDt);
    hongRig.applyPose(hongPose, safeDt);

    // Emit crisp 3D foot-plant dust puffs at real landing moments!
    if (state.footPlantTrigger && state.footPlantTrigger.id !== lastFootPlantId) {
      lastFootPlantId = state.footPlantTrigger.id;
      const fp = state.footPlantTrigger;
      tmpVec.set(fp.x, 0.03, fp.z);
      particles.emitFootDust(tmpVec, 0xe2e8f0, Math.round(5 + fp.intensity * 7));
    }

    // Trigger 3D kinetic trails along active kicking/punching limb
    if (isStrikingAction(state.chung.action) && state.chung.phase > 0.12 && state.chung.phase < 0.84) {
      const joint =
        state.chung.action === 'punch'
          ? state.chung.stanceSide === 'left'
            ? 'handTipR'
            : 'handTipL'
          : chungPose.activeLimb === 'left-leg'
            ? 'toeTipL'
            : 'toeTipR';
      chungRig.getJointWorldPosition(joint, tmpVec);
      chungTrail.setColor(
        state.chung.action.includes('huryeo') || state.chung.action === 'dwit-chagi'
          ? 0xf0b93a
          : 0x38bdf8
      );
      chungTrail.pushPoint(tmpVec);
    }
    if (isStrikingAction(state.hong.action) && state.hong.phase > 0.12 && state.hong.phase < 0.84) {
      const joint =
        state.hong.action === 'punch'
          ? state.hong.stanceSide === 'left'
            ? 'handTipR'
            : 'handTipL'
          : hongPose.activeLimb === 'left-leg'
            ? 'toeTipL'
            : 'toeTipR';
      hongRig.getJointWorldPosition(joint, tmpVec);
      hongTrail.setColor(
        state.hong.action.includes('huryeo') || state.hong.action === 'dwit-chagi'
          ? 0xf0b93a
          : 0xfb7185
      );
      hongTrail.pushPoint(tmpVec);
    }

    chungTrail.update(safeDt);
    hongTrail.update(safeDt);

    // Emit 3D sparks / PSS hit flash / Just-Block ring on new impact events
    if (state.impactTrigger && state.impactTrigger.id !== lastImpactId) {
      lastImpactId = state.impactTrigger.id;
      const imp = state.impactTrigger;
      tmpVec.set(imp.x, imp.y, imp.z);
      particles.emitImpact(tmpVec, imp.color, imp.isRing ? 20 : 12);
      if (imp.isRing) {
        particles.emitKihapRing(
          new THREE.Vector3(imp.x, 0.06, imp.z),
          imp.color,
          1.55
        );
        // Trigger victorious Kihap shout expression on the scoring attacker!
        if (imp.defender === 'hong') chungKihapTimer = 0.45;
        else hongKihapTimer = 0.45;
      }
      const targetRig = imp.defender === 'chung' ? chungRig : hongRig;
      targetRig.triggerHitFlash(imp.targetZone, 1.0);
    }

    // Drive dynamic SkinnedMesh facial expressions (focused / effort / kihap / hit)
    const chungExpr = resolveFighterExpression(state.chung, chungKihapTimer);
    const hongExpr = resolveFighterExpression(state.hong, hongKihapTimer);
    chungRig.setExpression(chungExpr.expr, chungExpr.intensity);
    hongRig.setExpression(hongExpr.expr, hongExpr.intensity);

    particles.update(safeDt);

    // Update 3D floor distance rings & link line
    const showRings = state.showDistanceRings !== false;
    arena.distanceRingsGroup.visible = showRings;
    arena.distanceLinkLine.visible = showRings;
    if (showRings) {
      arena.distanceRingsGroup.position.set(state.chung.x, 0, state.chung.z);
      const posAttr = arena.distanceLinkLine.geometry.attributes
        .position as THREE.BufferAttribute;
      posAttr.setXYZ(0, state.chung.x, 0.02, state.chung.z);
      posAttr.setXYZ(1, state.hong.x, 0.02, state.hong.z);
      posAttr.needsUpdate = true;
    }

    // Pulse red outer boundary border when either fighter steps onto red warning zone
    const maxB = Math.max(
      Math.max(Math.abs(state.chung.x), Math.abs(state.chung.z)),
      Math.max(Math.abs(state.hong.x), Math.abs(state.hong.z))
    );
    if (maxB > 3.15) {
      const pulse = 0.5 + 0.5 * Math.sin(state.simTime * 15);
      arena.boundaryGlowMat.color.setHex(pulse > 0.5 ? 0xfef08a : 0xff5a67);
    } else {
      arena.boundaryGlowMat.color.setHex(0xffffff);
    }

    // Dynamic midpoint camera framing unless in tactical top or user orbited freely
    if (!userHasOrbited && currentPreset !== 'tactical-top') {
      const midX = (state.chung.x + state.hong.x) * 0.5;
      const midZ = (state.chung.z + state.hong.z) * 0.5;
      tmpTarget.set(
        currentPreset === 'over-chung' ? midX * 0.6 + state.chung.x * 0.4 : midX * 0.72,
        0.96,
        midZ * 0.65
      );
      orbit.setTarget(tmpTarget, false);
    }

    orbit.update(safeDt);

    // Micro camera shake on heavy PSS strikes
    if (state.screenShake && state.screenShake > 0.05) {
      camera.position.x += (Math.random() - 0.5) * state.screenShake * 0.07;
      camera.position.y += (Math.random() - 0.5) * state.screenShake * 0.05;
    }

    managed.renderer?.render(scene, camera);
  };

  return {
    isFallback: false,
    update,
    setCameraPreset: (preset: CameraPreset, instant = false) => {
      currentPreset = preset;
      userHasOrbited = false;
      orbit.setPreset(preset, instant);
    },
    setChungBelt: (belt: BeltAppearanceUpdate) => {
      chungRig.setBelt(belt);
    },
    setOrbitEnabled: (enabled: boolean) => {
      orbit.setEnabled(enabled);
    },
    dispose: () => {
      orbit.dispose();
      chungRig.dispose();
      hongRig.dispose();
      chungTrail.dispose();
      hongTrail.dispose();
      particles.dispose();
      arena.disposeArena();
      managed.dispose();
    },
  };
}

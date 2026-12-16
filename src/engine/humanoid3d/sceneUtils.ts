import * as THREE from 'three';
import { clamp, lerpAngle } from './poseMath';
import type { CameraPreset, Vec3Tuple } from './types';

/* -------------------------------------------------------------------------- */
/*  1. Managed Three.js WebGL Renderer with ResizeObserver & Graceful Fallback*/
/* -------------------------------------------------------------------------- */

export interface ManagedRendererOptions {
  alpha?: boolean;
  antialias?: boolean;
  exposure?: number;
  maxPixelRatio?: number;
  shadows?: boolean;
  onResize?: (width: number, height: number) => void;
  fallbackMessage?: string;
}

export interface ManagedRendererController {
  readonly renderer: THREE.WebGLRenderer | null;
  readonly canvas: HTMLCanvasElement | null;
  readonly isFallback: boolean;
  readonly width: number;
  readonly height: number;
  resize: () => { width: number; height: number };
  dispose: () => void;
}

export function createManagedRenderer(
  container: HTMLElement,
  options: ManagedRendererOptions = {}
): ManagedRendererController {
  const maxDpr = options.maxPixelRatio ?? 2;
  let width = Math.max(320, Math.floor(container.clientWidth || 640));
  let height = Math.max(240, Math.floor(container.clientHeight || 420));

  let renderer: THREE.WebGLRenderer | null = null;
  let fallbackEl: HTMLDivElement | null = null;

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: options.antialias ?? true,
      alpha: options.alpha ?? false,
      powerPreference: 'high-performance',
    });
    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, maxDpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = options.exposure ?? 1.12;

    if (options.shadows !== false) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
    }

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    container.appendChild(canvas);
  } catch {
    renderer = null;
    if (typeof document !== 'undefined') {
      fallbackEl = document.createElement('div');
      fallbackEl.style.cssText =
        'display:flex;align-items:center;justify-content:center;width:100%;height:100%;' +
        'padding:1.5rem;text-align:center;color:#cbd5e1;background:#090d18;font-size:0.9rem;';
      fallbackEl.textContent =
        options.fallbackMessage ??
        '3D WebGL context unavailable on this device. Hardware acceleration is required for the 3D Dojang & Octagon view.';
      container.appendChild(fallbackEl);
    }
  }

  const resize = () => {
    const rect = container.getBoundingClientRect();
    const nextW = Math.max(260, Math.floor(rect.width || container.clientWidth || width));
    const nextH = Math.max(200, Math.floor(rect.height || container.clientHeight || height));
    width = nextW;
    height = nextH;

    if (renderer) {
      const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, maxDpr);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
    }
    options.onResize?.(width, height);
    return { width, height };
  };

  let ro: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(() => {
      resize();
    });
    ro.observe(container);
  }

  const dispose = () => {
    ro?.disconnect();
    ro = null;
    if (renderer) {
      const el = renderer.domElement;
      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch {
        // Ignore if context already lost
      }
      if (el.parentNode === container) {
        container.removeChild(el);
      }
      renderer = null;
    }
    if (fallbackEl && fallbackEl.parentNode === container) {
      container.removeChild(fallbackEl);
      fallbackEl = null;
    }
  };

  return {
    get renderer() {
      return renderer;
    },
    get canvas() {
      return renderer ? renderer.domElement : null;
    },
    get isFallback() {
      return renderer === null;
    },
    get width() {
      return width;
    },
    get height() {
      return height;
    },
    resize,
    dispose,
  };
}

/* -------------------------------------------------------------------------- */
/*  2. Camera Presets & Smooth Damped 3D Orbit Camera Controller              */
/* -------------------------------------------------------------------------- */

export interface CameraPresetSpec {
  azimuth: number; // radians around Y (0 = +Z front)
  polar: number; // radians down from +Y (0.2 = top-down, 1.35 = eye level)
  distance: number; // meters from target
  target: Vec3Tuple;
  fov: number;
}

export const CAMERA_PRESETS: Record<CameraPreset, CameraPresetSpec> = {
  // Poomsae Dojang Presets
  'dojang-34': {
    azimuth: 0.58,
    polar: 1.24,
    distance: 3.4,
    target: [0, 0.96, 0],
    fov: 42,
  },
  'front-judge': {
    azimuth: 0.0,
    polar: 1.32,
    distance: 3.2,
    target: [0, 0.95, 0],
    fov: 40,
  },
  'side-bio': {
    azimuth: Math.PI * 0.5,
    polar: 1.36,
    distance: 3.3,
    target: [0, 0.92, 0],
    fov: 38,
  },
  'back-angle': {
    azimuth: Math.PI - 0.32,
    polar: 1.24,
    distance: 3.35,
    target: [0, 0.96, 0],
    fov: 42,
  },
  'top-down': {
    azimuth: 0.02,
    polar: 0.22,
    distance: 5.4,
    target: [0, 0.2, 0],
    fov: 44,
  },

  // Kyorugi Olympic Octagon Presets
  broadcast: {
    azimuth: 0.0,
    polar: 1.22,
    distance: 6.1,
    target: [0, 0.98, 0],
    fov: 42,
  },
  isometric: {
    azimuth: 0.62,
    polar: 1.06,
    distance: 6.3,
    target: [0, 0.92, 0],
    fov: 43,
  },
  'over-chung': {
    azimuth: -1.32,
    polar: 1.26,
    distance: 4.5,
    target: [0.35, 1.02, 0],
    fov: 46,
  },
  'tactical-top': {
    azimuth: 0.0,
    polar: 0.28,
    distance: 8.4,
    target: [0, 0.2, 0],
    fov: 44,
  },
};

export interface OrbitCameraOptions {
  initialPreset?: CameraPreset;
  minDistance?: number;
  maxDistance?: number;
  minPolar?: number;
  maxPolar?: number;
  damping?: number;
  enabled?: boolean;
  onUserOrbit?: () => void;
}

export interface OrbitCameraController {
  setPreset: (preset: CameraPreset, instant?: boolean) => void;
  setTarget: (target: Vec3Tuple | THREE.Vector3, instant?: boolean) => void;
  setSpherical: (azimuth: number, polar: number, distance: number, instant?: boolean) => void;
  setEnabled: (enabled: boolean) => void;
  update: (dt: number) => void;
  getState: () => { azimuth: number; polar: number; distance: number; target: Vec3Tuple };
  dispose: () => void;
}

export function createOrbitCameraController(
  camera: THREE.PerspectiveCamera,
  domElement: HTMLElement | null,
  options: OrbitCameraOptions = {}
): OrbitCameraController {
  const initial = CAMERA_PRESETS[options.initialPreset ?? 'dojang-34'];
  const minDistance = options.minDistance ?? 1.65;
  const maxDistance = options.maxDistance ?? 14.0;
  const minPolar = options.minPolar ?? 0.14;
  const maxPolar = options.maxPolar ?? 1.48;
  const damping = options.damping ?? 8.5;

  let enabled = options.enabled ?? true;
  let isDragging = false;
  let activePointerId: number | null = null;
  let lastX = 0;
  let lastY = 0;

  let curAz = initial.azimuth;
  let curPol = initial.polar;
  let curDist = initial.distance;
  let curFov = initial.fov;
  const curTarget = new THREE.Vector3(...initial.target);

  let tgtAz = initial.azimuth;
  let tgtPol = initial.polar;
  let tgtDist = initial.distance;
  let tgtFov = initial.fov;
  const tgtTarget = new THREE.Vector3(...initial.target);

  const syncCamera = () => {
    const sinP = Math.sin(curPol);
    const x = curTarget.x + curDist * sinP * Math.sin(curAz);
    const y = Math.max(0.12, curTarget.y + curDist * Math.cos(curPol));
    const z = curTarget.z + curDist * sinP * Math.cos(curAz);
    camera.position.set(x, y, z);
    camera.lookAt(curTarget);

    if (Math.abs(camera.fov - curFov) > 0.05) {
      camera.fov = curFov;
      camera.updateProjectionMatrix();
    }
  };
  syncCamera();

  const onPointerDown = (e: PointerEvent) => {
    if (!enabled || e.button !== 0) return;
    isDragging = true;
    activePointerId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    try {
      domElement?.setPointerCapture(e.pointerId);
    } catch {
      // Safe no-op in headless environments
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!enabled || !isDragging || (activePointerId !== null && e.pointerId !== activePointerId)) {
      return;
    }
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    tgtAz -= dx * 0.0075;
    tgtPol = clamp(tgtPol - dy * 0.0062, minPolar, maxPolar);
    options.onUserOrbit?.();
  };

  const onPointerUp = (e: PointerEvent) => {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    isDragging = false;
    activePointerId = null;
    try {
      domElement?.releasePointerCapture(e.pointerId);
    } catch {
      // Safe no-op
    }
  };

  const onWheel = (e: WheelEvent) => {
    if (!enabled) return;
    e.preventDefault();
    const zoomFactor = 1 + clamp(e.deltaY, -180, 180) * 0.0014;
    tgtDist = clamp(tgtDist * zoomFactor, minDistance, maxDistance);
    options.onUserOrbit?.();
  };

  if (domElement) {
    domElement.addEventListener('pointerdown', onPointerDown);
    domElement.addEventListener('pointermove', onPointerMove);
    domElement.addEventListener('pointerup', onPointerUp);
    domElement.addEventListener('pointercancel', onPointerUp);
    domElement.addEventListener('wheel', onWheel, { passive: false });
  }

  const setPreset = (preset: CameraPreset, instant = false) => {
    const spec = CAMERA_PRESETS[preset];
    if (!spec) return;
    tgtAz = spec.azimuth;
    tgtPol = clamp(spec.polar, minPolar, maxPolar);
    tgtDist = clamp(spec.distance, minDistance, maxDistance);
    tgtFov = spec.fov;
    tgtTarget.set(spec.target[0], spec.target[1], spec.target[2]);

    if (instant) {
      curAz = tgtAz;
      curPol = tgtPol;
      curDist = tgtDist;
      curFov = tgtFov;
      curTarget.copy(tgtTarget);
      syncCamera();
    }
  };

  const setTarget = (target: Vec3Tuple | THREE.Vector3, instant = false) => {
    if (Array.isArray(target)) {
      tgtTarget.set(target[0], target[1], target[2]);
    } else {
      tgtTarget.copy(target);
    }
    if (instant) {
      curTarget.copy(tgtTarget);
      syncCamera();
    }
  };

  const setSpherical = (azimuth: number, polar: number, distance: number, instant = false) => {
    tgtAz = azimuth;
    tgtPol = clamp(polar, minPolar, maxPolar);
    tgtDist = clamp(distance, minDistance, maxDistance);
    if (instant) {
      curAz = tgtAz;
      curPol = tgtPol;
      curDist = tgtDist;
      syncCamera();
    }
  };

  const update = (dt: number) => {
    const safeDt = clamp(Number.isFinite(dt) && dt > 0 ? dt : 1 / 60, 0.001, 0.1);
    const alpha = 1 - Math.exp(-damping * safeDt);
    curAz = lerpAngle(curAz, tgtAz, alpha);
    curPol += (tgtPol - curPol) * alpha;
    curDist += (tgtDist - curDist) * alpha;
    curFov += (tgtFov - curFov) * alpha;
    curTarget.lerp(tgtTarget, alpha);
    syncCamera();
  };

  const dispose = () => {
    if (domElement) {
      domElement.removeEventListener('pointerdown', onPointerDown);
      domElement.removeEventListener('pointermove', onPointerMove);
      domElement.removeEventListener('pointerup', onPointerUp);
      domElement.removeEventListener('pointercancel', onPointerUp);
      domElement.removeEventListener('wheel', onWheel);
    }
  };

  return {
    setPreset,
    setTarget,
    setSpherical,
    setEnabled: (val: boolean) => {
      enabled = val;
      if (!val) isDragging = false;
    },
    update,
    getState: () => ({
      azimuth: curAz,
      polar: curPol,
      distance: curDist,
      target: [curTarget.x, curTarget.y, curTarget.z],
    }),
    dispose,
  };
}

/* -------------------------------------------------------------------------- */
/*  3. RibbonTrail3D — Dynamic Glowing 3D Kinetic Limb Motion Ribbon          */
/* -------------------------------------------------------------------------- */

interface TrailNode {
  pos: THREE.Vector3;
  age: number;
}

export interface RibbonTrailOptions {
  maxPoints?: number;
  lifetime?: number;
  width?: number;
  color?: string | number;
  opacity?: number;
}

export class RibbonTrail3D {
  readonly mesh: THREE.Mesh;

  private readonly maxPoints: number;
  private readonly lifetime: number;
  private width: number;
  private readonly points: TrailNode[] = [];
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly positions: Float32Array;
  private readonly colors: Float32Array;
  private readonly baseColor = new THREE.Color();

  private readonly tmpDir = new THREE.Vector3();
  private readonly tmpSide = new THREE.Vector3();
  private readonly tmpUp = new THREE.Vector3(0, 1, 0);

  constructor(options: RibbonTrailOptions = {}) {
    this.maxPoints = Math.max(8, options.maxPoints ?? 24);
    this.lifetime = options.lifetime ?? 0.34;
    this.width = options.width ?? 0.085;
    this.baseColor.set(options.color ?? 0x38bdf8);

    const maxVerts = this.maxPoints * 2;
    this.positions = new Float32Array(maxVerts * 3);
    this.colors = new Float32Array(maxVerts * 3);

    const indices: number[] = [];
    for (let i = 0; i < this.maxPoints - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.geometry.setIndex(indices);
    this.geometry.setDrawRange(0, 0);

    this.material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: options.opacity ?? 0.78,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'kinetic_ribbon_trail_3d';
  }

  setColor(color: string | number): void {
    this.baseColor.set(color);
  }

  setWidth(width: number): void {
    this.width = clamp(width, 0.015, 0.35);
  }

  pushPoint(worldPos: THREE.Vector3): void {
    if (this.points.length > 0) {
      const prev = this.points[this.points.length - 1].pos;
      if (prev.distanceToSquared(worldPos) < 0.00025) return;
    }
    this.points.push({ pos: worldPos.clone(), age: 0 });
    while (this.points.length > this.maxPoints) {
      this.points.shift();
    }
    this.rebuildGeometry();
  }

  update(dt: number): void {
    const safeDt = clamp(Number.isFinite(dt) ? dt : 1 / 60, 0.001, 0.1);
    for (let i = this.points.length - 1; i >= 0; i--) {
      this.points[i].age += safeDt;
      if (this.points[i].age >= this.lifetime) {
        this.points.splice(i, 1);
      }
    }
    this.rebuildGeometry();
  }

  clear(): void {
    this.points.length = 0;
    this.geometry.setDrawRange(0, 0);
  }

  private rebuildGeometry(): void {
    const count = this.points.length;
    if (count < 2) {
      this.geometry.setDrawRange(0, 0);
      return;
    }

    for (let i = 0; i < count; i++) {
      const node = this.points[i];
      const next = this.points[Math.min(count - 1, i + 1)].pos;
      const prev = this.points[Math.max(0, i - 1)].pos;
      this.tmpDir.subVectors(next, prev);
      if (this.tmpDir.lengthSq() < 1e-6) {
        this.tmpDir.set(0, 0, 1);
      } else {
        this.tmpDir.normalize();
      }

      this.tmpSide.crossVectors(this.tmpDir, this.tmpUp);
      if (this.tmpSide.lengthSq() < 1e-4) {
        this.tmpSide.set(1, 0, 0);
      } else {
        this.tmpSide.normalize();
      }

      const lifeRatio = 1 - clamp(node.age / this.lifetime, 0, 1);
      const taper = Math.sin((i / (count - 1)) * Math.PI * 0.85 + 0.15);
      const halfW = this.width * 0.5 * lifeRatio * taper;

      const idx0 = i * 6;
      this.positions[idx0] = node.pos.x + this.tmpSide.x * halfW;
      this.positions[idx0 + 1] = node.pos.y + this.tmpSide.y * halfW;
      this.positions[idx0 + 2] = node.pos.z + this.tmpSide.z * halfW;

      this.positions[idx0 + 3] = node.pos.x - this.tmpSide.x * halfW;
      this.positions[idx0 + 4] = node.pos.y - this.tmpSide.y * halfW;
      this.positions[idx0 + 5] = node.pos.z - this.tmpSide.z * halfW;

      const fade = lifeRatio * lifeRatio;
      this.colors[idx0] = this.baseColor.r * fade;
      this.colors[idx0 + 1] = this.baseColor.g * fade;
      this.colors[idx0 + 2] = this.baseColor.b * fade;
      this.colors[idx0 + 3] = this.baseColor.r * fade * 0.72;
      this.colors[idx0 + 4] = this.baseColor.g * fade * 0.72;
      this.colors[idx0 + 5] = this.baseColor.b * fade * 0.72;
    }

    (this.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    this.geometry.setDrawRange(0, (count - 1) * 6);
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}

/* -------------------------------------------------------------------------- */
/*  4. BurstParticles3D — 3D Impact Sparks, Kihap Shockwaves & Foot Dust      */
/* -------------------------------------------------------------------------- */

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  gravity: number;
  baseScale: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxRadius: number;
}

export class BurstParticles3D {
  readonly group = new THREE.Group();

  private readonly sparks: SparkParticle[] = [];
  private readonly rings: ShockwaveRing[] = [];
  private readonly sparkGeo: THREE.BufferGeometry;
  private readonly ringGeo: THREE.BufferGeometry;
  private readonly sparkMaterials = new Map<string, THREE.MeshBasicMaterial>();

  constructor() {
    this.group.name = 'burst_particles_3d';
    this.sparkGeo = new THREE.OctahedronGeometry(0.032, 0);
    this.ringGeo = new THREE.RingGeometry(0.76, 1.0, 36);
  }

  private getSparkMaterial(
    color: string | number,
    additive: boolean,
    opacity: number
  ): THREE.MeshBasicMaterial {
    const key = `${String(color)}_${additive ? 'add' : 'norm'}_${opacity.toFixed(2)}`;
    const cached = this.sparkMaterials.get(key);
    if (cached) return cached;
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    });
    this.sparkMaterials.set(key, mat);
    return mat;
  }

  emitImpact(worldPos: THREE.Vector3, color: string | number = 0xfbbf24, count = 14): void {
    const mat = this.getSparkMaterial(color, true, 0.95);

    const n = clamp(count, 4, 32);
    for (let i = 0; i < n; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.copy(worldPos);
      const theta = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const phi = (Math.random() - 0.3) * Math.PI * 0.7;
      const speed = 1.6 + Math.random() * 2.8;
      const vel = new THREE.Vector3(
        Math.cos(theta) * Math.cos(phi) * speed,
        Math.sin(phi) * speed + 1.1,
        Math.sin(theta) * Math.cos(phi) * speed
      );
      this.group.add(mesh);
      this.sparks.push({
        mesh,
        vel,
        age: 0,
        maxAge: 0.28 + Math.random() * 0.22,
        gravity: -7.5,
        baseScale: 0.7 + Math.random() * 0.85,
      });
    }
  }

  emitFootDust(worldPos: THREE.Vector3, color: string | number = 0xe2e8f0, count = 8): void {
    const mat = this.getSparkMaterial(color, false, 0.45);

    const n = clamp(count, 3, 16);
    for (let i = 0; i < n; i++) {
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.set(worldPos.x, Math.max(0.03, worldPos.y), worldPos.z);
      const theta = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 0.45 + Math.random() * 0.85;
      this.group.add(mesh);
      this.sparks.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(theta) * speed, 0.35 + Math.random() * 0.4, Math.sin(theta) * speed),
        age: 0,
        maxAge: 0.32 + Math.random() * 0.16,
        gravity: -1.4,
        baseScale: 1.1 + Math.random() * 0.7,
      });
    }
  }

  emitKihapRing(
    worldPos: THREE.Vector3,
    color: string | number = 0xf59e0b,
    maxRadius = 1.85
  ): void {
    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.ringGeo, material);
    mesh.position.set(worldPos.x, Math.max(0.04, worldPos.y), worldPos.z);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.scale.setScalar(0.18);
    this.group.add(mesh);
    this.rings.push({
      mesh,
      material,
      age: 0,
      maxAge: 0.52,
      maxRadius,
    });
  }

  update(dt: number): void {
    const safeDt = clamp(Number.isFinite(dt) ? dt : 1 / 60, 0.001, 0.1);

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += safeDt;
      if (s.age >= s.maxAge) {
        this.group.remove(s.mesh);
        this.sparks.splice(i, 1);
        continue;
      }
      s.vel.y += s.gravity * safeDt;
      s.mesh.position.addScaledVector(s.vel, safeDt);
      if (s.mesh.position.y < 0.02) {
        s.mesh.position.y = 0.02;
        s.vel.y *= -0.3;
      }
      const life = 1 - s.age / s.maxAge;
      s.mesh.scale.setScalar(Math.max(0.01, s.baseScale * life));
      s.mesh.rotation.x += safeDt * 9;
      s.mesh.rotation.y += safeDt * 7;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += safeDt;
      if (r.age >= r.maxAge) {
        this.group.remove(r.mesh);
        r.material.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const u = r.age / r.maxAge;
      const radius = 0.18 + (r.maxRadius - 0.18) * (1 - Math.pow(1 - u, 3));
      r.mesh.scale.setScalar(radius);
      r.material.opacity = (1 - u) * (1 - u) * 0.88;
    }
  }

  clear(): void {
    for (const s of this.sparks) this.group.remove(s.mesh);
    this.sparks.length = 0;
    for (const r of this.rings) {
      this.group.remove(r.mesh);
      r.material.dispose();
    }
    this.rings.length = 0;
  }

  dispose(): void {
    this.clear();
    this.sparkGeo.dispose();
    this.ringGeo.dispose();
    for (const m of this.sparkMaterials.values()) m.dispose();
    this.sparkMaterials.clear();
  }
}

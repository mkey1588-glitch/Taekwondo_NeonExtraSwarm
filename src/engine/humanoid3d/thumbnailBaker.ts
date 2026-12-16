import * as THREE from 'three';
import { createTaekwondoHumanoid } from './buildHumanoidMesh';
import {
  getTechniqueDemoMeta,
  getTechniqueDemoPose3D,
  getTechniqueHeroPhase,
} from './techniqueDemoPoses3d';
import type { DobokCollarStyle, HumanoidRigController } from './types';

export interface ThumbnailBakeRequest {
  id: string;
  mode?: 'poomsae' | 'kyorugi';
  beltPrimary?: string;
  beltSecondary?: string;
  beltStripe?: string;
  danBars?: number;
  collarStyle?: DobokCollarStyle;
  phase?: number;
}

interface SharedBakerContext {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  poomsaeRig: HumanoidRigController;
  kyorugiRig: HumanoidRigController;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
}

const THUMB_WIDTH = 300;
const THUMB_HEIGHT = 200;

const thumbnailCache = new Map<string, string>();
let sharedBaker: SharedBakerContext | null = null;
let bakerFailed = false;

function buildCacheKey(req: ThumbnailBakeRequest, resolvedMode: 'poomsae' | 'kyorugi'): string {
  return [
    req.id,
    resolvedMode,
    req.beltPrimary ?? '#161A24',
    req.beltSecondary ?? '',
    req.beltStripe ?? '',
    req.danBars ?? 0,
    req.collarStyle ?? '',
    req.phase !== undefined ? req.phase.toFixed(2) : 'hero',
  ].join('|');
}

function ensureSharedBaker(): SharedBakerContext | null {
  if (sharedBaker) return sharedBaker;
  if (bakerFailed || typeof document === 'undefined') return null;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = THUMB_WIDTH;
    canvas.height = THUMB_HEIGHT;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(1);
    renderer.setSize(THUMB_WIDTH, THUMB_HEIGHT, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1020);
    scene.fog = new THREE.Fog(0x0b1020, 4.8, 9.5);

    const camera = new THREE.PerspectiveCamera(36, THUMB_WIDTH / THUMB_HEIGHT, 0.1, 30);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    // Studio Dojang Floor Disc + Subtle Taegeuk Glow Ring
    const floorGeo = new THREE.CircleGeometry(3.2, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x151e34,
      roughness: 0.72,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    scene.add(floor);
    geometries.push(floorGeo);
    materials.push(floorMat);

    const ringGeo = new THREE.RingGeometry(0.92, 0.96, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.004;
    scene.add(ring);
    geometries.push(ringGeo);
    materials.push(ringMat);

    // Subtle warm studio backdrop arc behind athlete
    const backdropGeo = new THREE.CylinderGeometry(4.2, 4.2, 3.8, 32, 1, true, Math.PI * 0.65, Math.PI * 0.7);
    const backdropMat = new THREE.MeshStandardMaterial({
      color: 0x11192e,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.BackSide,
    });
    const backdrop = new THREE.Mesh(backdropGeo, backdropMat);
    backdrop.position.y = 1.85;
    scene.add(backdrop);
    geometries.push(backdropGeo);
    materials.push(backdropMat);

    // AAA 3-Point Studio Rim Lighting (Warm Key + Cool Cyan Rim + Soft Fill)
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.35);
    keyLight.position.set(2.4, 3.8, 2.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 10;
    keyLight.shadow.camera.left = -2;
    keyLight.shadow.camera.right = 2;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -0.5;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.85);
    rimLight.position.set(-2.5, 2.6, -2.2);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xf59e0b, 0.75, 6);
    warmFill.position.set(1.8, 0.9, -1.6);
    scene.add(warmFill);

    // Two reusable singleton rigs (Dobok Poomsae + Kyorugi Chung PSS)
    const poomsaeRig = createTaekwondoHumanoid({
      mode: 'poomsae',
      collarStyle: 'black',
      beltPrimary: '#161A24',
      danBars: 1,
    });
    const kyorugiRig = createTaekwondoHumanoid({
      mode: 'kyorugi',
      corner: 'chung',
      collarStyle: 'black',
      beltPrimary: '#161A24',
      danBars: 1,
    });
    poomsaeRig.root.visible = false;
    kyorugiRig.root.visible = false;
    scene.add(poomsaeRig.root, kyorugiRig.root);

    sharedBaker = {
      renderer,
      scene,
      camera,
      poomsaeRig,
      kyorugiRig,
      geometries,
      materials,
    };
    return sharedBaker;
  } catch {
    bakerFailed = true;
    return null;
  }
}

function renderSingleThumbnail(
  baker: SharedBakerContext,
  req: ThumbnailBakeRequest
): string {
  const meta = getTechniqueDemoMeta(req.id);
  const mode = req.mode ?? meta.recommendedMode;
  const cacheKey = buildCacheKey(req, mode);
  const cached = thumbnailCache.get(cacheKey);
  if (cached) return cached;

  const rig = mode === 'kyorugi' ? baker.kyorugiRig : baker.poomsaeRig;
  baker.poomsaeRig.root.visible = mode === 'poomsae';
  baker.kyorugiRig.root.visible = mode === 'kyorugi';

  // Apply requested belt & collar cleanly
  rig.setBelt({
    primary: req.beltPrimary ?? '#161A24',
    secondary: req.beltSecondary,
    stripe: req.beltStripe,
    danBars: req.danBars ?? 0,
    collarStyle:
      req.collarStyle ??
      ((req.danBars ?? 0) > 0 || req.beltPrimary === '#161A24' || req.beltPrimary === '#111827'
        ? 'black'
        : 'white'),
  });

  const phase = req.phase ?? getTechniqueHeroPhase(req.id);
  const pose = getTechniqueDemoPose3D(req.id, phase);

  // Settle belt tails cleanly over 3 short simulation steps so they drape naturally in the freeze-frame
  rig.applyPose(pose, 1 / 60);
  rig.applyPose(pose, 1 / 60);
  rig.applyPose(pose, 1 / 60);

  // Studio 3/4 portrait camera tuned cleanly for stances, hand strikes, and wide high kicks
  const isSideShowcase = meta.cameraPreset === 'side-bio';
  const isFrontShowcase = meta.cameraPreset === 'front-judge';
  const azimuth = isSideShowcase ? 1.12 : isFrontShowcase ? 0.28 : 0.62;
  const distance = isSideShowcase ? 3.55 : 3.25;
  const targetY = 0.92;
  const polar = 1.28;

  baker.camera.position.set(
    distance * Math.sin(polar) * Math.sin(azimuth),
    targetY + distance * Math.cos(polar),
    distance * Math.sin(polar) * Math.cos(azimuth)
  );
  baker.camera.lookAt(0, targetY, 0);

  baker.renderer.render(baker.scene, baker.camera);

  let dataUrl = '';
  try {
    dataUrl = baker.renderer.domElement.toDataURL('image/webp', 0.88);
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      dataUrl = baker.renderer.domElement.toDataURL('image/png');
    }
  } catch {
    dataUrl = baker.renderer.domElement.toDataURL('image/png');
  }

  thumbnailCache.set(cacheKey, dataUrl);
  return dataUrl;
}

/**
 * Synchronously retrieves (or renders via the single shared offscreen WebGL context)
 * a crisp 3D studio portrait data URL for any Codex technique, stance, footwork, feint,
 * block, or combo ID. Safe in Node/Vitest (returns `null` when WebGL unavailable).
 */
export function getTechniqueThumbnail3D(
  id: string,
  opts: Omit<ThumbnailBakeRequest, 'id'> = {}
): string | null {
  const req: ThumbnailBakeRequest = { id, ...opts };
  const meta = getTechniqueDemoMeta(id);
  const mode = req.mode ?? meta.recommendedMode;
  const key = buildCacheKey(req, mode);
  const existing = thumbnailCache.get(key);
  if (existing) return existing;

  const baker = ensureSharedBaker();
  if (!baker) return null;
  return renderSingleThumbnail(baker, req);
}

/**
 * Batch-bakes a list of 3D studio thumbnails using ONE single shared offscreen
 * WebGL context, yielding every 6 renders so the UI thread stays smooth at 60fps.
 */
export async function bakeTechniqueThumbnails3D(
  items: readonly ThumbnailBakeRequest[]
): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  const baker = ensureSharedBaker();
  if (!baker) return result;

  let renderedInBatch = 0;
  for (const item of items) {
    const meta = getTechniqueDemoMeta(item.id);
    const mode = item.mode ?? meta.recommendedMode;
    const key = buildCacheKey(item, mode);
    const cached = thumbnailCache.get(key);
    if (cached) {
      result[item.id] = cached;
      continue;
    }

    result[item.id] = renderSingleThumbnail(baker, item);
    renderedInBatch++;

    if (renderedInBatch % 6 === 0) {
      await new Promise<void>((resolve) => {
        if (typeof requestAnimationFrame !== 'undefined') {
          requestAnimationFrame(() => resolve());
        } else {
          setTimeout(resolve, 0);
        }
      });
    }
  }

  return result;
}

/**
 * Disposes the shared offscreen WebGL baker (optional teardown; cached data URLs stay usable).
 */
export function disposeThumbnailBaker(): void {
  if (!sharedBaker) return;
  sharedBaker.poomsaeRig.dispose();
  sharedBaker.kyorugiRig.dispose();
  for (const g of sharedBaker.geometries) g.dispose();
  for (const m of sharedBaker.materials) m.dispose();
  sharedBaker.renderer.dispose();
  try {
    sharedBaker.renderer.forceContextLoss();
  } catch {
    // Ignore if already lost
  }
  sharedBaker = null;
}

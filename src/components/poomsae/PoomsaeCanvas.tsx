import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type {
  FacialExpression,
  PoomsaeFaultType,
  PoomsaeForm,
  PoomsaeStep,
} from '../../types/taekwondo';
import {
  BurstParticles3D,
  CAMERA_PRESETS,
  RibbonTrail3D,
  blendPoses,
  createManagedRenderer,
  createOrbitCameraController,
  createTaekwondoHumanoid,
  getPoomsaeStanceBiomechanics,
  getPoomsaeStepPose3D,
  type BeltAppearanceUpdate,
  type CameraPreset,
  type HumanoidPose3D,
  type HumanoidRigController,
  type ManagedRendererController,
  type OrbitCameraController,
} from '../../engine/humanoid3d';
import { useI18n } from '../../i18n';
import { soundEngine } from '../../audio/soundEngine';
import type { PoomsaeCameraPreset } from './poomsaeCopy';

export interface BeltVisualStyle {
  primaryColor: string;
  secondaryColor?: string;
  stripeColor?: string;
  isDan?: boolean;
  danBars?: number;
  dobokCollar?: 'white' | 'poom' | 'black';
  label?: string;
}

export interface PoomsaeCanvasProps {
  form: PoomsaeForm;
  step: PoomsaeStep;
  currentStepIndex: number;
  beltStyle?: BeltVisualStyle;
  cameraPreset?: PoomsaeCameraPreset;
  showBiomechanics?: boolean;
  playbackSpeed?: number;
  stepTransitionKey?: string | number;
  fault?: PoomsaeFaultType | null;
  kihapBurstNonce?: number;
  impactFlash?: 'perfect' | 'good' | 'miss' | null;
  showPhaseHud?: boolean;
  enableFoley?: boolean;
  onPhaseChange?: (ratio: number) => void;
  className?: string;
}

const DEFAULT_BELT: BeltVisualStyle = {
  primaryColor: '#161A24',
  danBars: 1,
  isDan: true,
  dobokCollar: 'black',
};

const FLOOR_SCALE = 0.044; // Maps normalized 0..100 Yeonmuseon onto ~4.4m × 4.4m 3D hardwood mat

function floorToWorld(floorX: number, floorY: number): [number, number] {
  // 0° North = decreasing floorY -> +Z (facing front judge)
  // 270° West = decreasing floorX -> +X (athlete's left when facing +Z)
  return [-(floorX - 50) * FLOOR_SCALE, -(floorY - 50) * FLOOR_SCALE];
}

function directionDegToYawRad(directionDeg: number): number {
  return (-directionDeg * Math.PI) / 180;
}

function shortestRadDiff(fromRad: number, toRad: number): number {
  let diff = (toRad - fromRad) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function isKickTech(techId: string): boolean {
  const t = (techId || '').toLowerCase();
  return t.includes('chagi') || t.includes('kick') || t.includes('mureup');
}

function toBeltUpdate(belt: BeltVisualStyle): BeltAppearanceUpdate {
  return {
    primary: belt.primaryColor,
    secondary: belt.secondaryColor,
    stripe: belt.stripeColor,
    danBars: belt.danBars,
    collarStyle: belt.dobokCollar ?? (belt.isDan ? 'black' : 'white'),
  };
}

// ============================================================================
// PROCEDURAL KOREAN DOJANG TEXTURES (WOOD PLANKS + TAEGEUK WALL EMBLEM)
// ============================================================================

function createHardwoodTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Rich warm Korean oak hardwood planks
  ctx.fillStyle = '#4e3522';
  ctx.fillRect(0, 0, 512, 512);

  const plankRows = 8;
  const rowH = 512 / plankRows;
  const tones = ['#5a3d27', '#4b321f', '#63432b', '#523722', '#5f4029', '#49301e'];

  for (let r = 0; r < plankRows; r++) {
    const y = r * rowH;
    const offset = (r % 2) * 128 + ((r * 53) % 70);
    for (let c = -1; c <= 2; c++) {
      const x = c * 256 + offset;
      ctx.fillStyle = tones[(r * 3 + c + 6) % tones.length];
      ctx.fillRect(x, y, 254, rowH - 2);

      // Subtle wood grain fibers
      ctx.strokeStyle = 'rgba(28, 16, 8, 0.16)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        const gy = y + 6 + g * ((rowH - 12) / 6);
        ctx.beginPath();
        ctx.moveTo(x + 2, gy);
        ctx.bezierCurveTo(x + 80, gy + (g % 2 ? 2 : -2), x + 170, gy + (g % 2 ? -2 : 2), x + 252, gy);
        ctx.stroke();
      }

      // Soft plank highlight sheen
      ctx.fillStyle = 'rgba(255, 224, 175, 0.04)';
      ctx.fillRect(x, y + 1, 254, 4);
    }

    // Recessed dark groove between plank rows
    ctx.fillStyle = '#25170e';
    ctx.fillRect(0, y + rowH - 2, 512, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

function createTaegeukBannerTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 228;
  const r = 138;

  // Outer championship gold ring
  ctx.beginPath();
  ctx.arc(cx, cy, r + 18, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(240, 185, 58, 0.72)';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(9, 13, 22, 0.86)';
  ctx.fill();

  // Authentic Taegeuk Yin-Yang swirl (Red top Yang, Blue bottom Yin)
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 6);

  // Top Red Half
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI, 0, false);
  ctx.arc(r / 2, 0, r / 2, 0, Math.PI, false);
  ctx.arc(-r / 2, 0, r / 2, 0, Math.PI, true);
  ctx.closePath();
  ctx.fillStyle = '#D92638';
  ctx.fill();

  // Bottom Blue Half
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI, false);
  ctx.arc(-r / 2, 0, r / 2, Math.PI, 0, true);
  ctx.arc(r / 2, 0, r / 2, Math.PI, 0, false);
  ctx.closePath();
  ctx.fillStyle = '#1458E0';
  ctx.fill();
  ctx.restore();

  // Korean Calligraphy beneath Taegeuk
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 44px "Noto Sans KR", serif';
  ctx.fillStyle = '#F0B93A';
  ctx.fillText('국기원 · 태권도', cx, 434);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// 3D DOJANG ARCHITECTURE BUILDER
// ============================================================================

function buildDojangEnvironment(scene: THREE.Scene): { dispose: () => void } {
  const disposables: Array<{ dispose: () => void }> = [];
  const envGroup = new THREE.Group();
  envGroup.name = 'kukkiwon_dojang_3d';
  scene.add(envGroup);

  const woodTex = createHardwoodTexture();
  if (woodTex) disposables.push(woodTex);

  // 1. Polished Hardwood Floor
  const floorGeo = new THREE.PlaneGeometry(13.5, 13.5);
  const floorMat = new THREE.MeshStandardMaterial({
    map: woodTex ?? undefined,
    color: woodTex ? 0xffffff : 0x523722,
    roughness: 0.34,
    metalness: 0.08,
  });
  disposables.push(floorGeo, floorMat);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  envGroup.add(floorMesh);

  // 2. Recessed Center Competition Mat Frame (5.6m × 5.6m golden-edged hardwood border)
  const borderMat = new THREE.MeshStandardMaterial({
    color: 0xd9a22e,
    emissive: 0x3f2a06,
    emissiveIntensity: 0.45,
    roughness: 0.4,
    metalness: 0.55,
  });
  disposables.push(borderMat);
  const matHalf = 2.75;
  const barThickness = 0.045;
  const hBarGeo = new THREE.BoxGeometry(matHalf * 2 + barThickness, 0.008, barThickness);
  const vBarGeo = new THREE.BoxGeometry(barThickness, 0.008, matHalf * 2 + barThickness);
  disposables.push(hBarGeo, vBarGeo);
  for (const zSign of [-1, 1]) {
    const bar = new THREE.Mesh(hBarGeo, borderMat);
    bar.position.set(0, 0.004, zSign * matHalf);
    envGroup.add(bar);
  }
  for (const xSign of [-1, 1]) {
    const bar = new THREE.Mesh(vBarGeo, borderMat);
    bar.position.set(xSign * matHalf, 0.004, 0);
    envGroup.add(bar);
  }

  // Subtle floor compass ticks around center
  const ringGeo = new THREE.RingGeometry(2.35, 2.41, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf0b93a,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(ringGeo, ringMat);
  const centerRing = new THREE.Mesh(ringGeo, ringMat);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.y = 0.005;
  envGroup.add(centerRing);

  // 3. Traditional Korean Changsal Lattice Backdrop Wall (at z = -4.8m) & Side Accents
  const cedarMat = new THREE.MeshStandardMaterial({
    color: 0x261a12,
    roughness: 0.72,
    metalness: 0.06,
  });
  const wallDarkMat = new THREE.MeshStandardMaterial({
    color: 0x101624,
    roughness: 0.85,
    metalness: 0.05,
  });
  const hanjiMat = new THREE.MeshStandardMaterial({
    color: 0xe9dbc2,
    emissive: 0x4b3519,
    emissiveIntensity: 0.32,
    roughness: 0.9,
  });
  disposables.push(cedarMat, wallDarkMat, hanjiMat);

  const backWallGeo = new THREE.BoxGeometry(13.5, 4.8, 0.2);
  disposables.push(backWallGeo);
  const backWall = new THREE.Mesh(backWallGeo, wallDarkMat);
  backWall.position.set(0, 2.4, -4.9);
  backWall.receiveShadow = true;
  envGroup.add(backWall);

  // Wooden baseboard & crown molding
  const trimGeo = new THREE.BoxGeometry(13.5, 0.24, 0.26);
  disposables.push(trimGeo);
  const baseTrim = new THREE.Mesh(trimGeo, cedarMat);
  baseTrim.position.set(0, 0.12, -4.82);
  envGroup.add(baseTrim);
  const topTrim = new THREE.Mesh(trimGeo, cedarMat);
  topTrim.position.set(0, 4.55, -4.82);
  envGroup.add(topTrim);

  // Structural cedar pillars
  const pillarGeo = new THREE.BoxGeometry(0.24, 4.8, 0.34);
  disposables.push(pillarGeo);
  for (const px of [-5.2, -2.0, 2.0, 5.2]) {
    const pillar = new THREE.Mesh(pillarGeo, cedarMat);
    pillar.position.set(px, 2.4, -4.76);
    envGroup.add(pillar);
  }

  // Backlit Changsal Lattice Windows (left & right bays of Dojang back wall)
  const buildChangsalBay = (cx: number, cz: number, rotY = 0) => {
    const bay = new THREE.Group();
    bay.position.set(cx, 2.25, cz);
    bay.rotation.y = rotY;

    const panelGeo = new THREE.PlaneGeometry(2.7, 3.3);
    disposables.push(panelGeo);
    const paper = new THREE.Mesh(panelGeo, hanjiMat);
    bay.add(paper);

    const vBarG = new THREE.BoxGeometry(0.055, 3.35, 0.05);
    const hBarG = new THREE.BoxGeometry(2.75, 0.055, 0.05);
    disposables.push(vBarG, hBarG);

    for (const vx of [-1.34, -0.67, 0, 0.67, 1.34]) {
      const m = new THREE.Mesh(vBarG, cedarMat);
      m.position.set(vx, 0, 0.025);
      bay.add(m);
    }
    for (const hy of [-1.64, -0.82, 0, 0.82, 1.64]) {
      const m = new THREE.Mesh(hBarG, cedarMat);
      m.position.set(0, hy, 0.025);
      bay.add(m);
    }
    envGroup.add(bay);
  };

  buildChangsalBay(-3.6, -4.76, 0);
  buildChangsalBay(3.6, -4.76, 0);
  // Subtle flanking side wall lattice panels so 360° orbit always feels enclosed in an authentic Dojang
  buildChangsalBay(-6.3, -1.6, Math.PI * 0.5);
  buildChangsalBay(6.3, -1.6, -Math.PI * 0.5);

  // 4. Illuminated Center Taegeuk Emblem Plaque on Back Wall
  const emblemTex = createTaegeukBannerTexture();
  if (emblemTex) disposables.push(emblemTex);
  const emblemGeo = new THREE.PlaneGeometry(2.5, 2.5);
  const emblemMat = new THREE.MeshBasicMaterial({
    map: emblemTex ?? undefined,
    transparent: true,
    opacity: 0.94,
  });
  disposables.push(emblemGeo, emblemMat);
  const emblemMesh = new THREE.Mesh(emblemGeo, emblemMat);
  emblemMesh.position.set(0, 2.48, -4.72);
  envGroup.add(emblemMesh);

  // 5. Studio 3-Point + Floor-Bounce Lighting Rig (Warm Dojang Key + Taegeuk Rim Halos + Soft Floor Bounce)
  const hemi = new THREE.HemisphereLight(0xf4f8ff, 0x4d3420, 0.86);
  scene.add(hemi);

  // Warm front-right Key Light casting crisp PCF shadows beneath the sculpted Dobok athlete
  const keyLight = new THREE.DirectionalLight(0xfff2de, 1.52);
  keyLight.position.set(3.1, 6.0, 4.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.camera.left = -4.5;
  keyLight.shadow.camera.right = 4.5;
  keyLight.shadow.camera.top = 4.5;
  keyLight.shadow.camera.bottom = -4.5;
  keyLight.shadow.bias = -0.00045;
  scene.add(keyLight);

  // Overhead warm Dojang lantern spotlight highlighting sculpted face, V-neck lapels & woven cotton Dobok
  const spot = new THREE.SpotLight(0xffe2b2, 2.5, 14, Math.PI * 0.32, 0.55, 1.15);
  spot.position.set(-0.35, 5.5, 1.2);
  spot.target.position.set(0, 0.95, 0);
  scene.add(spot, spot.target);

  // Subtle warm hardwood floor-bounce fill light lifting shadows under jawline, belt knot & Dobok skirt
  const bounceFill = new THREE.DirectionalLight(0xdca872, 0.42);
  bounceFill.position.set(0.4, -2.0, 2.4);
  scene.add(bounceFill);

  // Cool Taegeuk Cobalt Back-Left Rim Light carving crisp white-Dobok silhouette separation
  const chungRim = new THREE.DirectionalLight(0x4a92ff, 0.95);
  chungRim.position.set(-4.2, 3.2, -3.6);
  scene.add(chungRim);

  // Subtle Taegeuk Crimson-Warm Back-Right Rim Accent
  const hongRim = new THREE.PointLight(0xff6472, 0.92, 12);
  hongRim.position.set(3.9, 2.4, -2.8);
  scene.add(hongRim);

  return {
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

// ============================================================================
// 3D FLOOR YEONMUSEON PATH & BIOMECHANICS OVERLAY BUILDERS
// ============================================================================

interface BiomechanicsOverlay3D {
  group: THREE.Group;
  update: (
    rig: HumanoidRigController,
    athleteX: number,
    athleteZ: number,
    athleteYaw: number,
    step: PoomsaeStep,
    fault: PoomsaeFaultType | null
  ) => void;
  dispose: () => void;
}

function createBiomechanicsOverlay3D(): BiomechanicsOverlay3D {
  const group = new THREE.Group();
  group.name = 'kukkiwon_biomechanics_3d';
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Stance-length floor caliper line (heelL <-> heelR)
  const stanceLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(),
    new THREE.Vector3(0.5, 0, 0),
  ]);
  const stanceLineMat = new THREE.LineBasicMaterial({ color: 0xf0b93a });
  disposables.push(stanceLineGeo, stanceLineMat);
  const stanceLine = new THREE.Line(stanceLineGeo, stanceLineMat);
  group.add(stanceLine);

  // Caliper floor ring endpoints
  const endRingGeo = new THREE.RingGeometry(0.04, 0.065, 20);
  const endRingMat = new THREE.MeshBasicMaterial({
    color: 0xf0b93a,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  disposables.push(endRingGeo, endRingMat);
  const heelRingL = new THREE.Mesh(endRingGeo, endRingMat);
  const heelRingR = new THREE.Mesh(endRingGeo, endRingMat);
  heelRingL.rotation.x = -Math.PI / 2;
  heelRingR.rotation.x = -Math.PI / 2;
  group.add(heelRingL, heelRingR);

  // 2. Vertical front knee plumb line
  const plumbGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.5, 0),
    new THREE.Vector3(0, 0.015, 0),
  ]);
  const plumbMat = new THREE.LineBasicMaterial({ color: 0x34d399 });
  disposables.push(plumbGeo, plumbMat);
  const plumbLine = new THREE.Line(plumbGeo, plumbMat);
  group.add(plumbLine);

  const plumbDotGeo = new THREE.RingGeometry(0.03, 0.065, 20);
  const plumbDotMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });
  disposables.push(plumbDotGeo, plumbDotMat);
  const plumbDot = new THREE.Mesh(plumbDotGeo, plumbDotMat);
  plumbDot.rotation.x = -Math.PI / 2;
  group.add(plumbDot);

  // 3. Rear-foot rotation angle arc on floor (wrapped in Y-pivot for clean world yaw)
  const rearArcPivot = new THREE.Group();
  const rearArcGeo = new THREE.RingGeometry(0.14, 0.175, 24, 1, 0, Math.PI * 0.5);
  const rearArcMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
  });
  disposables.push(rearArcGeo, rearArcMat);
  const rearArc = new THREE.Mesh(rearArcGeo, rearArcMat);
  rearArc.rotation.x = -Math.PI / 2;
  rearArcPivot.add(rearArc);
  group.add(rearArcPivot);

  // 4. Three horizontal target-zone height halo rings around athlete (Arae / Momtong / Olgul)
  const zoneGeo = new THREE.RingGeometry(0.56, 0.59, 48);
  disposables.push(zoneGeo);
  const makeZoneRing = (color: number, y: number) => {
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    disposables.push(mat);
    const mesh = new THREE.Mesh(zoneGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    group.add(mesh);
    return { mesh, mat };
  };

  const zoneLow = makeZoneRing(0xf0b93a, 0.66);
  const zoneMid = makeZoneRing(0x1e6bff, 1.18);
  const zoneHigh = makeZoneRing(0xe63946, 1.56);

  // 5. Required official heading arrow on the floor (drawn along -Y so rotation.x=-PI/2 maps to +Z forward!)
  const headingArrowPivot = new THREE.Group();
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, -0.92);
  arrowShape.lineTo(0.11, -0.70);
  arrowShape.lineTo(0.035, -0.72);
  arrowShape.lineTo(0.035, -0.46);
  arrowShape.lineTo(-0.035, -0.46);
  arrowShape.lineTo(-0.035, -0.72);
  arrowShape.lineTo(-0.11, -0.70);
  arrowShape.closePath();
  const arrowGeo = new THREE.ShapeGeometry(arrowShape);
  const arrowMat = new THREE.MeshBasicMaterial({
    color: 0x22c58b,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  disposables.push(arrowGeo, arrowMat);
  const headingArrow = new THREE.Mesh(arrowGeo, arrowMat);
  headingArrow.rotation.x = -Math.PI / 2;
  headingArrowPivot.add(headingArrow);
  headingArrowPivot.position.y = 0.018;
  group.add(headingArrowPivot);

  const tmpL = new THREE.Vector3();
  const tmpR = new THREE.Vector3();
  const tmpKL = new THREE.Vector3();
  const tmpKR = new THREE.Vector3();
  const tmpFwd = new THREE.Vector3();

  const update = (
    rig: HumanoidRigController,
    athleteX: number,
    athleteZ: number,
    athleteYaw: number,
    step: PoomsaeStep,
    fault: PoomsaeFaultType | null
  ) => {
    rig.getJointWorldPosition('heelL', tmpL);
    rig.getJointWorldPosition('heelR', tmpR);
    rig.getJointWorldPosition('kneeL', tmpKL);
    rig.getJointWorldPosition('kneeR', tmpKR);

    const stanceAlert = fault === 'shallow-stance';
    stanceLineMat.color.setHex(stanceAlert ? 0xe63946 : 0xf0b93a);
    endRingMat.color.setHex(stanceAlert ? 0xe63946 : 0xf0b93a);

    const posAttr = stanceLineGeo.attributes.position as THREE.BufferAttribute;
    posAttr.setXYZ(0, tmpL.x, 0.018, tmpL.z);
    posAttr.setXYZ(1, tmpR.x, 0.018, tmpR.z);
    posAttr.needsUpdate = true;

    heelRingL.position.set(tmpL.x, 0.018, tmpL.z);
    heelRingR.position.set(tmpR.x, 0.018, tmpR.z);

    // Determine front vs rear foot along athlete facing forward vector
    tmpFwd.set(Math.sin(athleteYaw), 0, Math.cos(athleteYaw));
    const projL = (tmpL.x - athleteX) * tmpFwd.x + (tmpL.z - athleteZ) * tmpFwd.z;
    const projR = (tmpR.x - athleteX) * tmpFwd.x + (tmpR.z - athleteZ) * tmpFwd.z;
    const frontKnee = projL >= projR ? tmpKL : tmpKR;
    const rearHeel = projL >= projR ? tmpR : tmpL;

    plumbMat.color.setHex(stanceAlert ? 0xe63946 : 0x34d399);
    plumbDotMat.color.setHex(stanceAlert ? 0xe63946 : 0x34d399);
    const pAttr = plumbGeo.attributes.position as THREE.BufferAttribute;
    pAttr.setXYZ(0, frontKnee.x, frontKnee.y, frontKnee.z);
    pAttr.setXYZ(1, frontKnee.x, 0.018, frontKnee.z);
    pAttr.needsUpdate = true;
    plumbDot.position.set(frontKnee.x, 0.018, frontKnee.z);

    rearArcPivot.position.set(rearHeel.x, 0.018, rearHeel.z);
    rearArcPivot.rotation.y = athleteYaw;

    // Height zone bands follow athlete X/Z
    zoneLow.mesh.position.set(athleteX, 0.66, athleteZ);
    zoneMid.mesh.position.set(athleteX, 1.18, athleteZ);
    zoneHigh.mesh.position.set(athleteX, 1.56, athleteZ);

    zoneLow.mat.opacity = step.targetZone === 'low' ? 0.62 : 0.12;
    zoneMid.mat.opacity = step.targetZone === 'middle' ? 0.62 : 0.12;
    zoneHigh.mat.opacity = step.targetZone === 'high' ? 0.62 : 0.12;

    // Official required heading arrow anchored at athlete's floor center
    const officialYaw = directionDegToYawRad(step.directionDeg);
    headingArrowPivot.position.set(athleteX, 0.018, athleteZ);
    headingArrowPivot.rotation.y = officialYaw;
    arrowMat.color.setHex(fault === 'wrong-direction' ? 0xe63946 : 0x22c58b);
  };

  return {
    group,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

// ============================================================================
// MAIN TRUE 3D POOMSAE CANVAS COMPONENT
// ============================================================================

export const PoomsaeCanvas: React.FC<PoomsaeCanvasProps> = ({
  form,
  step,
  currentStepIndex,
  beltStyle = DEFAULT_BELT,
  cameraPreset = 'dojang-34',
  showBiomechanics = false,
  playbackSpeed = 1.0,
  stepTransitionKey,
  fault = null,
  kihapBurstNonce = 0,
  impactFlash = null,
  showPhaseHud = false,
  enableFoley = true,
  onPhaseChange,
  className = '',
}) => {
  const { locale, t } = useI18n();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [kihapBannerVisible, setKihapBannerVisible] = useState(false);
  const [livePhaseRatio, setLivePhaseRatio] = useState(1.0);
  const [isSkinnedRig, setIsSkinnedRig] = useState(true);
  const [liveExpression, setLiveExpression] = useState<FacialExpression>('focused');

  // Latest props ref for 60fps loop without recreating WebGL context
  const propsRef = useRef({
    form,
    step,
    currentStepIndex,
    beltStyle,
    cameraPreset,
    showBiomechanics,
    playbackSpeed,
    fault,
    showPhaseHud,
    enableFoley,
    onPhaseChange,
  });
  propsRef.current = {
    form,
    step,
    currentStepIndex,
    beltStyle,
    cameraPreset,
    showBiomechanics,
    playbackSpeed,
    fault,
    showPhaseHud,
    enableFoley,
    onPhaseChange,
  };

  // Three.js controllers ref
  const threeRef = useRef<{
    managed: ManagedRendererController | null;
    scene: THREE.Scene | null;
    camera: THREE.PerspectiveCamera | null;
    orbit: OrbitCameraController | null;
    rig: HumanoidRigController | null;
    trailA: RibbonTrail3D | null;
    trailB: RibbonTrail3D | null;
    particles: BurstParticles3D | null;
    bioOverlay: BiomechanicsOverlay3D | null;
    floorPathGroup: THREE.Group | null;
  }>({
    managed: null,
    scene: null,
    camera: null,
    orbit: null,
    rig: null,
    trailA: null,
    trailB: null,
    particles: null,
    bioOverlay: null,
    floorPathGroup: null,
  });

  // Persistent animation interpolation state
  const initPos = floorToWorld(step.floorX, step.floorY);
  const initYaw = directionDegToYawRad(step.directionDeg);
  const animRef = useRef({
    fromPose: getPoomsaeStepPose3D(step, 1.0, fault),
    currentPose: getPoomsaeStepPose3D(step, 1.0, fault),
    fromX: initPos[0],
    fromZ: initPos[1],
    curX: initPos[0],
    curZ: initPos[1],
    tgtX: initPos[0],
    tgtZ: initPos[1],
    fromYaw: initYaw,
    curYaw: initYaw,
    tgtYaw: initYaw,
    transitionT: 1.0,
    transitionDur: 0.65,
    kihapFired: false,
    stompFired: false,
    snapFired: false,
    manualKihapExprTimer: 0,
    lastExpression: 'focused' as FacialExpression,
    lastPhaseEmitAt: 0,
    lastEmittedRatio: -1,
    lastStepKey: `${form.id}-${step.stepNumber}-${fault ?? 'none'}-${stepTransitionKey ?? ''}`,
    lastKihapNonce: kihapBurstNonce,
    userOrbited: false,
  });

  // Helper to rebuild the glowing 3D Yeonmuseon floor path whenever form or stepIndex updates
  const rebuildYeonmuseonFloor = (targetForm: PoomsaeForm, activeIdx: number) => {
    const group = threeRef.current.floorPathGroup;
    if (!group) return;

    // Dispose old children
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      const mesh = child as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material.dispose();
      }
    }

    if (targetForm.steps.length === 0) return;

    const pts = targetForm.steps.map((s) => {
      const [wx, wz] = floorToWorld(s.floorX, s.floorY);
      return new THREE.Vector3(wx, 0.011, wz);
    });

    // Full Yeonmuseon blueprint path
    if (pts.length >= 2) {
      const fullGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const fullMat = new THREE.LineBasicMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.34,
      });
      group.add(new THREE.Line(fullGeo, fullMat));
    }

    // Completed glowing Taegeuk cobalt-gold path
    const donePts = pts.slice(0, Math.min(activeIdx + 1, pts.length));
    if (donePts.length >= 2) {
      const doneGeo = new THREE.BufferGeometry().setFromPoints(donePts);
      const doneMat = new THREE.LineBasicMaterial({
        color: 0x3b82f6,
        transparent: true,
        opacity: 0.95,
      });
      const doneLine = new THREE.Line(doneGeo, doneMat);
      doneLine.position.y = 0.003;
      group.add(doneLine);
    }

    // Step floor rings + Kihap gold markers
    targetForm.steps.forEach((s, idx) => {
      const p = pts[idx];
      const isCurrent = idx === activeIdx;
      const isCompleted = idx < activeIdx;

      const rInner = isCurrent ? 0.095 : s.isKihap ? 0.075 : 0.042;
      const rOuter = isCurrent ? 0.145 : s.isKihap ? 0.115 : 0.068;
      const ringGeo = new THREE.RingGeometry(rInner, rOuter, 24);
      const color = isCurrent
        ? 0xf0b93a
        : s.isKihap
        ? 0xf59e0b
        : isCompleted
        ? 0x2563eb
        : 0x64748b;
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: isCurrent ? 0.92 : s.isKihap ? 0.72 : 0.45,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(p.x, isCurrent ? 0.015 : 0.012, p.z);
      group.add(ring);
    });
  };

  // Mount Three.js scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090d16);
    scene.fog = new THREE.FogExp2(0x090d16, 0.042);

    const camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.1, 45);
    const managed = createManagedRenderer(container, {
      exposure: 1.16,
      onResize: (w, h) => {
        camera.aspect = Math.max(0.4, w / Math.max(1, h));
        camera.updateProjectionMatrix();
      },
    });
    camera.aspect = Math.max(0.4, managed.width / Math.max(1, managed.height));
    camera.updateProjectionMatrix();

    const env = buildDojangEnvironment(scene);

    const floorPathGroup = new THREE.Group();
    floorPathGroup.name = 'yeonmuseon_floor_3d';
    scene.add(floorPathGroup);

    const rig = createTaekwondoHumanoid({
      mode: 'poomsae',
      collarStyle: propsRef.current.beltStyle.dobokCollar ?? (propsRef.current.beltStyle.isDan ? 'black' : 'white'),
      beltPrimary: propsRef.current.beltStyle.primaryColor,
      beltSecondary: propsRef.current.beltStyle.secondaryColor,
      beltStripe: propsRef.current.beltStyle.stripeColor,
      danBars: propsRef.current.beltStyle.danBars,
    });
    const [sx, sz] = floorToWorld(propsRef.current.step.floorX, propsRef.current.step.floorY);
    rig.root.position.set(sx, 0, sz);
    rig.root.rotation.y = directionDegToYawRad(propsRef.current.step.directionDeg);
    scene.add(rig.root);
    setIsSkinnedRig(Boolean(rig.isSkinned));

    const trailA = new RibbonTrail3D({ maxPoints: 24, lifetime: 0.36, width: 0.09, color: 0x3b82f6, opacity: 0.8 });
    const trailB = new RibbonTrail3D({ maxPoints: 20, lifetime: 0.34, width: 0.08, color: 0xf0b93a, opacity: 0.72 });
    scene.add(trailA.mesh, trailB.mesh);

    const particles = new BurstParticles3D();
    scene.add(particles.group);

    const bioOverlay = createBiomechanicsOverlay3D();
    bioOverlay.group.visible = propsRef.current.showBiomechanics;
    scene.add(bioOverlay.group);

    const orbit = createOrbitCameraController(camera, managed.canvas, {
      initialPreset: propsRef.current.cameraPreset as CameraPreset,
      minDistance: 1.85,
      maxDistance: 8.8,
      onUserOrbit: () => {
        animRef.current.userOrbited = true;
      },
    });
    orbit.setTarget([sx, 0.94, sz], true);

    threeRef.current = {
      managed,
      scene,
      camera,
      orbit,
      rig,
      trailA,
      trailB,
      particles,
      bioOverlay,
      floorPathGroup,
    };

    rebuildYeonmuseonFloor(propsRef.current.form, propsRef.current.currentStepIndex);

    const tmpJointA = new THREE.Vector3();
    const tmpJointB = new THREE.Vector3();
    const tmpDustPos = new THREE.Vector3();

    let rafId = 0;
    let lastTs = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const p = propsRef.current;
      const st = animRef.current;
      const spd = Math.max(0.25, Math.min(2.5, p.playbackSpeed || 1.0));

      // Advance step transition
      if (st.transitionT < 1.0) {
        st.transitionT = Math.min(1.0, st.transitionT + (dt * spd) / Math.max(0.2, st.transitionDur));
      }

      // Throttled live phase broadcast (~20Hz) to synchronize 4-Phase Kukkiwon Indicator & Video Comparison
      if (
        (now - st.lastPhaseEmitAt >= 48 || st.transitionT >= 1.0) &&
        Math.abs(st.transitionT - st.lastEmittedRatio) > 0.012
      ) {
        st.lastPhaseEmitAt = now;
        st.lastEmittedRatio = st.transitionT;
        setLivePhaseRatio(st.transitionT);
        p.onPhaseChange?.(st.transitionT);
      }

      // Smoothly translate athlete across 3D Yeonmuseon floor & rotate to facing yaw
      const moveEase = 1 - Math.pow(1 - Math.min(1, st.transitionT * 1.45), 3);
      st.curX = st.fromX + (st.tgtX - st.fromX) * moveEase;
      st.curZ = st.fromZ + (st.tgtZ - st.fromZ) * moveEase;
      const yawDelta = shortestRadDiff(st.fromYaw, st.tgtYaw);
      st.curYaw = st.fromYaw + yawDelta * moveEase;

      rig.root.position.set(st.curX, 0, st.curZ);
      rig.root.rotation.y = st.curYaw;

      // Evaluate true 3D multi-phase biomechanical pose (Chamber -> Axial Twist -> Kime Lock -> Hold)
      // Smooth cubic cross-fade over the first 22% so consecutive Kukkiwon movements flow seamlessly
      const phasePose: HumanoidPose3D = getPoomsaeStepPose3D(p.step, st.transitionT, p.fault ?? null);
      const rawBlend = Math.min(1, st.transitionT / 0.24);
      const smoothBlend = rawBlend * rawBlend * (3 - 2 * rawBlend);
      const finalPose = st.transitionT >= 0.999 ? phasePose : blendPoses(st.fromPose, phasePose, smoothBlend);
      st.currentPose = finalPose;
      rig.applyPose(finalPose, dt);

      // Drive expressive 3D facial rig: fierce open-mouth Kihap shout on Kihap moves/bursts,
      // intense furrowed-brow Effort during kicks & explosive blocks, calm Focused at rest.
      st.manualKihapExprTimer = Math.max(0, st.manualKihapExprTimer - dt);
      let nextExpr: FacialExpression = 'focused';
      let exprIntensity = 0.6;
      if (st.manualKihapExprTimer > 0) {
        nextExpr = 'kihap';
        exprIntensity = Math.min(1, 0.55 + st.manualKihapExprTimer * 0.6);
      } else if (p.step.isKihap && p.fault !== 'missed-kihap' && st.transitionT >= 0.42) {
        nextExpr = 'kihap';
        // Hold crisp Kihap shout posture clearly visible when paused/studying a Kihap step
        exprIntensity = st.transitionT < 0.85 ? 1.0 : 0.88;
      } else if (
        p.fault !== 'missed-kihap' &&
        (isKickTech(p.step.techniqueId) || p.step.tempo === 'explosive' || p.step.tempo === 'fast') &&
        st.transitionT >= 0.22 &&
        st.transitionT <= 0.92
      ) {
        nextExpr = 'effort';
        exprIntensity = isKickTech(p.step.techniqueId) ? 0.92 : 0.78;
      } else if (p.step.tempo !== 'slow' && st.transitionT >= 0.30 && st.transitionT <= 0.76) {
        nextExpr = 'effort';
        exprIntensity = 0.65;
      }
      rig.setExpression(nextExpr, exprIntensity);
      if (nextExpr !== st.lastExpression) {
        st.lastExpression = nextExpr;
        setLiveExpression(nextExpr);
      }

      // Keep camera smoothly tracking athlete's floor position
      const targetY = p.cameraPreset === 'top-down' ? 0.15 : 0.94;
      orbit.setTarget([st.curX, targetY, st.curZ], false);

      // In Side Biomechanics preset (unless user manually orbited), lock perpendicular to athlete's facing!
      if (p.cameraPreset === 'side-bio' && !st.userOrbited) {
        const spec = CAMERA_PRESETS['side-bio'];
        orbit.setSpherical(st.curYaw + Math.PI * 0.5, spec.polar, spec.distance, false);
      }

      orbit.update(dt);

      // Kinetic 3D Limb Ribbon Trails during active snap phase
      if (st.transitionT > 0.14 && st.transitionT < 0.78) {
        const trailHex =
          p.step.isKihap && p.fault !== 'missed-kihap'
            ? 0xf0b93a
            : p.step.targetZone === 'high'
            ? 0xe63946
            : 0x2f80ff;
        trailA.setColor(trailHex);
        trailA.setWidth(isKickTech(p.step.techniqueId) ? 0.12 : 0.085);

        const limb = finalPose.activeLimb ?? (p.step.handOrFoot === 'right' ? 'right-arm' : 'left-arm');
        if (limb === 'left-arm' || limb === 'both-arms') {
          rig.getJointWorldPosition('handTipL', tmpJointA);
          trailA.pushPoint(tmpJointA);
        }
        if (limb === 'right-arm') {
          rig.getJointWorldPosition('handTipR', tmpJointA);
          trailA.pushPoint(tmpJointA);
        }
        if (limb === 'both-arms') {
          rig.getJointWorldPosition('handTipR', tmpJointB);
          trailB.setColor(0xf0b93a);
          trailB.pushPoint(tmpJointB);
        }
        if (limb === 'left-leg') {
          rig.getJointWorldPosition('toeTipL', tmpJointA);
          trailA.pushPoint(tmpJointA);
        }
        if (limb === 'right-leg') {
          rig.getJointWorldPosition('toeTipR', tmpJointA);
          trailA.pushPoint(tmpJointA);
        }
      }
      trailA.update(dt);
      trailB.update(dt);

      // Stance stomp dust motes + crisp foot-plant foley around peak stance lock
      if (!st.stompFired && st.transitionT >= 0.52) {
        st.stompFired = true;
        const sid = (p.step.stanceId || '').toLowerCase();
        const isDeepStance =
          sid.includes('ap-kubi') ||
          sid.includes('dwit-kubi') ||
          sid.includes('juchum') ||
          sid.includes('beom') ||
          p.step.isKihap;
        if (isDeepStance) {
          tmpDustPos.set(st.curX, 0.03, st.curZ);
          particles.emitFootDust(tmpDustPos, 0xe8d5b7, p.step.isKihap ? 12 : 7);
          if (p.enableFoley) {
            soundEngine.playFootPlant(p.step.isKihap ? 1.0 : 0.72);
          }
        }
      }

      // Crisp cotton Dobok snap foley on explosive Kime lock (blocks, punches, strikes)
      if (!st.snapFired && st.transitionT >= 0.60) {
        st.snapFired = true;
        if (p.enableFoley && p.step.tempo !== 'slow' && p.fault !== 'missed-kihap') {
          soundEngine.playDobokSnap(p.step.isKihap || p.step.tempo === 'explosive' ? 1.0 : 0.7);
        }
      }

      // Automatic 3D Kihap Shockwave Ring on Kihap steps (unless suppressed by missed-kihap fault!)
      if (!st.kihapFired && p.step.isKihap && p.fault !== 'missed-kihap' && st.transitionT >= 0.58) {
        st.kihapFired = true;
        rig.getJointWorldPosition('chest', tmpJointA);
        particles.emitKihapRing(new THREE.Vector3(st.curX, 0.06, st.curZ), 0xf0b93a, 2.05);
        particles.emitKihapRing(new THREE.Vector3(st.curX, 0.08, st.curZ), 0xe63946, 1.45);
        particles.emitImpact(tmpJointA, 0xf0b93a, 14);
        setKihapBannerVisible(true);
        window.setTimeout(() => setKihapBannerVisible(false), 950);
      }

      particles.update(dt);

      // 3D Biomechanics Overlay
      bioOverlay.group.visible = p.showBiomechanics;
      if (p.showBiomechanics) {
        bioOverlay.update(rig, st.curX, st.curZ, st.curYaw, p.step, p.fault ?? null);
      }

      if (managed.renderer) {
        managed.renderer.render(scene, camera);
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      orbit.dispose();
      trailA.dispose();
      trailB.dispose();
      particles.dispose();
      bioOverlay.dispose();
      rig.dispose();
      env.dispose();
      managed.dispose();
      threeRef.current = {
        managed: null,
        scene: null,
        camera: null,
        orbit: null,
        rig: null,
        trailA: null,
        trailB: null,
        particles: null,
        bioOverlay: null,
        floorPathGroup: null,
      };
    };
  }, []);

  // Update 3D Belt & Collar dynamically when player toggles belt source or selects another form
  useEffect(() => {
    threeRef.current.rig?.setBelt(toBeltUpdate(beltStyle));
  }, [beltStyle]);

  // Update Camera Preset smoothly
  useEffect(() => {
    const orbit = threeRef.current.orbit;
    if (!orbit) return;
    animRef.current.userOrbited = false;
    orbit.setPreset(cameraPreset as CameraPreset, false);
    if (cameraPreset === 'side-bio') {
      const spec = CAMERA_PRESETS['side-bio'];
      orbit.setSpherical(animRef.current.curYaw + Math.PI * 0.5, spec.polar, spec.distance, false);
    }
  }, [cameraPreset]);

  // Rebuild 3D Yeonmuseon floor path when form or step changes
  useEffect(() => {
    rebuildYeonmuseonFloor(form, currentStepIndex);
  }, [form, currentStepIndex]);

  // Trigger smooth 3D pose & floor transition whenever step, fault, or replay key changes
  useEffect(() => {
    const key = `${form.id}-${step.stepNumber}-${fault ?? 'none'}-${stepTransitionKey ?? ''}`;
    const st = animRef.current;
    if (key === st.lastStepKey) return;
    st.lastStepKey = key;

    st.fromPose = st.currentPose;
    st.fromX = st.curX;
    st.fromZ = st.curZ;
    st.fromYaw = st.curYaw;

    const [nx, nz] = floorToWorld(step.floorX, step.floorY);
    st.tgtX = nx;
    st.tgtZ = nz;
    // Note: wrong-direction fault (~42° off-axis yaw) is applied directly inside getPoomsaeStepPose3D
    st.tgtYaw = directionDegToYawRad(step.directionDeg);

    st.transitionDur =
      step.tempo === 'slow'
        ? 1.28
        : step.tempo === 'explosive'
        ? 0.46
        : step.tempo === 'fast'
        ? 0.54
        : isKickTech(step.techniqueId)
        ? 0.72
        : 0.62;
    st.transitionT = 0;
    st.kihapFired = false;
    st.stompFired = false;
    st.snapFired = false;
    st.lastEmittedRatio = -1;
    setLivePhaseRatio(0);
    propsRef.current.onPhaseChange?.(0);
    threeRef.current.trailA?.clear();
    threeRef.current.trailB?.clear();
  }, [form.id, step, fault, stepTransitionKey]);

  // Manual Kihap burst trigger (Execution mode pressing Space!)
  useEffect(() => {
    const st = animRef.current;
    if (kihapBurstNonce === st.lastKihapNonce) return;
    st.lastKihapNonce = kihapBurstNonce;
    st.manualKihapExprTimer = 1.05;

    const particles = threeRef.current.particles;
    if (particles) {
      particles.emitKihapRing(new THREE.Vector3(st.curX, 0.06, st.curZ), 0xf0b93a, 2.25);
      particles.emitKihapRing(new THREE.Vector3(st.curX, 0.09, st.curZ), 0xe63946, 1.55);
      particles.emitImpact(new THREE.Vector3(st.curX, 1.2, st.curZ), 0xf0b93a, 18);
    }
    setKihapBannerVisible(true);
    const id = window.setTimeout(() => setKihapBannerVisible(false), 950);
    return () => window.clearTimeout(id);
  }, [kihapBurstNonce]);

  const bioSpec = getPoomsaeStanceBiomechanics(step.stanceId);
  const flashOverlayClass =
    impactFlash === 'perfect'
      ? 'ring-2 ring-[#F0B93A]/80 bg-[#F0B93A]/10'
      : impactFlash === 'good'
      ? 'ring-2 ring-[#1E6BFF]/70 bg-[#1E6BFF]/10'
      : impactFlash === 'miss'
      ? 'ring-2 ring-[#E63946]/80 bg-[#E63946]/12'
      : '';

  return (
    <div
      className={`relative w-full h-full overflow-hidden rounded-2xl bg-[#090D16] select-none transition-all duration-150 ${flashOverlayClass} ${className}`}
    >
      {/* True 3D WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Subtle Studio SkinnedMesh 3D + Live Facial Expression Telemetry Pill */}
      {isSkinnedRig && (
        <div className="absolute top-12 left-3 z-10 pointer-events-none hidden sm:flex items-center gap-1.5 rounded-lg bg-[#090C12]/72 backdrop-blur-md border border-white/10 px-2 py-1 text-[10px] font-semibold text-[#A9B2C3]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#4C8DFF]" />
          <span className="text-[#DCE8FF]">{t('engine3d.skinnedBadge')}</span>
          <span className="text-white/25">·</span>
          <span
            className={
              liveExpression === 'kihap'
                ? 'text-[#FFD466] font-bold'
                : liveExpression === 'effort'
                ? 'text-[#FF858E]'
                : 'text-[#6EE7B7]'
            }
          >
            {liveExpression === 'kihap'
              ? t('engine3d.exprKihap')
              : liveExpression === 'effort'
              ? t('engine3d.exprEffort')
              : liveExpression === 'hit'
              ? t('engine3d.exprHit')
              : t('engine3d.exprFocused')}
          </span>
        </div>
      )}

      {/* 3D Biomechanics Spec Telemetry Readout Pill */}
      {showBiomechanics && (
        <div className="absolute top-12 right-3 max-w-[230px] rounded-xl bg-[#090C12]/84 backdrop-blur-md border border-[#22C58B]/45 px-3 py-2 text-[10px] font-score text-[#E2E8F0] pointer-events-none space-y-1 shadow-lg">
          <div className="font-bold text-[#6EE7B7] uppercase tracking-wider">
            {bioSpec.canonicalId}
          </div>
          <div className="flex justify-between gap-2 text-[#A9B2C3]">
            <span>{locale === 'zh' ? '步幅' : locale === 'ko' ? '보폭' : 'Length'}</span>
            <span className="text-[#FDE68A]">{bioSpec.footLengthRatio}</span>
          </div>
          <div className="flex justify-between gap-2 text-[#A9B2C3]">
            <span>{locale === 'zh' ? '重心' : locale === 'ko' ? '체중' : 'Weight'}</span>
            <span className="text-[#F5F2EB]">{bioSpec.weightDistribution}</span>
          </div>
          <div className="flex justify-between gap-2 text-[#A9B2C3]">
            <span>{locale === 'zh' ? '后脚角' : locale === 'ko' ? '뒷발각' : 'Rear Foot'}</span>
            <span className="text-[#7DD3FC]">{bioSpec.rearFootAngleDeg}°</span>
          </div>
          <div className="pt-1 border-t border-white/10 flex items-center gap-2 text-[9px]">
            <span className="text-[#FF858E]">■ Olgul</span>
            <span className="text-[#7BB2FF]">■ Momtong</span>
            <span className="text-[#FDE08B]">■ Arae</span>
          </div>
        </div>
      )}

      {/* Live 4-Phase Kukkiwon Execution Indicator (Study Playback) */}
      {showPhaseHud && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-10 pointer-events-none flex items-center gap-0.5 sm:gap-1 rounded-xl bg-[#090C12]/80 backdrop-blur-md border border-white/12 px-1.5 sm:px-2.5 py-1 sm:py-1.5 shadow-lg max-w-[94%]">
          {(
            [
              {
                key: 'chamber',
                label: t('poomsae.phaseChamber'),
                start: 0,
                end: 0.25,
                activeCls: 'bg-[#1E6BFF]/30 text-[#93C5FD] border-[#4C8DFF]/65',
                dotCls: 'bg-[#4C8DFF]',
              },
              {
                key: 'rotation',
                label: t('poomsae.phaseRotation'),
                start: 0.25,
                end: 0.55,
                activeCls: 'bg-[#F0B93A]/28 text-[#FFD466] border-[#F0B93A]/65',
                dotCls: 'bg-[#FFD466]',
              },
              {
                key: 'impact',
                label: t('poomsae.phaseImpact'),
                start: 0.55,
                end: 0.80,
                activeCls: 'bg-[#E63946]/28 text-[#FF858E] border-[#E63946]/65',
                dotCls: 'bg-[#FF5A67]',
              },
              {
                key: 'rechamber',
                label: t('poomsae.phaseRechamber'),
                start: 0.80,
                end: 1.01,
                activeCls: 'bg-[#22C58B]/25 text-[#6EE7B7] border-[#22C58B]/60',
                dotCls: 'bg-[#22C58B]',
              },
            ] as const
          ).map((ph, idx) => {
            const isActive = livePhaseRatio >= ph.start && livePhaseRatio < ph.end;
            const isPast = livePhaseRatio >= ph.end;
            return (
              <div
                key={ph.key}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold transition-all duration-150 ${
                  isActive
                    ? `${ph.activeCls} scale-[1.03]`
                    : isPast
                    ? 'border-white/10 bg-white/[0.04] text-[#D8DFEC]/75'
                    : 'border-transparent bg-transparent text-[#A9B2C3]/55'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isActive ? `${ph.dotCls} animate-pulse` : isPast ? `${ph.dotCls} opacity-50` : 'bg-white/20'
                  }`}
                />
                <span>{ph.label}</span>
                {idx < 3 && <span className="ml-0.5 text-white/20">›</span>}
              </div>
            );
          })}
        </div>
      )}

      {/* Kihap Spirit Shout Flash Banner */}
      {kihapBannerVisible && (
        <div className="absolute inset-x-0 top-6 flex flex-col items-center pointer-events-none animate-bounce">
          <div className="font-korean text-4xl sm:text-5xl font-black text-[#F0B93A] drop-shadow-[0_0_24px_rgba(240,185,58,0.95)]">
            기합!
          </div>
          <div className="font-score text-[11px] font-bold tracking-[0.25em] text-[#F5F2EB] bg-black/55 px-2.5 py-0.5 rounded-full border border-[#F0B93A]/45">
            KIHAP · {locale === 'zh' ? '气合爆发' : locale === 'ko' ? '기합 발성' : 'SPIRIT SHOUT'}
          </div>
        </div>
      )}
    </div>
  );
};

export default PoomsaeCanvas;

import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import {
  COMPANION_CONFIG,
  type BodyZone,
  type CompanionGesture,
} from '@/lib/companionConfig';

export interface LoadedGlbModelInfo {
  fileName: string;
  clipNames: string[];
  mappedGestures: Partial<Record<CompanionGesture, string>>;
  hasHeadBone: boolean;
  meshCount: number;
}

export interface GlbCompanionHandle {
  root: THREE.Group;
  hitMeshes: THREE.Object3D[];
  info: LoadedGlbModelInfo;
  resolveZoneFromWorldPoint: (worldPoint: THREE.Vector3) => BodyZone;
  /**
   * Which part of her body a click ray lands on, measured against her actual (posed)
   * skeleton; null when the ray passes beside her rather than through her.
   */
  resolveZoneFromRay: (ray: THREE.Ray) => BodyZone | null;
  /** Whether the last zone hit was on her lower body (tummy, hips, legs). */
  wasLowerBodyHit: () => boolean;
  /** `mirror` plays the clip mirrored left↔right (e.g. to step toward the other side). */
  playGesture: (gesture: CompanionGesture, opts?: { mirror?: boolean }) => void;
  /**
   * World-space distance a stepping clip (the hit reaction) carried her, handed over once
   * the step is complete so the engine can move her there instead of sliding her back.
   */
  consumeStep: () => THREE.Vector3 | null;
  playClipByName: (clipName: string) => void;
  update: (
    dt: number,
    elapsed: number,
    gesture: CompanionGesture,
    gestureTime: number,
    walkBlend: number,
    walkPhase: number,
    lookX: number,
    lookY: number,
    walkRate?: number,
  ) => void;
  dispose: () => void;
}

let sharedLoader: GLTFLoader | null = null;
const _localHit = new THREE.Vector3();
const _segA = new THREE.Vector3();
const _segB = new THREE.Vector3();
const _segDir = new THREE.Vector3();
const _pivotScale = new THREE.Vector3();
const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();

/** How long a gesture is held before the engine returns to idle (matches companionEngine). */
const GESTURE_WINDOW = 2.6;
/** How far (radians) the arms are held out from the body while standing. */
const ARM_SPREAD = 0.2;
/** Gestures that play once and then hand back to idle; others may loop while held. */
const ONE_SHOT_GESTURES: CompanionGesture[] = [
  'hit',
  'cheer',
  'wave',
  'jump',
  'surprise',
  'celebrate',
  'point',
  'think',
  'shy',
  'spin',
  'dizzy',
];

function getLoader(): GLTFLoader {
  if (!sharedLoader) {
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    loader.setDRACOLoader(draco);
    loader.setMeshoptDecoder(MeshoptDecoder);
    sharedLoader = loader;
  }
  return sharedLoader;
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** Soft attack / release envelope for a gesture held for GESTURE_WINDOW seconds. */
const gestureEnvelope = (t: number) =>
  smoothstep(0, 0.35, t) * (1 - smoothstep(GESTURE_WINDOW - 0.6, GESTURE_WINDOW, t));

function resolveClipForGesture(
  clips: THREE.AnimationClip[],
  gesture: CompanionGesture,
): THREE.AnimationClip | null {
  if (clips.length === 0) return null;
  const aliases = COMPANION_CONFIG.clipAliases[gesture] || [gesture];

  for (const alias of aliases) {
    const exact = clips.find((c) => c.name.toLowerCase() === alias.toLowerCase());
    if (exact) return exact;
  }
  for (const alias of aliases) {
    const partial = clips.find((c) => c.name.toLowerCase().includes(alias.toLowerCase()));
    if (partial) return partial;
  }
  return null;
}

/** Find a bone by name: exact (case-insensitive) match first, then a looser substring match. */
function findBone(scene: THREE.Object3D, names: string[]): THREE.Object3D | null {
  const all: THREE.Object3D[] = [];
  scene.traverse((o) => all.push(o));
  for (const n of names) {
    const hit = all.find((o) => o.name.toLowerCase() === n.toLowerCase());
    if (hit) return hit;
  }
  for (const n of names) {
    const hit = all.find(
      (o) => o.name.toLowerCase().includes(n.toLowerCase()) && !/_end$|front/i.test(o.name),
    );
    if (hit) return hit;
  }
  return null;
}

/**
 * Keep locomotion clips in place: the companion's position is driven by the scroll
 * choreography, so any forward travel baked into the clip would make her drift and snap.
 * Only the linear travel is removed; the natural side-to-side hip sway is kept.
 */
function stripRootMotion(clip: THREE.AnimationClip, rootBoneName: string | null): void {
  if (!rootBoneName) return;
  for (const track of clip.tracks) {
    if (track.name !== `${rootBoneName}.position` || track.getValueSize() !== 3) continue;
    const v = track.values;
    const t = track.times;
    const n = t.length;
    if (n < 2) continue;
    const t0 = t[0];
    const span = Math.max(1e-6, t[n - 1] - t0);
    const dx = v[(n - 1) * 3] - v[0];
    const dz = v[(n - 1) * 3 + 2] - v[2];
    for (let i = 0; i < n; i++) {
      const f = (t[i] - t0) / span;
      v[i * 3] -= dx * f;
      v[i * 3 + 2] -= dz * f;
    }
  }
}

/** Average rotation of a bone's track, as an offset from its bind pose. */
function meanOffset(bone: THREE.Object3D, track: THREE.KeyframeTrack): THREE.Quaternion {
  const bindInv = bone.quaternion.clone().invert();
  const q = new THREE.Quaternion();
  const sum = new THREE.Vector4();
  for (let i = 0; i < track.values.length; i += 4) {
    q.copy(bindInv).multiply(new THREE.Quaternion().fromArray(track.values, i));
    if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    sum.x += q.x; sum.y += q.y; sum.z += q.z; sum.w += q.w;
  }
  return new THREE.Quaternion(sum.x, sum.y, sum.z, sum.w).normalize();
}

/**
 * Soften the arm motion of a standing clip around its opening pose (arms relaxed at the
 * sides): the clip's hand gestures stay, at `amount` of their size.
 */
function softenArms(clip: THREE.AnimationClip, amount: number): void {
  const ident = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  const d = new THREE.Quaternion();
  for (const track of clip.tracks) {
    const [bone, prop] = track.name.split('.');
    if (!/^(Left|Right)(Shoulder|Arm|ForeArm|Hand)/.test(bone) || prop !== 'quaternion') continue;
    const v = track.values;
    const rest = new THREE.Quaternion().fromArray(v, 0);
    const restInv = rest.clone().invert();
    for (let i = 4; i < v.length; i += 4) {
      d.copy(restInv).multiply(q.fromArray(v, i));
      if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
      d.copy(ident.clone().slerp(d, amount));
      q.copy(rest).multiply(d).normalize().toArray(v, i);
    }
  }
}

/**
 * Center a bone's motion on its bind pose and scale it: the clip's average offset is
 * removed (so the head sits level and faces forward on the upright body) and what is
 * left is scaled by `amount` for a gentler movement.
 */
function centerAndSoften(scene: THREE.Object3D, clip: THREE.AnimationClip, boneNames: (string | undefined)[], amount: number): void {
  const ident = new THREE.Quaternion();
  const q = new THREE.Quaternion();
  const d = new THREE.Quaternion();
  for (const name of boneNames) {
    if (!name) continue;
    const bone = scene.getObjectByName(name);
    const track = clip.tracks.find((t) => t.name === `${name}.quaternion`);
    if (!bone || !track) continue;
    const bind = bone.quaternion.clone();
    const bindInv = bind.clone().invert();
    const meanInv = meanOffset(bone, track).invert();
    const v = track.values;
    for (let i = 0; i < v.length; i += 4) {
      d.copy(meanInv).multiply(bindInv).multiply(q.fromArray(v, i));
      d.copy(ident.clone().slerp(d, amount));
      q.copy(bind).multiply(d).normalize().toArray(v, i);
    }
  }
}

/**
 * Turn a Meshy standing clip into a calm stance: the body keeps the model's own
 * upright build pose, the arms hang at her sides with soft hand gestures, and the
 * head and neck move gently. Every other track is dropped, so those bones stay at
 * their bind pose.
 */
function headOnlyStance(scene: THREE.Object3D, clip: THREE.AnimationClip, neckName: string | undefined, headName: string | undefined): void {
  softenArms(clip, 0.4);
  const isArm = (bone: string) => /^(Left|Right)(Shoulder|Arm|ForeArm|Hand)/.test(bone);
  clip.tracks = clip.tracks.filter((track) => {
    const [bone, prop] = track.name.split('.');
    if (isArm(bone)) return prop === 'quaternion';
    return prop === 'quaternion' && (bone === neckName || bone === headName);
  });
  centerAndSoften(scene, clip, [neckName, headName], 0.5);
}

/**
 * Per vertex: 1 where her texture is light (skin, glasses), 0 where it is dark (hair), so
 * face fixes never touch the hair lying over the face. All 1 if the texture can't be read.
 */
function lightTexelMask(mesh: THREE.SkinnedMesh): Uint8Array {
  const geo = mesh.geometry;
  const count = geo.getAttribute('position').count;
  const mask = new Uint8Array(count).fill(1);
  const uv = geo.getAttribute('uv');
  const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
  const img = mat?.map?.image as CanvasImageSource & { width: number; height: number } | undefined;
  if (!uv || !img || !img.width || typeof document === 'undefined') return mask;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return mask;
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, img.width, img.height).data;
    const flipY = mat.map!.flipY;
    for (let i = 0; i < count; i++) {
      const u = uv.getX(i) - Math.floor(uv.getX(i));
      let v = uv.getY(i) - Math.floor(uv.getY(i));
      if (flipY) v = 1 - v;
      const x = Math.min(img.width - 1, Math.floor(u * img.width));
      const y = Math.min(img.height - 1, Math.floor(v * img.height));
      const o = (y * img.width + x) * 4;
      mask[i] = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2] > 70 ? 1 : 0;
    }
  } catch {
    mask.fill(1);
  }
  return mask;
}

/**
 * Make her face hold its shape the same way on both sides (run once at load).
 * 1. Meshy's auto-rig tied her left jaw and lower cheek more strongly to the left shoulder
 *    (~60%) than her right ones to the right shoulder (~35-50%). Each front-of-face point on
 *    her left takes the skinning found around its mirror position on her right.
 * 2. On both sides alike, the front of the face (chin, jaw, cheeks) then follows the head
 *    instead of the shoulders, so a shoulder jerk (the hit reaction) no longer drags the chin
 *    into a point. The handover is feathered over the surface so nothing tears.
 * Hair is left as it was (picked out by its dark texture).
 */
function mirrorFaceSkin(mesh: THREE.SkinnedMesh): void {
  const geo = mesh.geometry;
  const pos = geo.getAttribute('position');
  const idx = geo.getAttribute('skinIndex');
  const wgt = geo.getAttribute('skinWeight');
  if (!pos || !idx || !wgt) return;
  const names = mesh.skeleton.bones.map((b) => b.name);
  const bindPos = (n: string) => {
    const i = names.indexOf(n);
    return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert());
  };
  const hc = bindPos('Head');
  const hf = bindPos('headfront');
  const he = bindPos('head_end');
  const ls = bindPos('LeftShoulder');
  if (!hc || !hf || !he || !ls) return;
  const fwd = hf.clone().sub(hc).normalize();
  const up = he.clone().sub(hc).normalize();
  const side = new THREE.Vector3().crossVectors(up, fwd).normalize();
  if (ls.clone().sub(hc).dot(side) < 0) side.negate(); // +side = her left
  const headJoints = new Set(['neck', 'Head', 'head_end', 'headfront'].map((n) => names.indexOf(n)));
  const counterpart = names.map((n) => {
    const o = n.startsWith('Left') ? `Right${n.slice(4)}` : n.startsWith('Right') ? `Left${n.slice(5)}` : n;
    return Math.max(0, names.indexOf(o));
  });

  const skin = lightTexelMask(mesh);
  const p = new THREE.Vector3();
  const bind = (i: number) => p.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix).sub(hc);
  const onFace = (i: number) => {
    let head = false;
    for (let k = 0; k < 4; k++) if (wgt.getComponent(i, k) > 0.02 && headJoints.has(idx.getComponent(i, k))) head = true;
    return head && skin[i] === 1 && bind(i).dot(fwd) > 0;
  };

  // Index her right-side face points by position.
  const cell = 0.004;
  const key = (x: number, y: number, z: number) =>
    `${Math.round(x / cell)},${Math.round(y / cell)},${Math.round(z / cell)}`;
  const grid = new Map<string, number[]>();
  const local = new Float32Array(pos.count * 3);
  const face = new Uint8Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    if (!onFace(i)) continue;
    face[i] = 1;
    bind(i);
    local[i * 3] = p.dot(side);
    local[i * 3 + 1] = p.dot(up);
    local[i * 3 + 2] = p.dot(fwd);
    if (local[i * 3] < -0.002) {
      const k = key(local[i * 3], local[i * 3 + 1], local[i * 3 + 2]);
      (grid.get(k) ?? grid.set(k, []).get(k)!).push(i);
    }
  }

  // Each point on her left takes a distance-weighted blend of the skinning around its mirror
  // position on her right (the mesh is not vertex-symmetric, so there's rarely an exact twin).
  // Only points whose surface faces the same (mirrored) way are blended, so face skin never
  // borrows from the hair layer lying over it.
  const nrm = geo.getAttribute('normal');
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.bindMatrix);
  const n = new THREE.Vector3();
  const sideNormal = (i: number) => (nrm ? n.fromBufferAttribute(nrm, i).applyMatrix3(normalMatrix).normalize() : n.set(0, 0, 0));
  const radius = 0.045;
  const reach = Math.ceil(radius / cell);
  const acc = new Map<number, number>();
  const near: { j: number; d: number }[] = [];
  for (let i = 0; i < pos.count; i++) {
    if (!face[i] || local[i * 3] <= 0.002) continue;
    const mx = -local[i * 3];
    const my = local[i * 3 + 1];
    const mz = local[i * 3 + 2];
    sideNormal(i);
    const ns = -n.dot(side), nu = n.dot(up), nf = n.dot(fwd); // mirrored normal
    acc.clear();
    near.length = 0;
    let total = 0;
    const cx = Math.round(mx / cell), cy = Math.round(my / cell), cz = Math.round(mz / cell);
    for (let dx = -reach; dx <= reach; dx++)
      for (let dy = -reach; dy <= reach; dy++)
        for (let dz = -reach; dz <= reach; dz++) {
          for (const j of grid.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) {
            const d = Math.sqrt((local[j * 3] - mx) ** 2 + (local[j * 3 + 1] - my) ** 2 + (local[j * 3 + 2] - mz) ** 2);
            if (d > radius) continue;
            if (nrm) {
              sideNormal(j);
              if (n.dot(side) * ns + n.dot(up) * nu + n.dot(fwd) * nf < 0.5) continue;
            }
            near.push({ j, d });
          }
        }
    if (near.length === 0) continue;
    near.sort((x, y) => x.d - y.d);
    for (const { j, d } of near.slice(0, 6)) {
      const f = 1 / (d + 0.002);
      total += f;
      for (let k = 0; k < 4; k++) {
        const w = wgt.getComponent(j, k);
        if (w <= 0) continue;
        const bone = counterpart[idx.getComponent(j, k)];
        acc.set(bone, (acc.get(bone) ?? 0) + w * f);
      }
    }
    const top = [...acc.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const sum = top.reduce((s2, e) => s2 + e[1], 0);
    for (let k = 0; k < 4; k++) {
      idx.setComponent(i, k, top[k] ? top[k][0] : 0);
      wgt.setComponent(i, k, top[k] ? top[k][1] / sum : 0);
    }
  }

  // Then, on both sides alike, the front of the face (chin, jaw, cheeks) follows the head
  // only: the auto-rig tied it 35-60% to the shoulders and spine, which is what drags the
  // chin into a point when a shoulder jerks. The handover fades out toward the neck so the
  // neck still blends into the body.
  const headIndex = names.indexOf('Head');
  const headSpan = he.distanceTo(hc);
  const smooth = (a: number, b: number, x: number) => {
    const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const share = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    if (!face[i]) continue;
    bind(i);
    share[i] =
      smooth(0.08, 0.22, p.dot(fwd) / headSpan) *
      smooth(-0.14, 0.0, p.dot(up) / headSpan) *
      (1 - smooth(0.4, 0.55, Math.abs(p.dot(side)) / headSpan)); // face only, not the sides of the head
  }
  // Feather the handover a few rings out over the surface, so a point right next to the skin
  // (hair edge, lash line) moves partly with it instead of being torn into a spike.
  const weld = new Int32Array(pos.count);
  const seen = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(5)},${pos.getY(i).toFixed(5)},${pos.getZ(i).toFixed(5)}`;
    const r0 = seen.get(k);
    if (r0 === undefined) { seen.set(k, i); weld[i] = i; } else weld[i] = r0;
  }
  const neighbours = new Map<number, Set<number>>();
  const link = (a: number, b: number) => {
    (neighbours.get(a) ?? neighbours.set(a, new Set()).get(a)!).add(b);
    (neighbours.get(b) ?? neighbours.set(b, new Set()).get(b)!).add(a);
  };
  const triIndex = geo.index;
  const triCount = triIndex ? triIndex.count : pos.count;
  for (let t = 0; t < triCount; t += 3) {
    const a = weld[triIndex ? triIndex.getX(t) : t];
    const b = weld[triIndex ? triIndex.getX(t + 1) : t + 1];
    const c = weld[triIndex ? triIndex.getX(t + 2) : t + 2];
    link(a, b); link(b, c); link(c, a);
  }
  let level = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) level[weld[i]] = Math.max(level[weld[i]], share[i]);
  for (let it = 0; it < 8; it++) {
    const next = new Float32Array(pos.count);
    for (const [v, ns] of neighbours) {
      let sum = level[v];
      for (const nb of ns) sum += level[nb];
      next[v] = sum / (ns.size + 1);
    }
    level = next;
  }
  for (let i = 0; i < pos.count; i++) {
    const r = level[weld[i]];
    if (r <= 0.001) continue;
    acc.clear();
    let moved = 0;
    for (let k = 0; k < 4; k++) {
      const w = wgt.getComponent(i, k);
      if (w <= 0) continue;
      const j = idx.getComponent(i, k);
      if (headJoints.has(j)) acc.set(j, (acc.get(j) ?? 0) + w);
      else { acc.set(j, (acc.get(j) ?? 0) + w * (1 - r)); moved += w * r; }
    }
    acc.set(headIndex, (acc.get(headIndex) ?? 0) + moved);
    const top = [...acc.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const sum = top.reduce((s2, e) => s2 + e[1], 0);
    for (let k = 0; k < 4; k++) {
      idx.setComponent(i, k, top[k] ? top[k][0] : 0);
      wgt.setComponent(i, k, top[k] ? top[k][1] / sum : 0);
    }
  }
  idx.needsUpdate = true;
  wgt.needsUpdate = true;
}

/** Mirror a clip left↔right: swap Left/Right bones and reflect rotations across the body's midline. */
function mirrorClip(clip: THREE.AnimationClip): THREE.AnimationClip {
  const swapSide = (bone: string) =>
    bone.startsWith('Left') ? `Right${bone.slice(4)}` : bone.startsWith('Right') ? `Left${bone.slice(5)}` : bone;
  const tracks = clip.tracks.map((track) => {
    const dot = track.name.indexOf('.');
    const bone = track.name.slice(0, dot);
    const prop = track.name.slice(dot + 1);
    const mirrored = track.clone();
    mirrored.name = `${swapSide(bone)}.${prop}`;
    const v = mirrored.values;
    if (prop === 'quaternion') {
      for (let i = 0; i < v.length; i += 4) {
        v[i + 1] = -v[i + 1];
        v[i + 2] = -v[i + 2];
      }
    } else if (prop === 'position') {
      for (let i = 0; i < v.length; i += 3) v[i] = -v[i];
    }
    return mirrored;
  });
  return new THREE.AnimationClip(`${clip.name}_mirror`, clip.duration, tracks);
}

/**
 * Exact left↔right mirror of a clip, done on the posed skeleton rather than on raw track
 * values. Every frame is posed, each bone's rotation away from its rest pose is reflected
 * across her midline in world space and given to the opposite-side bone, then converted
 * back into that bone's own local frame. Unlike mirrorClip this stays exact even though
 * this rig's left and right bones are not set up as mirror copies of each other.
 */
function exactMirrorClip(scene: THREE.Object3D, clip: THREE.AnimationClip, hips: THREE.Object3D): THREE.AnimationClip {
  const swapSide = (n: string) =>
    n.startsWith('Left') ? `Right${n.slice(4)}` : n.startsWith('Right') ? `Left${n.slice(5)}` : n;
  const quatTracks = clip.tracks.filter((t) => t.name.endsWith('.quaternion'));
  const boneNames = new Set<string>();
  for (const t of quatTracks) {
    const n = t.name.slice(0, t.name.lastIndexOf('.'));
    boneNames.add(n);
    boneNames.add(swapSide(n));
  }
  const bones = new Map<string, THREE.Object3D>();
  for (const n of boneNames) {
    const b = scene.getObjectByName(n);
    if (b) bones.set(n, b);
  }
  if (bones.size === 0) return clip;

  // Remember the rest pose (local) and its world rotations.
  const saved = [...bones.values(), hips].map((b) => ({ b, q: b.quaternion.clone(), p: b.position.clone() }));
  scene.updateMatrixWorld(true);
  const restWorld = new Map<string, THREE.Quaternion>();
  for (const [n, b] of bones) restWorld.set(n, b.getWorldQuaternion(new THREE.Quaternion()));
  const mirrorPlaneX = hips.getWorldPosition(new THREE.Vector3()).x;

  const times = quatTracks.reduce((a, t) => (t.times.length > a.length ? t.times : a), quatTracks[0].times);
  const outQ = new Map<string, number[]>();
  for (const n of bones.keys()) outQ.set(n, []);
  const outP: number[] = [];

  const mixer = new THREE.AnimationMixer(scene);
  const action = mixer.clipAction(clip);
  // Play once and hold the end: a looping action would wrap the final frame back to the start.
  action.setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();
  const reflect = (q: THREE.Quaternion) => q.set(q.x, -q.y, -q.z, q.w);
  const world = new Map<string, THREE.Quaternion>();
  const tmp = new THREE.Quaternion();
  const parentWorld = new THREE.Quaternion();
  const wp = new THREE.Vector3();
  for (const t of times) {
    for (const s of saved) { s.b.quaternion.copy(s.q); s.b.position.copy(s.p); }
    mixer.setTime(t);
    scene.updateMatrixWorld(true);
    // World rotation each opposite-side bone should have in the mirrored pose.
    world.clear();
    for (const [n, b] of bones) {
      const target = swapSide(n);
      if (!bones.has(target)) continue;
      const delta = b.getWorldQuaternion(tmp).multiply(restWorld.get(n)!.clone().invert());
      world.set(target, reflect(delta.clone()).multiply(restWorld.get(target)!));
    }
    for (const [n, b] of bones) {
      const w = world.get(n);
      if (!w) { outQ.get(n)!.push(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w); continue; }
      const parent = b.parent!;
      const pw = parent.name && world.has(parent.name) ? world.get(parent.name)! : parent.getWorldQuaternion(parentWorld);
      const local = pw.clone().invert().multiply(w);
      outQ.get(n)!.push(local.x, local.y, local.z, local.w);
    }
    hips.getWorldPosition(wp);
    wp.x = 2 * mirrorPlaneX - wp.x;
    hips.parent!.worldToLocal(wp);
    outP.push(wp.x, wp.y, wp.z);
  }
  action.stop();
  mixer.uncacheRoot(scene);
  for (const s of saved) { s.b.quaternion.copy(s.q); s.b.position.copy(s.p); }
  scene.updateMatrixWorld(true);

  const tracks: THREE.KeyframeTrack[] = [];
  for (const [n, v] of outQ) {
    // Keep quaternions continuous so interpolation never takes the long way round.
    for (let i = 4; i < v.length; i += 4) {
      if (v[i] * v[i - 4] + v[i + 1] * v[i - 3] + v[i + 2] * v[i - 2] + v[i + 3] * v[i - 1] < 0) {
        for (let k = 0; k < 4; k++) v[i + k] = -v[i + k];
      }
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, Array.from(times), v));
  }
  if (clip.tracks.some((t) => t.name === `${hips.name}.position`)) {
    tracks.push(new THREE.VectorKeyframeTrack(`${hips.name}.position`, Array.from(times), outP));
  }
  return new THREE.AnimationClip(`${clip.name}_exactMirror`, clip.duration, tracks);
}

/** Shift a clip's root track so it starts exactly on the bone's bind position (no pop on entry). */
function rebaseRootStart(clip: THREE.AnimationClip, root: THREE.Object3D): void {
  const track = clip.tracks.find((t) => t.name === `${root.name}.position`);
  if (!track) return;
  const v = track.values;
  const dx = root.position.x - v[0];
  const dz = root.position.z - v[2];
  for (let i = 0; i < v.length; i += 3) {
    v[i] += dx;
    v[i + 2] += dz;
  }
}

interface RestBone {
  bone: THREE.Object3D;
  quat: THREE.Quaternion;
  pos: THREE.Vector3;
}

function buildGlbHandle(gltf: GLTF, fileName: string): GlbCompanionHandle {
  const root = new THREE.Group();
  root.name = 'CustomGlbCompanionRoot';

  const modelPivot = new THREE.Group();
  const scene = gltf.scene;
  modelPivot.add(scene);
  root.add(modelPivot);

  // Measure and normalize scale + ground bottom-center to y = 0
  scene.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(scene);
  const rawSize = rawBox.getSize(new THREE.Vector3());
  const rawCenter = rawBox.getCenter(new THREE.Vector3());
  const height = Math.max(0.001, rawSize.y);
  const scaleFactor = COMPANION_CONFIG.targetHeight / height;

  scene.scale.setScalar(scaleFactor);
  scene.position.set(
    -rawCenter.x * scaleFactor,
    -rawBox.min.y * scaleFactor,
    -rawCenter.z * scaleFactor,
  );
  scene.updateMatrixWorld(true);

  const normBox = new THREE.Box3().setFromObject(scene);
  const normSize = normBox.getSize(new THREE.Vector3());
  const normCenter = normBox.getCenter(new THREE.Vector3());

  let meshCount = 0;
  let totalVertices = 0;

  scene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      meshCount += 1;
      // Skinned meshes move away from their bind-pose bounds; avoid popping out of view.
      if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
        mesh.frustumCulled = false;
        mirrorFaceSkin(mesh as THREE.SkinnedMesh);
      }
      const posAttr = mesh.geometry?.getAttribute('position');
      if (posAttr) totalVertices += posAttr.count;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        if (std && typeof std.envMapIntensity === 'number') {
          std.envMapIntensity = Math.max(std.envMapIntensity, 0.9);
        }
      });
    }
  });

  const allowMeshShadows = totalVertices < 150000;
  scene.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = allowMeshShadows;
      child.receiveShadow = allowMeshShadows;
    }
  });

  // Invisible proxy collider for cheap, stable raycasting regardless of pose
  const proxyGeo = new THREE.BoxGeometry(
    Math.max(0.65, normSize.x * 1.04),
    Math.max(0.8, normSize.y * 1.02),
    Math.max(0.65, normSize.z * 1.04),
  );
  const proxyMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
  hitProxy.position.copy(normCenter);
  hitProxy.userData.isProxyCollider = true;
  modelPivot.add(hitProxy);

  const hitMeshes: THREE.Object3D[] = [hitProxy];

  const resolveZoneFromWorldPoint = (worldPoint: THREE.Vector3): BodyZone => {
    _localHit.copy(worldPoint);
    modelPivot.worldToLocal(_localHit);
    const relY = (_localHit.y - normBox.min.y) / Math.max(0.001, normSize.y);
    const relX = (_localHit.x - normCenter.x) / Math.max(0.001, normSize.x * 0.5);

    // Chibi proportions have a larger expressive head (~top 44%)
    if (relY > 0.56) return 'head';
    if (relY < 0.28) return 'legs';
    if (relX < -0.36) return 'leftArm';
    if (relX > 0.36) return 'rightArm';
    return 'torso';
  };

  // ---------------------------------------------------------------------------
  // Skeleton lookup (Meshy / Mixamo-style names)
  // ---------------------------------------------------------------------------
  const bones = {
    hips: findBone(scene, ['Hips', 'mixamorigHips', 'mixamorig:Hips', 'pelvis']),
    spine: findBone(scene, ['Spine', 'mixamorigSpine', 'mixamorig:Spine']),
    spine1: findBone(scene, ['Spine01', 'Spine1', 'mixamorigSpine1', 'mixamorig:Spine1']),
    spine2: findBone(scene, ['Spine02', 'Spine2', 'mixamorigSpine2', 'mixamorig:Spine2', 'chest']),
    neck: findBone(scene, ['neck', 'Neck', 'mixamorigNeck', 'mixamorig:Neck']),
    head: findBone(scene, COMPANION_CONFIG.headBoneNames.filter((n) => !/neck/i.test(n))),
    leftArm: findBone(scene, ['LeftArm', 'mixamorigLeftArm', 'mixamorig:LeftArm']),
    rightArm: findBone(scene, ['RightArm', 'mixamorigRightArm', 'mixamorig:RightArm']),
    leftForeArm: findBone(scene, ['LeftForeArm', 'mixamorigLeftForeArm', 'mixamorig:LeftForeArm']),
    rightForeArm: findBone(scene, ['RightForeArm', 'mixamorigRightForeArm', 'mixamorig:RightForeArm']),
    leftHand: findBone(scene, ['LeftHand', 'mixamorigLeftHand', 'mixamorig:LeftHand']),
    rightHand: findBone(scene, ['RightHand', 'mixamorigRightHand', 'mixamorig:RightHand']),
  };
  const isRigged = Boolean(bones.hips && bones.spine && bones.head);

  // ---------------------------------------------------------------------------
  // Click zones from her skeleton. Each body part is a set of bone segments with a
  // thickness; the click goes to the part whose surface the ray passes closest to.
  // (A fixed split of her bounding box doesn't work for a chibi: her hands hang down
  // at leg height, so a click on a hand read as a click on her legs.)
  // ---------------------------------------------------------------------------
  const zoneBone = (...names: string[]) =>
    findBone(scene, names.flatMap((n) => [n, `mixamorig${n}`, `mixamorig:${n}`]));
  const headTop = zoneBone('HeadTop_End', 'head_end', 'Head_end');
  type ZoneSeg = {
    zone: BodyZone;
    a: THREE.Object3D | null;
    b: THREE.Object3D | null;
    /** Thickness, as a fraction of her height. */
    radius: number;
    /** Use the part of a→b between these fractions (default the whole bone). */
    from?: number;
    to?: number;
    /** Instead, carry on past b along a→b by this fraction of its length. */
    extend?: number;
    /** Part of her lower body (tummy, hips, legs). */
    lower?: boolean;
  };
  const side = (s: 'Left' | 'Right', zone: BodyZone): ZoneSeg[] => {
    const arm = zoneBone(`${s}Arm`);
    const fore = zoneBone(`${s}ForeArm`);
    const hand = zoneBone(`${s}Hand`);
    const upLeg = zoneBone(`${s}UpLeg`);
    const leg = zoneBone(`${s}Leg`);
    const foot = zoneBone(`${s}Foot`);
    const toe = zoneBone(`${s}ToeBase`, `${s}Toe_End`);
    return [
      { zone, a: arm, b: fore, radius: 0.055 },
      { zone, a: fore, b: hand, radius: 0.05 },
      // The hand itself: carry on past the wrist along the forearm.
      { zone, a: fore, b: hand, radius: 0.075, extend: 0.75 },
      { zone: 'legs', a: upLeg, b: leg, radius: 0.07, lower: true },
      { zone: 'legs', a: leg, b: foot, radius: 0.06, lower: true },
      { zone: 'legs', a: foot, b: toe, radius: 0.05, lower: true },
    ];
  };
  // Her own left arm is on the visitor's right (she faces the camera); zones are named
  // by the visitor's side, as the bounding-box split did.
  const zoneSegments: ZoneSeg[] = [
    // Her big chibi head (and hair): a ball around the middle of the head, not reaching
    // down past her chin.
    { zone: 'head' as BodyZone, a: bones.head, b: headTop, radius: 0.235, from: 0.5, to: 0.56 },
    // Her middle in two halves: tummy (lower body) and chest.
    { zone: 'torso' as BodyZone, a: bones.hips, b: bones.neck ?? bones.spine2, radius: 0.14, to: 0.45, lower: true },
    { zone: 'torso' as BodyZone, a: bones.hips, b: bones.neck ?? bones.spine2, radius: 0.14, from: 0.45 },
    ...side('Right', 'leftArm'),
    ...side('Left', 'rightArm'),
  ].filter((s) => s.a && s.b);

  let lastHitLower = false;
  const resolveZoneFromRay = (ray: THREE.Ray): BodyZone | null => {
    if (!isRigged || zoneSegments.length < 4) {
      // Unrigged models: fall back to splitting the bounding box.
      const hit = ray.intersectBox(new THREE.Box3().setFromObject(hitProxy), _localHit);
      if (!hit) return null;
      const zone = resolveZoneFromWorldPoint(hit);
      modelPivot.worldToLocal(_localHit.copy(hit));
      lastHitLower = zone === 'legs' || (_localHit.y - normBox.min.y) / Math.max(0.001, normSize.y) < 0.45;
      return zone;
    }
    scene.updateMatrixWorld(true);
    modelPivot.getWorldScale(_pivotScale);
    const height = normSize.y * _pivotScale.y;
    let best: BodyZone | null = null;
    let bestScore = Infinity;
    let bestLower = false;
    for (const seg of zoneSegments) {
      seg.a!.getWorldPosition(_segA);
      seg.b!.getWorldPosition(_segB);
      _segDir.subVectors(_segB, _segA);
      if (seg.extend) {
        _segA.copy(_segB);
        _segB.addScaledVector(_segDir, seg.extend);
      } else if (seg.from !== undefined || seg.to !== undefined) {
        const start = _segA.clone();
        _segA.copy(start).addScaledVector(_segDir, seg.from ?? 0);
        _segB.copy(start).addScaledVector(_segDir, seg.to ?? 1);
      }
      const dist = Math.sqrt(ray.distanceSqToSegment(_segA, _segB));
      const score = dist - seg.radius * height;
      if (score < bestScore) {
        bestScore = score;
        best = seg.zone;
        bestLower = Boolean(seg.lower);
      }
    }
    // Beside her, not on her: no zone.
    lastHitLower = bestLower;
    return bestScore <= 0.03 * height ? best : null;
  };

  // Rest pose snapshot so the procedural layer is applied on top of a clean pose
  // every frame (no drift / accumulation when clips fade out).
  const restBones: RestBone[] = [];
  Object.values(bones).forEach((b) => {
    if (b) restBones.push({ bone: b, quat: b.quaternion.clone(), pos: b.position.clone() });
  });
  const restoreRestPose = () => {
    for (const r of restBones) {
      r.bone.quaternion.copy(r.quat);
      r.bone.position.copy(r.pos);
    }
  };

  /** Rotate a bone by a small euler offset in its local space, on top of its current pose. */
  const addRot = (bone: THREE.Object3D | null, x: number, y: number, z: number) => {
    if (!bone || (x === 0 && y === 0 && z === 0)) return;
    _euler.set(x, y, z, 'XYZ');
    _quat.setFromEuler(_euler);
    bone.quaternion.multiply(_quat);
  };

  // ---------------------------------------------------------------------------
  // Animation clips
  // ---------------------------------------------------------------------------
  const mixer = new THREE.AnimationMixer(scene);
  const clips = gltf.animations || [];
  const actionsByName = new Map<string, THREE.AnimationAction>();

  const gestureToClip = new Map<CompanionGesture, THREE.AnimationClip>();
  const mappedGestures: Partial<Record<CompanionGesture, string>> = {};
  (Object.keys(COMPANION_CONFIG.clipAliases) as CompanionGesture[]).forEach((gesture) => {
    const found = resolveClipForGesture(clips, gesture);
    if (found) {
      gestureToClip.set(gesture, found);
      mappedGestures[gesture] = found.name;
    }
  });

  const walkClip = gestureToClip.get('walk') || null;
  if (walkClip) stripRootMotion(walkClip, bones.hips?.name ?? null);
  const idleSrc = gestureToClip.get('idle');
  if (idleSrc && idleSrc !== walkClip) headOnlyStance(scene, idleSrc, bones.neck?.name, bones.head?.name);
  // Cheer: upper body only. The hips and legs keep her standing pose, so she cheers
  // without bouncing or shifting her feet.
  const cheerSrc = gestureToClip.get('cheer');
  if (cheerSrc && cheerSrc !== idleSrc && cheerSrc !== walkClip) {
    cheerSrc.tracks = cheerSrc.tracks.filter((t) => {
      const bone = t.name.slice(0, t.name.lastIndexOf('.'));
      return !/^(Hips|(Left|Right)(UpLeg|Leg|Foot|ToeBase))$/.test(bone) && bone !== bones.hips?.name;
    });
  }

  clips.forEach((clip) => {
    actionsByName.set(clip.name, mixer.clipAction(clip));
  });

  // Base locomotion layer: idle (optional) + walk, weights driven continuously.
  const idleClip = gestureToClip.get('idle') || null;
  const idleAction = idleClip ? actionsByName.get(idleClip.name)! : null;
  const walkAction = walkClip ? actionsByName.get(walkClip.name)! : null;
  if (idleAction) {
    idleAction.setLoop(THREE.LoopRepeat, Infinity);
    idleAction.timeScale = 0.6; // slower, calmer head movement
    idleAction.play();
  }
  if (walkAction) {
    walkAction.setLoop(THREE.LoopRepeat, Infinity);
    walkAction.setEffectiveWeight(0);
    walkAction.play();
  }

  // Gesture layer: one clip at a time, faded in and out by weight.
  let gestureAction: THREE.AnimationAction | null = null;
  let gestureWeight = 0;
  let gestureTarget = 0;
  let fadingOutAction: THREE.AnimationAction | null = null;
  let fadingOutWeight = 0;
  let walkWeight = 0;

  const startGestureAction = (action: THREE.AnimationAction, loop: boolean) => {
    if (gestureAction && gestureAction !== action && gestureWeight > 0.01) {
      if (fadingOutAction && fadingOutAction !== action) fadingOutAction.stop();
      fadingOutAction = gestureAction;
      fadingOutWeight = gestureWeight;
      gestureWeight = 0;
    } else if (gestureAction && gestureAction !== action) {
      gestureAction.stop();
    }
    action.reset();
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    action.clampWhenFinished = true;
    action.setEffectiveWeight(gestureAction === action ? gestureWeight : 0);
    action.play();
    if (gestureAction !== action) gestureWeight = 0;
    gestureAction = action;
    gestureTarget = 1;
  };

  // Hit reaction: plays as a real step (with its root travel) toward either side.
  const cheerClip = gestureToClip.get('cheer') ?? null;
  const cheerAction = cheerClip ? actionsByName.get(cheerClip.name) ?? null : null;
  const CHEER_END = 1.1; // seconds into the clip when she starts easing back to standing
  const headEnd = scene.getObjectByName('head_end') ?? null;
  const _armPos = new THREE.Vector3();
  const _handPos = new THREE.Vector3();
  const _headPos = new THREE.Vector3();
  const _headTop = new THREE.Vector3();
  const _chest = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _out = new THREE.Vector3();
  const _axis = new THREE.Vector3();
  const _swing = new THREE.Quaternion();
  const _armWorld = new THREE.Quaternion();
  const _parentWorld = new THREE.Quaternion();
  /**
   * Keep a hand from covering her face: if the hand is up at face height and closer to the
   * middle of her face than its edge, swing the arm out at the shoulder just far enough to
   * clear it. Anywhere else the arm is left exactly as the clip has it.
   */
  const clearHandFromFace = (arm: THREE.Object3D | null, hand: THREE.Object3D | null, amount: number) => {
    if (!arm || !hand || !arm.parent || !bones.head || !headEnd || !bones.spine2) return;
    arm.getWorldPosition(_armPos);
    hand.getWorldPosition(_handPos);
    bones.head.getWorldPosition(_headPos);
    headEnd.getWorldPosition(_headTop);
    const headSpan = _headTop.distanceTo(_headPos);
    if (headSpan < 1e-6) return;
    // Only while the hand is up between her chin and the top of her head.
    const h = (_handPos.y - _headPos.y) / headSpan;
    const atFace = THREE.MathUtils.smoothstep(h, -0.15, 0.1) * (1 - THREE.MathUtils.smoothstep(h, 0.9, 1.15));
    if (atFace <= 0) return;
    // This arm's own side: from the chest out to the shoulder, kept level.
    bones.spine2.getWorldPosition(_chest);
    _out.subVectors(_armPos, _chest).setY(0);
    if (_out.lengthSq() < 1e-10) return;
    _out.normalize();
    const lateral = _handPos.clone().sub(_headPos).dot(_out);
    const clear = 0.9 * headSpan; // half her face plus the hand
    const shortBy = clear - lateral;
    if (shortBy <= 0) return;
    _dir.subVectors(_handPos, _armPos);
    const reach = _dir.length();
    if (reach < 1e-6) return;
    _dir.divideScalar(reach);
    _axis.crossVectors(_dir, _out);
    const sideways = _axis.length(); // how much a swing here actually moves the hand outward
    if (sideways < 0.2) return;
    _axis.divideScalar(sideways);
    const angle = Math.min(0.8, shortBy / (reach * sideways)) * atFace * amount;
    _swing.setFromAxisAngle(_axis, angle);
    arm.getWorldQuaternion(_armWorld);
    arm.parent.getWorldQuaternion(_parentWorld);
    arm.quaternion.copy(_parentWorld.invert().multiply(_swing.multiply(_armWorld)));
  };

  const hitClip = gestureToClip.get('hit') ?? null;
  const hipsPosName = bones.hips ? `${bones.hips.name}.position` : '';
  const hitActions = new Map<boolean, THREE.AnimationAction>();
  const hitRootValues = new Map<THREE.AnimationClip, Float32Array>();
  if (hitClip && bones.hips) {
    rebaseRootStart(hitClip, bones.hips);
    // The step toward her left (the original clip mirrored) keeps her face round. The step
    // toward her right is built from that same left step, mirrored exactly, so both sides
    // move the same way, just reversed.
    const leftStep = mirrorClip(hitClip);
    const rightStep = exactMirrorClip(scene, leftStep, bones.hips);
    rebaseRootStart(rightStep, bones.hips);
    hitActions.set(false, mixer.clipAction(rightStep));
    hitActions.set(true, mixer.clipAction(leftStep));
    for (const c of [rightStep, leftStep]) {
      const t = c.tracks.find((tr) => tr.name === hipsPosName);
      if (t) hitRootValues.set(c, (t.values as Float32Array).slice());
    }
  }
  let stepBaked = true;
  let pendingStep: THREE.Vector3 | null = null;
  const isHitAction = (a: THREE.AnimationAction | null) =>
    !!a && (a === hitActions.get(false) || a === hitActions.get(true));

  /**
   * Near the end of the step, hand its travel over to the engine: shift the clip's root
   * back by the distance travelled (so she ends on her own spot in the model) and report
   * that distance in world space so the engine moves her there in the same frame.
   */
  const bakeStep = (action: THREE.AnimationAction, weight: number) => {
    const track = action.getClip().tracks.find((t) => t.name === hipsPosName);
    const parent = bones.hips?.parent;
    if (!track || !parent) return;
    const v = track.values;
    const last = v.length - 3;
    const offX = v[last] - v[0];
    const offZ = v[last + 2] - v[2];
    for (let i = 0; i < v.length; i += 3) {
      v[i] -= offX;
      v[i + 2] -= offZ;
    }
    const world = new THREE.Vector3(offX, 0, offZ)
      .multiplyScalar(weight)
      .applyMatrix3(new THREE.Matrix3().setFromMatrix4(parent.matrixWorld));
    world.y = 0;
    pendingStep = world;
  };

  const playGesture = (gesture: CompanionGesture, opts?: { mirror?: boolean }) => {
    if (gesture === 'hit' && hitActions.size > 0) {
      const action = hitActions.get(Boolean(opts?.mirror))!;
      const original = hitRootValues.get(action.getClip());
      const track = action.getClip().tracks.find((t) => t.name === hipsPosName);
      if (original && track) (track.values as Float32Array).set(original);
      stepBaked = false;
      startGestureAction(action, false);
      return;
    }
    if (gesture === 'walk') {
      gestureTarget = 0;
      return;
    }
    if (gesture === 'idle') {
      // Let a one-shot clip finish naturally (it fades itself out near its end);
      // only looping clips are released here.
      if (!gestureAction || gestureAction.loop !== THREE.LoopOnce) gestureTarget = 0;
      return;
    }
    const clip = gestureToClip.get(gesture);
    if (!clip || clip === idleClip || clip === walkClip) {
      // No dedicated clip: let the procedural layer perform the gesture.
      gestureTarget = 0;
      return;
    }
    const action = actionsByName.get(clip.name);
    if (action) startGestureAction(action, !ONE_SHOT_GESTURES.includes(gesture));
  };

  const playClipByName = (clipName: string) => {
    const action = actionsByName.get(clipName);
    if (!action) return;
    if (action === walkAction || action === idleAction) {
      startGestureAction(action, true);
      return;
    }
    startGestureAction(action, false);
  };

  const isStaticSculpt = !isRigged && clips.length === 0;
  let spinYaw = 0;

  const update = (
    dt: number,
    elapsed: number,
    gesture: CompanionGesture,
    gestureTime: number,
    walkBlend: number,
    walkPhase: number,
    lookX: number,
    lookY: number,
    walkRate = 1,
  ) => {
    // ------------------------------------------------------------------
    // 1. Clip layers (weights are damped so every transition eases)
    // ------------------------------------------------------------------
    const walking = walkBlend > 0.02;
    walkWeight = THREE.MathUtils.damp(walkWeight, walkAction ? walkBlend : 0, 6, dt);

    if (gestureAction) {
      const clipDur = gestureAction.getClip().duration;
      const loopOnce = gestureAction.loop === THREE.LoopOnce;
      if (!stepBaked && isHitAction(gestureAction) && gestureAction.time >= clipDur - 0.35) {
        bakeStep(gestureAction, gestureWeight);
        stepBaked = true;
      }
      // Begin fading out shortly before a one-shot clip ends, or when walking starts.
      const endAt = gestureAction === cheerAction ? Math.min(CHEER_END, clipDur - 0.35) : clipDur - 0.35;
      // Only a real new walk cancels a gesture: an arrival gesture starts while the last of
      // the walk is still fading out, and must not be cut off by it.
      const walkingOff = walkBlend > 0.3;
      if (walkingOff || (loopOnce && gestureAction.time >= endAt)) gestureTarget = 0;
      gestureWeight = THREE.MathUtils.damp(gestureWeight, gestureTarget, 7, dt);
      if (gestureTarget === 0 && gestureWeight < 0.005) {
        gestureAction.stop();
        gestureAction = null;
        gestureWeight = 0;
      }
    }
    if (fadingOutAction) {
      fadingOutWeight = THREE.MathUtils.damp(fadingOutWeight, 0, 8, dt);
      fadingOutAction.setEffectiveWeight(fadingOutWeight);
      if (fadingOutWeight < 0.005) {
        fadingOutAction.stop();
        fadingOutAction = null;
      }
    }

    const gW = gestureAction ? gestureWeight : 0;
    const wW = walkWeight * (1 - gW);
    walkAction?.setEffectiveWeight(wW);
    gestureAction?.setEffectiveWeight(gW);
    idleAction?.setEffectiveWeight(Math.max(0, 1 - wW - gW));
    if (walkAction) {
      // Cadence matches ground speed (computed by the engine) so the feet stay planted
      walkAction.timeScale = walkRate;
    }

    if (isRigged) restoreRestPose();
    if (clips.length > 0) mixer.update(dt);

    const cheerW = !cheerAction
      ? 0
      : gestureAction === cheerAction
        ? gestureWeight
        : fadingOutAction === cheerAction
          ? fadingOutWeight
          : 0;
    if (isRigged && cheerW > 0.01) {
      scene.updateMatrixWorld(true);
      clearHandFromFace(bones.leftArm, bones.leftHand, cheerW);
      scene.updateMatrixWorld(true);
      clearHandFromFace(bones.rightArm, bones.rightHand, cheerW);
    }


    // ------------------------------------------------------------------
    // 2. Procedural layer
    // ------------------------------------------------------------------
    const calm = (1 - wW) * (1 - gW); // how much "standing idle" is showing
    const hasClipForGesture = gestureToClip.has(gesture) && gesture !== 'idle' && gesture !== 'walk';
    const gEnv = hasClipForGesture || walking ? 0 : gestureEnvelope(gestureTime);

    // Whole-body offsets on the pivot (kept small and eased)
    let targetY = 0;
    let targetRotX = 0;
    let targetRotZ = 0;
    let targetYaw = 0;

    // Bone offsets (radians)
    let headX = 0;
    let headY = 0;
    let headZ = 0;
    let spineX = 0;
    let spineY = 0;
    let spineZ = 0;

    if (isRigged) {
      // Idle life: slow breathing, soft weight shift, relaxed arm sway.
      // Never bend spine / neck / head bones here: the auto-rig skins the face and hair
      // across those bones, so bending them between each other distorts the face.
      // Hips (moves the whole upper body rigidly) and arms are safe.
      if (idleAction && calm > 0.01) {
        // Slow, never-repeating drift so the hands and head move gently and at random
        // rather than on an obvious loop (sums of sines at unrelated frequencies).
        const drift = (seed: number) =>
          (Math.sin(elapsed * 0.37 + seed) +
            0.6 * Math.sin(elapsed * 0.61 + seed * 1.7) +
            0.35 * Math.sin(elapsed * 0.97 + seed * 2.9)) /
          1.95;
        // Hold the arms a little away from the body so the sleeves clear the jacket
        // (hanging straight down, the sleeves sink into its sides). The drift only
        // ever opens the arms further, never back into the body.
        const fwdL = drift(1.1);
        const fwdR = drift(4.7);
        const openL = Math.abs(drift(2.3));
        const openR = Math.abs(drift(5.9));
        addRot(bones.leftArm, fwdL * 0.04 * calm, 0, (ARM_SPREAD + openL * 0.05) * calm);
        addRot(bones.rightArm, fwdR * 0.04 * calm, 0, -(ARM_SPREAD + openR * 0.05) * calm);
        // The upper body follows the arms so she moves as one piece: the chest turns
        // toward the arm that comes forward, leans a touch away from the one that opens,
        // and rises and settles with a slow breath. Split across both spine bones so
        // no single joint bends visibly.
        const breathe = Math.sin(elapsed * 1.15) * 0.5 + 0.5;
        const twist = (fwdL - fwdR) * 0.045 * calm;
        const lean = (openR - openL) * 0.035 * calm;
        const lift = -breathe * 0.012 * calm;
        addRot(bones.spine2, lift, twist * 0.5, lean * 0.5);
        addRot(bones.spine1, lift, twist * 0.5, lean * 0.5);
        addRot(bones.leftForeArm, drift(7.3) * 0.08 * calm, 0, 0);
        addRot(bones.rightForeArm, drift(8.9) * 0.08 * calm, 0, 0);
        addRot(bones.leftHand, drift(3.1) * 0.12 * calm, 0, drift(6.2) * 0.08 * calm);
        addRot(bones.rightHand, drift(9.4) * 0.12 * calm, 0, drift(0.7) * 0.08 * calm);
        addRot(bones.head, drift(12.5) * 0.035 * calm, drift(15.1) * 0.06 * calm, drift(17.9) * 0.03 * calm);
      }
      if (!idleAction) {
        const breath = Math.sin(elapsed * 1.7);
        const shift = Math.sin(elapsed * 0.45);
        addRot(bones.hips, 0, 0, shift * 0.012 * calm);
        addRot(bones.leftArm, 0, 0, (Math.sin(elapsed * 1.7 + 0.6) * 0.02) * calm);
        addRot(bones.rightArm, 0, 0, (-Math.sin(elapsed * 1.7 + 0.9) * 0.02) * calm);
        targetY += (breath * 0.5 + 0.5) * 0.006 * calm;
      }
    } else if (isStaticSculpt) {
      // Unrigged sculpt: a quiet "breathing figurine" instead of squash & stretch.
      targetY += Math.sin(elapsed * 1.7) * 0.012;
      if (walking) {
        // Light bob + sway so movement still reads, without rubbery deformation.
        targetY += Math.abs(Math.sin(walkPhase)) * 0.05 * walkBlend;
        targetRotZ += Math.cos(walkPhase) * 0.04 * walkBlend;
      }
    }

    // Procedural gestures (only when no clip covers them)
    if (gEnv > 0.001) {
      switch (gesture) {
        case 'wave': {
          headZ += Math.sin(gestureTime * 3.2) * 0.12 * gEnv;
          headX += 0.05 * gEnv;
          targetY += Math.max(0, Math.sin(gestureTime * 3.2)) * 0.03 * gEnv;
          break;
        }
        case 'tickle': {
          // Giggling: quick little bounces on the spot that die down, the body squirming
          // side to side and curling in to protect her tummy, the head tipping with laughter.
          const fade = 1 - smoothstep(0.6, 1.8, gestureTime);
          const bounce = Math.abs(Math.sin(gestureTime * Math.PI * 2.8));
          targetY += bounce * 0.08 * fade * gEnv;
          spineX += 0.07 * gEnv;
          spineZ += Math.sin(gestureTime * 12) * 0.08 * fade * gEnv;
          spineY += Math.sin(gestureTime * 8) * 0.05 * fade * gEnv;
          headZ += Math.sin(gestureTime * 12 + 1.2) * 0.1 * fade * gEnv;
          headX += 0.06 * gEnv;
          targetRotZ += Math.sin(gestureTime * 12) * 0.022 * fade * gEnv;
          break;
        }
        case 'jump':
        case 'celebrate': {
          // Two soft hops with a parabolic arc instead of a rapid bounce loop
          const hopT = gestureTime % 0.7;
          const hops = gestureTime < 1.4 ? 1 : 0;
          const arc = 4 * (hopT / 0.7) * (1 - hopT / 0.7);
          targetY += arc * (gesture === 'jump' ? 0.2 : 0.12) * hops * gEnv;
          headX -= 0.06 * gEnv;
          spineX -= 0.04 * gEnv;
          break;
        }
        case 'spin': {
          const p = THREE.MathUtils.clamp(gestureTime / 1.2, 0, 1);
          targetYaw += easeInOutCubic(p) * Math.PI * 2;
          break;
        }
        case 'surprise': {
          const pop = Math.exp(-gestureTime * 3) * smoothstep(0, 0.12, gestureTime);
          spineX -= pop * 0.12;
          headX -= pop * 0.1;
          targetY += pop * 0.05;
          break;
        }
        case 'dizzy': {
          const fade = Math.exp(-gestureTime * 0.9);
          headZ += Math.sin(gestureTime * 4.2) * 0.14 * fade * gEnv;
          headX += Math.cos(gestureTime * 4.2) * 0.08 * fade * gEnv;
          spineZ += Math.sin(gestureTime * 4.2 + 0.6) * 0.05 * fade * gEnv;
          break;
        }
        case 'point': {
          spineY += 0.18 * gEnv;
          headY += 0.14 * gEnv;
          headX += Math.sin(gestureTime * 2.4) * 0.04 * gEnv;
          break;
        }
        case 'think': {
          headZ += 0.16 * gEnv;
          headX -= 0.1 * gEnv;
          spineZ += 0.04 * gEnv;
          break;
        }
        case 'shy': {
          headX += 0.18 * gEnv;
          headZ -= 0.08 * gEnv;
          spineY += Math.sin(gestureTime * 1.8) * 0.06 * gEnv;
          break;
        }
        default:
          break;
      }
    }

    // Cursor tracking — off while walking so she looks where she's going
    // Off while walking (she looks where she's going) and while a gesture clip plays (the
    // clip's own head motion reads naturally; adding the cursor on top twists the face).
    const lookAmt = (1 - THREE.MathUtils.clamp(walkBlend, 0, 1)) * (1 - gW);
    if (isRigged && bones.head) {
      // Only the head follows the cursor; the body stays planted.
      addRot(bones.head, -lookY * 0.26 * lookAmt, lookX * 0.4 * lookAmt, 0);
    } else {
      headY += lookX * 0.38 * lookAmt;
      headX += -lookY * 0.2 * lookAmt;
    }

    if (isRigged && idleAction) {
      // This rig keeps the face intact when the head turns, so express gestures as a soft
      // head move and a slight chest lean instead of tilting the whole figure (which read
      // as the model tipping over when she arrived at a section).
      addRot(bones.head, headX * 0.6, headY * 0.6, headZ * 0.6);
      addRot(bones.spine2, spineX * 0.3, spineY * 0.3, spineZ * 0.3);
      addRot(bones.spine1, spineX * 0.3, spineY * 0.3, spineZ * 0.3);
    } else {
      // Express head & upper-body intent by turning / tilting the whole figure as one rigid
      // piece. Twisting the head or neck bones would warp the face (see idle note above).
      targetYaw += (headY + spineY) * 0.6;
      targetRotX += (headX + spineX) * 0.3;
      targetRotZ += -(headZ + spineZ) * 0.35;
    }

    // ------------------------------------------------------------------
    // 3. Ease the pivot toward its target
    // ------------------------------------------------------------------
    const k = 8;
    modelPivot.position.y = THREE.MathUtils.damp(modelPivot.position.y, targetY, k * 1.4, dt);
    modelPivot.rotation.x = THREE.MathUtils.damp(modelPivot.rotation.x, targetRotX, k, dt);
    modelPivot.rotation.z = THREE.MathUtils.damp(modelPivot.rotation.z, targetRotZ, k, dt);

    if (gesture === 'spin' && gEnv > 0.001) {
      // Follow the eased curve exactly so the turn completes cleanly
      spinYaw = targetYaw;
      modelPivot.rotation.y = spinYaw;
    } else {
      if (spinYaw !== 0) {
        // Unwrap after a full turn so we don't rewind it
        modelPivot.rotation.y -= Math.round(modelPivot.rotation.y / (Math.PI * 2)) * Math.PI * 2;
        spinYaw = 0;
      }
      modelPivot.rotation.y = THREE.MathUtils.damp(modelPivot.rotation.y, targetYaw, k, dt);
    }
  };

  const dispose = () => {
    mixer.stopAllAction();
    proxyGeo.dispose();
    proxyMat.dispose();
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (!m) return;
          const std = m as THREE.MeshStandardMaterial;
          std.map?.dispose();
          std.normalMap?.dispose();
          std.roughnessMap?.dispose();
          std.metalnessMap?.dispose();
          std.emissiveMap?.dispose();
          m.dispose();
        });
      }
    });
  };

  return {
    root,
    hitMeshes,
    info: {
      fileName,
      clipNames: clips.map((c) => c.name),
      mappedGestures,
      hasHeadBone: Boolean(bones.head),
      meshCount,
    },
    resolveZoneFromWorldPoint,
    resolveZoneFromRay,
    wasLowerBodyHit: () => lastHitLower,
    playGesture,
    playClipByName,
    consumeStep: () => {
      const step = pendingStep;
      pendingStep = null;
      return step;
    },
    update,
    dispose,
  };
}

export async function loadGlbFromUrl(
  url: string,
  fileName?: string,
  onProgress?: (percent: number) => void,
): Promise<GlbCompanionHandle> {
  const loader = getLoader();
  const gltf = await new Promise<GLTF>((resolve, reject) => {
    loader.load(
      url,
      resolve,
      (evt) => {
        if (onProgress && evt.total > 0) {
          onProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      },
      reject,
    );
  });
  return buildGlbHandle(gltf, fileName || url.split('/').pop() || 'companion.glb');
}

export async function loadGlbFromFile(file: File): Promise<GlbCompanionHandle> {
  const objectUrl = URL.createObjectURL(file);
  try {
    return await loadGlbFromUrl(objectUrl, file.name);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

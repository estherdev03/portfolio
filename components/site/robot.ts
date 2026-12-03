/**
 * The 3D robot behind the home page, built entirely in code with three.js.
 *
 * `mountRobot(canvas)` builds the scene on a fixed, full-screen transparent canvas and
 * returns a cleanup function. Scroll position drives the camera (intro → close-up), the
 * cursor turns the head, and the robot blinks, winks and waves now and then.
 * Elements with a `data-wink` attribute make it wink on hover.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

type Arm = {
  up: THREE.Group;
  el: THREE.Group;
  hand: THREE.Group;
  fingers: { f: THREE.Group; f2: THREE.Group; c1: number; c2: number }[];
  s: number;
};

type Pose = { z: number; y: number; ly: number; by: number; hy: number; hp: number; hr: number; cx: number };

const ENV = 0.9;
const ORANGE = 0xff6a10;
const EYE = "#ff8f24";
const FW = 512;
const FH = 352;

/* head shape: a superellipsoid |x/A|^N + |y/B|^N + |z/C|^N = 1 (rounded, slightly boxy) */
const HA = 1.05;
const HB = 0.8;
const HC = 0.88;
const HE = 0.62;
const HN = 2 / HE;
const surf = (p: number, q: number, ap: number, aq: number, ar: number) =>
  ar * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(p / ap), HN) - Math.pow(Math.abs(q / aq), HN)), 1 / HN);

/** Camera + pose per section: intro, then a close-up on the head for stack and projects. */
const POSES: Pose[] = [
  { z: 11.8, y: 1.1, ly: 0.5, by: -0.42, hy: -0.55, hp: 0.14, hr: 0.2, cx: -0.3 },
  { z: 8.6, y: 1.6, ly: 1.36, by: -0.2, hy: -0.06, hp: 0.04, hr: 0, cx: 0 },
  { z: 8.6, y: 1.6, ly: 1.36, by: -0.2, hy: -0.06, hp: 0.04, hr: 0, cx: 0 },
];

class Helix extends THREE.Curve<THREE.Vector3> {
  constructor(
    private r: number,
    private h: number,
    private turns: number,
  ) {
    super();
  }
  getPoint(u: number, target = new THREE.Vector3()) {
    const a = u * Math.PI * 2 * this.turns;
    return target.set(Math.cos(a) * this.r, u * this.h - this.h / 2, Math.sin(a) * this.r);
  }
}

export function mountRobot(canvas: HTMLCanvasElement): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;

  const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 100);

  /* lights */
  scene.add(new THREE.HemisphereLight(0xfff6ee, 0xd9d2c8, 0.7));
  const key = new THREE.DirectionalLight(0xfff3e6, 1.7);
  key.position.set(-3, 5, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0005;
  Object.assign(key.shadow.camera, { left: -3.5, right: 3.5, top: 4, bottom: -4, near: 0.5, far: 20 });
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff0e6, 1.2);
  rim.position.set(4, 2, -4);
  scene.add(rim);
  const fill = new THREE.PointLight(0xff9a6a, 2.2, 6);
  fill.position.set(-3.2, 1.2, 0.6);
  scene.add(fill);

  /* materials */
  const phys = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial({ envMapIntensity: ENV, ...o });
  const shell = phys({ color: 0xf5f3ef, roughness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.1 });
  const light = phys({ color: 0xfbfaf7, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const orange = phys({
    color: ORANGE,
    roughness: 0.28,
    metalness: 0.15,
    clearcoat: 0.7,
    clearcoatRoughness: 0.15,
    emissive: ORANGE,
    emissiveIntensity: 0.08,
  });
  const glow = new THREE.MeshStandardMaterial({
    color: 0xffa040,
    emissive: 0xff9030,
    emissiveIntensity: 2.4,
    roughness: 0.3,
    envMapIntensity: ENV,
  });
  const joint = phys({ color: 0x1b1b1f, roughness: 0.42, metalness: 0.4 });
  const metal = phys({ color: 0x9c9ca4, roughness: 0.28, metalness: 0.85 });
  const ped = phys({ color: 0x2a2928, roughness: 0.9 });

  /* face screen: canvas texture + rounded-rect mask */
  const fc = document.createElement("canvas");
  fc.width = FW;
  fc.height = FH;
  const fx = fc.getContext("2d")!;
  const faceTex = new THREE.CanvasTexture(fc);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  const mc = document.createElement("canvas");
  mc.width = FW;
  mc.height = FH;
  {
    const g = mc.getContext("2d")!;
    const r = 104;
    const w = FW - 4;
    const h = FH - 4;
    g.fillStyle = "#000";
    g.fillRect(0, 0, FW, FH);
    g.fillStyle = "#fff";
    g.beginPath();
    g.moveTo(2 + r, 2);
    g.arcTo(2 + w, 2, 2 + w, 2 + h, r);
    g.arcTo(2 + w, 2 + h, 2, 2 + h, r);
    g.arcTo(2, 2 + h, 2, 2, r);
    g.arcTo(2, 2, 2 + w, 2, r);
    g.closePath();
    g.fill();
  }
  const maskTex = new THREE.CanvasTexture(mc);
  const screen = phys({
    color: 0x030304,
    roughness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    emissive: 0xffffff,
    emissiveMap: faceTex,
    emissiveIntensity: 1.35,
    alphaMap: maskTex,
    alphaTest: 0.5,
    envMapIntensity: 0.3,
  });
  const trim = orange.clone();
  trim.alphaMap = maskTex;
  trim.alphaTest = 0.5;

  /* helpers */
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, parent?: THREE.Object3D) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent?.add(m);
    return m;
  };
  const rbox = (w: number, h: number, d: number, r: number, seg = 4) => new RoundedBoxGeometry(w, h, d, seg, r);
  const sph = (r: number) => new THREE.SphereGeometry(r, 28, 18);
  const cyl = (r: number, h: number, s = 36) => new THREE.CylinderGeometry(r, r, h, s);
  const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 8, 20);
  /** Group whose local +y points outward along world ±x. */
  const sideGroup = (s: number, x: number, y: number, z: number, parent: THREE.Object3D) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.z = (-s * Math.PI) / 2;
    parent.add(g);
    return g;
  };

  const headGeo = (() => {
    const g = new THREE.SphereGeometry(1, 128, 96);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const v = new THREE.Vector3();
    const nn = new THREE.Vector3();
    const sp = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), HE);
    const gr = (x: number, a: number) => (Math.sign(x) * Math.pow(Math.abs(x / a), HN - 1)) / a;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const x = sp(v.x) * HA;
      const y = sp(v.y) * HB;
      const z = sp(v.z) * HC;
      p.setXYZ(i, x, y, z);
      nn.set(gr(x, HA), gr(y, HB), gr(z, HC));
      if (nn.lengthSq() < 1e-12) nn.copy(v);
      nn.normalize();
      n.setXYZ(i, nn.x, nn.y, nn.z);
    }
    return g;
  })();
  /** A plane bent onto the front of the head. */
  const facePlane = (w: number, h: number, cy: number, off: number) => {
    const g = new THREE.PlaneGeometry(w, h, 56, 40);
    g.translate(0, cy, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, surf(p.getX(i), p.getY(i), HA, HB, HC) + off);
    g.computeVertexNormals();
    return g;
  };

  /* ---------- build ---------- */
  const robot = new THREE.Group();
  scene.add(robot);
  const upper = new THREE.Group();
  robot.add(upper);

  // pedestal
  mesh(new THREE.BoxGeometry(1.7, 1.6, 1.7), ped, 0, -2.22, 0, scene).castShadow = false;

  // legs + boots
  for (const s of [-1, 1]) {
    mesh(sph(0.11), shell, 0.24 * s, -0.72, 0, robot);
    mesh(cyl(0.048, 0.26), joint, 0.3 * s, -0.88, 0, robot);
    mesh(new THREE.TubeGeometry(new Helix(0.082, 0.2, 4.5), 140, 0.016, 8, false), orange, 0.3 * s, -0.88, 0, robot);
    mesh(cyl(0.1, 0.05), metal, 0.3 * s, -0.99, 0, robot);

    const boot = new THREE.Group();
    boot.position.set(0.34 * s, -1.2, 0.06);
    robot.add(boot);
    mesh(rbox(0.6, 0.4, 0.8, 0.18), shell, 0, 0.03, 0, boot);
    mesh(rbox(0.64, 0.1, 0.86, 0.05), joint, 0, -0.17, 0.01, boot);
    mesh(rbox(0.54, 0.12, 0.22, 0.05), light, 0, -0.08, 0.34, boot);
    mesh(rbox(0.5, 0.025, 0.02, 0.01, 1), orange, 0, -0.02, 0.41, boot);
    const dial = sideGroup(s, 0.3 * s, 0.03, 0.02, boot);
    mesh(cyl(0.12, 0.04), orange, 0, 0, 0, dial);
    mesh(cyl(0.085, 0.05), shell, 0, 0, 0, dial);
    mesh(cyl(0.035, 0.06), joint, 0, 0, 0, dial);
    for (const dx of [-0.11, 0.11]) mesh(cyl(0.048, 0.03), metal, dx, 0.19, 0.2, boot).rotation.x = 0.7;
  }

  // torso (bean shape)
  {
    const prof = new THREE.SplineCurve(
      (
        [
          [0, -0.55],
          [0.24, -0.52],
          [0.36, -0.4],
          [0.4, -0.18],
          [0.39, 0.06],
          [0.33, 0.3],
          [0.22, 0.46],
          [0, 0.53],
        ] as const
      ).map(([r, y]) => new THREE.Vector2(r, y)),
    ).getPoints(48);
    const g = new THREE.LatheGeometry(prof, 72);
    g.scale(1, 1, 0.92);
    mesh(g, shell, 0, -0.1, 0, upper);
    mesh(cyl(0.22, 0.12), joint, 0, -0.66, 0, upper);
    // belly button
    mesh(new THREE.TorusGeometry(0.085, 0.02, 12, 36), orange, 0, -0.24, 0.37, upper);
    mesh(cyl(0.068, 0.03), light, 0, -0.24, 0.372, upper).rotation.x = Math.PI / 2;
    mesh(rbox(0.024, 0.07, 0.02, 0.008, 1), joint, 0, -0.24, 0.39, upper);
    // chest sensor
    mesh(cyl(0.032, 0.03), joint, 0, 0.2, 0.305, upper).rotation.x = Math.PI / 2 - 0.35;
    mesh(new THREE.TorusGeometry(0.04, 0.009, 8, 24), metal, 0, 0.2, 0.31, upper).rotation.x = -0.35;
  }
  mesh(cyl(0.15, 0.18), joint, 0, 0.47, 0, upper);

  // arms
  const makeArm = (s: number): Arm => {
    const sh = new THREE.Group();
    sh.position.set(0.47 * s, 0.2, 0);
    upper.add(sh);
    mesh(sph(0.11), joint, 0, 0, 0, sh);
    const up = new THREE.Group();
    sh.add(up);
    mesh(cap(0.15, 0.2), shell, 0, -0.2, 0, up);
    mesh(new THREE.TorusGeometry(0.148, 0.022, 12, 40), orange, 0, -0.07, 0, up).rotation.x = Math.PI / 2;
    const el = new THREE.Group();
    el.position.y = -0.42;
    up.add(el);
    mesh(sph(0.08), joint, 0, 0, 0, el);
    mesh(cap(0.11, 0.15), shell, 0, -0.19, 0, el);
    mesh(new THREE.TorusGeometry(0.108, 0.016, 10, 32), orange, 0, -0.07, 0, el).rotation.x = Math.PI / 2;
    mesh(cyl(0.065, 0.06), joint, 0, -0.33, 0, el);
    // relaxed hand: palm faces the body, three fingers front-to-back, gently curled inward
    const hand = new THREE.Group();
    hand.position.y = -0.4;
    hand.scale.setScalar(1.15);
    el.add(hand);
    mesh(rbox(0.11, 0.14, 0.17, 0.045, 3), light, 0, -0.01, 0, hand);
    mesh(rbox(0.1, 0.03, 0.16, 0.012, 2), metal, 0, -0.085, 0, hand);
    const fingers: Arm["fingers"] = [];
    for (const [z, c1, c2] of [
      [0.052, 0.22, 0.5],
      [0, 0.3, 0.6],
      [-0.052, 0.38, 0.7],
    ]) {
      const f = new THREE.Group();
      f.position.set(-s * 0.01, -0.095, z);
      f.rotation.z = -s * c1;
      hand.add(f);
      mesh(sph(0.021), joint, 0, 0, 0, f);
      mesh(cap(0.022, 0.045), metal, 0, -0.04, 0, f);
      const f2 = new THREE.Group();
      f2.position.y = -0.08;
      f2.rotation.z = -s * c2;
      f.add(f2);
      mesh(sph(0.019), joint, 0, 0, 0, f2);
      mesh(cap(0.02, 0.03), metal, 0, -0.03, 0, f2);
      fingers.push({ f, f2, c1, c2 });
    }
    const th = new THREE.Group();
    th.position.set(-s * 0.03, -0.03, 0.085);
    th.rotation.set(-0.45, 0, -s * 0.35);
    hand.add(th);
    mesh(sph(0.021), joint, 0, 0, 0, th);
    mesh(cap(0.022, 0.05), metal, 0, -0.045, 0, th);
    return { up, el, hand, fingers, s };
  };
  const armR = makeArm(1);
  const armL = makeArm(-1);

  // head
  const headPivot = new THREE.Group();
  headPivot.position.y = 0.5;
  upper.add(headPivot);
  const head = new THREE.Group();
  head.position.y = 0.82;
  headPivot.add(head);
  mesh(headGeo, shell, 0, 0, 0, head);
  mesh(facePlane(1.44, 1.0, -0.04, 0.006), trim, 0, 0, 0, head);
  mesh(facePlane(1.36, 0.935, -0.04, 0.016), screen, 0, 0, 0, head).castShadow = false;
  // faceplate seam
  {
    const z0 = 0.3;
    const k = Math.pow(1 - Math.pow(z0 / HC, HN), 1 / HN);
    const se = (c: number) => Math.sign(c) * Math.pow(Math.abs(c), 2 / HN);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      pts.push(new THREE.Vector3(HA * k * se(Math.cos(a)) * 1.004, HB * k * se(Math.sin(a)) * 1.004, z0));
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 200, 0.0045, 6, true), joint, 0, 0, 0, head);
  }
  // top light
  mesh(cap(0.03, 0.2), glow, 0, surf(0, 0.4, HA, HC, HB) - 0.01, 0.4, head).rotation.x = Math.PI / 2;
  // sensors under the screen
  for (const s of [-1, 1]) {
    const x = 0.42 * s;
    const y = -0.6;
    mesh(sph(0.038), joint, x, y, surf(x, y, HA, HB, HC) - 0.012, head);
  }
  // ears + antennae
  for (const s of [-1, 1]) {
    const ear = sideGroup(s, 1.0 * s, 0.02, -0.08, head);
    mesh(cyl(0.42, 0.2, 48), orange, 0, 0.02, 0, ear);
    mesh(cyl(0.36, 0.1, 48), shell, 0, 0.15, 0, ear);
    mesh(cyl(0.29, 0.03, 48), metal, 0, 0.205, 0, ear);
    mesh(cyl(0.27, 0.06, 48), light, 0, 0.225, 0, ear);
    mesh(new THREE.TorusGeometry(0.17, 0.02, 10, 40), orange, 0, 0.258, 0, ear).rotation.x = Math.PI / 2;
    mesh(cyl(0.09, 0.03), shell, 0, 0.262, 0, ear);

    const base = new THREE.Vector3(1.08 * s, 0.36, -0.1);
    const tilt = 0.2;
    const dir = new THREE.Vector3(s * Math.sin(tilt), Math.cos(tilt), 0);
    const L = 0.5;
    mesh(cyl(0.022, L, 12), light, base.x + (dir.x * L) / 2, base.y + (dir.y * L) / 2, base.z, head).rotation.z = -s * tilt;
    const tip = base.clone().addScaledVector(dir, L + 0.06);
    mesh(sph(0.075), shell, tip.x, tip.y, tip.z, head);
    mesh(new THREE.TorusGeometry(0.075, 0.014, 8, 28), orange, tip.x, tip.y, tip.z, head).rotation.set(
      Math.PI / 2,
      0,
      -s * tilt,
    );
  }

  /* ---------- face: tall orange LED eyes that blink, with a ⌒ ● wink now and then ---------- */
  let fade = 0;
  let nextBlink = 2 + Math.random() * 3;
  let blinkStart = -1;
  let winkUntil = 0;
  let nextWink = 5;
  let T = 0;
  const drawFace = (t: number, ex: number, ey: number) => {
    fx.globalAlpha = 1;
    fx.shadowBlur = 0;
    fx.fillStyle = "#000";
    fx.fillRect(0, 0, FW, FH);
    fade = Math.min(1, fade + 0.05);
    fx.globalAlpha = fade;
    fx.fillStyle = EYE;
    fx.strokeStyle = EYE;
    fx.shadowColor = "#ff6a00";
    fx.shadowBlur = 28;
    if (t > nextWink) {
      winkUntil = t + 1.4;
      nextWink = t + 7 + Math.random() * 6;
    }
    const wink = t < winkUntil;
    if (!wink && t > nextBlink) {
      blinkStart = t;
      nextBlink = t + 2.5 + Math.random() * 3;
    }
    let k = 1;
    const b = (t - blinkStart) / 0.18;
    if (!wink && blinkStart >= 0 && b < 1) k = 1 - 0.9 * Math.sin(Math.PI * b);
    if (wink) {
      fx.lineWidth = 20;
      fx.lineCap = "round";
      fx.beginPath();
      fx.arc(174 + ex, 196 + ey, 44, Math.PI * 1.17, Math.PI * 1.83);
      fx.stroke();
    } else {
      fx.beginPath();
      fx.ellipse(174 + ex, 176 + ey, 36, 48 * k, 0, 0, Math.PI * 2);
      fx.fill();
    }
    fx.beginPath();
    fx.ellipse(338 + ex, 176 + ey, 36, 48 * k, 0, 0, Math.PI * 2);
    fx.fill();
    // LED scanlines
    fx.globalAlpha = 1;
    fx.shadowBlur = 0;
    fx.fillStyle = "rgba(0,0,0,.55)";
    for (let y = 0; y < FH; y += 6) fx.fillRect(0, y + 3.5, FW, 2.5);
    faceTex.needsUpdate = true;
  };

  /* ---------- motion ---------- */
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const sstep = (x: number) => {
    const c = Math.min(1, Math.max(0, x));
    return c * c * (3 - 2 * c);
  };
  const progress = () => Math.min(2, Math.max(0, window.scrollY / window.innerHeight));
  let ps = progress();
  let mx = 0;
  let my = 0;
  let tx = 0;
  let ty = 0;
  // Once a mouse moves, the head straightens and follows it; when the cursor leaves, it holds its last pose.
  let eng = 0;
  let engT = 0;
  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    tx = (e.clientX / window.innerWidth) * 2 - 1;
    ty = (e.clientY / window.innerHeight) * 2 - 1;
    engT = 1;
  };
  const onPointerOver = (e: PointerEvent) => {
    if ((e.target as Element | null)?.closest?.("[data-wink]")) winkUntil = T + 1.2;
  };
  const mq = window.matchMedia("(max-width: 900px)");
  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerover", onPointerOver, { passive: true });
  window.addEventListener("resize", resize);
  resize();

  // Periodic wave with the robot's own right hand (the arm on the viewer's left).
  const WAVE = armL;
  const REST = armR;
  const WD = 3.4;
  let waveStart = -10;
  let nextWave = reduceMotion ? Infinity : 2.2;

  const contact = document.getElementById("contact");
  const look = new THREE.Vector3();
  const t0 = performance.now();
  let raf = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    const t = (performance.now() - t0) / 1000;
    T = t;
    ps += (progress() - ps) * 0.08;
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;
    eng += (engT - eng) * 0.05;

    // Nothing to draw while the contact section fully covers the canvas.
    if (contact && contact.getBoundingClientRect().top <= 0) return;

    const seg = ps < 1 ? 0 : 1;
    const k = ease(ps - seg);
    const a = POSES[seg];
    const b = POSES[seg + 1];
    const st = {} as Pose;
    for (const key of Object.keys(a) as (keyof Pose)[]) st[key] = lerp(a[key], b[key], k);
    const zMul = mq.matches ? 1.25 : 1;
    const cx = mq.matches ? 0 : st.cx;
    camera.position.set(cx + mx * 0.25, st.y - my * 0.1, st.z * zMul);
    look.set(cx, st.ly, 0);
    camera.lookAt(look);

    robot.rotation.y = lerp(st.by, st.by * 0.25, eng) + mx * 0.22;
    upper.position.y = reduceMotion ? 0 : Math.sin(1.4 * t) * 0.02;

    // wave envelope: raise (.75s) → wave → lower (.8s); wig = side-to-side hand motion
    if (t > nextWave) {
      waveStart = t;
      nextWave = t + WD + 8 + Math.random() * 5;
    }
    const u = t - waveStart;
    const wa = u < 0 || u > WD ? 0 : Math.min(sstep(u / 0.75), 1 - sstep((u - (WD - 0.8)) / 0.8));
    const wig =
      wa * Math.sin((u - 0.55) * Math.PI * 2 * 1.5) * sstep((u - 0.55) / 0.35) * (1 - sstep((u - (WD - 1.05)) / 0.3));

    headPivot.rotation.set(
      lerp(st.hp, st.hp * 0.3, eng) + my * 0.22 + Math.sin(0.9 * t) * 0.015 - wa * 0.04,
      lerp(st.hy, 0, eng) + mx * 0.75,
      lerp(st.hr, 0, eng) + Math.sin(0.7 * t) * 0.012 + wa * 0.1 + wig * 0.02,
      "YXZ",
    );
    const sw = reduceMotion ? 0 : Math.sin(1.4 * t);
    REST.up.rotation.set(-0.05 + sw * 0.04, 0, 0.17 * REST.s);
    REST.el.rotation.set(-0.28 + sw * 0.05, 0, -0.03 * REST.s);
    const ws = WAVE.s;
    WAVE.up.rotation.set(lerp(-0.05 - sw * 0.04, -0.38, wa), 0, lerp(0.17 * ws, 1.42 * ws, wa));
    WAVE.el.rotation.set(lerp(-0.28 - sw * 0.05, -0.18, wa), 0, lerp(-0.03 * ws, 1.12 * ws, wa) + wig * 0.36);
    WAVE.hand.rotation.set(0, (wa * ws * Math.PI) / 2, wig * 0.22);
    for (const { f, f2, c1, c2 } of WAVE.fingers) {
      f.rotation.z = -ws * c1 * (1 - 0.8 * wa);
      f2.rotation.z = -ws * c2 * (1 - 0.85 * wa);
    }

    drawFace(t, mx * 14, my * 10);
    renderer.render(scene, camera);
  };
  tick();

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("pointerover", onPointerOver);
    window.removeEventListener("resize", resize);
    scene.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    for (const m of [shell, light, orange, glow, joint, metal, ped, screen, trim]) m.dispose();
    faceTex.dispose();
    maskTex.dispose();
    envRT.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
}

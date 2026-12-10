import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  BODY_ZONE_REACTIONS,
  COMPANION_CONFIG,
  SECTION_CHOREOGRAPHY,
  SPECIAL_REACTIONS,
  PROJECT_REACTIONS,
  PROJECT_REACTION_FALLBACK,
  type BodyZone,
  type CompanionGesture,
  type SectionChoreography,
  type SectionId,
  type CompanionReaction,
} from "@/lib/companionConfig";
import {
  loadGlbFromFile,
  loadGlbFromUrl,
  type GlbCompanionHandle,
  type LoadedGlbModelInfo,
} from "./glbCompanionAdapter";

export interface SpeechAnchorState {
  x: number;
  y: number;
  line: string | null;
  gesture: CompanionGesture;
  section: SectionId;
  isWalking: boolean;
  isHovering: boolean;
}

export interface CompanionEngineCallbacks {
  onSpeechChange: (line: string | null, gesture: CompanionGesture) => void;
  onAnchorUpdate: (
    x: number,
    y: number,
    hovering: boolean,
    dragging: boolean,
    /** 'above': (x, y) is the top of her head. 'right': (x, y) is beside her head. */
    bubbleSide: "above" | "right",
  ) => void;
  onSectionChange: (section: SectionId) => void;
  onModelInfoChange: (info: LoadedGlbModelInfo | null) => void;
  onModelLoadProgress?: (percent: number | null) => void;
  onError?: (message: string) => void;
}

/** Cruise walking speed in world units / second at section scale 1. */
const WALK_MAX_SPEED = 2.8;
/** Distance (at scale 1) over which she slows down before reaching a waypoint. */
const WALK_ARRIVE_DIST = 0.9;
/**
 * Ground speed (world units / second at scale 1) the walk clip covers at timeScale 1.
 * Tune this if the feet look like they slide forward (raise it) or skate backward (lower it).
 */
const WALK_CLIP_SPEED = 0.95;

/** Approximate width / height ratio of the chibi model, used to keep her inside the corner. */
const MODEL_WIDTH_RATIO = 0.55;

const _ndc = new THREE.Vector2();
const _stageRayPoint = new THREE.Vector3();
const _stageRayDir = new THREE.Vector3();
const _stageCorner = new THREE.Vector3();
const _stageTop = new THREE.Vector3();
const _headWorldPos = new THREE.Vector3();
const _lookFrom = new THREE.Vector3();
/** Two clicks on the same part of her within this time make a double-click. */
const DOUBLE_TAP_MS = 380;
const _raycaster = new THREE.Raycaster();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 122);
  grad.addColorStop(0, "rgba(0, 0, 0, 0.56)");
  grad.addColorStop(0.5, "rgba(0, 0, 0, 0.24)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CompanionStageEngine {
  private container: HTMLElement;
  private callbacks: CompanionEngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envTexture: THREE.Texture;

  private actorGroup: THREE.Group;
  private springGroup: THREE.Group;
  private shadowPlane: THREE.Mesh;
  private shadowTex: THREE.CanvasTexture;

  private customGlb: GlbCompanionHandle | null = null;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private elapsed = 0;

  // Section & walking choreography
  private currentSection: SectionId = "hero";
  private targetX = SECTION_CHOREOGRAPHY.hero.worldX;
  private targetY = SECTION_CHOREOGRAPHY.hero.worldY;
  private targetScale = SECTION_CHOREOGRAPHY.hero.scale;
  private targetFacingY = SECTION_CHOREOGRAPHY.hero.facingY;

  private curX = SECTION_CHOREOGRAPHY.hero.worldX;
  private curY = SECTION_CHOREOGRAPHY.hero.worldY;
  /** Depth offset left by a step toward/away from the camera; eases back to 0. */
  private curZ = 0;
  private curScale = SECTION_CHOREOGRAPHY.hero.scale;
  private curFacingY = SECTION_CHOREOGRAPHY.hero.facingY;

  private walkBlend = 0;
  private walkPhase = 0;
  private walkRate = 1;
  private velX = 0;
  private isTravelling = false;
  private hasSetOff = false;
  private facingVel = 0;
  private lastScrollY = typeof window !== "undefined" ? window.scrollY : 0;
  private scrollVelocity = 0;
  private pendingSectionArrival: SectionId | null = null;

  // Living-portrait gesture & pointer state
  private pointerNdcX = 0;
  private pointerNdcY = 0;
  private smoothLookX = 0;
  private smoothLookY = 0;
  /** Cursor-follow strength (0..1); held at 0 from a drag-release stumble until she's back in place. */
  private lookWeight = 1;
  private lookSuppressed = false;

  private isHovering = false;
  private isDragging = false;
  /** True while her spot is tied to a page element that scrolls with the page. */
  private followsPage = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragPullX = 0;
  private dragPullY = 0;
  private dragZone: BodyZone = "torso";
  private springX = 0;
  private springY = 0;
  private springVX = 0;
  private springVY = 0;

  private activeGesture: CompanionGesture = "wave";
  private gestureTime = 0;
  private gestureUntil = 0;
  private speechUntil = 0;
  /** A drag already got its line (one per drag). */
  private dragSpoken = false;
  /** For spotting a double-click on the same part of her. */
  private lastTapZone: string | null = null;
  /** The press landed on her lower body (tummy, hips, legs). */
  private dragLower = false;
  private lastHeadpat = -1;
  private lastTapAt = 0;
  private lastTickle = -1;
  private lastTorsoPick = -1;
  private contactFormOpen = false;
  private contactFormSent = false;
  private formClosedIndex = 0;
  private dragLineIndex = 0;
  /** After a stumble: until this time, starting to walk means she is walking back. */
  private walkBackWatchUntil = 0;
  private walkBackLineIndex = 0;
  private currentLine: string | null = null;
  private zoneClickIndex: Record<BodyZone, number> = {
    head: 0,
    torso: 0,
    leftArm: 0,
    rightArm: 0,
    legs: 0,
  };
  private recentPokes: number[] = [];
  private lastInputTime = performance.now();
  private nextIdleActAt = performance.now() + 26000;
  private idleActIndex = 0;
  private lastRaycastAt = 0;
  private reducedMotion = false;

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: CompanionEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.scene = new THREE.Scene();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    this.camera.position.set(0, 0.2, 6.2);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !this.isSoftwareGl,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.display = "block";
    container.appendChild(this.renderer.domElement);

    // Studio RoomEnvironment reflection map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    // Warm/Cool 3-Point Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0xd7e8ff, 0x1b1d28, 0.95);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.1);
    keyLight.position.set(3.2, 5.2, 4.4);
    keyLight.castShadow = !this.isSoftwareGl;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -3.5;
      keyLight.shadow.camera.right = 3.5;
      keyLight.shadow.camera.top = 3.5;
      keyLight.shadow.camera.bottom = -3.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xa855f7, 1.35);
    rimLight.position.set(-3.4, 2.8, -3.2);
    this.scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.75);
    fillLight.position.set(-3.0, 1.5, 2.8);
    this.scene.add(fillLight);

    // Root actor & spring deformation group
    this.actorGroup = new THREE.Group();
    this.actorGroup.position.set(this.curX, this.curY, 0);
    this.actorGroup.scale.setScalar(this.curScale);
    this.scene.add(this.actorGroup);

    this.springGroup = new THREE.Group();
    this.actorGroup.add(this.springGroup);

    // Soft radial contact shadow plane directly beneath feet
    this.shadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    });
    this.shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.75),
      shadowMat,
    );
    this.shadowPlane.rotation.x = -Math.PI / 2;
    this.shadowPlane.position.y = 0.01;
    // Shown once her model is on stage.
    this.shadowPlane.visible = false;
    this.actorGroup.add(this.shadowPlane);

    // Default procedural companion

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Load default .glb automatically if user configured one in companionConfig.ts
    if (COMPANION_CONFIG.defaultModelUrl) {
      void this.loadModelUrl(COMPANION_CONFIG.defaultModelUrl);
    }

    // Bind listeners
    window.addEventListener("pointermove", this.handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerdown", this.handlePointerDown);
    window.addEventListener("pointerup", this.handlePointerUp);
    window.addEventListener("pointercancel", this.handlePointerUp);
    window.addEventListener("scroll", this.handleScroll, { passive: true });

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Start render loop
    this.lastTime = performance.now();
    this.tick();
  }

  /** A section's arrival reaction, with its line picked at random from its options. */
  private arrivalFor(cfg: SectionChoreography): CompanionReaction {
    if (!cfg.arrivalLines?.length) return cfg.arrival;
    const lines = [cfg.arrival.line, ...cfg.arrivalLines];
    return {
      gesture: cfg.arrival.gesture,
      line: lines[Math.floor(Math.random() * lines.length)],
    };
  }

  /** Her opening hello, played once the page loader has gone. */
  public greet(): void {
    this.triggerReaction(this.arrivalFor(SECTION_CHOREOGRAPHY.hero), 4800);
  }

  public async loadModelFile(file: File): Promise<LoadedGlbModelInfo | null> {
    try {
      const handle = await loadGlbFromFile(file);
      this.mountCustomGlb(handle);
      this.triggerReaction(
        {
          gesture: "celebrate",
          line: `Loaded ${handle.info.fileName}! Found ${handle.info.clipNames.length} animations.`,
        },
        4200,
      );
      return handle.info;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not parse .glb file";
      this.callbacks.onError?.(msg);
      return null;
    }
  }

  public async loadModelUrl(url: string): Promise<LoadedGlbModelInfo | null> {
    try {
      this.callbacks.onModelLoadProgress?.(1);
      const handle = await loadGlbFromUrl(url, "companion.glb", (pct) => {
        this.callbacks.onModelLoadProgress?.(pct);
      });
      if (this.disposed) {
        handle.dispose();
        return null;
      }
      this.callbacks.onModelLoadProgress?.(null);
      this.mountCustomGlb(handle);
      return handle.info;
    } catch (err) {
      this.callbacks.onModelLoadProgress?.(null);
      const msg =
        err instanceof Error ? err.message : "Failed to load configured .glb";
      this.callbacks.onError?.(msg);
      return null;
    }
  }

  /** Swap a model loaded in the Companion Studio back for her own. */
  public async resetToDefaultModel(): Promise<void> {
    if (!COMPANION_CONFIG.defaultModelUrl) return;
    const info = await this.loadModelUrl(COMPANION_CONFIG.defaultModelUrl);
    if (info) {
      this.triggerReaction(
        {
          gesture: "wave",
          line: "Ta-da, it's the real me again! Did you miss me?",
        },
        3600,
      );
    }
  }

  public triggerGesture(gesture: CompanionGesture, customLine?: string): void {
    this.triggerReaction(
      {
        gesture,
        line: customLine || `Playing ${gesture} gesture!`,
      },
      3000,
    );
  }

  public playCustomClip(clipName: string): void {
    if (!this.customGlb) return;
    this.customGlb.playClipByName(clipName);
    this.callbacks.onSpeechChange(`Clip: ${clipName}`, this.activeGesture);
    this.speechUntil = performance.now() + 2600;
  }

  public notifyContactHover(
    entering: boolean,
    source: "default" | "about" | "hero" = "default",
  ): void {
    // Clicking Contact Me opens the form over the button, which counts as leaving it.
    if (this.contactFormOpen) return;
    const about = source === "about";
    if (entering) {
      const pick = (lines: CompanionReaction[]) =>
        lines[Math.floor(Math.random() * lines.length)];
      const reaction = about
        ? pick(SPECIAL_REACTIONS.contactHoverAbout)
        : source === "hero"
          ? pick(SPECIAL_REACTIONS.contactHoverHero)
          : pick(SPECIAL_REACTIONS.contactHover);
      this.triggerReaction(reaction, 3400);
    } else {
      const leave = about
        ? SPECIAL_REACTIONS.contactLeaveAbout
        : source === "hero"
          ? SPECIAL_REACTIONS.contactLeaveHero[
              Math.floor(
                Math.random() * SPECIAL_REACTIONS.contactLeaveHero.length,
              )
            ]
          : SPECIAL_REACTIONS.contactLeave[
              Math.floor(Math.random() * SPECIAL_REACTIONS.contactLeave.length)
            ];
      this.triggerReaction(leave, 2400);
    }
  }

  /** The pointer landed on a project's Inspect Build button. */
  public notifyProjectHover(projectNumber: string): void {
    const lines = PROJECT_REACTIONS[projectNumber] ?? PROJECT_REACTION_FALLBACK;
    // Don't talk over the line she is already saying for this same button.
    if (
      this.currentLine === lines.hover.line &&
      performance.now() < this.speechUntil
    )
      return;
    this.triggerReaction(lines.hover, 3400);
  }

  /** The pointer landed on the email address button. */
  public notifyEmailHover(): void {
    const lines = SPECIAL_REACTIONS.emailHover;
    this.triggerReaction(lines[Math.floor(Math.random() * lines.length)], 3400);
  }

  /** The visitor copied the email address. */
  public notifyEmailCopied(): void {
    this.triggerReaction(SPECIAL_REACTIONS.emailCopied, 3600);
  }

  /** The contact form opened, closed, or was sent. */
  public notifyContactForm(event: "open" | "close" | "sent"): void {
    if (event === "open") {
      this.contactFormOpen = true;
      this.contactFormSent = false;
    } else if (event === "sent") {
      this.contactFormSent = true;
    } else if (this.contactFormOpen) {
      // She's behind the form while it's open, so she celebrates once it closes.
      this.contactFormOpen = false;
      if (this.contactFormSent) {
        this.triggerReaction(SPECIAL_REACTIONS.contactFormSent, 4600);
      } else {
        const lines = SPECIAL_REACTIONS.contactFormClosed;
        this.triggerReaction(
          lines[this.formClosedIndex++ % lines.length],
          4000,
        );
      }
      this.contactFormSent = false;
    }
  }

  /** A project's architecture card opened. */
  public notifyProjectOpen(projectNumber: string): void {
    const lines = PROJECT_REACTIONS[projectNumber] ?? PROJECT_REACTION_FALLBACK;
    this.triggerReaction(lines.open, 4600);
  }

  public setActiveSection(section: SectionId): void {
    if (section === this.currentSection) return;
    this.currentSection = section;
    const cfg = SECTION_CHOREOGRAPHY[section];

    this.targetFacingY = cfg.facingY;
    this.applyWaypoint(cfg);
    this.pendingSectionArrival = section;
    this.callbacks.onSectionChange(section);
  }

  private mountCustomGlb(handle: GlbCompanionHandle): void {
    if (this.customGlb) {
      this.springGroup.remove(this.customGlb.root);
      this.customGlb.dispose();
    }
    this.customGlb = handle;
    this.springGroup.add(handle.root);
    this.shadowPlane.visible = true;
    this.callbacks.onModelInfoChange(handle.info);
  }

  private getActiveHitMeshes(): THREE.Object3D[] {
    return this.customGlb ? this.customGlb.hitMeshes : [];
  }

  private raycastCharacter(clientX: number, clientY: number): BodyZone | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_ndc, this.camera);
    const hits = _raycaster.intersectObjects(this.getActiveHitMeshes(), false);
    if (hits.length === 0) return null;
    if (this.customGlb && hits[0].object.userData.isProxyCollider) {
      return this.customGlb.resolveZoneFromRay(_raycaster.ray);
    }
    return (hits[0].object.userData.bodyZone as BodyZone) || "torso";
  }

  /** Says a line without starting a gesture (she keeps doing whatever she's doing). */
  private say(line: string, durationMs: number): void {
    if (!this.customGlb) return;
    this.currentLine = line;
    this.speechUntil = performance.now() + durationMs;
    this.callbacks.onSpeechChange(line, this.activeGesture);
  }

  private triggerReaction(
    reaction: CompanionReaction,
    durationMs = 3600,
    opts?: { mirror?: boolean },
  ): void {
    // No model on stage (still loading, or it failed): no talking bubble out of thin air.
    if (!this.customGlb) return;
    const now = performance.now();
    this.activeGesture = reaction.gesture;
    this.gestureTime = 0;
    this.gestureUntil = now + Math.min(durationMs, 2600);
    this.speechUntil = now + durationMs;
    this.currentLine = reaction.line;

    if (this.customGlb) {
      this.customGlb.playGesture(reaction.gesture, opts);
    }

    this.callbacks.onSpeechChange(reaction.line, reaction.gesture);
  }

  private handleScroll = (): void => {
    const now = performance.now();
    const y = window.scrollY;
    const dy = y - this.lastScrollY;
    this.lastScrollY = y;
    this.scrollVelocity = Math.min(
      18,
      this.scrollVelocity + Math.abs(dy) * 0.065,
    );
    this.lastInputTime = now;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const now = performance.now();
    this.lastInputTime = now;
    this.pointerNdcX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    this.pointerNdcY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);

    if (this.isDragging) {
      const dx = (e.clientX - this.dragStartX) / 140;
      const dy = -(e.clientY - this.dragStartY) / 140;
      this.dragPullX = THREE.MathUtils.clamp(dx, -0.75, 0.75);
      this.dragPullY = THREE.MathUtils.clamp(dy, -0.55, 0.55);
      if (
        !this.dragSpoken &&
        Math.hypot(this.dragPullX, this.dragPullY) > 0.16
      ) {
        // A real drag, not a tap: say something while she's being pulled.
        this.dragSpoken = true;
        const lines = SPECIAL_REACTIONS.dragLines;
        this.say(lines[this.dragLineIndex++ % lines.length], 60000);
      }
      return;
    }

    if (now - this.lastRaycastAt < 45) return;
    this.lastRaycastAt = now;
    const zone = this.raycastCharacter(e.clientX, e.clientY);
    this.isHovering = zone !== null;
    document.body.style.cursor = this.isHovering ? "grab" : "";
  };

  private handlePointerDown = (e: PointerEvent): void => {
    // Only grab if user clicked directly on the 3D companion mesh
    const zone = this.raycastCharacter(e.clientX, e.clientY);
    if (!zone) return;

    this.lastInputTime = performance.now();
    this.isDragging = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragPullX = 0;
    this.dragPullY = 0;
    this.dragSpoken = false;
    this.dragZone = zone;
    this.dragLower = this.customGlb
      ? this.customGlb.wasLowerBodyHit()
      : zone === "legs";
    document.body.style.cursor = "grabbing";
  };

  private handlePointerUp = (): void => {
    if (!this.isDragging) return;
    const now = performance.now();
    const pullMag = Math.hypot(this.dragPullX, this.dragPullY);
    this.isDragging = false;
    document.body.style.cursor = this.isHovering ? "grab" : "";

    if (pullMag > 0.16 && this.customGlb) {
      // She stumbles a step in the direction she was dragged. The clip steps to her
      // own left (screen right when facing the visitor); mirror it for the other way.
      const towardScreenRight = this.dragPullX * Math.cos(this.curFacingY) >= 0;
      this.dragPullX = 0;
      this.dragPullY = 0;
      this.triggerReaction(SPECIAL_REACTIONS.dragRelease, 3200, {
        mirror: !towardScreenRight,
      });
      this.lookSuppressed = true;
      return;
    }
    if (pullMag > 0.16) {
      // Elastic drag release rebound
      this.springVX -= this.dragPullX * 9.5;
      this.springVY -= this.dragPullY * 9.5;
      this.dragPullX = 0;
      this.dragPullY = 0;
      this.triggerReaction(SPECIAL_REACTIONS.dragRelease, 3200);
      return;
    }

    this.dragPullX = 0;
    this.dragPullY = 0;

    // It was a tap/click on a specific body zone!
    // Double-clicks: on her lower body (tummy, hips, legs) they tickle her; on her head
    // they're a headpat. Both clicks must land on the same part.
    const tapKey = `${this.dragZone}:${this.dragLower ? "lower" : "upper"}`;
    const isDoubleTap =
      tapKey === this.lastTapZone && now - this.lastTapAt < DOUBLE_TAP_MS;
    this.lastTapZone = tapKey;
    this.lastTapAt = isDoubleTap ? 0 : now;
    const doubleKind = !isDoubleTap
      ? null
      : this.dragLower
        ? "tickle"
        : this.dragZone === "head"
          ? "headpat"
          : null;
    if (doubleKind) {
      // Doesn't count toward the "poked too fast" dizzy reaction.
      this.recentPokes.pop();
      const lines =
        doubleKind === "tickle"
          ? SPECIAL_REACTIONS.tickle
          : SPECIAL_REACTIONS.headpat;
      const last = doubleKind === "tickle" ? this.lastTickle : this.lastHeadpat;
      let pick = Math.floor(Math.random() * lines.length);
      if (pick === last) pick = (pick + 1) % lines.length;
      if (doubleKind === "tickle") this.lastTickle = pick;
      else this.lastHeadpat = pick;
      this.triggerReaction(lines[pick], 3600);
      return;
    }

    this.recentPokes = this.recentPokes.filter((t) => now - t < 4200);
    this.recentPokes.push(now);

    if (this.recentPokes.length >= 5) {
      this.recentPokes = [];
      this.triggerReaction(SPECIAL_REACTIONS.rapidPoke, 3400);
      return;
    }

    const reactions = BODY_ZONE_REACTIONS[this.dragZone];
    let idx: number;
    if (this.dragZone === "torso") {
      // Her chest: a random line each time (no repeats back to back), so sometimes she
      // turns around and sometimes she just talks.
      idx = Math.floor(Math.random() * reactions.length);
      if (idx === this.lastTorsoPick) idx = (idx + 1) % reactions.length;
      this.lastTorsoPick = idx;
    } else {
      idx = this.zoneClickIndex[this.dragZone] % reactions.length;
      this.zoneClickIndex[this.dragZone] = idx + 1;
    }
    this.triggerReaction(reactions[idx], 3600);
  };

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);

    // Recompute responsive target waypoint for current section
    this.applyWaypoint(SECTION_CHOREOGRAPHY[this.currentSection]);
  }

  /** Project a screen-space point (NDC) onto the z = 0 stage plane the companion stands on. */
  private ndcToStage(
    ndcX: number,
    ndcY: number,
    out: THREE.Vector3,
  ): THREE.Vector3 {
    this.camera.updateMatrixWorld();
    _stageRayPoint.set(ndcX, ndcY, 0.5).unproject(this.camera);
    _stageRayDir.copy(_stageRayPoint).sub(this.camera.position).normalize();
    const t = -this.camera.position.z / _stageRayDir.z;
    return out.copy(this.camera.position).addScaledVector(_stageRayDir, t);
  }

  private applyWaypoint(cfg: SectionChoreography): void {
    this.followsPage = false;
    if (cfg.anchor === "element" && cfg.anchorSelector) {
      // Same size and same footing as the corner spot first...
      this.applyWaypoint({ ...cfg, anchor: "bottomRight" });
      const el = document.querySelector(cfg.anchorSelector);
      const rect = el?.getBoundingClientRect();
      const box = this.container.getBoundingClientRect();
      if (rect && rect.height > 0 && box.width > 0 && box.height > 0) {
        // ...then walk to the middle of the element. Vertically she keeps to the bottom of
        // the screen until the element's floor scrolls up into view, then rides up with it.
        const ndcX =
          ((rect.left + rect.width / 2 - box.left) / box.width) * 2 - 1;
        const ndcY = -(((rect.bottom - box.top) / box.height) * 2 - 1);
        const feet = this.ndcToStage(ndcX, ndcY, _stageCorner);
        this.targetX = feet.x;
        this.targetY = Math.max(this.targetY, feet.y);
        this.targetFacingY =
          Math.atan2(
            this.camera.position.x - this.targetX,
            this.camera.position.z,
          ) + cfg.facingY;
        this.followsPage = true;
      }
      return;
    }
    if (cfg.anchor === "bottomRight") {
      // Size her as a fraction of the visible height, then tuck her feet into the corner.
      const bottom = this.ndcToStage(1, -1, _stageCorner);
      const top = this.ndcToStage(1, 1, _stageTop);
      const visibleH = top.y - bottom.y;
      const isNarrow = window.innerWidth < 768;
      const frac = (cfg.viewportHeight ?? 0.28) * (isNarrow ? 0.85 : 1);
      const scale = (visibleH * frac) / COMPANION_CONFIG.targetHeight;
      const halfWidth =
        COMPANION_CONFIG.targetHeight * MODEL_WIDTH_RATIO * 0.5 * scale;
      const visibleW = visibleH * this.camera.aspect;
      // Breathing room from the screen edges (smaller on narrow phones)
      const marginX = Math.min(visibleH * 0.075, visibleW * 0.05);
      const marginY = visibleH * 0.055;
      this.targetX = bottom.x - halfWidth - marginX;
      this.targetY = bottom.y + marginY;
      this.targetScale = scale;
      // Face the camera itself: at the screen edge, "straight ahead" would show her side.
      this.targetFacingY =
        Math.atan2(
          this.camera.position.x - this.targetX,
          this.camera.position.z,
        ) + cfg.facingY;
      return;
    }
    // Keep companion comfortably inside viewport on narrow screens
    const narrowFactor =
      window.innerWidth < 768 ? 0.42 : window.innerWidth < 1100 ? 0.72 : 1.0;
    this.targetX = cfg.worldX * narrowFactor;
    this.targetY = cfg.worldY;
    this.targetScale = cfg.scale * (window.innerWidth < 768 ? 0.78 : 1.0);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== "function") {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync
        ? gl.getSyncParameter(sync, gl.SYNC_STATUS)
        : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // A spot tied to a page element moves with the page as it scrolls.
    const sectionCfg = SECTION_CHOREOGRAPHY[this.currentSection];
    if (sectionCfg.anchor === "element") this.applyWaypoint(sectionCfg);

    // 1. Waypoint walking locomotion
    //    Turn toward the destination, walk at a steady pace (accelerate → cruise → slow down),
    //    then turn back to face the visitor. The walk cycle speed follows the actual ground
    //    speed so the feet don't slide.
    this.scrollVelocity *= Math.exp(-dt * 5.2);
    const dx = this.targetX - this.curX;
    const distX = Math.abs(dx);
    const distToTarget = Math.hypot(dx, this.targetY - this.curY);

    // Hysteresis so she doesn't flicker between walking and standing near the waypoint
    if (!this.isTravelling && distX > 0.18) {
      this.isTravelling = true;
      this.hasSetOff = false;
      if (now < this.walkBackWatchUntil) {
        this.walkBackWatchUntil = 0;
        const lines = SPECIAL_REACTIONS.walkBackLines;
        this.say(lines[this.walkBackLineIndex++ % lines.length], 3000);
      }
    } else if (
      this.isTravelling &&
      distX < 0.03 &&
      Math.abs(this.velX) < 0.05
    ) {
      this.isTravelling = false;
    }

    const travelFacing = Math.sign(dx || this.velX || 1) * (Math.PI / 2);
    const arriveDist = WALK_ARRIVE_DIST * this.curScale;
    let desiredFacing = this.targetFacingY;
    if (this.isTravelling && !this.hasSetOff) {
      // First turn fully toward the destination...
      desiredFacing = travelFacing;
    } else if (this.isTravelling) {
      // ...then, over the last stretch, gradually curve round toward the visitor while
      // still stepping, so the final turn is a continuation of the walk, not a pivot.
      // (Curving back before she has set off would, on a short trip, hold her short of
      // the turn she needs to start moving, and she would freeze half-turned.)
      const towardViewer =
        1 - THREE.MathUtils.smoothstep(distX, 0.04, arriveDist * 1.1);
      desiredFacing = THREE.MathUtils.lerp(
        travelFacing,
        this.targetFacingY,
        towardViewer * 0.85,
      );
    }
    // Critically-damped spring on the facing angle: eases in AND out (no sudden start)
    const turnOmega = this.isTravelling && !this.hasSetOff ? 8 : 6;
    const facingAccel =
      turnOmega * turnOmega * (desiredFacing - this.curFacingY) -
      2 * turnOmega * this.facingVel;
    this.facingVel += facingAccel * dt;
    this.curFacingY += this.facingVel * dt;

    const maxSpeed = WALK_MAX_SPEED * this.curScale;
    let desiredVel = 0;
    if (this.isTravelling) {
      // Only step forward once mostly turned toward the destination (start of the trip only)
      let turnGate = 1;
      if (!this.hasSetOff) {
        const alignment = Math.cos(this.curFacingY - travelFacing);
        turnGate = THREE.MathUtils.smoothstep(alignment, 0.55, 0.95);
        if (alignment > 0.93) this.hasSetOff = true;
      }
      // Arrive behaviour: ease off over the last stretch instead of an exponential crawl
      const arrive = Math.min(1, distX / arriveDist);
      desiredVel = Math.sign(dx) * maxSpeed * Math.max(arrive, 0.3) * turnGate;
      if (distX < 0.03) desiredVel = 0;
    }
    if (this.reducedMotion) {
      this.velX = 0;
      this.curX = THREE.MathUtils.damp(this.curX, this.targetX, 4.2, dt);
    } else {
      this.velX = THREE.MathUtils.damp(this.velX, desiredVel, 6, dt);
      // Never overshoot the waypoint
      const step = this.velX * dt;
      if (Math.abs(step) >= distX) {
        // Arrived: stop dead so the walk cycle hands straight over to the standing pose
        // instead of stepping in place while the velocity decays.
        this.curX = this.targetX;
        this.velX = 0;
      } else {
        this.curX += step;
      }
    }
    // Riding on the page, she moves with the scroll (no lag); otherwise she eases.
    this.curY = THREE.MathUtils.damp(
      this.curY,
      this.targetY,
      this.followsPage ? 18 : 3,
      dt,
    );
    this.curScale = THREE.MathUtils.damp(
      this.curScale,
      this.targetScale,
      3,
      dt,
    );

    const speed = Math.abs(this.velX);
    const targetWalk = this.reducedMotion
      ? 0
      : THREE.MathUtils.clamp(speed / (0.3 * maxSpeed), 0, 1);
    this.walkBlend = THREE.MathUtils.damp(this.walkBlend, targetWalk, 8, dt);
    // Cadence follows ground speed (in model space, independent of section scale)
    this.walkRate = THREE.MathUtils.clamp(
      speed / Math.max(0.001, WALK_CLIP_SPEED * this.curScale),
      0.55,
      2.0,
    );

    if (this.walkBlend > 0.15) {
      this.walkPhase += dt * Math.PI * 2 * this.walkRate;

      if (this.customGlb && this.activeGesture !== "walk") {
        this.activeGesture = "walk";
        this.customGlb.playGesture("walk");
      }
    } else if (this.pendingSectionArrival && distToTarget < 0.12) {
      const arrived = this.pendingSectionArrival;
      this.pendingSectionArrival = null;
      const cfg = SECTION_CHOREOGRAPHY[arrived];
      this.triggerReaction(this.arrivalFor(cfg), 4400);
    }

    // 2. Return to idle after gesture finishes
    if (
      this.walkBlend <= 0.15 &&
      now > this.gestureUntil &&
      this.activeGesture !== "idle"
    ) {
      this.activeGesture = "idle";
      if (this.customGlb) {
        this.customGlb.playGesture("idle");
      }
    }

    // Hide speech bubble cleanly when expired
    if (this.currentLine && now > this.speechUntil) {
      this.currentLine = null;
      this.callbacks.onSpeechChange(null, this.activeGesture);
    }

    // 3. Idle autonomy after 26-38s of inactivity
    if (
      !this.reducedMotion &&
      !this.isDragging &&
      this.walkBlend < 0.1 &&
      now - this.lastInputTime > 26000 &&
      now > this.nextIdleActAt
    ) {
      const act =
        SPECIAL_REACTIONS.idleActs[
          this.idleActIndex % SPECIAL_REACTIONS.idleActs.length
        ];
      this.idleActIndex += 1;
      this.nextIdleActAt = now + 28000 + Math.random() * 12000;
      this.triggerReaction(act, 4000);
    }

    // 5. Elastic drag-pull spring physics (Living Portrait dough-stretch feel)
    const targetSX = this.isDragging ? this.dragPullX : 0;
    const targetSY = this.isDragging ? this.dragPullY : 0;
    // Critically-damped-ish spring: follows the drag, then settles without wobbling
    const stiffness = this.isDragging ? 90 : 120;
    const damping = this.isDragging ? 19 : 17;
    this.springVX +=
      ((targetSX - this.springX) * stiffness - this.springVX * damping) * dt;
    this.springVY +=
      ((targetSY - this.springY) * stiffness - this.springVY * damping) * dt;
    this.springX += this.springVX * dt;
    this.springY += this.springVY * dt;

    this.springGroup.position.set(
      this.springX * 0.3,
      Math.max(0, this.springY) * 0.18,
      0,
    );
    this.springGroup.rotation.z = -this.springX * 0.22;
    this.springGroup.rotation.x = this.springY * 0.12;

    // 6. Apply actor transform
    this.curZ = THREE.MathUtils.damp(this.curZ, 0, 1.5, dt);
    this.actorGroup.position.set(this.curX, this.curY, this.curZ);
    this.actorGroup.scale.setScalar(this.curScale);
    this.actorGroup.rotation.y = this.curFacingY;

    // 7. Smooth cursor tracking
    // Aim from her own head to the cursor (not from the middle of the screen), so wherever
    // she stands, a cursor above her makes her look up, one to her left makes her look left.
    // Half a screen away is a full turn.
    _lookFrom
      .set(this.curX, this.curY + 1.75 * this.curScale, this.curZ)
      .project(this.camera);
    const lookTargetX = THREE.MathUtils.clamp(
      this.pointerNdcX - _lookFrom.x,
      -1,
      1,
    );
    const lookTargetY = THREE.MathUtils.clamp(
      this.pointerNdcY - _lookFrom.y,
      -1,
      1,
    );
    this.smoothLookX = THREE.MathUtils.damp(
      this.smoothLookX,
      lookTargetX,
      16,
      dt,
    );
    this.smoothLookY = THREE.MathUtils.damp(
      this.smoothLookY,
      lookTargetY,
      16,
      dt,
    );
    // After a stumble she ignores the cursor until she is standing back on her spot,
    // facing the visitor; then her gaze eases back onto it.
    if (
      this.lookSuppressed &&
      this.activeGesture === "idle" &&
      !this.isTravelling &&
      this.walkBlend < 0.02 &&
      Math.abs(this.curFacingY - this.targetFacingY) < 0.03
    ) {
      this.lookSuppressed = false;
    }
    this.lookWeight = THREE.MathUtils.damp(
      this.lookWeight,
      this.lookSuppressed ? 0 : 1,
      this.lookSuppressed ? 20 : 2.5,
      dt,
    );

    // 8. Advance character rig animation
    this.gestureTime += dt;
    if (this.customGlb) {
      this.customGlb.update(
        dt,
        this.elapsed,
        this.activeGesture,
        this.gestureTime,
        this.walkBlend,
        this.walkPhase,
        this.smoothLookX * this.lookWeight,
        this.smoothLookY * this.lookWeight,
        this.walkRate,
      );
      // A stepping clip just finished its step: move her to where her feet landed (the
      // model shifted back by the same amount this frame), then she walks back to her spot.
      const step = this.customGlb.consumeStep();
      if (step) {
        this.curX += step.x;
        this.curZ += step.z;
        this.actorGroup.position.set(this.curX, this.curY, this.curZ);
        // If the step took her far enough off her spot, she'll set off home in a moment.
        this.walkBackWatchUntil = now + 1200;
      }
    }

    // 9. Project companion head position to 2D screen space for speech bubble anchor
    const bubbleSide = sectionCfg.bubbleSide ?? "above";
    if (bubbleSide === "right") {
      // Just right of her head, level with her eyes.
      const halfWidth =
        COMPANION_CONFIG.targetHeight * MODEL_WIDTH_RATIO * 0.5 * this.curScale;
      _headWorldPos.set(
        this.curX + halfWidth * 1.05,
        this.curY + 1.95 * this.curScale,
        0,
      );
    } else {
      _headWorldPos.set(this.curX, this.curY + 2.08 * this.curScale, 0);
    }
    _headWorldPos.project(this.camera);
    const screenX = (_headWorldPos.x + 1) * 0.5 * this.container.clientWidth;
    const screenY = (-_headWorldPos.y + 1) * 0.5 * this.container.clientHeight;
    this.callbacks.onAnchorUpdate(
      screenX,
      screenY,
      this.isHovering,
      this.isDragging,
      bubbleSide,
    );

    // 10. Render frame
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener("pointermove", this.handlePointerMove);
    window.removeEventListener("pointerdown", this.handlePointerDown);
    window.removeEventListener("pointerup", this.handlePointerUp);
    window.removeEventListener("pointercancel", this.handlePointerUp);
    window.removeEventListener("scroll", this.handleScroll);
    this.resizeObserver.disconnect();
    document.body.style.cursor = "";

    this.customGlb?.dispose();
    this.shadowTex.dispose();
    (this.shadowPlane.material as THREE.Material).dispose();
    this.shadowPlane.geometry.dispose();
    this.envTexture.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

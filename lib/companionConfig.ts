export type SectionId =
  | 'hero'
  | 'marquee'
  | 'about'
  | 'expertise'
  | 'projects'
  | 'contact';

export type CompanionGesture =
  | 'idle'
  | 'walk'
  | 'wave'
  | 'jump'
  | 'point'
  | 'think'
  | 'celebrate'
  | 'surprise'
  | 'spin'
  | 'dizzy'
  | 'shy'
  /** Flinch after being dragged and let go */
  | 'hit'
  /** Cheer with both hands (arriving at Contact, the end of the page) */
  | 'cheer'
  /** Giggly little hops when her chest is double-clicked */
  | 'tickle';

export type BodyZone = 'head' | 'torso' | 'leftArm' | 'rightArm' | 'legs';

/** A gesture plus the line shown in the companion's speech bubble. */
export interface CompanionReaction {
  gesture: CompanionGesture;
  line: string;
}

export interface SectionChoreography {
  id: SectionId;
  label: string;
  /** Target horizontal offset in world space (-1.9 left .. 0 center .. +1.9 right) */
  worldX: number;
  /** Target vertical offset in world space */
  worldY: number;
  /** Target scale multiplier (1.0 in hero portrait mode, smaller when walking alongside content) */
  scale: number;
  /** Facing Y rotation in radians when settled at this section */
  facingY: number;
  /**
   * Optional screen anchor. 'bottomRight' ignores worldX / worldY / scale and instead
   * places her in the bottom-right corner of the visible viewport, sized to
   * `viewportHeight` (fraction of the screen height), so she never covers page content.
   */
  anchor?: 'bottomRight' | 'element';
  viewportHeight?: number;
  /**
   * With anchor 'element': the page element she stands in (feet on its bottom edge,
   * centred), at the same size as the corner spot. She follows it as the page scrolls.
   */
  anchorSelector?: string;
  /** Where the speech bubble sits: above her head (default) or beside it. */
  bubbleSide?: 'above' | 'right';
  /** Gesture and speech-bubble line played upon arriving at this section */
  arrival: CompanionReaction;
  /** Other lines for the same arrival; one of these or `arrival.line` is picked at random. */
  arrivalLines?: string[];
}

/**
 * ============================================================================
 * DROP-IN .GLB MODEL CONFIGURATION
 * ============================================================================
 * To use your own .glb model permanently in source code:
 *   1. Place your file at:  public/models/companion.glb
 *   2. Change `defaultModelUrl` below from `null` to `'/models/companion.glb'`
 *   3. Optionally map your Blender/Mixamo clip names in `clipAliases` below.
 *
 * You can also drag-and-drop or upload any .glb file directly in the browser
 * via the bottom Companion Studio dock to test animations and bone tracking live!
 */
export const COMPANION_CONFIG = {
  /** Automatically loads Esther's uploaded Meshy .glb from /public/models/companion.glb */
  defaultModelUrl: '/models/companion.glb' as string | null,

  /** Normalized target height (in Three.js meters) for any loaded .glb model */
  targetHeight: 2.05,

  /**
   * Fuzzy name matching for embedded GLB AnimationClips.
   * The engine checks exact matches first, then case-insensitive substring matches.
   */
  clipAliases: {
    idle: ['idle', 'chat', 'listening', 'breathing', 'neutral'],
    walk: ['walk', 'run', 'jog', 'stride', 'move', 'locomotion'],
    wave: ['wave', 'hello', 'greet', 'salute'],
    jump: ['jump', 'hop', 'bounce', 'leap'],
    point: ['point', 'present', 'show', 'explain', 'talk'],
    think: ['think', 'ponder', 'nod', 'look', 'curious'],
    celebrate: ['celebrate', 'happy', 'victory', 'dance', 'clap', 'heart'],
    surprise: ['surprise', 'shock', 'startle', 'flinch'],
    spin: ['spin', 'twirl', 'turn', 'dance'],
    dizzy: ['dizzy', 'stagger', 'shake', 'confused'],
    shy: ['shy', 'blush', 'bow', 'cute'],
    tickle: ['tickle', 'giggle'],
    hit: ['hit_reaction', 'hit'],
    cheer: ['cheer_with_both_hands', 'cheer'],
  } as Record<CompanionGesture, string[]>,

  /** Common rig bone names automatically detected for 3D cursor head-tracking */
  headBoneNames: [
    'Head',
    'head',
    'mixamorigHead',
    'mixamorig:Head',
    'Bip01_Head',
    'Neck',
    'neck',
    'J_Bip_C_Head',
  ],
};

/**
 * Where the companion stands for every section after the Hero: tucked into the
 * bottom-right corner of the screen. She walks there once and stays, changing
 * gesture per section.
 */
const CORNER_SPOT = {
  anchor: 'bottomRight' as const,
  /** Her height as a fraction of the screen height */
  viewportHeight: 0.33,
  worldX: 0,
  worldY: 0,
  scale: 0.55,
  facingY: 0,
};

export const SECTION_CHOREOGRAPHY: Record<SectionId, SectionChoreography> = {
  hero: {
    id: 'hero',
    label: 'Hero',
    worldX: 0,
    worldY: -0.92,
    scale: 1.08,
    facingY: 0,
    arrival: {
      gesture: 'wave',
      line: "Oh hi! I'm mini Esther, your tiny tour guide. Scroll down and I'll walk you through everything!",
    },
    arrivalLines: [
      "Hey you! Yes, you. I'm mini Esther, and I've been waiting all day for this.",
      "Hey there! I'm mini Esther, the bonus feature nobody asked for but everyone loves.",
    ],
  },
  marquee: {
    id: 'marquee',
    label: 'Stack',
    ...CORNER_SPOT,
    arrival: {
      gesture: 'think',
      line: 'My toolbox! TypeScript, Python, React, Postgres… and a lot of coffee holding it all together.',
    },
  },
  about: {
    id: 'about',
    label: 'About',
    ...CORNER_SPOT,
    arrival: {
      gesture: 'shy',
      line: "CS & Math at UCalgary, Dean's Honors List, and yes, I do debug in my dreams.",
    },
  },
  expertise: {
    id: 'expertise',
    label: 'Expertise',
    ...CORNER_SPOT,
    arrival: {
      gesture: 'point',
      line: 'Backends, AI pipelines, security, tests… I like my stacks tall, like my pancakes.',
    },
  },
  projects: {
    id: 'projects',
    label: 'Projects',
    ...CORNER_SPOT,
    arrival: {
      gesture: 'jump',
      line: 'Ta-da! My favourite builds. Hit Inspect Build and peek under the hood!',
    },
  },
  contact: {
    id: 'contact',
    label: 'Contact',
    ...CORNER_SPOT,
    // Centre stage under the Contact Me button, standing just above the footer.
    anchor: 'element',
    anchorSelector: '[data-companion-spot="contact"]',
    // Beside her head, so the bubble never covers the Contact Me button above her.
    bubbleSide: 'right',
    arrival: {
      gesture: 'cheer',
      line: "Yay, you made it to the end! That button up there? It goes straight to me. Go on, click it!",
    },
  },
};

export const BODY_ZONE_REACTIONS: Record<BodyZone, CompanionReaction[]> = {
  head: [
    {
      gesture: 'surprise',
      line: "Boop! Careful, that's where all the semicolons live.",
    },
    {
      gesture: 'shy',
      line: 'Hey, watch the hair! It took me ages to render.',
    },
    {
      gesture: 'think',
      line: "Careful up there! That's where all my big ideas are stored.",
    },
  ],
  // Picked at random (never the same twice in a row): some turn her around, some are just talk.
  torso: [
    {
      gesture: 'spin',
      line: "Wheee! Don't worry, I run at a smooth 60fps.",
    },
    {
      gesture: 'spin',
      line: 'Wheee, a twirl! Did you catch my good side?',
    },
    {
      gesture: 'idle',
      line: "Hiring a Summer 2027 software engineering intern? Psst… it's me!",
    },
    {
      gesture: 'idle',
      line: "Like the jacket? It's my official debugging uniform.",
    },
    {
      gesture: 'idle',
      line: 'Fun fact: this jacket has zero bugs. Unlike my first commit.',
    },
    {
      gesture: 'idle',
      line: "Hey, that's my heart you're poking! It runs on coffee and clean code.",
    },
    {
      gesture: 'idle',
      line: "Easy there! I'm small, but I ship big features.",
    },
  ],
  leftArm: [
    {
      gesture: 'wave',
      line: "Ooh, a handshake? Nice to meet you! I'm the travel-sized version.",
    },
    {
      gesture: 'point',
      line: "That's my coding arm! It's typed more semicolons than I can count.",
    },
  ],
  rightArm: [
    {
      gesture: 'point',
      line: 'Pro tip: grab me and fling me. I bounce back, like a good retry loop!',
    },
    {
      gesture: 'celebrate',
      line: "Woo! Got a project idea? I'm already stretching for it.",
    },
  ],
  legs: [
    {
      gesture: 'jump',
      line: "Careful with the legs, I've got a whole portfolio to walk!",
    },
    {
      gesture: 'spin',
      line: 'Leg day: done. Scroll day: ready!',
    },
  ],
};

/**
 * Per-project lines, keyed by the project's number in PROJECTS_DATA:
 * `hover` plays when the pointer lands on its Inspect Build button,
 * `open` when its architecture card opens.
 */
export const PROJECT_REACTIONS: Record<string, { hover: CompanionReaction; open: CompanionReaction }> = {
  '01': {
    hover: {
      gesture: 'point',
      line: 'Ooh, MaplePath! Fair warning: it cites its sources more than I do.',
    },
    open: {
      gesture: 'jump',
      line: 'The AI only picks from real NOC codes, and every CRS point is computed by tested rules. No making stuff up!',
    },
  },
  '02': {
    hover: {
      gesture: 'point',
      line: "Focus mode, activated! This one's locked up tighter than my snack drawer.",
    },
    open: {
      gesture: 'jump',
      line: 'OAuth2 and TOTP 2FA guard every session. Even I need a code to get in!',
    },
  },
  '03': {
    hover: {
      gesture: 'point',
      line: 'Psst, Artboard lets you drag things around, just like you do to me!',
    },
    open: {
      gesture: 'spin',
      line: 'Drag, resize, rotate, then export at 3x. Basically my morning stretch routine.',
    },
  },
};

/** Fallback for a project with no lines of its own. */
export const PROJECT_REACTION_FALLBACK = {
  hover: { gesture: 'point' as CompanionGesture, line: 'Ooh, curious? Click it, I dare you!' },
  open: { gesture: 'jump' as CompanionGesture, line: 'Welcome behind the scenes! Mind the wires.' },
};

export const SPECIAL_REACTIONS = {
  /** The Contact section's Send a Message (opens the form). One is picked at random on each hover. */
  contactHover: [
    {
      gesture: 'celebrate',
      line: "Yes, that one! A message from you would make my whole day.",
    },
    {
      gesture: 'jump',
      line: 'Go on, go on! Internship, project, or just a hello. I read them all!',
    },
  ] as CompanionReaction[],
  /** The Hero section's Send Me a Message (opens the form). One is picked at random on each hover. */
  contactHoverHero: [
    {
      gesture: 'wave',
      line: 'Straight to the point, I like it! Click and say hi.',
    },
    {
      gesture: 'jump',
      line: "Already? We just met! But sure, I'd love a message.",
    },
  ] as CompanionReaction[],
  /** Leaving the Hero section's Send Me a Message. One is picked at random. */
  contactLeaveHero: [
    {
      gesture: 'wave',
      line: 'Fair enough, take the tour first! Scroll down and follow me.',
    },
    {
      gesture: 'shy',
      line: "Playing hard to get? That's okay, I'll win you over by the end.",
    },
  ] as CompanionReaction[],
  /** The About section's Contact Me, which scrolls down to Contact instead of opening the form. */
  /** One is picked at random on each hover. */
  contactHoverAbout: [
    {
      gesture: 'point',
      line: "Wanna chat? Click and I'll race you down to the Contact section!",
    },
    {
      gesture: 'jump',
      line: 'Ooh, skipping ahead? Smart move, the best part is at the end!',
    },
  ] as CompanionReaction[],
  contactLeaveAbout: {
    gesture: 'wave' as CompanionGesture,
    line: "Okay, keep reading! There's plenty more about me below.",
  },
  /** Leaving Send a Message. One is picked at random. */
  contactLeave: [
    {
      gesture: 'shy',
      line: "Aww, so close! The button's not going anywhere, and neither am I.",
    },
    {
      gesture: 'wave',
      line: "Still thinking? Take your time, I'll keep the inbox warm.",
    },
  ] as CompanionReaction[],
  /** The contact form was closed without sending (lines take turns). */
  contactFormClosed: [
    {
      gesture: 'shy' as CompanionGesture,
      line: "Aww, changed your mind? That's okay, the form isn't going anywhere!",
    },
    {
      gesture: 'wave' as CompanionGesture,
      line: 'No pressure! Come back whenever the words are ready.',
    },
  ] as CompanionReaction[],
  /** Hovering the email address button in Contact. One is picked at random. */
  emailHover: [
    {
      gesture: 'point',
      line: 'Old school? I respect it. Click to copy my email!',
    },
    {
      gesture: 'wave',
      line: "That's my inbox! One click and it's on your clipboard.",
    },
  ] as CompanionReaction[],
  /** The email address was copied. */
  emailCopied: {
    gesture: 'jump' as CompanionGesture,
    line: 'Copied! Paste it anywhere and it lands right in my inbox.',
  },
  /** After the contact form closes with a message sent. */
  contactFormSent: {
    gesture: 'cheer' as CompanionGesture,
    line: "Woohoo, sent! Big me will get back to you super soon!",
  },
  /** Double-click on her lower body (tummy, hips, legs): she giggles and squirms. Random. */
  tickle: [
    { gesture: 'tickle', line: 'Eek! Who told you I was ticklish?!' },
    { gesture: 'tickle', line: 'Hahaha, stop! Okay, okay, you found my tickle spot.' },
    { gesture: 'tickle', line: 'Hehehe! Nope, nope, that tickles!' },
    { gesture: 'tickle', line: 'Not the tummy! Anything but the tummy!' },
    { gesture: 'tickle', line: "Hehe, okay, I surrender! You win, you win!" },
  ] as CompanionReaction[],
  /** Double-click on her head: a headpat. Random. */
  headpat: [
    { gesture: 'shy', line: 'Headpat accepted! Morale +100, bugs −3.' },
    { gesture: 'shy', line: "Aww, headpats! Okay, I'll fix one more bug for you." },
    { gesture: 'shy', line: 'More headpats, please. That’s how I recharge.' },
  ] as CompanionReaction[],
  /** Plays once when she is dragged and let go (her stumble). */
  dragRelease: {
    gesture: 'hit' as CompanionGesture,
    line: 'Whoa, whoa! Okay… landed it. Mostly.',
  },
  /** Said while she is being dragged (one per drag, taking turns). */
  dragLines: [
    'Hey! Where are we going?!',
    "Wheee! Wait, I didn't agree to this!",
    'Careful, careful, I bruise like a render glitch!',
  ],
  /** Said when the stumble left her off her spot and she starts walking back to it. */
  walkBackLines: [
    'Okay, okay, walking back to my spot…',
    'Right, back to where I was. Nothing to see here!',
    "Shuffling home… that's my spot, you know.",
  ],
  rapidPoke: {
    gesture: 'dizzy' as CompanionGesture,
    line: 'Hehe, stop it, that tickles! Too many pokes!',
  },
  idleActs: [
    {
      gesture: 'think' as CompanionGesture,
      line: 'Psst, still there? The projects are just a scroll away!',
    },
    {
      gesture: 'spin' as CompanionGesture,
      line: 'Just practising my spin while you read. Did you see that?',
    },
    {
      gesture: 'jump' as CompanionGesture,
      line: 'Psst… try double-clicking my jacket. Just saying!',
    },
  ],
};

'use client';

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  RotateCcw,
  Upload,
} from 'lucide-react';
import {
  CompanionStageEngine,
} from '@/lib/three/companionEngine';
import type { LoadedGlbModelInfo } from '@/lib/three/glbCompanionAdapter';
import {
  clearCustomGlbFromStorage,
  loadCustomGlbFromStorage,
  saveCustomGlbToStorage,
} from '@/lib/three/modelStorage';
import type { CompanionGesture, SectionId } from '@/lib/companionConfig';

export interface CompanionOverlayHandle {
  setActiveSection: (section: SectionId) => void;
  notifyContactHover: (entering: boolean, source?: 'default' | 'about' | 'hero') => void;
  notifyProjectHover: (projectNumber: string) => void;
  /** A project card opened (its number), or closed (null). */
  notifyProjectOpen: (projectNumber: string | null) => void;
  notifyContactForm: (event: 'open' | 'close' | 'sent') => void;
  notifyEmailCopied: () => void;
  notifyEmailHover: () => void;
  greet: () => void;
}

interface CompanionOverlayProps {
  /** Download progress of her 3D model, 0–100. */
  onLoadProgress?: (percent: number) => void;
  /** Her model is on stage (or failed to load and she is using the fallback). */
  onModelSettled?: () => void;
}

const MESHY_MODEL_URL = 'https://www.meshy.ai/s/V5tbwj';

/**
 * The Companion Studio (model swap dock, 'H' shortcut, drag-and-drop .glb) is a testing
 * tool: it only exists on `npm run dev`, never on the live site.
 */
const STUDIO_ENABLED = process.env.NODE_ENV === 'development';

const QUICK_GESTURES: { id: CompanionGesture; label: string }[] = [
  { id: 'wave', label: 'Wave' },
  { id: 'jump', label: 'Jump' },
  { id: 'spin', label: 'Spin' },
  { id: 'celebrate', label: 'Cheer' },
];

export const CompanionOverlay = forwardRef<CompanionOverlayHandle, CompanionOverlayProps>(
  function CompanionOverlay(props, ref) {
    // Latest callbacks, read by the engine's long-lived handlers.
    const propsRef = useRef(props);
    propsRef.current = props;
    const mountRef = useRef<HTMLDivElement>(null);
    const engineRef = useRef<CompanionStageEngine | null>(null);
    const bubbleRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [speechLine, setSpeechLine] = useState<string | null>(null);
    const [activeSection, setActiveSectionState] = useState<SectionId>('hero');
    const [modelInfo, setModelInfo] = useState<LoadedGlbModelInfo | null>(null);
    const [loadProgress, setLoadProgress] = useState<number | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [dockOpen, setDockOpen] = useState(false);
    const [isFileDragging, setIsFileDragging] = useState(false);
    // While a project card is open she steps in front of it, so she can talk about it.
    const [aboveModal, setAboveModal] = useState(false);
    /** A model loaded in the Companion Studio is standing in for her. */
    const [customLoaded, setCustomLoaded] = useState(false);

    useImperativeHandle(ref, () => ({
      setActiveSection: (section: SectionId) => {
        engineRef.current?.setActiveSection(section);
      },
      notifyContactHover: (entering: boolean, source?: 'default' | 'about' | 'hero') => {
        engineRef.current?.notifyContactHover(entering, source);
      },
      notifyProjectHover: (projectNumber: string) => {
        engineRef.current?.notifyProjectHover(projectNumber);
      },
      notifyProjectOpen: (projectNumber: string | null) => {
        setAboveModal(projectNumber !== null);
        if (projectNumber) engineRef.current?.notifyProjectOpen(projectNumber);
      },
      // She stays behind the form (at Hero and Contact she stands mid-screen and would cover it).
      notifyContactForm: (event: 'open' | 'close' | 'sent') => {
        engineRef.current?.notifyContactForm(event);
      },
      notifyEmailCopied: () => {
        engineRef.current?.notifyEmailCopied();
      },
      notifyEmailHover: () => {
        engineRef.current?.notifyEmailHover();
      },
      greet: () => {
        engineRef.current?.greet();
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const engine = new CompanionStageEngine(container, {
        onSpeechChange: (line) => {
          setSpeechLine(line);
        },
        onAnchorUpdate: (x, y, _hovering, _dragging, bubbleSide) => {
          const el = bubbleRef.current;
          if (!el) return;
          if (bubbleSide === 'right') {
            // Beside her head: left edge at the anchor, vertically centred on it.
            const w = el.offsetWidth || 300;
            const h = el.offsetHeight || 80;
            const clampedX = Math.max(8, Math.min(window.innerWidth - w - 8, x + 12));
            const clampedY = Math.max(h / 2 + 8, Math.min(window.innerHeight - h / 2 - 8, y));
            el.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) translate(0, -50%)`;
            return;
          }
          const clampedX = Math.max(150, Math.min(window.innerWidth - 150, x));
          const clampedY = Math.max(88, Math.min(window.innerHeight - 170, y - 14));
          el.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) translate(-50%, -100%)`;
        },
        onSectionChange: (section) => {
          setActiveSectionState(section);
        },
        onModelInfoChange: (info) => {
          setModelInfo(info);
          if (info) propsRef.current.onModelSettled?.();
          if (info) {
            setErrorMsg(null);
          }
        },
        onModelLoadProgress: (pct) => {
          setLoadProgress(pct);
          if (pct !== null) propsRef.current.onLoadProgress?.(pct);
        },
        onError: (msg) => {
          propsRef.current.onModelSettled?.();
          setErrorMsg(msg);
          window.setTimeout(() => setErrorMsg(null), 5000);
        },
      });

      engineRef.current = engine;

      // Auto-restore previously uploaded Meshy .glb model from IndexedDB (Studio only)
      if (STUDIO_ENABLED) {
        void loadCustomGlbFromStorage().then((savedFile) => {
          if (savedFile && engineRef.current === engine) {
            void engine.loadModelFile(savedFile).then((info) => {
              if (info) setCustomLoaded(true);
            });
          }
        });
      }

      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    }, []);

    const handleLoadGlbFile = async (file: File) => {
      const loaded = await engineRef.current?.loadModelFile(file);
      if (loaded) {
        setCustomLoaded(true);
        await saveCustomGlbToStorage(file);
      }
    };

    // Keyboard shortcut 'H' to toggle dock + global drag-and-drop for .glb files (Studio only)
    useEffect(() => {
      if (!STUDIO_ENABLED) return;
      const onKeyDown = (e: KeyboardEvent) => {
        if (
          e.key.toLowerCase() === 'h' &&
          !(e.target instanceof HTMLInputElement) &&
          !(e.target instanceof HTMLTextAreaElement)
        ) {
          setDockOpen((prev) => !prev);
        }
      };

      const onDragOver = (e: DragEvent) => {
        if (e.dataTransfer?.types.includes('Files')) {
          e.preventDefault();
          setIsFileDragging(true);
        }
      };

      const onDragLeave = (e: DragEvent) => {
        if (e.relatedTarget === null) {
          setIsFileDragging(false);
        }
      };

      const onDrop = (e: DragEvent) => {
        e.preventDefault();
        setIsFileDragging(false);
        const file = e.dataTransfer?.files?.[0];
        if (file && /\.(glb|gltf)$/i.test(file.name)) {
          void handleLoadGlbFile(file);
        } else if (file) {
          setErrorMsg('Please drop a .glb or .gltf 3D model file.');
          window.setTimeout(() => setErrorMsg(null), 4000);
        }
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('dragover', onDragOver);
      window.addEventListener('dragleave', onDragLeave);
      window.addEventListener('drop', onDrop);

      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('dragover', onDragOver);
        window.removeEventListener('dragleave', onDragLeave);
        window.removeEventListener('drop', onDrop);
      };
    }, []);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        void handleLoadGlbFile(file);
      }
      e.target.value = '';
    };

    const handleResetToDefault = () => {
      void clearCustomGlbFromStorage();
      setCustomLoaded(false);
      void engineRef.current?.resetToDefaultModel();
    };

    return (
      <>
        {/* Dedicated Isolated WebGL Canvas Container */}
        <div
          ref={mountRef}
          aria-hidden="true"
          className={`fixed inset-0 pointer-events-none ${aboveModal ? 'z-[60]' : 'z-30'}`}
        />

        {/* Floating Speech Bubble Anchored to Companion 3D Head */}
        <div
          ref={bubbleRef}
          aria-live="polite"
          className={`fixed left-0 top-0 ${aboveModal ? 'z-[61]' : 'z-40'} pointer-events-none max-w-[260px] sm:max-w-[300px] transition-opacity duration-200 ${
            speechLine ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ willChange: 'transform, opacity' }}
        >
          {speechLine && (
            <div className="rounded-2xl border border-[#D7E2EA]/25 bg-[#111319]/95 px-4 py-2.5 text-xs sm:text-sm font-normal leading-snug text-[#EEF4F8] shadow-xl">
              {speechLine}
            </div>
          )}
        </div>

        {/* Full-Window Drag & Drop Indicator for .glb files */}
        {STUDIO_ENABLED && isFileDragging && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C0C0C]/90 p-6 pointer-events-none">
            <div className="rounded-3xl border-2 border-dashed border-[#BBCCD7] bg-[#141720] px-10 py-8 text-center">
              <p className="text-xl font-bold uppercase tracking-wide text-white">
                Drop your .glb model here
              </p>
              <p className="mt-1 text-sm text-[#D7E2EA]/70">
                Auto-centers, maps skeletal animations, and links cursor &amp; scroll reactions
              </p>
            </div>
          </div>
        )}

        {/* Collapsible Bottom Companion Studio Dock (Zero Viewport Occlusion, No backdrop-filter) */}
        <div className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 flex flex-col items-center max-w-[94vw]">
          {errorMsg && (
            <div className="mb-2 rounded-xl border border-rose-400/40 bg-[#1B1115] px-4 py-2 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          {STUDIO_ENABLED && (
          <button
            type="button"
            onClick={() => setDockOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-full border border-[#D7E2EA]/25 bg-[#12141B]/95 px-4 py-1.5 text-xs font-medium tracking-wide text-[#D7E2EA] hover:bg-[#1B1E28] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
          >
            {dockOpen ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Hide Companion Controls</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>
                  {loadProgress !== null
                    ? `Loading 3D Model · ${loadProgress}%`
                    : `Companion Studio · ${activeSection}`}
                </span>
              </>
            )}
          </button>
          )}

          {STUDIO_ENABLED && dockOpen && (
            <div className="mt-2 flex flex-col gap-2.5 rounded-2xl border border-[#D7E2EA]/20 bg-[#111319]/96 px-4 py-3 text-xs text-[#D7E2EA] shadow-2xl">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".glb,.gltf"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#D7E2EA] px-3 py-1.5 font-semibold text-[#0C0C0C] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{modelInfo ? 'Swap .glb' : 'Load .glb Model'}</span>
                </button>

                {customLoaded ? (
                  <button
                    type="button"
                    onClick={handleResetToDefault}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7E2EA]/25 px-3 py-1.5 text-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Back to Mini Esther</span>
                  </button>
                ) : (
                  <a
                    href={MESHY_MODEL_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7E2EA]/25 px-3 py-1.5 text-[#D7E2EA] hover:bg-[#D7E2EA]/10 transition-colors whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Meshy Link</span>
                  </a>
                )}

                <div className="h-4 w-px bg-[#D7E2EA]/15 mx-0.5 hidden sm:block" />

                <div className="flex items-center gap-1">
                  {QUICK_GESTURES.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => engineRef.current?.triggerGesture(g.id)}
                      className="rounded-lg border border-[#D7E2EA]/15 px-2.5 py-1.5 text-[#D7E2EA]/90 hover:bg-[#D7E2EA]/12 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Discovered .glb clips bar when a custom model is loaded */}
              {modelInfo && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 border-t border-[#D7E2EA]/12 pt-2">
                  <span className="font-mono-code text-[11px] text-[#BBCCD7] mr-1">
                    {modelInfo.fileName} ({modelInfo.clipNames.length} clips
                    {modelInfo.hasHeadBone ? ' · head bone tracked' : ''}):
                  </span>
                  {modelInfo.clipNames.length > 0 ? (
                    modelInfo.clipNames.slice(0, 8).map((clip) => (
                      <button
                        key={clip}
                        type="button"
                        onClick={() => engineRef.current?.playCustomClip(clip)}
                        className="rounded-md bg-[#1D212C] px-2 py-1 font-mono-code text-[11px] text-[#D7E2EA] hover:bg-[#2A3040] transition-colors cursor-pointer"
                      >
                        {clip}
                      </button>
                    ))
                  ) : (
                    <span className="text-[11px] text-[#D7E2EA]/60">
                      No embedded clips found — gentle procedural motion active
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </>
    );
  },
);

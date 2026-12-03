"use client";

import { useEffect, useRef } from "react";

function canRunWebGL(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Fixed, full-screen canvas behind the home page content. The three.js code is loaded
 * on the client only, after the page is interactive, so it never blocks the first paint.
 */
export function RobotStage() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !canRunWebGL()) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    import("./robot")
      .then(({ mountRobot }) => {
        if (cancelled) return;
        dispose = mountRobot(canvas);
      })
      .catch((err) => console.error("Robot scene failed to load", err));
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return <canvas id="gl" ref={ref} aria-hidden="true" />;
}

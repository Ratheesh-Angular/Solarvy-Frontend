import { useEffect, useRef, useState } from "react";

const TICK_MS = 120;
const MAX_WHILE_ACTIVE = 95;
const HOLD_DONE_MS = 600;

export type SimulatedProgress = {
  /** 0–100. Climbs 1→95 while `active`, snaps to 100 when it finishes. */
  pct: number;
  /** True while running and briefly while showing 100%. */
  visible: boolean;
};

/**
 * Time-based progress for operations whose real progress is unknown (AI calls,
 * server calculations). Eases toward 95%, then jumps to 100% when `active`
 * turns false and holds there briefly so the user sees it complete.
 */
export function useSimulatedProgress(
  active: boolean,
  expectedMs = 6000,
): SimulatedProgress {
  const [state, setState] = useState<SimulatedProgress>({
    pct: 0,
    visible: false,
  });
  const wasActive = useRef(false);

  useEffect(() => {
    if (active) {
      wasActive.current = true;
      const startedAt = Date.now();
      setState({ pct: 1, visible: true });
      const timer = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const next = Math.round(
          MAX_WHILE_ACTIVE * (1 - Math.exp(-elapsed / expectedMs)),
        );
        setState({
          pct: Math.min(MAX_WHILE_ACTIVE, Math.max(1, next)),
          visible: true,
        });
      }, TICK_MS);
      return () => window.clearInterval(timer);
    }

    if (wasActive.current) {
      wasActive.current = false;
      setState({ pct: 100, visible: true });
      const hold = window.setTimeout(
        () => setState({ pct: 0, visible: false }),
        HOLD_DONE_MS,
      );
      return () => window.clearTimeout(hold);
    }

    return undefined;
  }, [active, expectedMs]);

  return state;
}

import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Where each visited page was scrolled to when it was left, by history entry
const positions = new Map<string, number>();

// Puts a page back where it was when it is returned to, once `ready` says its
// contents are there to scroll through.
export function useKeepScroll(ready: boolean): void {
  const { key } = useLocation();
  const returning = useNavigationType() === "POP";
  const restored = useRef(false);

  useLayoutEffect(() => {
    if (!ready || !returning || restored.current) return;
    restored.current = true;
    document.querySelector("main")?.scrollTo({ top: positions.get(key) ?? 0 });
  }, [ready, returning, key]);

  const entry = useRef(key);
  useEffect(() => {
    entry.current = key;
  }, [key]);
  useLayoutEffect(
    () => () => {
      positions.set(entry.current, document.querySelector("main")?.scrollTop ?? 0);
    },
    [],
  );
}

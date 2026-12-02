"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type ProgressState = "idle" | "loading" | "done";

const SAFETY_TIMEOUT_MS = 12_000;

/**
 * A slim, brand-coloured progress bar shown during client-side navigation.
 * It starts on internal link clicks / popstate, advances smoothly, completes
 * when the App Router commits the new route, and always resolves via a safety
 * timeout so the indicator can never become stuck.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  const [state, setState] = useState<ProgressState>("idle");
  const [progress, setProgress] = useState(0);
  const activeRef = useRef(false);
  const lastRouteKey = useRef(routeKey);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (safetyRef.current) {
      clearTimeout(safetyRef.current);
      safetyRef.current = null;
    }
    if (doneRef.current) {
      clearTimeout(doneRef.current);
      doneRef.current = null;
    }
  }, []);

  const finish = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (safetyRef.current) {
      clearTimeout(safetyRef.current);
      safetyRef.current = null;
    }
    setProgress(100);
    setState("done");
    doneRef.current = setTimeout(() => {
      setState("idle");
      setProgress(0);
    }, 220);
  }, []);

  const start = useCallback(() => {
    if (activeRef.current) return;
    activeRef.current = true;
    if (doneRef.current) {
      clearTimeout(doneRef.current);
      doneRef.current = null;
    }
    setProgress(8);
    setState("loading");
    intervalRef.current = setInterval(() => {
      setProgress((current) => {
        if (current >= 90) return 90;
        return Math.min(90, current + Math.max(1.5, (90 - current) * 0.14));
      });
    }, 180);
    safetyRef.current = setTimeout(finish, SAFETY_TIMEOUT_MS);
  }, [finish]);

  // Complete whenever the committed route (path + query) changes.
  useEffect(() => {
    if (lastRouteKey.current === routeKey) return;
    lastRouteKey.current = routeKey;
    finish();
  }, [routeKey, finish]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor = (event.target as HTMLElement | null)?.closest("a");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;
      if (rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) return;

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;

      start();
    }

    function onPopState() {
      const current = `${window.location.pathname}?${window.location.search.replace(/^\?/, "")}`;
      if (current !== lastRouteKey.current) start();
    }

    function onPageShow() {
      finish();
    }

    // Catch programmatic router.push / router.replace navigations that do not
    // originate from an anchor click.
    const originalPushState = history.pushState.bind(history);
    const originalReplaceState = history.replaceState.bind(history);

    function changed(target: string | URL | null | undefined) {
      if (!target) return false;
      const next = new URL(target.toString(), window.location.href);
      return next.href !== window.location.href;
    }

    history.pushState = (...args: Parameters<History["pushState"]>) => {
      if (changed(args[2])) start();
      return originalPushState(...args);
    };
    history.replaceState = (...args: Parameters<History["replaceState"]>) => {
      if (changed(args[2])) start();
      return originalReplaceState(...args);
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    window.addEventListener("pageshow", onPageShow);

    return () => {
      history.pushState = originalPushState;
      history.replaceState = originalReplaceState;
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("pageshow", onPageShow);
      clearTimers();
    };
  }, [start, finish, clearTimers]);

  return (
    <>
      <div className="loading-progress" data-state={state} aria-hidden="true">
        <div className="loading-progress__bar" style={{ transform: `scaleX(${progress / 100})` }} />
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {state === "loading" ? "Loading page" : ""}
      </span>
    </>
  );
}

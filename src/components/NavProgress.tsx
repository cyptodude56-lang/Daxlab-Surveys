"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { holdLoading, navDone, navStart, subscribe } from "@/lib/navLoading";

function isInternalNav(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  const a = (e.target as Element | null)?.closest?.("a");
  if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download")) return false;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return false;
  if (url.pathname.startsWith("/api/")) return false;
  // Same page (or just a #hash jump) – nothing to load.
  return url.pathname + url.search !== location.pathname + location.search;
}

function Watcher() {
  const pathname = usePathname();
  const search = useSearchParams();
  // A new URL has rendered → the navigation is done.
  useEffect(() => navDone(), [pathname, search]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => { if (isInternalNav(e)) navStart(); };
    const onPop = () => navStart();
    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onPop);
    };
  }, []);
  return null;
}

/** Thin orange bar at the top of the window + spinning tab icon while a page loads. */
export function NavProgress() {
  const [on, setOn] = useState(false);
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => subscribe(setOn), []);

  useEffect(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (on) {
      setVisible(true);
      setWidth(8);
      timers.current.push(setTimeout(() => setWidth(70), 30)); // eases toward 70% (CSS transition)
      timers.current.push(setTimeout(() => setWidth(90), 2500));
    } else {
      setWidth(100);
      timers.current.push(setTimeout(() => setVisible(false), 250));
      timers.current.push(setTimeout(() => setWidth(0), 500));
    }
  }, [on]);

  return (
    <>
      <Suspense fallback={null}>
        <Watcher />
      </Suspense>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]">
        <div
          className="h-full bg-brand shadow-[0_0_8px_#f97316]"
          style={{
            width: `${width}%`,
            opacity: visible ? 1 : 0,
            transition: `width ${width === 70 ? 2.4 : width === 90 ? 8 : 0.2}s ease-out, opacity 0.25s`,
          }}
        />
      </div>
    </>
  );
}

/** Use inside loading.tsx: keeps the tab spinner on while the loading screen shows. */
export function LoadingHold() {
  useEffect(() => holdLoading(), []);
  return null;
}

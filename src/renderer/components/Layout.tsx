import { useLayoutEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useGameFollow } from "../hooks/useGameFollow";
import TopBar from "./TopBar";
import RecoveryBanner from "./RecoveryBanner";

export default function Layout() {
  const playing = useGameFollow();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);

  // Pages share one scroller, and a new one opens at its top
  useLayoutEffect(() => {
    main.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex h-full w-full flex-col">
      <TopBar playing={playing} />
      <RecoveryBanner />
      <main ref={main} className="scrollbar-edge flex-1 overflow-y-auto p-6 *:mx-auto">
        <Outlet />
      </main>
    </div>
  );
}

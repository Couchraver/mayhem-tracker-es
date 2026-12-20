import { Outlet } from "react-router-dom";
import { useGameFollow } from "../hooks/useGameFollow";
import TopBar from "./TopBar";
import RecoveryBanner from "./RecoveryBanner";

export default function Layout() {
  const playing = useGameFollow();

  return (
    <div className="flex h-full w-full flex-col">
      <TopBar playing={playing} />
      <RecoveryBanner />
      <main className="scrollbar-edge flex-1 overflow-y-auto p-6 *:mx-auto">
        <Outlet />
      </main>
    </div>
  );
}

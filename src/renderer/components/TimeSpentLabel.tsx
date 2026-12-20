import type { ReactNode } from "react";
import type { TimeSpent } from "../lib/types";
import { formatPlaytime } from "../lib/format";
import HoverCard from "./HoverCard";

// Wraps a total of time spent with where that total comes from, since it is
// longer than the games alone add up to.
export default function TimeSpentLabel({
  time,
  children,
}: {
  time: TimeSpent;
  children: ReactNode;
}) {
  return (
    <HoverCard
      width={290}
      content={
        <>
          <div className="flex justify-between">
            <span>In games, remakes included</span>
            <span className="font-semibold text-lol-text-bright">
              {formatPlaytime(time.playing)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Between games</span>
            <span className="font-semibold text-lol-text-bright">
              {formatPlaytime(time.between)}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-lol-text/70">
            Between games is the time you actually took: results, queue, champion select and
            loading. Breaks of more than 15 minutes don't count.
          </div>
        </>
      }
    >
      <span className="cursor-help">{children}</span>
    </HoverCard>
  );
}

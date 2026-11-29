"use client";

import { Drawer, DrawerBody, DrawerContent, DrawerHeader } from "@heroui/react";
import { useEffect } from "react";
import { HiFire, HiOutlineFire } from "react-icons/hi2";
import { focusRing } from "@/lib/focus-ring";
import { useStreak } from "@/hooks/streak.hook";
import {
  StreakPanel,
  StreakPanelError,
  StreakPanelSkeleton,
} from "./streak-panel";
import { useStreakPanel } from "./streak-panel-store";

/**
 * The streak count in the header, and the panel it opens.
 *
 * The flame is the convention readers already know for a daily streak. It is
 * filled amber only while the streak is alive. Mounting this button is also
 * the day's check-in (see `useStreak`). Before the first answer arrives the
 * count is absent rather than zero: zero would be a claim the API has not made.
 */
const StreakButton = () => {
  const isOpen = useStreakPanel((panel) => panel.open);
  const setOpen = useStreakPanel((panel) => panel.setOpen);
  const streak = useStreak(true);
  const state = streak.data;
  const alive = Boolean(state && state.current > 0);

  const label = state
    ? `Streak: ${state.current} ${state.current === 1 ? "day" : "days"}`
    : "Streak";

  const openPanel = () => setOpen(true);

  // Opening is when the member looks, so the numbers are re-read then,
  // whichever control opened the panel.
  const { isFetching, refetch } = streak;
  useEffect(() => {
    if (isOpen && !isFetching) refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        onClick={openPanel}
        aria-label={label}
        aria-haspopup="dialog"
        className={`flex h-11 min-w-11 items-center justify-center gap-1 rounded-[6px] border border-default/60 px-2.5 text-sm font-semibold tabular-nums text-default-700 transition-colors hover:bg-default-100 hover:text-foreground sm:h-9 sm:min-w-9 ${focusRing}`}
      >
        {alive ? (
          <HiFire aria-hidden className="size-4 text-primary-accessible" />
        ) : (
          <HiOutlineFire aria-hidden className="size-4" />
        )}
        {state && <span>{state.current}</span>}
      </button>

      <Drawer
        isOpen={isOpen}
        onOpenChange={setOpen}
        placement="right"
        size="sm"
        radius="none"
        classNames={{
          base: "bg-background border-l border-default/60",
          closeButton: `top-3 right-3 size-11 sm:size-9 flex items-center justify-center rounded-[6px] text-default-600 hover:bg-default-100 ${focusRing}`,
        }}
      >
        <DrawerContent>
          <DrawerHeader className="h-16 items-center border-b border-default/60 px-5 font-display text-xl font-semibold tracking-[-0.01em]">
            Streak
          </DrawerHeader>
          <DrawerBody className="px-5 py-6">
            {state ? (
              <StreakPanel state={state} />
            ) : streak.isError ? (
              <StreakPanelError
                onRetry={() => streak.refetch()}
                retrying={streak.isFetching}
              />
            ) : (
              <StreakPanelSkeleton />
            )}
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </>
  );
};

export default StreakButton;

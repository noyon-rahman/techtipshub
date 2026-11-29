"use client";

import { useState } from "react";
import { Button, Skeleton } from "@heroui/react";
import {
  STREAK_MILESTONES,
  STREAK_POINTS_PER_DAY,
  currentStreakRankDay,
  describeStreakReward,
  nextStreakRank,
  streakRankFor,
} from "@techtipshub/shared";
import type { IStreakDay, IStreakState } from "@techtipshub/shared";
import { focusRing } from "@/lib/focus-ring";
import { useRestoreStreakDay } from "@/hooks/streak.hook";

/** Weekday and day of month for a `YYYY-MM-DD` date, read at UTC so it never shifts. */
const dayParts = (date: string) => {
  const at = new Date(`${date}T00:00:00Z`);
  return {
    weekday: at.toLocaleDateString("en-US", {
      weekday: "short",
      timeZone: "UTC",
    }),
    long: at.toLocaleDateString("en-US", {
      weekday: "long",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }),
    number: at.getUTCDate(),
  };
};

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

/** What the member should know about today, in one line. */
const todayLine = (state: IStreakState) => {
  if (state.todayCounted)
    return "Today counts. Come back tomorrow to keep it going.";
  if (state.atRisk) return "Visit today to keep your streak.";
  return "Visit once a day to build a streak.";
};

export const StreakPanelSkeleton = () => (
  <div aria-busy="true" aria-label="Loading your streak" className="space-y-8">
    <div className="space-y-3">
      <Skeleton className="h-12 w-28 rounded-[6px]" />
      <Skeleton className="h-4 w-52 rounded-[6px]" />
    </div>
    <Skeleton className="h-0.5 w-full rounded-full" />
    <div className="grid grid-cols-3 gap-4">
      {[0, 1, 2].map((key) => (
        <Skeleton key={key} className="h-12 rounded-[6px]" />
      ))}
    </div>
    <div className="flex justify-between">
      {[0, 1, 2, 3, 4, 5, 6].map((key) => (
        <Skeleton key={key} className="size-10 rounded-full" />
      ))}
    </div>
  </div>
);

export const StreakPanelError = ({
  onRetry,
  retrying,
}: {
  onRetry: () => void;
  retrying: boolean;
}) => (
  <div className="space-y-4">
    <p className="text-sm text-default-700">
      Your streak did not load. Your days are still counted.
    </p>
    <Button
      radius="sm"
      variant="flat"
      onPress={onRetry}
      isLoading={retrying}
      className="min-h-11 rounded-[6px] font-medium sm:min-h-9"
    >
      Try again
    </Button>
  </div>
);

const DayButton = ({
  day,
  isToday,
  selected,
  onSelect,
}: {
  day: IStreakDay;
  isToday: boolean;
  selected: boolean;
  onSelect: (date: string) => void;
}) => {
  const { weekday, number, long } = dayParts(day.date);

  // Counted days are solid ink: amber fills are kept for the logo and the
  // primary action, so the strongest neutral carries "this day counts".
  const circle = {
    active: "bg-foreground text-background",
    restored:
      "bg-default-200 text-foreground ring-1 ring-inset ring-default-400",
    // Dashed is kept for the one thing a member can act on (a restorable day).
    today: "border-2 border-default-400 text-foreground",
    missed: "border border-default-300 text-default-600",
  }[day.state];

  const status = {
    active: "visited",
    restored: "restored",
    today: "not yet counted",
    missed: day.restorable ? "missed, can be restored" : "missed",
  }[day.state];

  const body = (
    <>
      <span
        className={`flex size-10 items-center justify-center rounded-full text-sm font-semibold tabular-nums ${circle} ${
          day.restorable
            ? "border-dashed border-default-500 group-hover:bg-default-100"
            : ""
        } ${selected ? "ring-2 ring-focus ring-offset-2 ring-offset-background" : ""}`}
      >
        {number}
      </span>
      <span
        className={`text-xs ${isToday ? "font-semibold text-foreground" : "text-default-600"}`}
      >
        {weekday}
      </span>
    </>
  );

  if (day.restorable) {
    return (
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`${long}, ${status}`}
        onClick={() => onSelect(day.date)}
        className={`group flex min-h-11 flex-col items-center gap-1.5 rounded-[6px] ${focusRing}`}
      >
        {body}
      </button>
    );
  }

  return (
    <div
      role="img"
      aria-label={`${long}, ${status}`}
      className="flex flex-col items-center gap-1.5"
    >
      {body}
    </div>
  );
};

const RestoreConfirm = ({
  date,
  restores,
  onCancel,
}: {
  date: string;
  restores: number;
  onCancel: () => void;
}) => {
  const restore = useRestoreStreakDay();

  return (
    <div className="mt-4 space-y-3 border-t border-default/60 pt-4">
      <p className="text-sm text-default-700">
        Restore {dayParts(date).long}? This uses 1 of your{" "}
        {plural(restores, "restore")} and earns no points.
      </p>
      <div className="flex gap-2">
        <Button
          radius="sm"
          color="primary"
          isLoading={restore.isPending}
          onPress={() => restore.mutate(date, { onSuccess: onCancel })}
          className="min-h-11 rounded-[6px] font-semibold sm:min-h-9"
        >
          Restore day
        </Button>
        <Button
          radius="sm"
          variant="light"
          onPress={onCancel}
          isDisabled={restore.isPending}
          className="min-h-11 rounded-[6px] font-medium sm:min-h-9"
        >
          Cancel
        </Button>
      </div>
    </div>
  );
};

export const StreakPanel = ({ state }: { state: IStreakState }) => {
  const [selected, setSelected] = useState<string | null>(null);
  const { current } = state;
  const rank = streakRankFor(current);
  const next = nextStreakRank(current);
  const fromDay = currentStreakRankDay(current);
  const progress = next
    ? Math.round(((current - fromDay) / (next.day - fromDay)) * 100)
    : 100;
  const anyRestorable = state.week.some((day) => day.restorable);
  const selectedDay = state.week.find(
    (day) => day.date === selected && day.restorable,
  );

  return (
    <div className="space-y-10">
      <section aria-label="Current streak" className="space-y-5">
        <div>
          <p className="flex items-baseline gap-2">
            <span className="font-display text-5xl font-semibold leading-none tracking-[-0.015em] tabular-nums">
              {current}
            </span>
            <span className="text-base text-default-600">
              {current === 1 ? "day" : "days"}
            </span>
          </p>
          <p className="mt-2 text-sm text-default-700">{todayLine(state)}</p>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium">{rank}</span>
            {next ? (
              <span className="text-default-600">
                {plural(next.day - current, "day")} to{" "}
                <span className="font-medium text-primary-accessible">
                  {next.rank}
                </span>
              </span>
            ) : (
              <span className="text-default-600">Highest rank held</span>
            )}
          </div>
          <div
            role="progressbar"
            aria-label={next ? `Progress to ${next.rank}` : "Highest rank"}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-0.5 w-full overflow-hidden rounded-full bg-default-200"
          >
            <div
              className="h-full bg-primary transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </section>

      <dl className="grid grid-cols-3 divide-x divide-default/60 border-y border-default/60 py-4">
        {[
          { label: "Best", value: plural(state.best, "day") },
          { label: "Points", value: state.points.toLocaleString() },
          { label: "Restores", value: state.restores.toLocaleString() },
        ].map((fact) => (
          <div key={fact.label} className="px-3 first:pl-0 last:pr-0">
            <dt className="tth-label-sm">{fact.label}</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums">
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="streak-week" className="space-y-4">
        <div className="space-y-1">
          <h3 id="streak-week" className="tth-label">
            Last 7 days
          </h3>
          {anyRestorable && (
            <p className="text-xs text-default-600">
              Pick a dashed day to fill it with a restore.
            </p>
          )}
        </div>
        <div className="flex justify-between">
          {state.week.map((day) => (
            <DayButton
              key={day.date}
              day={day}
              isToday={day.date === state.today}
              selected={selected === day.date}
              onSelect={(date) =>
                setSelected((open) => (open === date ? null : date))
              }
            />
          ))}
        </div>
        {selectedDay && (
          <RestoreConfirm
            date={selectedDay.date}
            restores={state.restores}
            onCancel={() => setSelected(null)}
          />
        )}
      </section>

      <section aria-labelledby="streak-ranks" className="space-y-3">
        <div className="space-y-1">
          <h3 id="streak-ranks" className="tth-label">
            Ranks and rewards
          </h3>
          <p className="text-xs text-default-600">
            Each day you visit adds {STREAK_POINTS_PER_DAY} points. Rewards are
            paid once per streak.
          </p>
        </div>
        <ol className="divide-y divide-default/60 border-y border-default/60">
          {STREAK_MILESTONES.map((milestone) => {
            const reached = current >= milestone.day;
            const isNext =
              !reached &&
              STREAK_MILESTONES.find((m) => m.day > current) === milestone;

            return (
              <li
                key={milestone.day}
                aria-current={isNext ? "step" : undefined}
                className="flex items-baseline justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p
                    className={`text-sm font-semibold ${reached ? "text-foreground" : "text-default-700"}`}
                  >
                    Day {milestone.day}
                    {milestone.rank && (
                      <span className="ml-2 font-normal text-default-600">
                        {milestone.rank} rank
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-default-600">
                    {describeStreakReward(milestone.reward)}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-xs tabular-nums ${
                    isNext
                      ? "font-medium text-primary-accessible"
                      : "text-default-600"
                  }`}
                >
                  {reached
                    ? "Reached"
                    : `in ${plural(milestone.day - current, "day")}`}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
};

import httpStatus from "http-status";
import { Error as MongooseError, Types } from "mongoose";
import {
  STREAK_MILESTONES,
  STREAK_POINTS_PER_DAY,
  STREAK_RESTORE_WINDOW_DAYS,
} from "@techtipshub/shared";
import type { IStreakDay, IStreakState } from "@techtipshub/shared";
import { AppError } from "../../errors";
import { IStreak, IStreakRun } from "./streak.interface";
import Streak from "./streak.model";
import { addDays, dayIn, daysBetween, isValidTimezone } from "./streak.utils";

/**
 * Only the recent past is drawn or restorable, so older runs and restored days
 * are trimmed. The current run is always the last one and is never trimmed,
 * however long it gets, because a run stores its two ends rather than its days.
 */
const KEPT_RUNS = 30;
const KEPT_RESTORED_DAYS = 30;

const runLength = (run: IStreakRun) => daysBetween(run.start, run.end) + 1;

const plainRuns = (streak: IStreak): IStreakRun[] =>
  streak.runs.map(({ start, end, rewardedThrough }) => ({
    start,
    end,
    rewardedThrough,
  }));

const isCounted = (runs: IStreakRun[], day: string) =>
  runs.some((run) => run.start <= day && day <= run.end);

/** Sort and join runs that touch or overlap, keeping the larger reward mark. */
const mergeRuns = (runs: IStreakRun[]): IStreakRun[] => {
  const sorted = [...runs].sort((a, b) => a.start.localeCompare(b.start));
  const merged: IStreakRun[] = [];

  for (const run of sorted) {
    const last = merged.at(-1);
    if (last && addDays(last.end, 1) >= run.start) {
      if (run.end > last.end) last.end = run.end;
      last.rewardedThrough = Math.max(
        last.rewardedThrough,
        run.rewardedThrough,
      );
    } else {
      merged.push({ ...run });
    }
  }

  return merged;
};

/**
 * Grant every milestone the run has reached and not yet been paid for. A run
 * that grew by more than one day (a restore joining two runs) can pass several
 * at once, so this walks the whole list rather than checking one day.
 */
const payMilestones = (streak: IStreak, run: IStreakRun) => {
  const length = runLength(run);

  for (const milestone of STREAK_MILESTONES) {
    if (milestone.day <= run.rewardedThrough || milestone.day > length) {
      continue;
    }

    if (milestone.reward.kind === "restore") {
      streak.restores += milestone.reward.amount;
    } else if (milestone.reward.kind === "points") {
      streak.points += milestone.reward.amount;
    }

    run.rewardedThrough = milestone.day;
  }

  streak.best = Math.max(streak.best, length);
};

/**
 * A missed day may be restored when it lies in the window, sits after the
 * member's first counted day (a restore mends a break, it does not invent
 * history before the first publish) and touches a counted day, so a restore is
 * never spent on a day that joins nothing.
 */
const canRestore = (runs: IStreakRun[], day: string, today: string) => {
  const age = daysBetween(day, today);
  if (age < 1 || age > STREAK_RESTORE_WINDOW_DAYS) return false;
  if (isCounted(runs, day)) return false;
  if (!runs.some((run) => run.start < day)) return false;

  return isCounted(runs, addDays(day, -1)) || isCounted(runs, addDays(day, 1));
};

const toState = (streak: IStreak | null, timezone: string): IStreakState => {
  const today = dayIn(timezone);
  const yesterday = addDays(today, -1);
  const runs = streak ? plainRuns(streak) : [];
  const restores = streak?.restores ?? 0;
  const restored = new Set(streak?.restoredDays ?? []);
  const last = runs.at(-1);
  const alive = Boolean(last && last.end >= yesterday);

  const week: IStreakDay[] = [];
  for (let back = 6; back >= 0; back -= 1) {
    const date = addDays(today, -back);
    const counted = isCounted(runs, date);

    week.push({
      date,
      state: counted
        ? restored.has(date)
          ? "restored"
          : "active"
        : back === 0
          ? "today"
          : "missed",
      restorable: restores > 0 && canRestore(runs, date, today),
    });
  }

  return {
    current: alive && last ? runLength(last) : 0,
    best: streak?.best ?? 0,
    points: streak?.points ?? 0,
    restores,
    todayCounted: last?.end === today,
    atRisk: last?.end === yesterday,
    today,
    timezone,
    week,
  };
};

/**
 * Load the member's streak and apply `change` to it, retrying when another
 * request saved the same document in between. The first write for a member
 * creates the document; two first writes at once meet the unique index and
 * the loser retries against the winner's copy.
 */
const withStreak = async (
  userId: Types.ObjectId | string,
  change: (streak: IStreak) => void,
): Promise<IStreak> => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const streak =
      (await Streak.findOne({ user: userId })) ?? new Streak({ user: userId });

    change(streak);

    try {
      return await streak.save();
    } catch (error: unknown) {
      const duplicate =
        typeof error === "object" &&
        error !== null &&
        (error as { code?: unknown }).code === 11000;

      if (!(error instanceof MongooseError.VersionError) && !duplicate) {
        throw error;
      }
    }
  }

  throw new AppError(
    httpStatus.CONFLICT,
    "Your streak changed while saving. Try again.",
  );
};

/**
 * Add today to the streak. A second call on the same day changes nothing: the
 * day already counts, so the points and milestones are paid once.
 */
const countToday = (streak: IStreak) => {
  const today = dayIn(streak.timezone);
  const runs = plainRuns(streak);
  const last = runs.at(-1);

  if (last && last.end >= today) return;

  let current: IStreakRun;
  if (last && last.end === addDays(today, -1)) {
    last.end = today;
    current = last;
  } else {
    current = { start: today, end: today, rewardedThrough: 0 };
    runs.push(current);
  }

  streak.points += STREAK_POINTS_PER_DAY;
  payMilestones(streak, current);
  streak.runs = runs.slice(-KEPT_RUNS) as IStreak["runs"];
};

/**
 * Count today for a member who used the site. The header calls this once per
 * page load, so it must stay cheap and idempotent: the day's first call
 * writes, every later one only reads.
 *
 * A valid `timezone` from the browser is stored first, so the day is counted
 * on the calendar the member actually lives on.
 */
const checkIn = async (
  userId: string,
  timezone?: string,
): Promise<IStreakState> => {
  const reported = timezone && isValidTimezone(timezone) ? timezone : undefined;
  const existing = await Streak.findOne({ user: userId });

  if (
    existing &&
    (!reported || existing.timezone === reported) &&
    existing.runs.at(-1)?.end === dayIn(existing.timezone)
  ) {
    return toState(existing, existing.timezone);
  }

  const saved = await withStreak(userId, (streak) => {
    if (reported) streak.timezone = reported;
    countToday(streak);
  });

  return toState(saved, saved.timezone);
};

/**
 * Count today from a server-side action, such as a publish. Publishing is
 * using the site, so it counts even when the page that sent it had no header.
 */
const recordActivity = async (userId: Types.ObjectId | string) => {
  await withStreak(userId, countToday);
};

/** The member's streak, read without counting today. */
const getMyStreak = async (userId: string): Promise<IStreakState> => {
  const existing = await Streak.findOne({ user: userId });
  return toState(existing, existing?.timezone ?? "UTC");
};

/** Spend one restore on a missed day in the last week. */
const restoreDay = async (
  userId: string,
  date: string,
): Promise<IStreakState> => {
  const saved = await withStreak(userId, (streak) => {
    const today = dayIn(streak.timezone);
    const runs = plainRuns(streak);

    if (streak.restores < 1) {
      throw new AppError(httpStatus.BAD_REQUEST, "You have no restores left");
    }

    if (!canRestore(runs, date, today)) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "That day cannot be restored. Pick a missed day from the last week next to a day that counts.",
      );
    }

    const merged = mergeRuns([
      ...runs,
      { start: date, end: date, rewardedThrough: 0 },
    ]);
    const joined = merged.find((run) => run.start <= date && date <= run.end);
    if (joined) payMilestones(streak, joined);

    streak.restores -= 1;
    streak.restoredDays = [...streak.restoredDays, date].slice(
      -KEPT_RESTORED_DAYS,
    );
    streak.runs = merged.slice(-KEPT_RUNS) as IStreak["runs"];
  });

  return toState(saved, saved.timezone);
};

export const streakService = {
  checkIn,
  recordActivity,
  getMyStreak,
  restoreDay,
};

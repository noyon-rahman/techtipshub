import { Document, Types } from "mongoose";

/**
 * A stretch of consecutive counted days, both ends inclusive, as `YYYY-MM-DD`
 * on the member's calendar.
 */
export interface IStreakRun {
  start: string;
  end: string;
  /** The highest milestone day already rewarded in this run. */
  rewardedThrough: number;
}

export interface IStreak extends Document {
  user: Types.ObjectId;
  /** IANA name the member's browser last reported. Days are counted in it. */
  timezone: string;
  /** Oldest first. Only the recent runs are kept; the oldest are trimmed. */
  runs: IStreakRun[];
  /** Days filled with a restore rather than a publish, recent ones only. */
  restoredDays: string[];
  best: number;
  points: number;
  restores: number;
}

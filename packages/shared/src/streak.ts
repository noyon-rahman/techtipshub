/**
 * The daily streak: the rules both apps read.
 *
 * A day counts when the signed-in member uses the site at least once that day
 * (a page load checks in; a publish counts too), on the calendar of the
 * timezone their browser last reported. The API applies these numbers; the
 * site only renders them, so a panel can never promise a reward the API would
 * not grant.
 */

/** Points for the first visit of each calendar day. Restored days earn none. */
export const STREAK_POINTS_PER_DAY = 10;

/** How many days back a missed day can still be restored (yesterday is 1). */
export const STREAK_RESTORE_WINDOW_DAYS = 6;

/** What reaching a milestone grants. */
export type TStreakReward =
  | { kind: "restore"; amount: number }
  | { kind: "points"; amount: number }
  | { kind: "none" };

export interface IStreakMilestone {
  /** Streak length, in days, that reaches it. */
  day: number;
  /** The rank a member holds from this day on, when the milestone carries one. */
  rank?: string;
  reward: TStreakReward;
}

/** The rank held below the first ranked milestone. */
export const STREAK_START_RANK = "Novice";

/**
 * Every milestone, in order. A reward is granted once per streak: breaking the
 * streak and climbing back earns it again, because the climb was real work.
 */
export const STREAK_MILESTONES: readonly IStreakMilestone[] = [
  { day: 7, rank: "7-Day", reward: { kind: "restore", amount: 1 } },
  { day: 14, rank: "14-Day", reward: { kind: "points", amount: 50 } },
  { day: 21, reward: { kind: "restore", amount: 1 } },
  { day: 30, rank: "30-Day", reward: { kind: "restore", amount: 1 } },
  { day: 40, reward: { kind: "points", amount: 50 } },
  { day: 50, rank: "50-Day", reward: { kind: "restore", amount: 1 } },
  { day: 60, reward: { kind: "points", amount: 100 } },
  { day: 80, reward: { kind: "restore", amount: 1 } },
  { day: 100, rank: "100-Day", reward: { kind: "restore", amount: 1 } },
  { day: 150, rank: "150-Day", reward: { kind: "points", amount: 100 } },
  { day: 175, reward: { kind: "restore", amount: 2 } },
  { day: 200, rank: "200-Day", reward: { kind: "points", amount: 500 } },
  { day: 250, rank: "250-Day", reward: { kind: "restore", amount: 1 } },
  { day: 300, rank: "300-Day", reward: { kind: "points", amount: 1000 } },
  { day: 350, reward: { kind: "restore", amount: 1 } },
  { day: 365, rank: "365-Day", reward: { kind: "none" } },
];

/** The rank a streak of `days` holds. */
export const streakRankFor = (days: number): string => {
  let rank = STREAK_START_RANK;
  for (const milestone of STREAK_MILESTONES) {
    if (milestone.rank && days >= milestone.day) rank = milestone.rank;
  }
  return rank;
};

/** The next ranked milestone above `days`, or `undefined` past the last one. */
export const nextStreakRank = (days: number): IStreakMilestone | undefined =>
  STREAK_MILESTONES.find((milestone) => milestone.rank && milestone.day > days);

/** The milestone a streak of `days` last held a rank from (0 for none). */
export const currentStreakRankDay = (days: number): number => {
  let day = 0;
  for (const milestone of STREAK_MILESTONES) {
    if (milestone.rank && days >= milestone.day) day = milestone.day;
  }
  return day;
};

/** How a reward reads on a screen: "Restore x1", "50 points". */
export const describeStreakReward = (reward: TStreakReward): string => {
  if (reward.kind === "restore") return `Restore x${reward.amount}`;
  if (reward.kind === "points") return `${reward.amount} points`;
  return "Rank only";
};

/** One calendar day in the last week, as the panel draws it. */
export interface IStreakDay {
  /** `YYYY-MM-DD` on the member's calendar. */
  date: string;
  /** `active`: the member used the site. `restored`: filled with a restore. */
  state: "active" | "restored" | "missed" | "today";
  /** Whether a restore may be spent on this day right now. */
  restorable: boolean;
}

/** `GET /streak/me` and `POST /streak/me/check-in`: the member's streak. */
export interface IStreakState {
  /** Days in the streak that is still alive; 0 when it has lapsed. */
  current: number;
  /** The longest streak this member has held. */
  best: number;
  /** Lifetime points from streak days and milestone rewards. */
  points: number;
  /** Restores the member can spend. */
  restores: number;
  /** Whether today has already counted. */
  todayCounted: boolean;
  /**
   * Whether the streak ends at midnight unless the member comes back today.
   * True when yesterday counted and today has not yet.
   */
  atRisk: boolean;
  /** The member's calendar day the API used, `YYYY-MM-DD`. */
  today: string;
  /** The timezone those days are counted in. */
  timezone: string;
  /** The last seven days, oldest first, ending today. */
  week: IStreakDay[];
}

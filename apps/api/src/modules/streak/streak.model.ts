import { model, Schema } from "mongoose";
import { IStreak, IStreakRun } from "./streak.interface";

const runSchema = new Schema<IStreakRun>(
  {
    start: { type: String, required: true },
    end: { type: String, required: true },
    rewardedThrough: { type: Number, default: 0 },
  },
  { _id: false },
);

const streakSchema = new Schema<IStreak>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User Id is required"],
      unique: true,
    },
    timezone: { type: String, default: "UTC" },
    runs: { type: [runSchema], default: [] },
    restoredDays: { type: [String], default: [] },
    best: { type: Number, default: 0 },
    points: { type: Number, default: 0 },
    restores: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    // Two publishes in the same second, or a publish racing a restore, must
    // not both read the same runs and write back one of them.
    optimisticConcurrency: true,
  },
);

const Streak = model<IStreak>("Streak", streakSchema, "streaks");

export default Streak;

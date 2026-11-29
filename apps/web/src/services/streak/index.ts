"use server";

import axiosInstance from "@/lib/AxiosInstance";
import type { TLegacyBody } from "@/lib/api-contract";
import type { IStreakState } from "@techtipshub/shared";

/**
 * Count today for the signed-in member and answer with their streak.
 * `timezone` is the browser's own zone, so the day is counted on the member's
 * calendar. Safe to send on every page load: only the day's first one writes.
 */
export const checkInStreak = async (
  timezone?: string,
): Promise<TLegacyBody<IStreakState>> => {
  try {
    const res = await axiosInstance.post("/streak/me/check-in", {
      tz: timezone,
    });
    return res.data;
  } catch (err: any) {
    return err?.response?.data ?? { success: false, message: err?.message };
  }
};

/** Spend one restore on a missed day (`YYYY-MM-DD`). */
export const restoreStreakDay = async (
  date: string,
): Promise<TLegacyBody<IStreakState>> => {
  try {
    const res = await axiosInstance.post("/streak/me/restore", { date });
    return res.data;
  } catch (err: any) {
    return err?.response?.data ?? { success: false, message: err?.message };
  }
};

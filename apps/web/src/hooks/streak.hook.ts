"use client";

import { checkInStreak, restoreStreakDay } from "@/services/streak";
import type { IStreakState } from "@techtipshub/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";

export const STREAK_QUERY_KEY = ["STREAK", "me"] as const;

const browserTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

/**
 * The member's streak, for the header count and the panel.
 *
 * Fetching it is the daily check-in: a signed-in page load is what keeps the
 * streak alive. It runs again when the tab regains focus, so a tab left open
 * past midnight counts the new day as soon as the member comes back to it.
 */
export const useStreak = (enabled: boolean) =>
  useQuery({
    queryKey: STREAK_QUERY_KEY,
    queryFn: async () => {
      const body = await checkInStreak(browserTimezone());
      if (!body?.success || !body.data) {
        throw new Error(body?.message || "Could not load your streak.");
      }
      return body.data;
    },
    enabled,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: true,
    retry: 1,
  });

/** Spend a restore; the answer is the new streak, written straight to the cache. */
export const useRestoreStreakDay = () => {
  const queryClient = useQueryClient();

  return useMutation<IStreakState, Error, string>({
    mutationKey: ["STREAK", "restore"],
    mutationFn: async (date) => {
      const body = await restoreStreakDay(date);
      if (!body?.success || !body.data) {
        throw new Error(body?.message || "That day was not restored.");
      }
      return body.data;
    },
    onSuccess: (state) => {
      queryClient.setQueryData(STREAK_QUERY_KEY, state);
      toast.success("Day restored.", { id: "streak-restore" });
    },
    onError: (error) => {
      toast.error(error.message, { id: "streak-restore" });
    },
  });
};

"use client";

import { create } from "zustand";

/**
 * Whether the streak panel is open. Shared so the header button and the left
 * rail's streak row open the one panel instead of each drawing their own.
 */
export const useStreakPanel = create<{
  open: boolean;
  setOpen: (open: boolean) => void;
}>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

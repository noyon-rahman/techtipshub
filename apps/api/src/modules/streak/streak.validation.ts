import { z } from "zod";

const checkInBody = z.object({
  // An unknown zone is ignored by the service rather than refused, so an old
  // browser without the name still gets its streak.
  tz: z.string().max(64).optional(),
});

const restoreBody = z.object({
  date: z
    .string({ error: "Pick a day to restore" })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "The day must be written as YYYY-MM-DD"),
});

export const streakValidationSchema = {
  checkInBody,
  restoreBody,
};

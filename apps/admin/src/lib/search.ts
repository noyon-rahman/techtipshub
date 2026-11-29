import { z } from "zod";

/**
 * URL state for the admin screens.
 *
 * The router validates what a shared link carries, and `.catch` is what makes
 * a hand-edited address degrade to a working view instead of a crash: the same
 * behaviour the site's `useAdminListParams` was written to give. Params a
 * schema does not name are preserved by the router, so a `?message=` deep link
 * survives a tab change.
 */

const page = z.coerce.number().int().min(1).catch(1);

const limit = z.coerce.number().int().min(10).max(100).catch(20);

const searchTerm = z.string().trim().max(120).optional().catch(undefined);

export const loginSearchSchema = z.object({
  redirect: z.string().optional().catch(undefined),
  reason: z.enum(["not-admin"]).optional().catch(undefined),
});

export type TLoginSearch = z.infer<typeof loginSearchSchema>;

export const membersSearchSchema = z.object({
  page,
  limit,
  searchTerm,
  tab: z.enum(["all", "blocked"]).catch("all"),
});

export type TMembersSearch = z.infer<typeof membersSearchSchema>;

export const commentsSearchSchema = z.object({
  page,
  limit,
  searchTerm,
});

export type TCommentsSearch = z.infer<typeof commentsSearchSchema>;

export const categoriesSearchSchema = z.object({
  page,
  limit,
  searchTerm,
});

export type TCategoriesSearch = z.infer<typeof categoriesSearchSchema>;

export const messagesSearchSchema = z.object({
  page,
  limit,
  searchTerm,
  status: z.enum(["all", "new", "read", "archived"]).catch("all"),
});

export type TMessagesSearch = z.infer<typeof messagesSearchSchema>;

export const activitySearchSchema = z.object({
  page,
  limit,
});

export type TActivitySearch = z.infer<typeof activitySearchSchema>;

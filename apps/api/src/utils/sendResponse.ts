import type { Context, Env } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { lockMembersOnlyContent } from "../modules/blog/blog.preview";

/**
 * Pagination block that rides beside a list answer.
 *
 * It is the only piece of a response that is not the payload itself, so it
 * stays at the top level (`{ data, meta }`) instead of being copied into
 * every `data`.
 */
export type TPaginationMeta = {
  limit?: number;
  total?: number;
  page?: number;
  totalPages?: number;
  /**
   * Why a list is in the order it is in, for the feed. `personalized` only when
   * the page actually matched one of the reader's interests; `following` only
   * on the follow list.
   */
  reason?: "personalized" | "following" | "engagement";
  /** Writers the reader follows, so the follow list can tell its two empty states apart. */
  following?: number;
};

type TSuccess<T> = {
  data: T;
  meta?: TPaginationMeta;
};

/**
 * Send a successful answer: `{ data, meta? }`.
 *
 * The HTTP status is the only place the outcome is recorded. There is no
 * `success` flag and no `statusCode` in the body, so a caller reads the status
 * line and nothing else to tell 200 from 404.
 *
 * Without a `user` on the context, members-only article bodies are cut to a
 * preview. Routes that should give signed-in callers the full body need `optionalAuth`.
 */
const sendResponse = <
  T,
  E extends Env,
  P extends string = string,
  S extends ContentfulStatusCode = ContentfulStatusCode,
>(
  c: Context<E, P>,
  status: S,
  body: TSuccess<T>,
) => {
  const signedIn = Boolean((c as unknown as Context).get("user" as never));
  const data =
    signedIn || body.data === undefined
      ? body.data
      : lockMembersOnlyContent(body.data);

  return c.json({ ...body, data }, status);
};

export default sendResponse;

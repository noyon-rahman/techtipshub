"use server";

import envConfig from "@/config/env.config";
import { ACCESS_TOKEN_COOKIE } from "@/lib/fetch-with-auth";
import { readReaderSession } from "@/lib/reader-session";
import { getSession } from "@/lib/session";
import { cookies } from "next/headers";

export interface ArticleAccessResult {
  /** Whether this request carries a session cookie. */
  member: boolean;
  /** Whether the API confirmed the session and sent the full body. */
  canRead: boolean;
  /** The full body, only when `canRead`. */
  content?: string;
}

type TArticleAnswer = { data?: { content?: unknown; isLocked?: boolean } };

/** The full body for this token, or undefined when the API sent a preview. */
const fetchFullBody = async (slug: string, accessToken: string) => {
  try {
    const res = await fetch(
      `${envConfig.baseApi}/blogs/${encodeURIComponent(slug)}`,
      {
        cache: "no-store",
        headers: { authorization: `Bearer ${accessToken}` },
      },
    );
    if (!res.ok) return undefined;

    const { data } = (await res.json()) as TArticleAnswer;
    if (!data || data.isLocked || typeof data.content !== "string") {
      return undefined;
    }

    return data.content;
  } catch {
    return undefined;
  }
};

/**
 * The full body of a members-only article, for the reader asking.
 *
 * The prerendered page only holds the preview. The API decides whether the
 * token is good, so a stale or forged cookie gets the prompt, not the body.
 */
export const resolveArticleAccess = async (
  slug: string,
): Promise<ArticleAccessResult> => {
  const session = await readReaderSession();
  const locked = { member: session.member, canRead: false };

  if (!session.reader || !session.accessToken) return locked;

  let content = await fetchFullBody(slug, session.accessToken);

  // Article pages skip the proxy's token renewal, so an expired access token
  // is renewed here (`getSession` writes the new cookies) and tried once more.
  if (content === undefined) {
    const renewed = await getSession();
    const token = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;

    if (renewed.signedIn && token && token !== session.accessToken) {
      content = await fetchFullBody(slug, token);
    }
  }

  return content === undefined
    ? locked
    : { member: true, canRead: true, content };
};

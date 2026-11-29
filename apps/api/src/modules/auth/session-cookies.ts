import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import config from "../../config";
import type { TAppBindings } from "../../interface/bindings";

/**
 * How this API stores a session: one httpOnly cookie pair per app.
 *
 * The site uses `tth_access_token`/`tth_refresh_token`; `apps/admin` sends
 * `X-Client: admin` and uses `tth_admin_access_token`/`tth_admin_refresh_token`.
 * That keeps the two apps' sessions apart, so the panel and the public site can
 * be signed in as different accounts at once.
 *
 * The browser never reads any of them. The access token is sent to the API as
 * a bearer token by the site's server, and the refresh token is only ever
 * exchanged at `/auth/refresh-token` and `/auth/logout`.
 *
 * The attribute rules live here and nowhere else, so a sign-in, a refresh and a
 * sign-out cannot disagree about what they are writing. `sameSite: Lax` is set
 * explicitly because Hono, unlike Express, adds no default: it is what stops
 * another site from driving a signed-in request.
 */
export const ACCESS_TOKEN_COOKIE = "tth_access_token";
export const REFRESH_TOKEN_COOKIE = "tth_refresh_token";

/**
 * The admin app's own pair. The browser holds both apps' sessions at once, so
 * signing into the panel cannot sign the reader into the site, or the other
 * way round.
 */
export const ADMIN_ACCESS_TOKEN_COOKIE = "tth_admin_access_token";
export const ADMIN_REFRESH_TOKEN_COOKIE = "tth_admin_refresh_token";

export type TSessionAudience = "site" | "admin";

/**
 * Which app is calling. `apps/admin` sends `X-Client: admin` on every request.
 * The header picks a cookie pair, never an identity: the token is still
 * verified and its role checked by `auth()`.
 */
export const sessionAudience = (c: Context<TAppBindings>): TSessionAudience =>
  c.req.header("x-client") === "admin" ? "admin" : "site";

const cookieNames = (audience: TSessionAudience) =>
  audience === "admin"
    ? {
        access: ADMIN_ACCESS_TOKEN_COOKIE,
        refresh: ADMIN_REFRESH_TOKEN_COOKIE,
      }
    : { access: ACCESS_TOKEN_COOKIE, refresh: REFRESH_TOKEN_COOKIE };

/**
 * Seconds, the longest a cookie may live. The tokens inside expire sooner;
 * the cookie outlives them so the API is the one deciding whether a session is
 * still good, not the browser dropping it.
 */
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const cookieOptions = () =>
  ({
    secure: config.NODE_ENV === "production",
    httpOnly: true,
    // In production the admin app and the API live on different eTLD+1 origins
    // (e.g. admin-techtipshub.vercel.app vs api-techtipshub.vercel.app). Both
    // subdomains of vercel.app count as separate sites under the Public Suffix
    // List, so SameSite:Lax silently drops the cookie from cross-site XHR
    // requests and every session check returns signedIn:false. None+Secure is
    // the only value that sends the cookie across those origins; the CORS
    // allowlist already limits which origins may attach credentials.
    sameSite: config.NODE_ENV === "production" ? "None" : "Lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  }) as const;

export const setSessionCookies = (
  c: Context<TAppBindings>,
  outcome: { accessToken: string; refreshToken: string },
  audience: TSessionAudience = "site",
) => {
  const names = cookieNames(audience);
  setCookie(c, names.access, outcome.accessToken, cookieOptions());
  setCookie(c, names.refresh, outcome.refreshToken, cookieOptions());
};

/** Write only a renewed access token, leaving the refresh token as it is. */
export const setAccessTokenCookie = (
  c: Context<TAppBindings>,
  accessToken: string,
  audience: TSessionAudience = "site",
) => setCookie(c, cookieNames(audience).access, accessToken, cookieOptions());

/**
 * Remove both cookies for one app. A sign-out that only cleared the browser
 * would leave a copied refresh token usable, which is why the route also
 * revokes.
 */
export const clearSessionCookies = (
  c: Context<TAppBindings>,
  audience: TSessionAudience = "site",
) => {
  const names = cookieNames(audience);
  deleteCookie(c, names.access, { path: "/" });
  deleteCookie(c, names.refresh, { path: "/" });
};

export const readAccessTokenCookie = (
  c: Context<TAppBindings>,
  audience: TSessionAudience = "site",
) => getCookie(c, cookieNames(audience).access);

export const readRefreshToken = (
  c: Context<TAppBindings>,
  audience: TSessionAudience = "site",
) => getCookie(c, cookieNames(audience).refresh);

import httpStatus from "http-status";
import type { Context } from "hono";
import type { MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import jwt, { JwtPayload } from "jsonwebtoken";
import config from "../config";
import { AppError } from "../errors";
import type { TAppBindings } from "../interface/bindings";
import {
  ACCESS_TOKEN_COOKIE,
  ADMIN_ACCESS_TOKEN_COOKIE,
  sessionAudience,
} from "../modules/auth/session-cookies";
import { TUserRole } from "../modules/user/user.interface";
import User from "../modules/user/user.model";

/**
 * The caller's access token, from the header or from the session cookie.
 *
 * The header is how the site's server calls this API: it reads the cookie and
 * attaches the bearer itself. A browser client with no server of its own
 * cannot do that, because the token is httpOnly and it has no way to read it.
 * So the same token is accepted from the cookie the API set, which is the one
 * credential that client already holds.
 *
 * This does not open the API to another site. The cookie is `SameSite=Lax`, so
 * it is not sent on a cross-site POST, PUT, PATCH or DELETE, and CORS decides
 * which origins may read any answer at all.
 *
 * The admin app sends `X-Client: admin` and uses its own cookie pair, so the
 * panel's session is never the site's session and the other way round. A token
 * in the `Authorization` header still wins, because the site's server sends one.
 */
export const readAccessToken = (c: Context<TAppBindings>) => {
  const bearer = c.req.header("authorization")?.split(" ")[1];
  if (bearer) return bearer;

  return getCookie(
    c,
    sessionAudience(c) === "admin"
      ? ADMIN_ACCESS_TOKEN_COOKIE
      : ACCESS_TOKEN_COOKIE,
  );
};

/**
 * Require a valid access token, optionally with one of `requiredRoles`.
 *
 * The caller is put on the context as `user`, which is what every handler
 * behind this reads. Faults are thrown as `AppError`, so the single error
 * handler decides the status and the body.
 */
const auth = (
  ...requiredRoles: TUserRole[]
): MiddlewareHandler<TAppBindings> => {
  return async (c, next) => {
    const token = readAccessToken(c);
    if (!token) {
      throw new AppError(httpStatus.UNAUTHORIZED, "Unauthorized Access");
    }

    const decoded = jwt.verify(
      token,
      config.JWT_ACCESS_TOKEN_SECRET,
    ) as JwtPayload;

    const { email, role, iat } = decoded;

    const user = await User.findOne({ email: email }).select("+isDeleted");
    if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, "User not found");
    }

    if (user.isDeleted) {
      throw new AppError(httpStatus.FORBIDDEN, "User is already deleted");
    }

    if (user.status === "Blocked") {
      throw new AppError(httpStatus.FORBIDDEN, "User is blocked");
    }

    if (
      user.passwordChangeAt &&
      User.isJWTIssuedBeforePasswordChanged(
        user.passwordChangeAt,
        iat as number,
      )
    ) {
      throw new AppError(
        httpStatus.FORBIDDEN,
        "Password has been changed. Please login again.",
      );
    }

    // A token keeps its signature after a sign-out, so the version it was
    // signed with is the only thing that can retire it early.
    if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
      throw new AppError(
        httpStatus.UNAUTHORIZED,
        "Session ended. Sign in again.",
      );
    }

    if (requiredRoles.length > 0 && !requiredRoles.includes(role)) {
      throw new AppError(httpStatus.FORBIDDEN, "Access Forbidden");
    }

    c.set("user", decoded as TAppBindings["Variables"]["user"]);
    await next();
  };
};

export default auth;

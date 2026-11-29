import type { MiddlewareHandler } from "hono";
import jwt, { JwtPayload } from "jsonwebtoken";
import config from "../config";
import type { TAppBindings } from "../interface/bindings";
import User from "../modules/user/user.model";
import { readAccessToken } from "./auth";

/**
 * Attaches the decoded user to the context when a valid access token is sent,
 * and simply continues when it is missing or invalid.
 *
 * Use this on routes that must stay open to guests but behave differently for
 * signed-in users (e.g. a single article records a view for a member but not
 * for a guest, and a member's own article is excluded from their view count).
 * Never use it where a user is required - use the `auth()` middleware for that.
 */
const optionalAuth: MiddlewareHandler<TAppBindings> = async (c, next) => {
  // Cookie too, so the admin panel's browser calls are recognised.
  const token = readAccessToken(c);
  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(
      token,
      config.JWT_ACCESS_TOKEN_SECRET,
    ) as JwtPayload;

    const user = await User.findOne({ email: decoded.email }).select(
      "+isDeleted",
    );
    if (
      !user ||
      user.isDeleted ||
      user.status === "Blocked" ||
      // A token from a session that was signed out is a guest's.
      (decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)
    ) {
      return next();
    }

    c.set("user", decoded as TAppBindings["Variables"]["user"]);
  } catch {
    // An expired or malformed token just means "guest" on this route.
  }

  return next();
};

export default optionalAuth;

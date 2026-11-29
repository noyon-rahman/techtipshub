import { Hono } from "hono";
import { USER_ROLE } from "../../constant";
import type { TAppBindings } from "../../interface/bindings";
import { auth, validate } from "../../middlewares";
import { streakController } from "./streak.controller";
import { streakValidationSchema } from "./streak.validation";

const streakRouter = new Hono<TAppBindings>();

streakRouter.get(
  "/me",
  auth(USER_ROLE.USER, USER_ROLE.ADMIN),
  streakController.getMyStreak,
);

// Counts today for the signed-in member. Idempotent within a day, so the
// header can send it on every page load.
streakRouter.post(
  "/me/check-in",
  auth(USER_ROLE.USER, USER_ROLE.ADMIN),
  validate({ json: streakValidationSchema.checkInBody }),
  streakController.checkIn,
);

streakRouter.post(
  "/me/restore",
  auth(USER_ROLE.USER, USER_ROLE.ADMIN),
  validate({ json: streakValidationSchema.restoreBody }),
  streakController.restoreDay,
);

export default streakRouter;

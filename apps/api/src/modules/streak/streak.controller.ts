import httpStatus from "http-status";
import type { Context } from "hono";
import type { TAppBindings } from "../../interface/bindings";
import sendResponse from "../../utils/sendResponse";
import { streakService } from "./streak.service";

const getMyStreak = async (c: Context<TAppBindings>) => {
  const result = await streakService.getMyStreak(c.get("user")._id);
  return sendResponse(c, httpStatus.OK, { data: result });
};

const checkIn = async (c: Context<TAppBindings>) => {
  const { tz } = c.get("validatedBody") as { tz?: string };
  const result = await streakService.checkIn(c.get("user")._id, tz);
  return sendResponse(c, httpStatus.OK, { data: result });
};

const restoreDay = async (c: Context<TAppBindings>) => {
  const { date } = c.get("validatedBody") as { date: string };
  const result = await streakService.restoreDay(c.get("user")._id, date);
  return sendResponse(c, httpStatus.OK, { data: result });
};

export const streakController = {
  getMyStreak,
  checkIn,
  restoreDay,
};

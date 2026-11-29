import httpStatus from "http-status";
import type { Context } from "hono";
import type { TAppBindings } from "../../interface/bindings";
import type { TRouteParams } from "../../interface/params";
import sendResponse from "../../utils/sendResponse";
import { bookmarkService } from "./bookmark.service";

const toggle = async (c: Context<TAppBindings>) => {
  const { id } = c.req.param() as TRouteParams;
  const result = await bookmarkService.toggle(c.get("user"), id);
  return sendResponse(c, httpStatus.OK, { data: result });
};

const getStatus = async (c: Context<TAppBindings>) => {
  const { id } = c.req.param() as TRouteParams;
  const result = await bookmarkService.getStatus(c.get("user"), id);
  return sendResponse(c, httpStatus.OK, { data: result });
};

const getMyBookmarks = async (c: Context<TAppBindings>) => {
  const { result, meta } = await bookmarkService.getMyBookmarks(
    c.get("user"),
    c.req.query(),
  );
  return sendResponse(c, httpStatus.OK, { data: result, meta });
};

const getUserBookmarks = async (c: Context<TAppBindings>) => {
  const { id } = c.req.param() as TRouteParams;
  const { result, meta } = await bookmarkService.getUserBookmarks(
    id,
    c.req.query(),
  );
  return sendResponse(c, httpStatus.OK, { data: result, meta });
};

const getAllBookmarks = async (c: Context<TAppBindings>) => {
  const { result, meta } = await bookmarkService.getAllBookmarks(c.req.query());
  return sendResponse(c, httpStatus.OK, { data: result, meta });
};

export const bookmarkController = {
  toggle,
  getStatus,
  getMyBookmarks,
  getUserBookmarks,
  getAllBookmarks,
};

import httpStatus from "http-status";
import type { Context } from "hono";
import type { TAppBindings } from "../../interface/bindings";
import type { TRouteParams } from "../../interface/params";
import sendResponse from "../../utils/sendResponse";
import { blogService } from "./blog.service";

const create = async (c: Context<TAppBindings>) => {
  const result = await blogService.create(
    c.get("user"),
    c.get("validatedBody"),
  );

  return sendResponse(c, httpStatus.CREATED, { data: result });
};

// Admin create: the admin picks whose byline it is and whether it goes live
// now or waits as a draft for that author.
const createByAdmin = async (c: Context<TAppBindings>) => {
  const result = await blogService.createByAdmin(
    c.get("user"),
    c.get("validatedBody"),
  );

  return sendResponse(c, httpStatus.CREATED, { data: result });
};

const publishBlog = async (c: Context<TAppBindings, string>) => {
  const { id } = c.req.param() as TRouteParams;

  const result = await blogService.publishBlog(id, c.get("user").email);

  return sendResponse(c, httpStatus.OK, { data: result });
};

// `reason` rides in `meta` beside the paging numbers: it describes the page as
// a whole (whether the order came from the reader's topics), not an article, so
// the feed can say why it is ordered as it is without a second request.
const getAll = async (c: Context<TAppBindings>) => {
  const { meta, result, reason } = await blogService.getAll(
    c.req.query(),
    c.get("user"),
  );

  return sendResponse(c, httpStatus.OK, {
    data: result,
    meta: { ...meta, reason },
  });
};

// The reader's own feed: same page, but built from the interests on their
// account, which is why the token is required here and optional on `getAll`.
const getFeed = async (c: Context<TAppBindings>) => {
  const { meta, result, reason } = await blogService.getFeed(
    c.get("user"),
    c.req.query(),
  );

  return sendResponse(c, httpStatus.OK, {
    data: result,
    meta: { ...meta, reason },
  });
};

const getFollowingUsersBlogs = async (c: Context<TAppBindings>) => {
  const { result, meta } = await blogService.getFollowingUsersBlogs(
    c.get("user"),
    c.req.query(),
  );

  return sendResponse(c, httpStatus.OK, { data: result, meta });
};

const getLoggedInUserBlogs = async (c: Context<TAppBindings>) => {
  const { meta, result } = await blogService.getLoggedInUserBlogs(
    c.get("user"),
    c.req.query(),
  );

  return sendResponse(c, httpStatus.OK, { data: result, meta });
};

// get a single blog by slug.
// A guest gets a preview of a members-only article (`sendResponse` cuts it). A
// signed-in reader gets the whole article and has their view counted.
const getSingleBlog = async (c: Context<TAppBindings, string>) => {
  const slug = c.req.param("slug")!;
  const result = await blogService.getSingleBlog(c.get("user"), slug);

  return sendResponse(c, httpStatus.OK, { data: result });
};

// vote
const voteOnBlog = async (c: Context<TAppBindings, string>) => {
  const { id } = c.req.param() as TRouteParams;
  const voteType = c.req.query("voteType") as "upvote" | "downvote";

  const result = await blogService.voteOnBlog(c.get("user"), id, voteType);

  return sendResponse(c, httpStatus.OK, { data: result });
};

const getVoteStatus = async (c: Context<TAppBindings, string>) => {
  const { id } = c.req.param() as TRouteParams;
  const result = await blogService.getVoteStatus(c.get("user"), id);

  return sendResponse(c, httpStatus.OK, { data: result });
};

// comment on blog
const commentOnBlog = async (c: Context<TAppBindings, string>) => {
  const { id } = c.req.param() as TRouteParams;
  const result = await blogService.commentOnBlog(
    c.get("user"),
    id,
    c.get("validatedBody"),
  );

  return sendResponse(c, httpStatus.CREATED, { data: result });
};

// get all comments by blog id
const getAllCommentsByBlogId = async (c: Context<TAppBindings, string>) => {
  const { id } = c.req.param() as TRouteParams;
  const { result, meta } = await blogService.getAllCommentsByBlogId(
    id,
    c.req.query(),
  );

  return sendResponse(c, httpStatus.OK, { data: result, meta });
};

// get all blogs by user id
const getAllBlogsByUserId = async (c: Context<TAppBindings, string>) => {
  const { userId } = c.req.param() as TRouteParams;
  const { result, meta } = await blogService.getAllBlogsByUserId(
    userId,
    c.req.query(),
  );

  return sendResponse(c, httpStatus.OK, { data: result, meta });
};

// delete a blog by admin using admin
const deleteBlogByAdminUsingId = async (c: Context<TAppBindings, string>) => {
  const { id } = c.req.param() as TRouteParams;
  const body = (await c.req.json().catch(() => ({}))) as Record<string, string>;

  const result = await blogService.deleteBlogByAdminUsingId(
    id,
    body,
    c.get("user").email,
  );

  return sendResponse(c, httpStatus.OK, { data: result });
};

const deleteBlogsInBulk = async (c: Context<TAppBindings>) => {
  const { ids } = c.get("validatedBody") as { ids: string[] };
  const result = await blogService.deleteBlogsInBulk(ids, c.get("user").email);

  return sendResponse(c, httpStatus.OK, { data: result });
};

const deleteBlogsPermanently = async (c: Context<TAppBindings>) => {
  const { ids } = c.get("validatedBody") as { ids: string[] };
  const result = await blogService.deleteBlogsPermanently(
    ids,
    c.get("user").email,
  );

  return sendResponse(c, httpStatus.OK, { data: result });
};

// admin article table: every live article, server-side filtered and paged
const getAdminList = async (c: Context<TAppBindings>) => {
  const { result, meta } = await blogService.getAdminList(c.req.query());

  return sendResponse(c, httpStatus.OK, { data: result, meta });
};

// one article for the admin editor, without recording a reader's view
const getAdminSingle = async (c: Context<TAppBindings, string>) => {
  const { id } = c.req.param() as TRouteParams;
  const result = await blogService.getAdminSingleBlog(id);

  return sendResponse(c, httpStatus.OK, { data: result });
};

const getDeletedBlogs = async (c: Context<TAppBindings>) => {
  const { result, meta } = await blogService.getDeletedBlogs(c.req.query());

  return sendResponse(c, httpStatus.OK, { data: result, meta });
};

const restoreBlog = async (c: Context<TAppBindings, string>) => {
  const { id } = c.req.param() as TRouteParams;

  const result = await blogService.restoreBlog(id, c.get("user").email);

  return sendResponse(c, httpStatus.OK, { data: result });
};

const deleteBlogPermanently = async (c: Context<TAppBindings, string>) => {
  const { id } = c.req.param() as TRouteParams;

  const result = await blogService.deleteBlogPermanently(
    id,
    c.get("user").email,
  );

  return sendResponse(c, httpStatus.OK, { data: result });
};

// delete blog by user using blog id
const deleteBlogByUserUsingId = async (c: Context<TAppBindings, string>) => {
  const { id } = c.req.param() as TRouteParams;

  const result = await blogService.deleteBlogByUserUsingId(c.get("user"), id);

  return sendResponse(c, httpStatus.OK, { data: result });
};

// update blog by user using blog id
const updateBlogByUserUsingId = async (c: Context<TAppBindings, string>) => {
  const { id } = c.req.param() as TRouteParams;

  const result = await blogService.updateBlogByUserUsingId(
    c.get("user"),
    id,
    c.get("validatedBody"),
  );

  return sendResponse(c, httpStatus.OK, { data: result });
};

const updateBlogByAdmin = async (c: Context<TAppBindings, string>) => {
  const { id } = c.req.param() as TRouteParams;

  const result = await blogService.updateBlogByAdmin(
    id,
    c.get("validatedBody"),
    c.get("user").email,
  );

  return sendResponse(c, httpStatus.OK, { data: result });
};

export const blogController = {
  create,
  createByAdmin,
  publishBlog,
  getAll,
  getFeed,
  getLoggedInUserBlogs,
  getSingleBlog,
  voteOnBlog,
  commentOnBlog,
  getAllCommentsByBlogId,
  getAllBlogsByUserId,
  getVoteStatus,
  getFollowingUsersBlogs,
  deleteBlogByAdminUsingId,
  deleteBlogsInBulk,
  deleteBlogsPermanently,
  deleteBlogByUserUsingId,
  updateBlogByUserUsingId,
  updateBlogByAdmin,
  getAdminSingle,
  getAdminList,
  getDeletedBlogs,
  restoreBlog,
  deleteBlogPermanently,
};

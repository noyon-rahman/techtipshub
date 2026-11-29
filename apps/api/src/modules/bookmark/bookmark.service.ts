import httpStatus from "http-status";
import { JwtPayload } from "jsonwebtoken";
import { AppError } from "../../errors";
import { QueryBuilder } from "../../builder";
import Blog from "../blog/blog.model";
import User from "../user/user.model";
import Bookmark from "./bookmark.model";

/**
 * Toggle a bookmark on or off.
 *
 * Returns `{ bookmarked: true }` when the record was just created,
 * `{ bookmarked: false }` when it was removed.
 */
const toggle = async (userData: JwtPayload, blogId: string) => {
  const user = await User.findOne({ email: userData.email });
  if (!user) throw new AppError(httpStatus.NOT_FOUND, "User not found");

  const blog = await Blog.findById(blogId);
  if (!blog) throw new AppError(httpStatus.NOT_FOUND, "Article not found");

  const existing = await Bookmark.findOne({ user: user._id, post: blog._id });

  if (existing) {
    await Bookmark.deleteOne({ _id: existing._id });
    return { bookmarked: false };
  }

  await Bookmark.create({ user: user._id, post: blog._id });
  return { bookmarked: true };
};

/** Whether the signed-in reader has bookmarked an article. */
const getStatus = async (userData: JwtPayload, blogId: string) => {
  const user = await User.findOne({ email: userData.email });
  if (!user) throw new AppError(httpStatus.NOT_FOUND, "User not found");

  const exists = await Bookmark.exists({ user: user._id, post: blogId });
  return { bookmarked: !!exists };
};

/** The signed-in reader's bookmarks, newest first, paginated. */
const getMyBookmarks = async (
  userData: JwtPayload,
  query: Record<string, string>,
) => {
  const user = await User.findOne({ email: userData.email });
  if (!user) throw new AppError(httpStatus.NOT_FOUND, "User not found");

  const baseQuery = Bookmark.find({ user: user._id }).populate({
    path: "post",
    model: "Post",
    select:
      "title content slug coverImage createdAt upVotes downVotes totalComments totalViews category author",
    populate: [
      {
        path: "author",
        model: "User",
        select: "fullName username profilePicture",
      },
      { path: "category", model: "Category", select: "name slug" },
    ],
  });

  const builder = new QueryBuilder(baseQuery, query);
  const result = await builder.paginate().sort().modelQuery;
  const meta = await builder.countTotal();

  return { result, meta };
};

/** All bookmarks for one user, for the admin detail screen. */
const getUserBookmarks = async (
  userId: string,
  query: Record<string, string>,
) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError(httpStatus.NOT_FOUND, "User not found");

  const baseQuery = Bookmark.find({ user: user._id }).populate({
    path: "post",
    model: "Post",
    select:
      "title content slug coverImage createdAt upVotes downVotes totalComments totalViews category author",
    populate: [
      {
        path: "author",
        model: "User",
        select: "fullName username profilePicture",
      },
      { path: "category", model: "Category", select: "name slug" },
    ],
  });

  const builder = new QueryBuilder(baseQuery, query);
  const result = await builder.paginate().sort().modelQuery;
  const meta = await builder.countTotal();

  return { result, meta };
};

export const bookmarkService = { toggle, getStatus, getMyBookmarks, getUserBookmarks };

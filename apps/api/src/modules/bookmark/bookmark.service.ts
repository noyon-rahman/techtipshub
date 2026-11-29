import httpStatus from "http-status";
import { JwtPayload } from "jsonwebtoken";
import { FilterQuery, Types } from "mongoose";
import { AppError } from "../../errors";
import { escapeRegex, parseSearchTerms, QueryBuilder } from "../../builder";
import Blog from "../blog/blog.model";
import User from "../user/user.model";
import type { IBookmark } from "./bookmark.interface";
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

/** How many accounts or articles one search term may match before it stops. */
const SEARCH_MATCH_CAP = 500;

/**
 * A bookmark holds only two ids, so a search has to reach the joined
 * collections: find the accounts and articles whose text matches, then keep
 * the bookmarks that point at either. Every term must match, which is the same
 * AND-over-terms rule `QueryBuilder.search` applies to a plain list.
 */
const buildBookmarkSearch = async (
  searchTerm: string | undefined,
): Promise<FilterQuery<IBookmark>> => {
  const terms = parseSearchTerms(searchTerm);
  if (terms.length === 0) return {};

  const conditions: FilterQuery<IBookmark>[] = [];

  for (const term of terms) {
    const pattern = new RegExp(escapeRegex(term), "i");
    const [users, posts] = await Promise.all([
      User.find({
        $or: [{ fullName: pattern }, { username: pattern }, { email: pattern }],
      })
        .select("_id")
        .limit(SEARCH_MATCH_CAP),
      Blog.find({ $or: [{ title: pattern }, { slug: pattern }] })
        .select("_id")
        .limit(SEARCH_MATCH_CAP),
    ]);

    conditions.push({
      $or: [
        { user: { $in: users.map((user) => user._id) } },
        { post: { $in: posts.map((post) => post._id) } },
      ],
    });
  }

  return { $and: conditions };
};

/** An optional member id from the query; anything else is a 400. */
const readMemberId = (value: string | undefined, name: string) => {
  const raw = value?.trim() ?? "";
  if (!raw) return undefined;
  if (!/^[a-f\d]{24}$/i.test(raw)) {
    throw new AppError(httpStatus.BAD_REQUEST, `${name} must be a member id`);
  }
  return raw;
};

/**
 * Every bookmark on the site, for the admin Bookmarks screen.
 *
 * `user` narrows to one member's saves; `author` narrows to articles that
 * member wrote. Both are member ids, so a name in the query is a 400 rather
 * than an ObjectId cast error.
 */
const getAllBookmarks = async (query: Record<string, string>) => {
  const userId = readMemberId(query.user, "user");
  const authorId = readMemberId(query.author, "author");

  const conditions: FilterQuery<IBookmark>[] = [];
  const search = await buildBookmarkSearch(query.searchTerm);
  if (Object.keys(search).length > 0) conditions.push(search);

  if (userId) conditions.push({ user: new Types.ObjectId(userId) });

  if (authorId) {
    const posts = await Blog.find({
      author: new Types.ObjectId(authorId),
    }).select("_id");
    conditions.push({ post: { $in: posts.map((post) => post._id) } });
  }

  const filter: FilterQuery<IBookmark> = conditions.length
    ? { $and: conditions }
    : {};

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const sort = query.sort === "createdAt" ? "createdAt" : "-createdAt";

  const baseQuery = Bookmark.find(filter)
    .populate({
      path: "user",
      model: "User",
      select: "fullName username email profilePicture",
    })
    .populate({
      path: "post",
      model: "Post",
      select: "title slug coverImage createdAt category author",
      populate: [
        { path: "author", model: "User", select: "fullName username" },
        { path: "category", model: "Category", select: "name slug" },
      ],
    });

  const builder = new QueryBuilder(baseQuery, { page, limit, sort });
  const result = await builder.sort().paginate().modelQuery;
  const meta = await builder.countTotal();

  return { result, meta };
};

export const bookmarkService = {
  toggle,
  getStatus,
  getMyBookmarks,
  getUserBookmarks,
  getAllBookmarks,
};

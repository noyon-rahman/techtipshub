import httpStatus from "http-status";
import type { JwtPayload } from "jsonwebtoken";
import mongoose from "mongoose";
import { escapeRegex, parseSearchTerms, QueryBuilder } from "../../builder";
import { AppError } from "../../errors";
import { adminLogService } from "../admin/admin-log.service";
import Blog from "../blog/blog.model";
import User from "../user/user.model";
import { IComment } from "./comment.interface";
import Comment from "./comment.model";
import CommentLike from "./commentLike.model";

export type TCommentPayload = Pick<IComment, "content" | "images"> & {
  parent?: string;
};

/**
 * What a reader may see about a commenter. The email stays out: the thread is
 * public, and the web app tells "is this mine" apart by `_id`.
 */
const COMMENTER_FIELDS = "fullName username profilePicture";

const THREAD_SORTS = {
  oldest: { createdAt: 1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
  top: { likes: -1, replyCount: -1, createdAt: 1, _id: 1 },
} as const;

type TThreadSort = keyof typeof THREAD_SORTS;

const isThreadSort = (value: unknown): value is TThreadSort =>
  typeof value === "string" && value in THREAD_SORTS;

const pageOf = (query: Record<string, unknown>, fallback: number) => {
  const page = Math.max(1, Math.trunc(Number(query.page)) || 1);
  const requested = Math.trunc(Number(query.limit));
  const limit =
    Number.isFinite(requested) && requested > 0
      ? Math.min(100, requested)
      : fallback;
  return { page, limit, skip: (page - 1) * limit };
};

const COMMENTER_POPULATE = [
  { path: "user", select: COMMENTER_FIELDS },
  { path: "replyTo", select: "fullName username" },
];

/** A published article, or a 404 for drafts and missing ids alike. */
const findCommentableBlog = async (
  blogId: string,
  session?: mongoose.ClientSession,
) => {
  if (!mongoose.Types.ObjectId.isValid(blogId)) {
    throw new AppError(httpStatus.NOT_FOUND, "Blog not found");
  }
  const blog = await Blog.findById(blogId).session(session ?? null);
  if (!blog || blog.status === "draft") {
    throw new AppError(httpStatus.NOT_FOUND, "Blog not found");
  }
  return blog;
};

const findMember = async (
  email: string | undefined,
  session?: mongoose.ClientSession,
) => {
  const member = email
    ? await User.findOne({ email })
        .select("_id")
        .session(session ?? null)
    : null;
  if (!member) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }
  return member;
};

const countVisible = (
  filter: Record<string, unknown>,
  session?: mongoose.ClientSession,
) =>
  Comment.countDocuments({ ...filter, isDeleted: { $ne: true } }).session(
    session ?? null,
  );

/**
 * Post a comment, or a reply when `parent` is set.
 *
 * Replying to a reply files the new comment under the same top-level comment
 * and names the person answered, so a thread never nests deeper than one level
 * and stays readable on a phone.
 */
const createComment = async (
  userData: JwtPayload,
  blogId: string,
  payload: TCommentPayload,
) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const member = await findMember(userData.email, session);
    const blog = await findCommentableBlog(blogId, session);

    let parent: mongoose.Types.ObjectId | null = null;
    let replyTo: mongoose.Types.ObjectId | null = null;

    if (payload.parent) {
      const target = await Comment.findOne({
        _id: payload.parent,
        post: blog._id,
      }).session(session);
      if (!target) {
        throw new AppError(
          httpStatus.NOT_FOUND,
          "The comment you are replying to was removed",
        );
      }
      parent = target.parent ?? (target._id as mongoose.Types.ObjectId);
      replyTo = target.user;
    }

    const [comment] = await Comment.create(
      [
        {
          content: payload.content,
          images: payload.images ?? [],
          user: member._id,
          // "post" is the stored DB field on comments, not the concept name.
          post: blog._id,
          parent,
          replyTo,
        },
      ],
      { session },
    );

    if (parent) {
      await Comment.updateOne(
        { _id: parent },
        { replyCount: await countVisible({ parent }, session) },
        { session },
      );
    }

    // Recounted rather than incremented, so edits and removals never drift it.
    // The count joins the transaction or it cannot see the new comment.
    blog.totalComments = await countVisible({ post: blog._id }, session);
    await blog.save({ session });

    await session.commitTransaction();

    return await Comment.findById(comment._id).populate(COMMENTER_POPULATE);
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

/** An article's top-level comments, one page at a time. */
const getThread = async (blogId: string, query: Record<string, unknown>) => {
  const blog = await findCommentableBlog(blogId);
  const sort = isThreadSort(query.sort) ? query.sort : "oldest";
  const { page, limit, skip } = pageOf(query, 20);

  // `parent: null` also matches comments written before replies existed.
  const filter = { post: blog._id, parent: null, isDeleted: { $ne: true } };

  const [result, total] = await Promise.all([
    Comment.find(filter)
      .sort(THREAD_SORTS[sort])
      .skip(skip)
      .limit(limit)
      .populate(COMMENTER_POPULATE),
    Comment.countDocuments(filter),
  ]);

  return {
    result,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

/** The replies under one top-level comment, oldest first like a conversation. */
const getReplies = async (
  commentId: string,
  query: Record<string, unknown>,
) => {
  if (!mongoose.Types.ObjectId.isValid(commentId)) {
    throw new AppError(httpStatus.NOT_FOUND, "Comment not found");
  }
  const root = await Comment.findById(commentId).select("_id parent");
  if (!root) {
    throw new AppError(httpStatus.NOT_FOUND, "Comment not found");
  }

  const { page, limit, skip } = pageOf(query, 20);
  const filter = { parent: root.parent ?? root._id, isDeleted: { $ne: true } };

  const [result, total] = await Promise.all([
    Comment.find(filter)
      .sort({ createdAt: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .populate(COMMENTER_POPULATE),
    Comment.countDocuments(filter),
  ]);

  return {
    result,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

/**
 * Like or unlike a comment. The stored total is recounted from the like rows,
 * so a double click or two tabs can never push it out of step.
 */
const toggleLike = async (userData: JwtPayload, commentId: string) => {
  if (!mongoose.Types.ObjectId.isValid(commentId)) {
    throw new AppError(httpStatus.NOT_FOUND, "Comment not found");
  }
  const member = await findMember(userData.email);
  const comment = await Comment.findById(commentId).select("_id post");
  if (!comment) {
    throw new AppError(httpStatus.NOT_FOUND, "Comment not found");
  }

  const removed = await CommentLike.deleteOne({
    comment: comment._id,
    user: member._id,
  });

  const liked = removed.deletedCount === 0;
  if (liked) {
    try {
      await CommentLike.create({
        comment: comment._id,
        user: member._id,
        post: comment.post,
      });
    } catch (error) {
      // A parallel request already liked it; the end state is the same.
      if ((error as { code?: number }).code !== 11000) throw error;
    }
  }

  const likes = await CommentLike.countDocuments({ comment: comment._id });
  await Comment.updateOne({ _id: comment._id }, { likes });

  return { liked, likes };
};

/** Which comments on an article the signed-in member has liked. */
const getLikedIds = async (userData: JwtPayload, blogId: string) => {
  const blog = await findCommentableBlog(blogId);
  const member = await findMember(userData.email);
  const ids = await CommentLike.find({
    user: member._id,
    post: blog._id,
  }).distinct("comment");
  return ids.map(String);
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** `within` tabs on the moderation table. */
const COMMENT_WINDOWS = {
  "24h": DAY_MS,
  "7d": 7 * DAY_MS,
} as const;

type TCommentWindow = keyof typeof COMMENT_WINDOWS | "all";
const COMMENT_WINDOW_VALUES: TCommentWindow[] = ["24h", "7d", "all"];

const isCommentWindow = (value: string): value is TCommentWindow =>
  (COMMENT_WINDOW_VALUES as string[]).includes(value);

const deleteComment = async (
  commentId: string,
  adminEmail?: string,
  requesterEmail?: string,
) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // The shared member route passes the caller so one member cannot delete
    // another's comment. Admins delete from the admin route, which passes no
    // requester and always logs the action.
    if (!adminEmail && requesterEmail) {
      const owner = await User.findOne({ email: requesterEmail })
        .select("_id")
        .session(session);

      const owned = owner
        ? await Comment.findOne({
            _id: commentId,
            user: owner._id,
          }).session(session)
        : null;

      if (!owned) {
        throw new AppError(
          httpStatus.FORBIDDEN,
          "You can only delete your own comments",
        );
      }
    }

    const comment = await Comment.findByIdAndUpdate(
      commentId,
      { isDeleted: true },
      { session, new: true, runValidators: true },
    );
    if (!comment) {
      throw new AppError(httpStatus.NOT_FOUND, "Comment not found");
    }

    if (comment.parent) {
      await Comment.updateOne(
        { _id: comment.parent },
        { replyCount: await countVisible({ parent: comment.parent }, session) },
        { session },
      );
    } else {
      // A thread goes with its first comment; its replies answer nothing now.
      await Comment.updateMany(
        { parent: comment._id, isDeleted: { $ne: true } },
        { isDeleted: true },
        { session },
      );
    }

    // Check if the associated blog exists and re-count its visible comments.
    // The read joins the transaction so it sees this comment as deleted; on its
    // own it would count the old state and write the counter back unchanged.
    // `comment.post` stays as-is because that is the stored field name.
    const blog = await Blog.findById(comment.post).session(session);
    if (!blog) {
      throw new AppError(httpStatus.NOT_FOUND, "Associated blog not found");
    }

    blog.totalComments = await Comment.countDocuments({
      post: blog._id,
      isDeleted: { $ne: true },
    }).session(session);
    await blog.save({ session });

    await session.commitTransaction();

    // Only admin deletions are moderation actions worth an audit entry.
    if (adminEmail) {
      await adminLogService.record({
        adminEmail,
        action: "comment.delete",
        targetType: "comment",
        targetId: String(comment._id),
        summary: `Deleted a comment on "${blog.title}"`,
        meta: { blog: String(blog._id) },
      });
    }

    return comment;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

/**
 * Edit a comment. Only its author can: the member route is open to every
 * signed-in member, so ownership is checked here, not by the route.
 */
const updateComment = async (
  commentId: string,
  payload: Partial<Pick<IComment, "content" | "images">>,
  requesterEmail?: string,
) => {
  const member = await findMember(requesterEmail);
  const comment = await Comment.findOne({ _id: commentId, user: member._id });
  if (!comment) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You can only edit your own comments",
    );
  }

  if (payload.content !== undefined && payload.content !== comment.content) {
    comment.content = payload.content;
    comment.editedAt = new Date();
  }
  if (payload.images !== undefined) {
    comment.images = payload.images;
    comment.editedAt = new Date();
  }
  await comment.save();

  return await Comment.findById(comment._id).populate(COMMENTER_POPULATE);
};

const getAll = async (query: Record<string, unknown>) => {
  // Whitelisted keys only: QueryBuilder.filter() splices the raw query string
  // into the Mongo filter, so unvetted keys could carry operators.
  const parsed: Record<string, unknown> = {};

  if (typeof query.searchTerm === "string")
    parsed.searchTerm = query.searchTerm;
  if (typeof query.sort === "string") parsed.sort = query.sort;
  if (typeof query.page === "string" && query.page) parsed.page = query.page;
  if (typeof query.limit === "string" && query.limit)
    parsed.limit = query.limit;
  if (typeof query.fields === "string" && query.fields)
    parsed.fields = query.fields;

  if (
    typeof query.post === "string" &&
    mongoose.Types.ObjectId.isValid(query.post)
  ) {
    parsed.post = query.post;
  }
  if (
    typeof query.user === "string" &&
    mongoose.Types.ObjectId.isValid(query.user)
  ) {
    parsed.user = query.user;
  }

  // "Last 24 hours" / "last 7 days" tabs. Validated here so the panel never has
  // to approximate them client-side.
  let createdAt: { $gte: Date } | undefined;
  const rawWithin = typeof query.within === "string" ? query.within.trim() : "";
  if (rawWithin) {
    if (!isCommentWindow(rawWithin)) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        `within must be one of ${COMMENT_WINDOW_VALUES.join(", ")}`,
      );
    }

    if (rawWithin !== "all") {
      createdAt = { $gte: new Date(Date.now() - COMMENT_WINDOWS[rawWithin]) };
    }
  }

  const visibility = {
    isDeleted: { $ne: true },
    ...(createdAt ? { createdAt } : {}),
  };

  const commentQuery = new QueryBuilder(
    Comment.find(visibility)
      .populate({
        path: "user",
        select: "fullName username email profilePicture",
      })
      .populate({ path: "post", select: "title slug" }),
    parsed,
  ).search(["content"]);

  await commentQuery.filter();

  if (!parsed.sort) {
    commentQuery.sortBy("-createdAt,-_id");
  } else {
    commentQuery.sort();
  }

  commentQuery.paginate().fields();

  const result = await commentQuery.modelQuery;
  const meta = await commentQuery.countTotal();

  return { result, meta };
};

const getLatest = async (rawLimit: unknown) => {
  const requested = Number(rawLimit);
  const limit =
    Number.isFinite(requested) && requested > 0
      ? Math.min(20, Math.trunc(requested))
      : 5;

  return Comment.find({ isDeleted: { $ne: true } })
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit)
    .populate({
      path: "user",
      select: "fullName username email profilePicture",
    })
    .populate({ path: "post", select: "title slug" })
    .lean();
};

const getCounts = async () => {
  const now = Date.now();

  const [total, last24h, last7d] = await Promise.all([
    Comment.countDocuments({ isDeleted: { $ne: true } }),
    Comment.countDocuments({
      isDeleted: { $ne: true },
      createdAt: { $gte: new Date(now - DAY_MS) },
    }),
    Comment.countDocuments({
      isDeleted: { $ne: true },
      createdAt: { $gte: new Date(now - 7 * DAY_MS) },
    }),
  ]);

  return { total, last24h, last7d };
};

/**
 * Trashed comments, for the trash's own tab.
 *
 * The find hook hides deleted rows, so this is the one place that asks for
 * them. The article title rides along because "removed from X" is how an admin
 * tells two comments apart.
 */
const getDeletedComments = async (query: Record<string, unknown> = {}) => {
  const terms = parseSearchTerms(query.searchTerm);
  const search = terms.length
    ? {
        $and: terms.map((term) => {
          const escaped = escapeRegex(term);
          return {
            content: {
              $regex: escaped.length >= 3 ? `^${escaped}` : escaped,
              $options: "i",
            },
          };
        }),
      }
    : {};

  const comments = await Comment.find({ ...search, isDeleted: true })
    .setOptions({ bypassMiddleware: true })
    .populate({ path: "user", select: "fullName username" })
    .populate({ path: "post", select: "title" })
    .sort({ updatedAt: -1, _id: -1 });

  return {
    result: comments.map((comment) => comment.toJSON()),
  };
};

/**
 * Erase trashed comments for good.
 *
 * The article counter went down when the comment moved to the trash, so
 * nothing else changes here; the owning article keeps its number. Every id
 * must already be trashed, the same rule articles and members keep.
 */
const deleteCommentsPermanently = async (
  ids: string[],
  adminEmail?: string,
) => {
  const objectIds = ids.map((id) => new mongoose.Types.ObjectId(id));
  const raws = await Comment.collection
    .find({ _id: { $in: objectIds } })
    .project({ isDeleted: 1 })
    .toArray();

  if (raws.length !== ids.length) {
    throw new AppError(httpStatus.NOT_FOUND, "Some comments were not found");
  }
  if (raws.some((raw) => raw.isDeleted !== true)) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Move the comment to the trash before deleting it permanently",
    );
  }

  await Comment.deleteMany({ _id: { $in: objectIds } });
  await CommentLike.deleteMany({ comment: { $in: objectIds } });

  await adminLogService.record({
    adminEmail,
    action: "comment.delete_permanent",
    targetType: "comment",
    targetId: ids[0],
    summary:
      raws.length === 1
        ? "Permanently deleted a comment"
        : `Permanently deleted ${raws.length} comments`,
    meta: { count: raws.length },
  });

  return { deleted: raws.length };
};

export const commentService = {
  createComment,
  getThread,
  getReplies,
  toggleLike,
  getLikedIds,
  deleteComment,
  getDeletedComments,
  deleteCommentsPermanently,
  updateComment,
  getAll,
  getLatest,
  getCounts,
};

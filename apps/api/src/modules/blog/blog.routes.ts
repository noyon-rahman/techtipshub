import { Hono } from "hono";
import { USER_ROLE } from "../../constant";
import type { TAppBindings } from "../../interface/bindings";
import { auth, optionalAuth, validate, withUploads } from "../../middlewares";
import { commentController } from "../comment/comment.controller";
import { commentValidationSchema } from "../comment/comment.validation";
import { bookmarkController } from "../bookmark/bookmark.controller";
import { blogController } from "./blog.controller";
import { blogValidationSchema } from "./blog.validation";

const blogRouter = new Hono<TAppBindings>();

// Literal paths are registered before "/:slug", which would otherwise read
// "following-users" as an article slug.
//
// The list stays open to guests; a valid token is what makes the order the
// reader's own (`optionalAuth`).
blogRouter.get("/", optionalAuth, blogController.getAll);

// The reader's feed, from the token rather than a parameter.
blogRouter.get(
  "/feed",
  auth(USER_ROLE.USER, USER_ROLE.ADMIN),
  blogController.getFeed,
);

blogRouter.get(
  "/following-users",
  auth(USER_ROLE.USER),
  blogController.getFollowingUsersBlogs,
);

blogRouter.get(
  "/my-blogs",
  auth(USER_ROLE.USER, USER_ROLE.ADMIN),
  blogController.getLoggedInUserBlogs,
);

blogRouter.get(
  "/my-bookmarks",
  auth(USER_ROLE.USER),
  bookmarkController.getMyBookmarks,
);

blogRouter.get(
  "/users/:userId",
  optionalAuth,
  blogController.getAllBlogsByUserId,
);

// The member composer publishes JSON: its cover is already an asset, uploaded
// the moment it was picked. Only the admin routes below still take a file.
blogRouter.post(
  "/",
  auth(USER_ROLE.USER, USER_ROLE.ADMIN),
  validate({ json: blogValidationSchema.create }),
  blogController.create,
);

// get single blog by blog slug. Open to everyone; a guest gets a preview of a
// members-only article (see `blog.preview.ts`).
blogRouter.get("/:slug", optionalAuth, blogController.getSingleBlog);

blogRouter.delete(
  "/:id",
  auth(USER_ROLE.USER),
  blogController.deleteBlogByUserUsingId,
);

blogRouter.put(
  "/:id",
  auth(USER_ROLE.USER, USER_ROLE.ADMIN),
  validate({ json: blogValidationSchema.update }),
  blogController.updateBlogByUserUsingId,
);

blogRouter.put(
  "/:id/vote",
  auth(USER_ROLE.USER, USER_ROLE.ADMIN),
  blogController.voteOnBlog,
);

blogRouter.get(
  "/:id/vote-status",
  auth(USER_ROLE.USER),
  blogController.getVoteStatus,
);

blogRouter.put(
  "/:id/bookmark",
  auth(USER_ROLE.USER),
  bookmarkController.toggle,
);

blogRouter.get(
  "/:id/bookmark-status",
  auth(USER_ROLE.USER),
  bookmarkController.getStatus,
);

blogRouter.post(
  "/:id/comments",
  auth(USER_ROLE.USER, USER_ROLE.ADMIN),
  withUploads({ field: "images", target: "images", multiple: true }),
  validate({ json: commentValidationSchema.commentOnBlog }),
  blogController.commentOnBlog,
);

blogRouter.get("/:id/comments", blogController.getAllCommentsByBlogId);

blogRouter.get(
  "/:id/comments/liked",
  auth(USER_ROLE.USER, USER_ROLE.ADMIN),
  commentController.getLikedIds,
);

export default blogRouter;

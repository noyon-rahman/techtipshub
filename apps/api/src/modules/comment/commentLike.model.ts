import { model, Schema } from "mongoose";
import { ICommentLike } from "./comment.interface";

const commentLikeSchema = new Schema<ICommentLike>(
  {
    comment: {
      type: Schema.ObjectId,
      ref: "Comment",
      required: true,
    },
    user: {
      type: Schema.ObjectId,
      ref: "User",
      required: true,
    },
    post: {
      type: Schema.ObjectId,
      ref: "Post",
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// One like per member per comment; the unique index is what makes a double
// click safe, not the toggle's read-then-write.
commentLikeSchema.index({ comment: 1, user: 1 }, { unique: true });
commentLikeSchema.index({ user: 1, post: 1 });

const CommentLike = model<ICommentLike>(
  "CommentLike",
  commentLikeSchema,
  "comment_likes",
);

export default CommentLike;

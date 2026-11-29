import { Document, Types } from "mongoose";

export interface IComment extends Document {
  /** Stored DB field name for the referenced blog. */
  post: Types.ObjectId;
  user: Types.ObjectId;
  content: string;
  isDeleted: boolean;
  images?: string[];
  /**
   * The top-level comment this one replies to; `null` on a top-level comment.
   * Threads are one level deep: a reply to a reply hangs off the same root and
   * names the person it answers in `replyTo`.
   */
  parent?: Types.ObjectId | null;
  /** Whose comment this reply answers, for the "Replying to @name" line. */
  replyTo?: Types.ObjectId | null;
  likes: number;
  /** Visible replies under a top-level comment. Always 0 on a reply. */
  replyCount: number;
  /** Set only by an edit, so a like or a new reply never marks it edited. */
  editedAt?: Date | null;
  upVotes?: number;
  downVotes?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICommentLike extends Document {
  comment: Types.ObjectId;
  user: Types.ObjectId;
  /** Copied from the comment so one query answers "what did I like here". */
  post: Types.ObjectId;
  createdAt: Date;
}

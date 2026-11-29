"use client";

import type { TLoggedInUser } from "@/types/user.type";
import type { IComment } from "@techtipshub/shared";
import { createContext, useContext } from "react";

export interface ICommentThreadContext {
  blogId: string;
  /** The article's writer, marked on their own comments. */
  authorId?: string;
  user: TLoggedInUser | null;
  likedIds: Set<string>;
  /** Where a guest goes when they try to like or reply. */
  loginHref: string;
  /** Keeps the heading's count in step without refetching the article. */
  onCountChange: (delta: number) => void;
  onDeleted: (comment: IComment) => void;
}

export const CommentThreadContext = createContext<ICommentThreadContext | null>(
  null,
);

export const useCommentThreadContext = () => {
  const value = useContext(CommentThreadContext);
  if (!value) {
    throw new Error("Comment components must sit inside a comment thread.");
  }
  return value;
};

/** "now", "5m", "3h", "4d", then a date: the scale a thread is read at. */
export const shortTime = (iso: string) => {
  const date = new Date(iso);
  const seconds = Math.max(0, (Date.now() - date.getTime()) / 1000);

  if (seconds < 60) return "now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  if (seconds < 7 * 86400) return `${Math.floor(seconds / 86400)}d`;

  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
};

export const fullTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

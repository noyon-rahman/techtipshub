"use client";

import AuthenticationModal from "@/components/modals/authentication-modal";
import { useUser } from "@/context/user.provider";
import { useCommentThread, useLikedComments } from "@/hooks/comment.hook";
import {
  Button,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
} from "@heroui/react";
import type { IComment, TCommentSort } from "@techtipshub/shared";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { LuArrowDownUp, LuChevronDown } from "react-icons/lu";
import CommentComposer from "./comments/comment-composer";
import {
  CommentThreadContext,
  type ICommentThreadContext,
} from "./comments/comment-context";
import { CommentThreadGroup } from "./comments/comment-item";

const SORT_LABELS: Record<TCommentSort, string> = {
  oldest: "Oldest",
  newest: "Newest",
  top: "Most liked",
};

const EMPTY_LIKES = new Set<string>();

interface IProps {
  blogId: string;
  /** The article's writer, marked on their own comments. */
  authorId?: string;
  /** First page of top-level comments, rendered on the server. */
  comments: IComment[];
  /** Visible comments in total, replies included. */
  totalComments: number;
  /** Where a guest is sent after signing in to comment. */
  redirectPath: string;
}

/**
 * The article's discussion: a sort control, the comment box for members, and
 * the threads, with replies, likes and paging handled in place.
 */
const BlogComments = ({
  blogId,
  authorId,
  comments,
  totalComments,
  redirectPath,
}: IProps) => {
  const { user } = useUser();
  const [sort, setSort] = useState<TCommentSort>("oldest");
  const [countDelta, setCountDelta] = useState(0);
  const loginHref = `/login?redirect=${encodeURIComponent(redirectPath)}`;

  const {
    data,
    isError,
    isPending,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useCommentThread(blogId, sort, comments);
  const { data: likedIds } = useLikedComments(blogId, Boolean(user));

  const threads = data?.pages.flatMap((page) => page.result) ?? [];
  const total = Math.max(0, totalComments + countDelta);

  const onCountChange = useCallback(
    (delta: number) => setCountDelta((value) => value + delta),
    [],
  );
  const onDeleted = useCallback(
    (comment: IComment) =>
      setCountDelta(
        (value) =>
          value - 1 - (comment.parent ? 0 : (comment.replyCount ?? 0)),
      ),
    [],
  );

  const context = useMemo<ICommentThreadContext>(
    () => ({
      blogId,
      authorId,
      user,
      likedIds: likedIds ?? EMPTY_LIKES,
      loginHref,
      onCountChange,
      onDeleted,
    }),
    [blogId, authorId, user, likedIds, loginHref, onCountChange, onDeleted],
  );

  return (
    <CommentThreadContext.Provider value={context}>
      <section
        id="comments"
        aria-labelledby="comments-heading"
        className="scroll-mt-24 print:hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-default/60 pb-3">
          <h2
            id="comments-heading"
            className="flex items-baseline gap-2 text-xl font-semibold tracking-tight"
          >
            Discussion
            <span className="text-sm font-normal tabular-nums text-default-600">
              {total === 0
                ? "No comments yet"
                : `${total.toLocaleString()} ${total === 1 ? "comment" : "comments"}`}
            </span>
          </h2>

          {threads.length > 1 && (
            <Dropdown placement="bottom-end">
              <DropdownTrigger>
                <Button
                  size="sm"
                  radius="sm"
                  variant="light"
                  startContent={
                    <LuArrowDownUp aria-hidden className="size-3.5" />
                  }
                  endContent={<LuChevronDown aria-hidden className="size-3.5" />}
                  className="gap-1.5 px-2 text-[13px] font-medium"
                  aria-label={`Sort comments, now ${SORT_LABELS[sort]}`}
                >
                  {SORT_LABELS[sort]}
                </Button>
              </DropdownTrigger>
              <DropdownMenu
                aria-label="Sort comments"
                selectionMode="single"
                disallowEmptySelection
                selectedKeys={new Set([sort])}
                classNames={{ base: "border border-default-100 rounded-[10px]" }}
                onSelectionChange={(keys) => {
                  const [next] = Array.from(keys) as TCommentSort[];
                  if (next) setSort(next);
                }}
              >
                {(Object.keys(SORT_LABELS) as TCommentSort[]).map((key) => (
                  <DropdownItem key={key}>{SORT_LABELS[key]}</DropdownItem>
                ))}
              </DropdownMenu>
            </Dropdown>
          )}
        </div>

        <div className="pt-5">
          {user ? (
            <CommentComposer fieldId="comment-field" />
          ) : (
            <div className="flex flex-col items-start gap-4 rounded-[10px] border border-default-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">Join the discussion</p>
                <p className="mt-0.5 text-sm text-default-600">
                  Sign in to comment, reply and like comments.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button as={Link} href={loginHref} radius="sm" color="primary">
                  Log in
                </Button>
                <div className="[&_button]:!rounded-md [&_button]:!border-1 [&_button]:!border-default-300 [&_button]:!bg-transparent [&_button]:!text-foreground">
                  <AuthenticationModal
                    redirect={redirectPath}
                    buttonContent="Create account"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {isPending && threads.length === 0 ? (
          <p role="status" className="py-8 text-sm text-default-600">
            Loading comments…
          </p>
        ) : isError && threads.length === 0 ? (
          <p className="py-8 text-sm text-default-600">
            The comments did not load.{" "}
            <button
              type="button"
              onClick={() => void refetch()}
              className="font-medium text-foreground underline"
            >
              Try again
            </button>
          </p>
        ) : threads.length > 0 ? (
          <ol className="mt-2 divide-y divide-default/60">
            {threads.map((comment) => (
              <li key={comment._id}>
                <CommentThreadGroup comment={comment} />
              </li>
            ))}
          </ol>
        ) : (
          <div className="py-10 text-center">
            <p className="text-sm font-medium">Be the first to comment</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-default-600">
              Questions and field notes are welcome. Help the next reader who
              finds this article.
            </p>
          </div>
        )}

        {hasNextPage && (
          <div className="border-t border-default/60 pt-4">
            <Button
              radius="sm"
              variant="flat"
              fullWidth
              isLoading={isFetchingNextPage}
              onPress={() => void fetchNextPage()}
            >
              Show more comments
            </Button>
          </div>
        )}
      </section>
    </CommentThreadContext.Provider>
  );
};

export default BlogComments;

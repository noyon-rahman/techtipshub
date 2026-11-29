"use client";

import UserAvatar from "@/components/ui/user-avatar";
import {
  useCommentReplies,
  useDeleteComment,
  useEditComment,
  useToggleCommentLike,
} from "@/hooks/comment.hook";
import { publicProfilePath } from "@/lib/blog-routes";
import { focusRing } from "@/lib/focus-ring";
import { toast } from "@/lib/toast";
import {
  Button,
  cn,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  useDisclosure,
} from "@heroui/react";
import type { IComment } from "@techtipshub/shared";
import copy from "clipboard-copy";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { LuEllipsis, LuHeart, LuMessageCircle } from "react-icons/lu";
import CommentComposer, { COMMENT_MAX_LENGTH } from "./comment-composer";
import {
  fullTime,
  shortTime,
  useCommentThreadContext,
} from "./comment-context";

/** Past this, the body folds behind "Show more" so one essay cannot bury the thread. */
const FOLD_CHARS = 600;
const FOLD_LINES = 8;

const actionClass = cn(
  "inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[13px] tabular-nums text-default-600 transition-colors hover:bg-default-100 hover:text-foreground",
  focusRing,
);

interface IItemProps {
  comment: IComment;
  /** Draw the thread line from this avatar down to the next row. */
  connectBelow?: boolean;
  onReply: (comment: IComment) => void;
  /** The root's reply count and toggle, rendered under its actions. */
  repliesToggle?: React.ReactNode;
}

const CommentItem = ({
  comment,
  connectBelow,
  onReply,
  repliesToggle,
}: IItemProps) => {
  const { blogId, authorId, user, likedIds, loginHref, onDeleted } =
    useCommentThreadContext();
  const router = useRouter();
  const { mutate: toggleLike } = useToggleCommentLike(blogId);
  const { mutate: deleteComment, isPending: isDeleting } =
    useDeleteComment(blogId);
  const deleteModal = useDisclosure();
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const author = comment.user;
  const name = author?.fullName || author?.username || "Former member";
  const isMine = Boolean(user && author && user._id === author._id);
  const canDelete = isMine || user?.role === "Admin";
  const liked = likedIds.has(comment._id);
  const likes = comment.likes ?? 0;
  const replies = comment.parent ? 0 : (comment.replyCount ?? 0);
  const isLong =
    comment.content.length > FOLD_CHARS ||
    comment.content.split("\n").length > FOLD_LINES;

  const requireMember = (action: () => void) => () => {
    if (!user) {
      router.push(loginHref);
      return;
    }
    action();
  };

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#comment-${comment._id}`;
    try {
      await copy(url);
      toast.success("Link copied.", { id: "comment-link" });
    } catch {
      toast.error("The link could not be copied.", { id: "comment-link" });
    }
  };

  const confirmDelete = () =>
    deleteComment(comment, {
      onSuccess: () => {
        deleteModal.onClose();
        onDeleted(comment);
      },
    });

  const menuItems = [
    { key: "copy", label: "Copy link" },
    ...(isMine ? [{ key: "edit", label: "Edit" }] : []),
    ...(canDelete ? [{ key: "delete", label: "Delete" }] : []),
  ];

  return (
    <article
      id={`comment-${comment._id}`}
      className="flex scroll-mt-24 gap-3 rounded-[10px] target:bg-default-100/70"
    >
      <div className="flex w-9 shrink-0 flex-col items-center">
        {author?.username ? (
          <Link
            href={publicProfilePath(author.username)}
            aria-label={`${name}'s profile`}
            className={cn("rounded-full", focusRing)}
          >
            <UserAvatar
              className="size-9"
              src={author.profilePicture}
              name={name}
            />
          </Link>
        ) : (
          <UserAvatar className="size-9" name={name} />
        )}
        {connectBelow && (
          <span aria-hidden className="mt-1.5 w-px flex-1 bg-default-200" />
        )}
      </div>

      <div className="min-w-0 flex-1 pb-5">
        <header className="flex items-start gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5 pt-1">
            {author?.username ? (
              <Link
                href={publicProfilePath(author.username)}
                className={cn(
                  "truncate text-sm font-semibold text-foreground hover:underline",
                  focusRing,
                )}
              >
                {name}
              </Link>
            ) : (
              <span className="text-sm font-semibold text-default-600">
                {name}
              </span>
            )}
            {author && author._id === authorId && (
              <span className="rounded-md border border-default-300 px-1.5 text-[11px] font-medium leading-4 text-default-700">
                Author
              </span>
            )}
            <time
              dateTime={comment.createdAt}
              title={fullTime(comment.createdAt)}
              className="text-xs text-default-600"
            >
              {shortTime(comment.createdAt)}
            </time>
            {comment.editedAt && (
              <span
                className="text-xs text-default-600"
                title={`Edited ${fullTime(comment.editedAt)}`}
              >
                · edited
              </span>
            )}
          </div>

          <Dropdown placement="bottom-end">
            <DropdownTrigger>
              <Button
                isIconOnly
                size="sm"
                radius="sm"
                variant="light"
                aria-label={`Options for ${name}'s comment`}
                className="-mr-1 -mt-0.5 min-w-8 text-default-600"
              >
                <LuEllipsis aria-hidden className="size-4" />
              </Button>
            </DropdownTrigger>
            <DropdownMenu
              aria-label="Comment options"
              items={menuItems}
              classNames={{ base: "border border-default-100 rounded-[10px]" }}
              onAction={(key) => {
                if (key === "copy") void copyLink();
                if (key === "edit") setEditing(true);
                if (key === "delete") deleteModal.onOpen();
              }}
            >
              {(item) => (
                <DropdownItem
                  key={item.key}
                  className={item.key === "delete" ? "text-danger" : undefined}
                  color={item.key === "delete" ? "danger" : "default"}
                >
                  {item.label}
                </DropdownItem>
              )}
            </DropdownMenu>
          </Dropdown>
        </header>

        {comment.replyTo?.username && (
          <p className="text-xs text-default-600">
            Replying to{" "}
            <Link
              href={publicProfilePath(comment.replyTo.username)}
              className={cn(
                "text-primary-accessible hover:underline",
                focusRing,
              )}
            >
              @{comment.replyTo.username}
            </Link>
          </p>
        )}

        {editing ? (
          <EditForm comment={comment} onDone={() => setEditing(false)} />
        ) : (
          <>
            <p
              className={cn(
                "mt-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-foreground",
                isLong && !expanded && "line-clamp-[8]",
              )}
            >
              {comment.content}
            </p>
            {isLong && (
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                className={cn(
                  "mt-1 text-[13px] font-medium text-default-700 hover:underline",
                  focusRing,
                )}
              >
                {expanded ? "Show less" : "Show more"}
              </button>
            )}
          </>
        )}

        {comment.images?.length > 0 && (
          <div
            className={cn(
              "mt-3 grid max-w-md gap-1.5",
              comment.images.length === 1 ? "grid-cols-1" : "grid-cols-2",
            )}
          >
            {comment.images.map((src, index) => (
              <a
                key={src}
                href={src}
                target="_blank"
                rel="noreferrer"
                className={cn("block overflow-hidden rounded-[10px]", focusRing)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`Image ${index + 1} in ${name}'s comment`}
                  loading="lazy"
                  className={cn(
                    "w-full border border-default-200 object-cover",
                    comment.images.length === 1
                      ? "max-h-80 rounded-[10px]"
                      : "aspect-square rounded-[10px]",
                  )}
                />
              </a>
            ))}
          </div>
        )}

        <div className="-ml-2 mt-1.5 flex items-center gap-1">
          <button
            type="button"
            aria-pressed={liked}
            aria-label={`${liked ? "Unlike" : "Like"} ${name}'s comment`}
            onClick={requireMember(() => toggleLike(comment))}
            className={cn(actionClass, liked && "text-danger hover:text-danger")}
          >
            <LuHeart
              aria-hidden
              className={cn("size-[17px]", liked && "fill-current")}
            />
            {likes > 0 && <span>{likes.toLocaleString()}</span>}
          </button>
          <button
            type="button"
            aria-label={`Reply to ${name}`}
            onClick={requireMember(() => onReply(comment))}
            className={actionClass}
          >
            <LuMessageCircle aria-hidden className="size-[17px]" />
            {replies > 0 && <span>{replies.toLocaleString()}</span>}
          </button>
        </div>

        {repliesToggle}
      </div>

      <Modal
        size="sm"
        isOpen={deleteModal.isOpen}
        onOpenChange={deleteModal.onOpenChange}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader>Delete this comment?</ModalHeader>
              <ModalBody>
                <p className="text-sm leading-relaxed text-default-600">
                  {replies > 0
                    ? `It is removed from the discussion with its ${replies === 1 ? "reply" : `${replies} replies`}.`
                    : "It is removed from the discussion."}{" "}
                  This cannot be undone.
                </p>
              </ModalBody>
              <ModalFooter>
                <Button variant="light" radius="sm" onPress={onClose}>
                  Keep it
                </Button>
                <Button
                  color="danger"
                  radius="sm"
                  isLoading={isDeleting}
                  onPress={confirmDelete}
                >
                  Delete
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </article>
  );
};

const EditForm = ({
  comment,
  onDone,
}: {
  comment: IComment;
  onDone: () => void;
}) => {
  const { blogId } = useCommentThreadContext();
  const { mutate: edit, isPending } = useEditComment(blogId);
  const [value, setValue] = useState(comment.content);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const trimmed = value.trim();
  const canSave =
    trimmed.length > 0 &&
    value.length <= COMMENT_MAX_LENGTH &&
    trimmed !== comment.content;

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [value]);

  useLayoutEffect(() => {
    const field = fieldRef.current;
    field?.focus();
    field?.setSelectionRange(field.value.length, field.value.length);
  }, []);

  const save = () => {
    if (!canSave) return;
    edit({ id: comment._id, content: trimmed }, { onSuccess: onDone });
  };

  return (
    <div className="mt-2 rounded-[10px] border border-default-300 bg-content1 p-3">
      <textarea
        ref={fieldRef}
        value={value}
        rows={2}
        aria-label="Edit comment"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            save();
          }
          if (event.key === "Escape") {
            event.preventDefault();
            onDone();
          }
        }}
        className="w-full resize-none bg-transparent text-[15px] leading-relaxed text-foreground outline-none"
      />
      <div className="mt-2 flex items-center justify-end gap-2">
        {value.length > COMMENT_MAX_LENGTH - 200 && (
          <span
            className={cn(
              "mr-auto text-xs tabular-nums",
              value.length > COMMENT_MAX_LENGTH
                ? "text-danger"
                : "text-default-600",
            )}
          >
            {COMMENT_MAX_LENGTH - value.length}
          </span>
        )}
        <Button size="sm" radius="sm" variant="light" onPress={onDone}>
          Cancel
        </Button>
        <Button
          size="sm"
          radius="sm"
          color="primary"
          isDisabled={!canSave}
          isLoading={isPending}
          onPress={save}
        >
          Save
        </Button>
      </div>
    </div>
  );
};

/**
 * A top-level comment and its replies.
 *
 * Replies sit in the same column as the comment they answer, joined by a thin
 * line from avatar to avatar, so the thread reads top to bottom without the
 * staircase indent that runs out of room on a phone.
 */
export const CommentThreadGroup = ({ comment }: { comment: IComment }) => {
  const [showReplies, setShowReplies] = useState(false);
  const [replyTarget, setReplyTarget] = useState<IComment | null>(null);
  const replyCount = comment.replyCount ?? 0;
  const {
    data,
    isLoading,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useCommentReplies(comment._id, showReplies);

  const replies = data?.pages.flatMap((page) => page.result) ?? [];
  const repliesOpen = showReplies && replyCount > 0;

  const startReply = (target: IComment) => {
    setReplyTarget(target);
    if (replyCount > 0) setShowReplies(true);
  };

  const toggle =
    replyCount > 0 && !repliesOpen ? (
      <button
        type="button"
        onClick={() => setShowReplies(true)}
        className={cn(
          "mt-1 flex items-center gap-2 text-[13px] font-medium text-default-700 hover:text-foreground",
          focusRing,
        )}
      >
        <span aria-hidden className="h-px w-6 bg-default-300" />
        View {replyCount === 1 ? "1 reply" : `${replyCount} replies`}
      </button>
    ) : null;

  const composerOpen = replyTarget !== null;
  const rows = repliesOpen ? replies : [];

  return (
    <div className="py-4">
      <CommentItem
        comment={comment}
        connectBelow={rows.length > 0 || (repliesOpen && isLoading)}
        onReply={startReply}
        repliesToggle={toggle}
      />

      {repliesOpen && isLoading && (
        <p className="pb-4 pl-12 text-[13px] text-default-600" role="status">
          Loading replies…
        </p>
      )}
      {repliesOpen && isError && (
        <p className="pb-4 pl-12 text-[13px] text-default-600">
          The replies did not load.{" "}
          <button
            type="button"
            onClick={() => void refetch()}
            className={cn("font-medium text-foreground underline", focusRing)}
          >
            Try again
          </button>
        </p>
      )}

      {rows.map((reply, index) => (
        <CommentItem
          key={reply._id}
          comment={reply}
          connectBelow={index < rows.length - 1 || Boolean(hasNextPage)}
          onReply={startReply}
        />
      ))}

      {repliesOpen && (hasNextPage || !isLoading) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-12">
          {hasNextPage && (
            <button
              type="button"
              disabled={isFetchingNextPage}
              onClick={() => void fetchNextPage()}
              className={cn(
                "text-[13px] font-medium text-default-700 hover:text-foreground disabled:opacity-60",
                focusRing,
              )}
            >
              {isFetchingNextPage ? "Loading…" : "Show more replies"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowReplies(false)}
            className={cn(
              "text-[13px] font-medium text-default-600 hover:text-foreground",
              focusRing,
            )}
          >
            Hide replies
          </button>
        </div>
      )}

      {composerOpen && (
        <div className={cn("pl-12", repliesOpen ? "pt-3" : "")}>
          <CommentComposer
            key={replyTarget._id}
            parentId={replyTarget._id}
            replyingToName={
              replyTarget.user?.fullName || replyTarget.user?.username
            }
            autoFocus
            onCancel={() => setReplyTarget(null)}
            onPosted={() => {
              setReplyTarget(null);
              setShowReplies(true);
            }}
          />
        </div>
      )}
    </div>
  );
};

export default CommentItem;

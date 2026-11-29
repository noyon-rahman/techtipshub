"use client";

import UserAvatar from "@/components/ui/user-avatar";
import { usePostComment } from "@/hooks/comment.hook";
import { focusRing } from "@/lib/focus-ring";
import { downscaleImage } from "@/lib/image-downscale";
import { toast } from "@/lib/toast";
import { IMAGE_MAX_BYTES } from "@/lib/upload-limits";
import { Button, cn } from "@heroui/react";
import type { IComment } from "@techtipshub/shared";
import {
  type ChangeEvent,
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { LuImagePlus, LuX } from "react-icons/lu";
import { useCommentThreadContext } from "./comment-context";

export const COMMENT_MAX_LENGTH = 2000;
const MAX_IMAGES = 4;

interface IProps {
  /** The comment being answered. Leave out for a top-level comment. */
  parentId?: string;
  /** Name shown in the placeholder when replying. */
  replyingToName?: string;
  autoFocus?: boolean;
  onCancel?: () => void;
  onPosted?: (comment: IComment) => void;
  /** The field's id, so "Comment" elsewhere on the page can focus it. */
  fieldId?: string;
}

/**
 * The comment box. It rests as one line and opens into a full editor with
 * image attach and a Post button once the reader starts, so a long thread is
 * not interrupted by a big empty form at the top.
 */
const CommentComposer = ({
  parentId,
  replyingToName,
  autoFocus,
  onCancel,
  onPosted,
  fieldId,
}: IProps) => {
  const { blogId, user, onCountChange } = useCommentThreadContext();
  const { mutate: post, isPending } = usePostComment(blogId);
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [focused, setFocused] = useState(Boolean(autoFocus));
  const [preparing, setPreparing] = useState(false);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isReply = Boolean(parentId);
  const open = focused || content.length > 0 || files.length > 0 || isReply;
  const remaining = COMMENT_MAX_LENGTH - content.length;
  const canPost =
    content.trim().length > 0 && remaining >= 0 && !isPending && !preparing;

  const previews = useMemo(
    () => files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [files],
  );
  useEffect(
    () => () => previews.forEach(({ url }) => URL.revokeObjectURL(url)),
    [previews],
  );

  // Grow with the text instead of scrolling inside a fixed box.
  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [content, open]);

  useEffect(() => {
    if (autoFocus) fieldRef.current?.focus();
  }, [autoFocus]);

  if (!user) return null;

  const reset = () => {
    setContent("");
    setFiles([]);
    setFocused(false);
  };

  const addFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []).filter((file) =>
      file.type.startsWith("image/"),
    );
    event.target.value = "";
    if (picked.length + files.length > MAX_IMAGES) {
      toast.warning(`A comment can carry up to ${MAX_IMAGES} images.`, {
        id: "comment-images",
      });
    }
    setFiles((current) => [...current, ...picked].slice(0, MAX_IMAGES));
    fieldRef.current?.focus();
  };

  const submit = async () => {
    if (!canPost) return;

    setPreparing(true);
    const ready = await Promise.all(
      files.map((file) => downscaleImage(file, 1280)),
    );
    setPreparing(false);

    const bytes = ready.reduce((sum, file) => sum + file.size, 0);
    if (bytes > IMAGE_MAX_BYTES) {
      toast.error("Those images are too large together. Keep them under 4 MB.", {
        id: "comment-images",
      });
      return;
    }

    post(
      { content: content.trim(), files: ready, parent: parentId },
      {
        onSuccess: (comment) => {
          reset();
          onCountChange(1);
          onPosted?.(comment);
        },
      },
    );
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      void submit();
    }
    if (event.key === "Escape" && isReply) {
      event.preventDefault();
      onCancel?.();
    }
  };

  const cancel = () => {
    reset();
    fieldRef.current?.blur();
    onCancel?.();
  };

  const placeholder = replyingToName
    ? `Reply to ${replyingToName}…`
    : "Add a comment…";

  return (
    <div
      className={cn(
        "rounded-[10px] border bg-content1 transition-colors",
        open
          ? "border-default-300"
          : "border-default-200 hover:border-default-300",
      )}
    >
      <div className="flex gap-3 px-3 pt-3">
        <UserAvatar
          className="size-8 shrink-0"
          src={user.profilePicture}
          name={user.name || user.username}
          aria-hidden
        />
        <textarea
          ref={fieldRef}
          id={fieldId}
          rows={1}
          value={content}
          placeholder={placeholder}
          aria-label={replyingToName ? `Reply to ${replyingToName}` : "Comment"}
          onChange={(event) => setContent(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={onKeyDown}
          className={cn(
            "min-h-8 flex-1 resize-none bg-transparent py-1 text-[15px] leading-relaxed text-foreground outline-none placeholder:text-default-500",
            !open && "pb-3",
          )}
        />
        {!open && (
          <button
            type="button"
            aria-label="Attach images"
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "mb-3 inline-flex size-8 shrink-0 items-center justify-center rounded-md text-default-600 transition-colors hover:bg-default-100 hover:text-foreground",
              focusRing,
            )}
          >
            <LuImagePlus aria-hidden className="size-[18px]" />
          </button>
        )}
      </div>

      {previews.length > 0 && (
        <ul className="flex flex-wrap gap-2 px-3 pt-3 sm:pl-14">
          {previews.map(({ file, url }, index) => (
            <li key={url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Attachment ${index + 1}: ${file.name}`}
                className="size-20 rounded-md border border-default-200 object-cover"
              />
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() =>
                  setFiles((current) => current.filter((_, i) => i !== index))
                }
                className={cn(
                  "absolute -right-1.5 -top-1.5 inline-flex size-6 items-center justify-center rounded-full border border-default-200 bg-content1 text-default-700 hover:bg-default-100",
                  focusRing,
                )}
              >
                <LuX aria-hidden className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <div className="flex items-center gap-2 px-3 pb-3 pt-2 sm:pl-14">
          <button
            type="button"
            aria-label="Attach images"
            title="Attach up to 4 images"
            disabled={files.length >= MAX_IMAGES}
            onClick={() => fileInputRef.current?.click()}
            onMouseDown={(event) => event.preventDefault()}
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-md text-default-600 transition-colors hover:bg-default-100 hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
              focusRing,
            )}
          >
            <LuImagePlus aria-hidden className="size-[18px]" />
          </button>
          <span className="hidden text-xs text-default-500 md:inline">
            Ctrl + Enter to post
          </span>

          <span className="flex-1" />

          {remaining < 200 && (
            <span
              aria-live="polite"
              className={cn(
                "text-xs tabular-nums",
                remaining < 0 ? "text-danger" : "text-default-600",
              )}
            >
              {remaining}
            </span>
          )}
          {(isReply || content.length > 0 || files.length > 0) && (
            <Button
              size="sm"
              radius="sm"
              variant="light"
              onPress={cancel}
              // Keep the field from blurring first and swallowing the press.
              onMouseDown={(event) => event.preventDefault()}
            >
              Cancel
            </Button>
          )}
          <Button
            size="sm"
            radius="sm"
            color="primary"
            isDisabled={!canPost}
            isLoading={isPending || preparing}
            onPress={() => void submit()}
            onMouseDown={(event) => event.preventDefault()}
          >
            {isReply ? "Reply" : "Post"}
          </Button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={addFiles}
      />
    </div>
  );
};

export default CommentComposer;

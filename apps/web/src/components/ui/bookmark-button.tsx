"use client";

import { useUser } from "@/context/user.provider";
import { useBookmarkState } from "@/hooks/bookmark.hook";
import type { ButtonProps } from "@heroui/react";
import { Button } from "@heroui/react";
import { FiBookmark } from "react-icons/fi";
import { BsBookmarkFill } from "react-icons/bs";
import { AuthenticationModal } from "../modals";

interface IProps extends Omit<ButtonProps, "onPress" | "isLoading"> {
  blogId: string;
  slug?: string;
}

/**
 * Saves or unsaves an article for the signed-in reader.
 *
 * Guests see the sign-in gate instead of the button, the same way the vote
 * control works. The icon flips optimistically; a failed write reverts it.
 */
const BookmarkButton = ({ blogId, slug, ...props }: IProps) => {
  const { user } = useUser();
  const { bookmarked, loading, onToggle } = useBookmarkState(blogId);

  if (!user) {
    return (
      <AuthenticationModal
        buttonContent={<FiBookmark className="size-[1rem]" />}
        redirect={slug ? `blogs/${slug}` : undefined}
        aria-label="Bookmark this article — sign in first"
        {...props}
      />
    );
  }

  return (
    <Button
      {...props}
      isLoading={loading}
      onPress={onToggle}
      aria-pressed={bookmarked}
      aria-label={bookmarked ? "Remove bookmark" : "Bookmark this article"}
      className={`min-w-0 gap-1.5 px-2.5 transition-colors ${props.className ?? ""} ${
        bookmarked ? "text-primary" : "text-default-600"
      }`}
    >
      {!loading &&
        (bookmarked ? (
          <BsBookmarkFill className="size-[1rem]" aria-hidden />
        ) : (
          <FiBookmark className="size-[1rem]" aria-hidden />
        ))}
    </Button>
  );
};

export default BookmarkButton;

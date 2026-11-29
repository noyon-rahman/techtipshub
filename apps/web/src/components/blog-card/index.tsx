import { IBlog } from "@/types";
import UserAvatar from "@/components/ui/user-avatar";
import BookmarkButton from "@/components/ui/bookmark-button";
import { publicProfilePath } from "@/lib/blog-routes";
import Link from "next/link";
import { AiOutlineComment } from "react-icons/ai";
import { BiDownvote, BiUpvote } from "react-icons/bi";
import { HiOutlineEye } from "react-icons/hi2";
import { parseHtmlContent, formatBlogDate } from "@/utils";
import Image from "next/image";

interface IProps extends IBlog {}

const EXCERPT_LENGTH = 180;

/**
 * One article in the feed.
 *
 * The byline leads, because the feed is a list of people's writing before it is
 * a list of titles. The cover is a plain framed image rather than a second
 * link: the title already opens the article, and a duplicate link beside it
 * only adds a tab stop.
 */
const BlogCard = ({
  _id,
  author,
  title,
  content,
  totalViews,
  totalComments,
  coverImage,
  createdAt,
  downVotes,
  upVotes,
  category,
  slug,
}: IProps) => {
  const parsedContent = parseHtmlContent(content);
  const excerpt =
    parsedContent.length > EXCERPT_LENGTH
      ? `${parsedContent.substring(0, EXCERPT_LENGTH).trimEnd()}…`
      : parsedContent;

  // Show a counter only when the database actually holds a value for it, so a
  // brand new blog reads as new rather than as an abandoned one.
  const hasVotes = upVotes > 0 || downVotes > 0;
  const hasStats = hasVotes || totalComments > 0 || totalViews > 0;
  const publishedOn = formatBlogDate(createdAt);
  const articlePath = `/blogs/${slug}`;
  const authorPath = author?.username
    ? publicProfilePath(author.username)
    : null;

  return (
    <article className="group w-full">
      <div className="flex items-start gap-3">
        {authorPath ? (
          <Link
            href={authorPath}
            aria-label={`${author?.fullName ?? "Author"} profile`}
            className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
          >
            <UserAvatar
              className="size-8"
              src={author?.profilePicture}
              name={author?.fullName}
              showFallback
            />
          </Link>
        ) : (
          <UserAvatar
            className="size-8 shrink-0"
            src={author?.profilePicture}
            name={author?.fullName}
            showFallback
          />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] leading-5">
            {authorPath ? (
              <Link
                href={authorPath}
                className="truncate rounded font-medium text-foreground hover:text-primary-accessible focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
              >
                {author?.fullName}
              </Link>
            ) : (
              <span className="truncate font-medium text-foreground">
                {author?.fullName}
              </span>
            )}

            {author?.username && (
              <span className="truncate text-default-600">
                @{author.username}
              </span>
            )}

            {publishedOn && (
              <>
                <span aria-hidden className="text-default-500">
                  ·
                </span>
                <time
                  dateTime={createdAt}
                  className="whitespace-nowrap text-default-600"
                >
                  {publishedOn}
                </time>
              </>
            )}

            {category?.name && (
              <span className="ml-auto hidden shrink-0 tth-label text-primary-accessible sm:inline">
                {category.name}
              </span>
            )}
          </div>

          <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <Link
                href={articlePath}
                className="block rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
              >
                <h2 className="text-pretty font-[family-name:var(--type-editorial)] text-xl font-semibold leading-[1.25] tracking-[-0.005em] text-foreground transition-colors group-hover:text-primary-accessible sm:text-[1.35rem]">
                  {title}
                </h2>

                {excerpt && (
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-default-600">
                    {excerpt}
                  </p>
                )}
              </Link>
            </div>

            {coverImage && (
              <div
                aria-hidden
                className="w-full shrink-0 overflow-hidden rounded-[10px] border border-default/60 bg-default-100 sm:w-40 lg:w-44"
              >
                <div className="relative aspect-[16/10]">
                  <Image
                    className="object-cover"
                    src={coverImage}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 176px, (min-width: 640px) 160px, 100vw"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs tabular-nums text-default-600">
              {hasVotes && (
                <span
                  className="flex items-center gap-1.5"
                  aria-label={`${upVotes} upvotes${
                    downVotes > 0 ? `, ${downVotes} downvotes` : ""
                  }`}
                >
                  <BiUpvote aria-hidden size={14} />
                  {upVotes}
                  {downVotes > 0 && (
                    <span className="ml-1 flex items-center gap-1">
                      <BiDownvote aria-hidden size={14} />
                      {downVotes}
                    </span>
                  )}
                </span>
              )}

              {totalComments > 0 && (
                <Link
                  href={`${articlePath}#comments`}
                  className="flex items-center gap-1.5 rounded transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                  aria-label={`${totalComments} comments`}
                >
                  <AiOutlineComment aria-hidden size={14} />
                  {totalComments}
                </Link>
              )}

              {totalViews > 0 && (
                <span
                  className="flex items-center gap-1.5"
                  aria-label={`${totalViews} views`}
                >
                  <HiOutlineEye aria-hidden size={14} />
                  {totalViews}
                </span>
              )}

              <div className="ml-auto">
                <BookmarkButton
                  blogId={_id}
                  slug={slug}
                  variant="light"
                  size="sm"
                  isIconOnly
                />
              </div>
            </div>
        </div>
      </div>
    </article>
  );
};

export default BlogCard;

import { formatDate } from "@/components/admin/format";
import MemberFilter from "@/components/admin/member-filter";
import {
  ListSelect,
  PAGE_SIZE_OPTIONS,
  PAGE_SIZES,
  quietButton,
  useDebouncedTerm,
} from "@/components/admin/list-controls";
import DataTable, { type DataTableColumn } from "@/components/kit/data-table";
import DataToolbar from "@/components/kit/data-toolbar";
import EmptyState from "@/components/kit/empty-state";
import ListFooter from "@/components/kit/list-footer";
import ListFrame from "@/components/kit/list-frame";
import { focusRing } from "@/components/kit/tau";
import Thumbnail from "@/components/kit/thumbnail";
import UserAvatar from "@/components/ui/user-avatar";
import { useAdminBookmarks } from "@/hooks/admin-bookmarks";
import { listParam, useAdminListParams } from "@/hooks/use-admin-list-params";
import type { TAdminBookmark } from "@/types/admin.type";
import Link from "@/lib/next/link";
import { Spinner } from "@heroui/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiBookmark, FiExternalLink, FiSearch, FiUser } from "react-icons/fi";

const BOOKMARKS_LIST = {
  searchTerm: listParam({ default: "", resetsPage: true }),
  user: listParam({ default: "", resetsPage: true }),
  author: listParam({ default: "", resetsPage: true }),
  page: listParam({ default: 1 }),
  limit: listParam({
    default: PAGE_SIZES[0],
    allowed: PAGE_SIZES,
    resetsPage: true,
  }),
} as const;

const COLUMNS: DataTableColumn[] = [
  { key: "article", header: "Saved article", className: "min-w-[17rem]" },
  { key: "member", header: "Member", className: "min-w-[11rem]" },
  { key: "saved", header: "Saved", className: "whitespace-nowrap" },
  { key: "actions", header: "Actions", align: "right" },
];

const memberName = (bookmark: TAdminBookmark) =>
  bookmark.user?.fullName || bookmark.user?.username || "Removed member";

/** Cover, title and category, the first column of every bookmark row. */
const ArticleCell = ({ bookmark }: { bookmark: TAdminBookmark }) => {
  const post = bookmark.post;

  if (!post) {
    return (
      <span className="text-xs text-default-600">
        The saved article is no longer available
      </span>
    );
  }

  const title = post.title?.trim() || "Untitled article";
  const href = post.slug ? `/blogs/${post.slug}` : undefined;

  return (
    <div className="flex max-w-[28rem] items-start gap-3">
      <Thumbnail src={post.coverImage} size={40} />
      <div className="min-w-0">
        {href ? (
          <Link
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={`line-clamp-2 rounded-sm font-medium leading-snug hover:text-primary-accessible ${focusRing}`}
          >
            {title}
          </Link>
        ) : (
          <span className="line-clamp-2 font-medium leading-snug">{title}</span>
        )}
        <span className="mt-0.5 block truncate text-xs text-default-600">
          {post.category?.name || "No category"}
          {post.author?.fullName || post.author?.username
            ? ` \u00B7 by ${post.author.fullName || post.author.username}`
            : ""}
        </span>
      </div>
    </div>
  );
};

const MemberCell = ({ bookmark }: { bookmark: TAdminBookmark }) => {
  const user = bookmark.user;

  if (!user) {
    return (
      <span className="text-xs text-default-600">
        The member is unavailable
      </span>
    );
  }

  return (
    <Link
      href={`/admin/manage-users/${user._id}`}
      className={`flex min-w-0 items-center gap-2 rounded-sm ${focusRing}`}
    >
      <UserAvatar
        src={user.profilePicture}
        name={user.fullName || user.username || "?"}
        size="sm"
        className="size-7 shrink-0"
      />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">
          {user.fullName || user.username || "Unnamed member"}
        </span>
        {user.username && (
          <span className="block truncate text-xs text-default-600">
            @{user.username}
          </span>
        )}
      </span>
    </Link>
  );
};

const BookmarksTable = () => {
  const filters = useAdminListParams(BOOKMARKS_LIST);
  const { page, limit, searchTerm, user, author } = filters.values;
  const [query, setQuery] = useState(searchTerm);

  // Settling a search reads the latest setter without restarting the timer.
  const setFiltersRef = useRef(filters.set);
  useEffect(() => {
    setFiltersRef.current = filters.set;
  }, [filters.set]);
  useDebouncedTerm(
    query,
    useCallback((term: string) => {
      setFiltersRef.current({ searchTerm: term });
    }, []),
  );

  const list = useAdminBookmarks({ page, limit, searchTerm, user, author });
  const { rows, meta, isError, error } = list;

  const totalPages = Math.max(meta?.totalPages ?? 1, 1);
  const filtered = Boolean(searchTerm || user || author);
  const scope = searchTerm
    ? `matching "${searchTerm}"`
    : filtered
      ? "matching the filters"
      : "";

  const clearFilters = () => {
    setQuery("");
    filters.set({ searchTerm: "", user: "", author: "" });
  };

  return (
    <ListFrame label="Bookmarks">
      <DataToolbar
        searchPlaceholder="Search saved articles or members"
        query={query}
        onQueryChange={(value) => setQuery(value)}
        right={
          <>
            <MemberFilter
              label="Bookmarked by"
              anyLabel="Anyone"
              value={user}
              onChange={(memberId) => filters.set({ user: memberId })}
            />
            <MemberFilter
              label="Article author"
              anyLabel="Any author"
              value={author}
              onChange={(memberId) => filters.set({ author: memberId })}
            />
            <ListSelect
              label="Per page"
              hideLabel
              value={limit}
              onChange={(value) =>
                filters.set({ limit: Number(value) || PAGE_SIZES[0] })
              }
              options={PAGE_SIZE_OPTIONS}
            />
            {list.isFetching && !list.isLoading && (
              <Spinner size="sm" color="current" aria-hidden />
            )}
          </>
        }
      />

      <DataTable
        caption={`Bookmarks${scope ? ` ${scope}` : ""}, newest first`}
        columns={COLUMNS}
        rows={rows}
        getRowKey={(bookmark) => bookmark._id}
        isLoading={list.isLoading}
        skeletonRows={Math.min(limit, 10)}
        minWidth="46rem"
        footer={
          <ListFooter
            total={meta?.total}
            shown={rows.length}
            noun="bookmark"
            page={meta?.page ?? page}
            totalPages={totalPages}
            pageSize={meta?.limit ?? limit}
            onPageChange={(next) => filters.set({ page: Math.max(1, next) })}
            isError={isError}
            context={scope ? `, ${scope}` : null}
          />
        }
        emptyState={
          isError ? (
            <EmptyState
              variant="inline"
              icon={<FiBookmark className="size-5" />}
              title="Bookmarks could not be loaded"
              description={
                error?.message ||
                "The bookmarks request failed. Check that the API is running, then try again."
              }
              action={
                <button
                  type="button"
                  onClick={() => void list.refetch()}
                  className={quietButton}
                >
                  Try again
                </button>
              }
            />
          ) : filtered ? (
            <EmptyState
              variant="inline"
              icon={<FiSearch className="size-5" />}
              title="No bookmarks match this view"
              description={
                searchTerm
                  ? `Nothing is saved by a member or under an article matching "${searchTerm}". Try a shorter phrase or clear the filters.`
                  : "No bookmark matches the member filters. Clear them to see every saved article."
              }
              action={
                <button
                  type="button"
                  onClick={clearFilters}
                  className={quietButton}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <EmptyState
              variant="inline"
              icon={<FiBookmark className="size-5" />}
              title="No bookmarks yet"
              description="When a member saves an article, it appears here with the member who saved it and the article itself."
            />
          )
        }
        renderCell={(bookmark, key) => {
          switch (key) {
            case "article":
              return <ArticleCell bookmark={bookmark} />;

            case "member":
              return <MemberCell bookmark={bookmark} />;

            case "saved":
              return (
                <span className="text-xs tabular-nums text-default-700">
                  {formatDate(bookmark.createdAt) || "Not recorded"}
                </span>
              );

            case "actions": {
              const post = bookmark.post;
              const savedBy = bookmark.user;

              return (
                <div className="flex items-center justify-end gap-0.5">
                  {post?.slug && (
                    <Link
                      href={`/blogs/${post.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open the article ${post.title || "this bookmark is on"}`}
                      title="Open the article"
                      className={`inline-flex size-11 items-center justify-center rounded-[6px] text-default-600 transition-colors hover:bg-default-100 hover:text-foreground sm:size-9 ${focusRing}`}
                    >
                      <FiExternalLink aria-hidden className="size-4" />
                    </Link>
                  )}
                  {savedBy?._id && (
                    <Link
                      href={`/admin/manage-users/${savedBy._id}`}
                      aria-label={`Open the member ${memberName(bookmark)}`}
                      title="Open the member"
                      className={`inline-flex size-11 items-center justify-center rounded-[6px] text-default-600 transition-colors hover:bg-default-100 hover:text-foreground sm:size-9 ${focusRing}`}
                    >
                      <FiUser aria-hidden className="size-4" />
                    </Link>
                  )}
                </div>
              );
            }

            default:
              return null;
          }
        }}
      />

      {list.isFetching && !list.isLoading && (
        <p className="sr-only" role="status">
          Refreshing bookmarks
        </p>
      )}
    </ListFrame>
  );
};

export default BookmarksTable;

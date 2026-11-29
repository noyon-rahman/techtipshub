"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { toggleBookmark, getBookmarkStatus } from "@/services/bookmark";
import { toast } from "@/lib/toast";

/**
 * Per-tab bookmark state store, mirroring the vote store pattern.
 *
 * Each article gets one entry that holds the settled answer from the API.
 * A press flips optimistically and sends one request; if it fails the entry
 * reverts.
 */
interface IBookmarkEntry {
  bookmarked: boolean;
}

const bookmarkEntries = new Map<string, IBookmarkEntry>();
const bookmarkListeners = new Map<string, Set<() => void>>();
const bookmarkReads = new Map<string, Promise<boolean | undefined>>();

const setEntry = (blogId: string, entry: IBookmarkEntry) => {
  bookmarkEntries.set(blogId, entry);
  bookmarkListeners.get(blogId)?.forEach((notify) => notify());
};

const subscribeToBookmark = (blogId: string, notify: () => void) => {
  const listeners = bookmarkListeners.get(blogId) ?? new Set<() => void>();
  listeners.add(notify);
  bookmarkListeners.set(blogId, listeners);
  return () => {
    listeners.delete(notify);
  };
};

const readStatus = (blogId: string) => {
  const inFlight = bookmarkReads.get(blogId);
  if (inFlight) return inFlight;

  const read = getBookmarkStatus(blogId)
    .then((body) => (body?.success ? body.data?.bookmarked : undefined))
    .catch(() => undefined)
    .finally(() => {
      if (bookmarkReads.get(blogId) === read) bookmarkReads.delete(blogId);
    });

  bookmarkReads.set(blogId, read);
  return read;
};

/**
 * Optimistic bookmark state for one article.
 *
 * `bookmarked` reflects presses before the API answers; it reverts on error.
 * `onToggle` is the press handler — call it from the button.
 */
export const useBookmarkState = (blogId: string) => {
  const [ready, setReady] = useState<{
    blogId: string;
    bookmarked: boolean;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const entry = useSyncExternalStore(
    useCallback((notify) => subscribeToBookmark(blogId, notify), [blogId]),
    useCallback(() => bookmarkEntries.get(blogId), [blogId]),
    () => undefined,
  );

  useEffect(() => {
    let live = true;

    readStatus(blogId).then((bookmarked) => {
      if (!live || bookmarked === undefined) return;
      setReady({ blogId, bookmarked });
      if (!bookmarkEntries.has(blogId)) {
        setEntry(blogId, { bookmarked });
      }
    });

    return () => {
      live = false;
    };
  }, [blogId]);

  const settled =
    entry?.bookmarked ??
    (ready?.blogId === blogId ? ready.bookmarked : undefined);

  const bookmarked = settled ?? false;

  const onToggle = async () => {
    if (loading) return;

    // Optimistic flip
    const before = settled ?? false;
    setEntry(blogId, { bookmarked: !before });
    setLoading(true);

    try {
      const body = await toggleBookmark(blogId);

      if (!body?.success) {
        setEntry(blogId, { bookmarked: before });
        toast.error(body?.message || "Could not update bookmark.", {
          id: "bookmark",
        });
        return;
      }

      setEntry(blogId, { bookmarked: body.data?.bookmarked ?? !before });
    } catch {
      setEntry(blogId, { bookmarked: before });
      toast.error("Could not update bookmark. Try again.", { id: "bookmark" });
    } finally {
      setLoading(false);
    }
  };

  return { bookmarked, loading, onToggle };
};

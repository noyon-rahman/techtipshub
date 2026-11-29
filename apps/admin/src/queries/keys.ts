/**
 * Hierarchical query key factories for every admin entity.
 *
 * Rules:
 *  - Every key starts with "admin" so invalidateQueries({ queryKey: ["admin"] })
 *    can flush the whole admin cache in one call.
 *  - `all()` returns the entity root: invalidating it clears every sub-query.
 *  - `list(params)` puts the full params object at the leaf, so params objects
 *    with the same values always hash to the same cache entry.
 */

export const overviewKeys = {
  all: () => ["admin", "overview"] as const,
};

export const blogKeys = {
  all: () => ["admin", "blogs"] as const,
  lists: () => [...blogKeys.all(), "list"] as const,
  list: (params: object) => [...blogKeys.lists(), params] as const,
  details: () => [...blogKeys.all(), "detail"] as const,
  detail: (id: string) => [...blogKeys.details(), id] as const,
};

export const trashKeys = {
  all: () => ["admin", "trash"] as const,
  counts: () => [...trashKeys.all(), "counts"] as const,
  userCount: () => [...trashKeys.all(), "user-count"] as const,
  blogs: {
    all: () => [...trashKeys.all(), "blogs"] as const,
    list: (params: object) =>
      [...trashKeys.blogs.all(), "list", params] as const,
  },
  members: {
    all: () => [...trashKeys.all(), "members"] as const,
    list: (params: object) =>
      [...trashKeys.members.all(), "list", params] as const,
  },
  comments: {
    all: () => [...trashKeys.all(), "comments"] as const,
    list: () => [...trashKeys.comments.all(), "list"] as const,
  },
  categories: {
    all: () => [...trashKeys.all(), "categories"] as const,
  },
};

export const memberKeys = {
  all: () => ["admin", "members"] as const,
  lists: () => [...memberKeys.all(), "list"] as const,
  list: (params: object) => [...memberKeys.lists(), params] as const,
  details: () => [...memberKeys.all(), "detail"] as const,
  detail: (id: string) => [...memberKeys.details(), id] as const,
  followers: (id: string) => [...memberKeys.detail(id), "followers"] as const,
  following: (id: string) => [...memberKeys.detail(id), "following"] as const,
  articles: (id: string) => [...memberKeys.detail(id), "articles"] as const,
  bookmarks: (id: string) => [...memberKeys.detail(id), "bookmarks"] as const,
};

export const bookmarkKeys = {
  all: () => ["admin", "bookmarks"] as const,
  lists: () => [...bookmarkKeys.all(), "list"] as const,
  list: (params: object) => [...bookmarkKeys.lists(), params] as const,
};

export const commentKeys = {
  all: () => ["admin", "comments"] as const,
  lists: () => [...commentKeys.all(), "list"] as const,
  list: (params: object) => [...commentKeys.lists(), params] as const,
  counts: () => [...commentKeys.all(), "counts"] as const,
  latest: () => [...commentKeys.all(), "latest"] as const,
};

export const messageKeys = {
  all: () => ["admin", "messages"] as const,
  lists: () => [...messageKeys.all(), "list"] as const,
  list: (params: object) => [...messageKeys.lists(), params] as const,
  details: () => [...messageKeys.all(), "detail"] as const,
  detail: (id: string) => [...messageKeys.details(), id] as const,
};

export const categoryKeys = {
  all: () => ["admin", "categories"] as const,
  lists: () => [...categoryKeys.all(), "list"] as const,
  list: (params: object) => [...categoryKeys.lists(), params] as const,
};

export const newsletterKeys = {
  all: () => ["admin", "newsletter"] as const,
  subscribers: {
    all: () => [...newsletterKeys.all(), "subscribers"] as const,
    list: (params: object) =>
      [...newsletterKeys.subscribers.all(), "list", params] as const,
  },
  campaigns: {
    all: () => [...newsletterKeys.all(), "campaigns"] as const,
    list: (params: object) =>
      [...newsletterKeys.campaigns.all(), "list", params] as const,
    detail: (id: string) =>
      [...newsletterKeys.campaigns.all(), "detail", id] as const,
    progress: (id: string) =>
      [...newsletterKeys.campaigns.detail(id), "progress"] as const,
  },
  suggestion: () => [...newsletterKeys.all(), "suggestion"] as const,
};

export const activityKeys = {
  all: () => ["admin", "activity"] as const,
  logs: (limit?: number) => [...activityKeys.all(), "logs", { limit }] as const,
};

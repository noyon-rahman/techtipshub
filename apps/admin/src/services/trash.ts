import { request } from "@/lib/api";
import type { ICategory, IUser } from "@techtipshub/shared";
import type { IAdminComment } from "@/services/comments";

/**
 * The trash endpoints, as the API answers them.
 *
 * An article and a member list answer rows plus `meta`; the category and
 * comment lists answer every removed row in one request. The mutation routes
 * are the second step after the ordinary delete: only a row already in the
 * trash can be restored or erased for good.
 */

export interface ITrashListParams {
  page: number;
  limit: number;
  searchTerm?: string;
}

/**
 * The deleted article as `/admin/blogs/trash` sends it: the body is left out,
 * and the author and category arrive as their visible fields only.
 */
export interface ITrashedArticle {
  _id: string;
  title: string;
  slug: string;
  author?: { fullName?: string; username?: string } | null;
  category?: { name?: string } | null;
  updatedAt?: string;
}

export interface ITrashCounts {
  blogs?: number;
  users?: number;
  categories?: number;
  comments?: number;
}

/** The paged article trash. `GET /admin/blogs/trash`. */
export const getTrashedArticlePage = async (params: ITrashListParams) => {
  const { data, meta } = await request<ITrashedArticle[]>({
    url: "/admin/blogs/trash",
    method: "GET",
    params: {
      page: params.page,
      limit: params.limit,
      searchTerm: params.searchTerm || undefined,
    },
  });

  return { rows: data, meta };
};

/** The paged member trash. `GET /admin/users/trash`. */
export const getTrashedMemberPage = async (params: ITrashListParams) => {
  const { data, meta } = await request<IUser[]>({
    url: "/admin/users/trash",
    method: "GET",
    params: {
      page: params.page,
      limit: params.limit,
      searchTerm: params.searchTerm || undefined,
    },
  });

  return { rows: data, meta };
};

/** Every removed category. `GET /admin/categories/trash`. */
export const getTrashedCategories = async () => {
  const { data } = await request<ICategory[]>({
    url: "/admin/categories/trash",
    method: "GET",
  });

  return data;
};

/** Every removed comment, with its author and article joined. `GET /admin/comments/trash`. */
export const getTrashedComments = async () => {
  const { data } = await request<IAdminComment[]>({
    url: "/admin/comments/trash",
    method: "GET",
  });

  return data;
};

/**
 * The four tab badges in one call.
 *
 * Each list reports only the total for the page it answered, so the article
 * and member counts ask for a single row of their own. The category and
 * comment lists are not paged, so their length is the count. A failed request
 * leaves that count `undefined` and the tab drops the badge rather than
 * showing a zero it did not measure.
 */
export const getTrashCounts = async (): Promise<ITrashCounts> => {
  const [blogs, users, categories, comments] = await Promise.all([
    getTrashedArticlePage({ page: 1, limit: 1 })
      .then((page) => page.meta?.total)
      .catch(() => undefined),
    getTrashedMemberPage({ page: 1, limit: 1 })
      .then((page) => page.meta?.total)
      .catch(() => undefined),
    getTrashedCategories()
      .then((rows) => rows.length)
      .catch(() => undefined),
    getTrashedComments()
      .then((rows) => rows.length)
      .catch(() => undefined),
  ]);

  return { blogs, users, categories, comments };
};

/** `PATCH /admin/blogs/:id/restore`. */
export const restoreArticle = (id: string) =>
  request<ITrashedArticle>({
    url: `/admin/blogs/${id}/restore`,
    method: "PATCH",
  });

/** `DELETE /admin/blogs/:id/permanent`. */
export const deleteArticlePermanently = (id: string) =>
  request<{ _id: string; title?: string; slug?: string }>({
    url: `/admin/blogs/${id}/permanent`,
    method: "DELETE",
  });

/** `POST /admin/blogs/trash/permanent` with `{ ids }`. */
export const deleteArticlesPermanently = (ids: string[]) =>
  request<{ deleted: number }>({
    url: "/admin/blogs/trash/permanent",
    method: "POST",
    data: { ids },
  });

/** `PATCH /admin/users/:id/restore`. */
export const restoreMember = (id: string) =>
  request<IUser>({
    url: `/admin/users/${id}/restore`,
    method: "PATCH",
  });

/** `DELETE /admin/users/:id/permanent`. */
export const deleteMemberPermanently = (id: string) =>
  request<{ _id: string }>({
    url: `/admin/users/${id}/permanent`,
    method: "DELETE",
  });

/** `POST /admin/users/trash/permanent` with `{ ids }`. */
export const deleteMembersPermanently = (ids: string[]) =>
  request<{ deleted: number }>({
    url: "/admin/users/trash/permanent",
    method: "POST",
    data: { ids },
  });

/** `PATCH /admin/categories/:id/restore`. */
export const restoreCategory = (id: string) =>
  request<ICategory>({
    url: `/admin/categories/${id}/restore`,
    method: "PATCH",
  });

/** `DELETE /admin/categories/:id/permanent`. */
export const deleteCategoryPermanently = (id: string) =>
  request<{ _id: string }>({
    url: `/admin/categories/${id}/permanent`,
    method: "DELETE",
  });

/**
 * Erases picked categories one request at a time: the API has no bulk route
 * for them. A failure stops the run and says how many went, so the list is
 * never described as emptier than it is.
 */
export const deleteCategoriesPermanently = async (ids: string[]) => {
  let deleted = 0;

  for (const id of ids) {
    try {
      await deleteCategoryPermanently(id);
      deleted += 1;
    } catch {
      throw new Error(
        `${deleted} ${deleted === 1 ? "category" : "categories"} deleted for good, then the next one failed. Reload to see what is left.`,
      );
    }
  }

  return { deleted };
};

/** `POST /admin/comments/trash/permanent` with `{ ids }`. */
export const deleteCommentsPermanently = (ids: string[]) =>
  request<{ deleted: number }>({
    url: "/admin/comments/trash/permanent",
    method: "POST",
    data: { ids },
  });

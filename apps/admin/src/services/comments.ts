import { request, type ListMeta } from "@/lib/api";

/**
 * The author fields `GET /admin/comments` populates onto each row. Every one
 * is optional because the list must still render when a member record has been
 * removed or the join came back empty.
 */
export interface ICommentAuthor {
  _id: string;
  fullName?: string;
  username?: string;
  email?: string;
  profilePicture?: string;
}

/** The article a comment sits on, joined from its `post` reference. */
export interface ICommentArticle {
  _id: string;
  title?: string;
  slug?: string;
}

/** A comment as the admin list serialises it. */
export interface IAdminComment {
  _id: string;
  content: string;
  images?: string[];
  upVotes?: number;
  downVotes?: number;
  createdAt: string;
  updatedAt?: string;
  user?: ICommentAuthor | null;
  post?: ICommentArticle | null;
}

export interface ICommentListParams {
  page: number;
  limit: number;
  searchTerm?: string;
  /** `-createdAt` is newest first in the API's sort string. */
  sort?: string;
}

/**
 * `GET /admin/comments` (Admin): comments that are not in the trash, paged by
 * the API. The rows are the bare `data` array with `meta` beside them.
 */
export const getCommentPage = async (params: ICommentListParams) => {
  const { data, meta } = await request<IAdminComment[]>({
    url: "/admin/comments",
    method: "GET",
    params,
  });

  return { rows: data, meta: meta as ListMeta };
};

/**
 * `DELETE /admin/comments/:id` (Admin): a soft delete into the trash. The API
 * corrects the article's comment count and writes the audit entry.
 */
export const trashComment = (id: string) =>
  request<IAdminComment>({ url: `/admin/comments/${id}`, method: "DELETE" });

import { request, type ListMeta } from "@/lib/api";
import type { IArticleListParams, IBlog } from "@/types/admin";

/**
 * `GET /admin/blogs` (Admin): every article that is not in the trash,
 * published or draft, paged by the API.
 */
export const getArticlePage = async (params: IArticleListParams) => {
  const { data, meta } = await request<IBlog[]>({
    url: "/admin/blogs",
    method: "GET",
    params,
  });

  return { rows: data, meta: meta as ListMeta };
};

export const publishArticle = (id: string) =>
  request<IBlog>({ url: `/admin/blogs/${id}/publish`, method: "PATCH" });

export const trashArticle = (id: string) =>
  request<IBlog>({ url: `/admin/blogs/${id}`, method: "DELETE" });

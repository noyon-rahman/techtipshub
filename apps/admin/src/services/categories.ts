import { request } from "@/lib/api";
import type { ICategory } from "@techtipshub/shared";

export interface ICategoryListParams {
  page: number;
  limit: number;
  searchTerm?: string;
}

export interface ICategoryPayload {
  name: string;
  /** Left out when empty: the API rejects a description that is present but blank. */
  description?: string;
}

/**
 * The `data` of `GET /admin/categories`, which is not the bare row list the
 * article route sends: this one wraps its rows and the matching total.
 */
interface ICategoryListEnvelope {
  result: ICategory[];
  total: number;
}

/**
 * `GET /admin/categories` (Admin): every live category, each with the count of
 * published articles filed under it, sorted by that count then by name.
 *
 * The API pages only when `page` or `limit` arrives, so both are always sent
 * and `meta` comes back with the window the list is showing.
 */
export const getCategoryPage = async (params: ICategoryListParams) => {
  const { data, meta } = await request<ICategoryListEnvelope>({
    url: "/admin/categories",
    method: "GET",
    params,
  });

  return { rows: data.result, meta };
};

/** `POST /admin/categories` (Admin). A name already in use answers 409. */
export const createCategory = (payload: ICategoryPayload) =>
  request<ICategory>({
    url: "/admin/categories",
    method: "POST",
    data: payload,
  });

/** `PATCH /admin/categories/:id` (Admin). Renaming keeps the articles filed here. */
export const renameCategory = ({
  id,
  payload,
}: {
  id: string;
  payload: ICategoryPayload;
}) =>
  request<ICategory>({
    url: `/admin/categories/${id}`,
    method: "PATCH",
    data: payload,
  });

/**
 * `DELETE /admin/categories/:id` (Admin): a soft delete, so the row waits in
 * Trash. A category still holding a published article answers 409.
 */
export const trashCategory = (id: string) =>
  request<ICategory>({ url: `/admin/categories/${id}`, method: "DELETE" });

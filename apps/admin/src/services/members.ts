import { request, type ListMeta } from "@/lib/api";
import type { IUser } from "@/types/admin";

export interface IMemberListParams {
  page: number;
  limit: number;
  searchTerm?: string;
  /** The API stores the capitalised value, so the tab's word is mapped here. */
  status?: "Active" | "Blocked";
}

/** `GET /admin/users` (Admin): every account, paged by the API. */
export const getMemberPage = async (params: IMemberListParams) => {
  const { data, meta } = await request<IUser[]>({
    url: "/admin/users",
    method: "GET",
    params,
  });

  return { rows: data, meta: meta as ListMeta };
};

export const blockMember = (id: string) =>
  request<IUser>({ url: `/admin/users/${id}/block`, method: "PATCH" });

export const unblockMember = (id: string) =>
  request<IUser>({ url: `/admin/users/${id}/unblock`, method: "PATCH" });

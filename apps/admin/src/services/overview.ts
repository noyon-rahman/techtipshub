import { request } from "@/lib/api";
import type { IAdminOverview } from "@/types/admin";

/** `GET /admin/overview` (Admin). One call for the whole dashboard. */
export const getAdminOverview = async () => {
  const { data } = await request<IAdminOverview>({
    url: "/admin/overview",
    method: "GET",
  });

  return data;
};

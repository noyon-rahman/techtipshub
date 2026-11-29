import { request, type ListMeta } from "@/lib/api";

/**
 * The audit entry `GET /admin/logs` answers with.
 *
 * `admin` is the populated actor (`fullName`, `username`, `profilePicture`),
 * not an email or an id: the API joins it so a row can be read without a
 * second call. `summary` is the API's own sentence about the exact record, and
 * is capped at 120 characters at the source.
 */
export interface IAdminLogActor {
  _id?: string;
  fullName?: string;
  username?: string;
  profilePicture?: string;
}

export interface IAdminLogEntry {
  _id: string;
  admin?: IAdminLogActor;
  action: string;
  targetType: string;
  targetId?: string;
  summary?: string;
  meta?: Record<string, unknown>;
  createdAt: string;
  updatedAt?: string;
}

export interface IAdminLogParams {
  page: number;
  limit: number;
}

/**
 * `GET /admin/logs` (Admin): the audit trail, newest first, paged by the API.
 *
 * The service sorts on `-createdAt,-_id` itself and caps `limit` at 200, so
 * this only passes the page and the size the URL asked for.
 */
export const getLogPage = async (params: IAdminLogParams) => {
  const { data, meta } = await request<IAdminLogEntry[]>({
    url: "/admin/logs",
    method: "GET",
    params,
  });

  return { rows: data, meta: meta as ListMeta };
};

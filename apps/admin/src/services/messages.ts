import { request, type ListMeta } from "@/lib/api";

/**
 * Contact messages, as `GET /admin/messages` answers them.
 *
 * Everything nests under `data`: rows in `result`, paging beside them, and the
 * per-status counts that keep the tabs honest while paging.
 */

export type TContactStatus = "new" | "read" | "archived";

export interface IContactMessage {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
  status: TContactStatus;
  handledBy?: { _id?: string; fullName?: string; username?: string } | null;
  handledAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IContactCounts {
  new: number;
  read: number;
  archived: number;
}

export interface IMessageListParams {
  page: number;
  limit: number;
  searchTerm?: string;
  /** `all` is not sent: the screen passes `undefined`, which the API reads as every status. */
  status?: TContactStatus;
  /** Field name, `-` for newest first. The API allows the fields it documents. */
  sort?: string;
}

interface IContactPage {
  result?: IContactMessage[];
  meta?: ListMeta;
  counts?: Partial<IContactCounts>;
}

/**
 * `GET /admin/messages` (Admin): one page of the inbox plus the counts for
 * new, read and archived. A status the API did not report reads as zero rather
 * than as a missing number.
 */
export const getMessagePage = async (params: IMessageListParams) => {
  const { data } = await request<IContactPage>({
    url: "/admin/messages",
    method: "GET",
    params,
  });

  return {
    rows: data.result ?? [],
    meta: data.meta,
    counts: {
      new: data.counts?.new ?? 0,
      read: data.counts?.read ?? 0,
      archived: data.counts?.archived ?? 0,
    },
  };
};

export const getMessage = async (id: string) => {
  const { data } = await request<IContactMessage>({
    url: `/admin/messages/${id}`,
    method: "GET",
  });

  return data;
};

export const updateMessageStatus = async ({
  id,
  status,
}: {
  id: string;
  status: TContactStatus;
}) => {
  const { data } = await request<IContactMessage>({
    url: `/admin/messages/${id}/status`,
    method: "PATCH",
    data: { status },
  });

  return data;
};

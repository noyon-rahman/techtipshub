import { apiBaseUrl, request, type ListMeta } from "@/lib/api";

/**
 * Newsletter, admin side.
 *
 * Two subjects: the list of people, and the monthly issues sent to them. Every
 * call goes through `request`, so a refusal arrives as an `ApiError` carrying
 * the API's own sentence rather than as an empty list.
 *
 * The export is the exception: it answers with a CSV file, not a JSON
 * envelope, so the browser fetches it itself through `subscribersExportUrl`.
 * The session cookie travels with that navigation, and no second HTTP client
 * is needed to save the file.
 */

export type TSubscriberStatus =
  "active" | "unsubscribed" | "bounced" | "complained";

export type TSubscriberSource = "site" | "profile" | "admin";

export interface INewsletterSubscriber {
  _id: string;
  name: string;
  email: string;
  status: TSubscriberStatus;
  source: TSubscriberSource;
  consentAt: string;
  unsubscribedAt?: string | null;
  suppressedAt?: string | null;
  suppressReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface INewsletterCounts {
  active: number;
  unsubscribed: number;
  bounced: number;
  complained: number;
  total: number;
}

export interface INewsletterSubscribersParams {
  page?: number;
  limit?: number;
  status?: TSubscriberStatus | "all";
  source?: TSubscriberSource | "all";
  searchTerm?: string;
  sort?: string;
}

/**
 * `undefined`, `""` and the two words the API reads as "no filter" are left
 * out of a query string, so `/subscribers` is the whole list and never
 * `?status=all`.
 */
const cleanFilter = (params: object): Record<string, string> => {
  const out: Record<string, string> = {};

  for (const [key, raw] of Object.entries(params)) {
    const value: unknown = raw;
    if (value === undefined || value === null || value === "") continue;
    if (value === "all" || value === "none") continue;

    out[key] = String(value);
  }

  return out;
};

/**
 * The paging block, with the gaps filled from the request. A total the API did
 * not report is read as the rows it sent, rather than as a number invented
 * from the page size.
 */
const metaOf = (
  meta: Partial<ListMeta> | undefined,
  rows: number,
  params: { page?: number; limit?: number },
): ListMeta => {
  const page = meta?.page ?? params.page ?? 1;
  const limit = meta?.limit ?? params.limit ?? rows;
  const total = meta?.total ?? rows;

  return {
    page,
    limit,
    total,
    totalPages:
      meta?.totalPages ??
      (limit > 0 ? Math.max(1, Math.ceil(total / limit)) : total > 0 ? 1 : 0),
  };
};

const asCount = (value: unknown) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
};

interface ISubscriberPageBody {
  result?: INewsletterSubscriber[];
  meta?: Partial<ListMeta>;
  counts?: Partial<INewsletterCounts>;
}

/** `GET /admin/newsletter/subscribers` */
export const getSubscriberPage = async (
  params: INewsletterSubscribersParams = {},
) => {
  const { data, meta } = await request<ISubscriberPageBody>({
    url: "/admin/newsletter/subscribers",
    method: "GET",
    params: cleanFilter(params),
  });

  const rows = data.result ?? [];
  const counts = data.counts;

  return {
    rows,
    meta: metaOf(data.meta ?? meta, rows.length, params),
    counts: {
      active: asCount(counts?.active),
      unsubscribed: asCount(counts?.unsubscribed),
      bounced: asCount(counts?.bounced),
      complained: asCount(counts?.complained),
      total: asCount(counts?.total),
    } satisfies INewsletterCounts,
  };
};

/** `POST /admin/newsletter/subscribers` */
export const addSubscriber = async (payload: {
  name: string;
  email: string;
  sendWelcome: boolean;
}) => {
  const { data } = await request<INewsletterSubscriber>({
    url: "/admin/newsletter/subscribers",
    method: "POST",
    data: payload,
  });

  return data;
};

/**
 * `POST /admin/newsletter/subscribers/unsubscribe`
 *
 * The address rather than the row id: on the server this is the same act as
 * the reader's own unsubscribe link.
 */
export const removeSubscriber = async (email: string) => {
  const { data } = await request<{ email?: string; status?: string }>({
    url: "/admin/newsletter/subscribers/unsubscribe",
    method: "POST",
    data: { email },
  });

  return data;
};

/** `DELETE /admin/newsletter/subscribers/:id` */
export const deleteSubscriberPermanently = async (id: string) => {
  const { data } = await request<{ deleted?: boolean; email?: string }>({
    url: `/admin/newsletter/subscribers/${id}`,
    method: "DELETE",
  });

  return data;
};

/**
 * The CSV, as the API serves it. An anchor to this address downloads a real
 * file because the browser sends the session cookie with the navigation and
 * the API answers `Content-Disposition: attachment`.
 */
export const subscribersExportUrl = `${(apiBaseUrl ?? "").replace(/\/$/, "")}/admin/newsletter/subscribers/export`;

/* ------------------------------------------------------------ campaigns */

export type TCampaignStatus = "draft" | "sending" | "sent";

export interface ICampaignArticle {
  blog: string;
  title: string;
  href: string;
  excerpt: string;
  coverImage: string;
  category: string;
}

export interface ICampaignSummary {
  _id: string;
  subject: string;
  heading: string;
  status: TCampaignStatus;
  startedAt?: string | null;
  finishedAt?: string | null;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  createdAt: string;
}

export interface ICampaign extends ICampaignSummary {
  preview: string;
  intro: string;
  articles: ICampaignArticle[];
  createdBy?: string | null;
}

export interface ICampaignProgress {
  _id: string;
  status: TCampaignStatus;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  startedAt?: string | null;
  finishedAt?: string | null;
  remaining: number;
}

export interface ICampaignArticlePick {
  _id: string;
  title: string;
  slug?: string;
  coverImage?: string;
  category: string;
  createdAt: string;
  href: string;
}

export interface ICampaignSuggestion {
  heading: string;
  since: string | null;
  lastSubject: string | null;
  articles: ICampaignArticlePick[];
}

export type TCampaignInput = {
  subject: string;
  preview: string;
  heading: string;
  intro: string;
  articleIds: string[];
};

interface ICampaignPageBody {
  result?: ICampaignSummary[];
  meta?: Partial<ListMeta>;
}

/** `GET /admin/newsletter/campaigns` */
export const getCampaignPage = async (
  params: { page?: number; limit?: number } = {},
) => {
  const { data, meta } = await request<ICampaignPageBody>({
    url: "/admin/newsletter/campaigns",
    method: "GET",
    params: cleanFilter(params),
  });

  const rows = data.result ?? [];

  return { rows, meta: metaOf(data.meta ?? meta, rows.length, params) };
};

/** `GET /admin/newsletter/campaigns/suggestion` */
export const getCampaignSuggestion = async () => {
  const { data } = await request<ICampaignSuggestion>({
    url: "/admin/newsletter/campaigns/suggestion",
    method: "GET",
  });

  return data;
};

/** `GET /admin/newsletter/campaigns/:id` */
export const getCampaign = async (id: string) => {
  const { data } = await request<{
    campaign: ICampaign;
    progress: ICampaignProgress;
  }>({
    url: `/admin/newsletter/campaigns/${id}`,
    method: "GET",
  });

  return data;
};

/** `POST /admin/newsletter/campaigns` */
export const createCampaign = async (payload: TCampaignInput) => {
  const { data } = await request<ICampaign>({
    url: "/admin/newsletter/campaigns",
    method: "POST",
    data: payload,
  });

  return data;
};

/** `PUT /admin/newsletter/campaigns/:id` */
export const updateCampaign = async ({
  id,
  payload,
}: {
  id: string;
  payload: TCampaignInput;
}) => {
  const { data } = await request<ICampaign>({
    url: `/admin/newsletter/campaigns/${id}`,
    method: "PUT",
    data: payload,
  });

  return data;
};

/** `DELETE /admin/newsletter/campaigns/:id` */
export const deleteCampaign = async (id: string) => {
  const { data } = await request<{ deleted?: boolean }>({
    url: `/admin/newsletter/campaigns/${id}`,
    method: "DELETE",
  });

  return data;
};

/** `GET /admin/newsletter/campaigns/:id/preview` */
export const previewCampaign = async (id: string) => {
  const { data } = await request<{ html?: string; text?: string }>({
    url: `/admin/newsletter/campaigns/${id}/preview`,
    method: "GET",
  });

  return data;
};

/** `POST /admin/newsletter/campaigns/:id/test` */
export const testCampaign = async (id: string) => {
  const { data } = await request<{ sentTo?: string }>({
    url: `/admin/newsletter/campaigns/${id}/test`,
    method: "POST",
  });

  return data;
};

/**
 * `POST /admin/newsletter/campaigns/:id/start`
 *
 * No body means the whole active list; a list of ids means those subscribers,
 * and the API keeps only the ones still active.
 */
export const startCampaign = async (id: string, subscriberIds?: string[]) => {
  const { data } = await request<ICampaign>({
    url: `/admin/newsletter/campaigns/${id}/start`,
    method: "POST",
    data: subscriberIds?.length ? { subscriberIds } : undefined,
  });

  return data;
};

/** `POST /admin/newsletter/campaigns/:id/continue` */
export const continueCampaign = async (id: string) => {
  const { data } = await request<{
    sent?: number;
    failed?: number;
    finished?: string[];
    progress?: ICampaignProgress;
  }>({
    url: `/admin/newsletter/campaigns/${id}/continue`,
    method: "POST",
  });

  return data;
};

/** `GET /admin/newsletter/campaigns/:id/progress` */
export const getCampaignProgress = async (id: string) => {
  const { data } = await request<ICampaignProgress>({
    url: `/admin/newsletter/campaigns/${id}/progress`,
    method: "GET",
  });

  return data;
};

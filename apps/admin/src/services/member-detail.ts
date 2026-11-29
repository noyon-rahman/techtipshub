import { ApiError, request } from "@/lib/api";
import type { IBlog, IUser } from "@/types/admin";

/** Rows shown in the two follow lists; the card says how many more there are. */
export const MEMBER_PEOPLE_LIMIT = 6;

/** Rows shown under "Latest articles". */
export const MEMBER_ARTICLE_LIMIT = 8;

interface IFollowRow {
  follower?: IPersonRow;
  following?: IPersonRow;
}

/** The fields the follow endpoints populate, as the detail screen reads them. */
export interface IPersonRow {
  _id: string;
  fullName?: string;
  username?: string;
  profilePicture?: string;
}

export interface IPeoplePage {
  rows: IPersonRow[];
  total?: number;
}

export interface IMemberArticlePage {
  result: IBlog[];
  total?: number;
  /** Distinguishes "the request failed" from "this member wrote none". */
  failed: boolean;
}

/**
 * `GET /admin/users/:id` (Admin): one live member, whatever page of the list
 * they sit on. A deleted account answers 404 because the trash is the only
 * view that opts out of the soft delete, so `undefined` means "no such
 * member" and every other failure throws.
 */
export const getMember = async (
  memberId: string,
): Promise<IUser | undefined> => {
  try {
    const { data } = await request<IUser>({
      url: `/admin/users/${memberId}`,
      method: "GET",
    });

    return data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }
};

/** `PATCH /admin/users/:id/make-admin` (Admin). */
export const makeMemberAdmin = (id: string) =>
  request<IUser>({ url: `/admin/users/${id}/make-admin`, method: "PATCH" });

/** `DELETE /admin/users/:id` (Admin): the login moves to the trash. */
export const deleteMemberAccount = (id: string) =>
  request<IUser>({ url: `/admin/users/${id}`, method: "DELETE" });

/** `POST /admin/users/:id/resend-verification` (Admin). */
export const resendMemberVerification = (id: string) =>
  request<{ email?: string }>({
    url: `/admin/users/${id}/resend-verification`,
    method: "POST",
  });

/**
 * `PATCH /admin/users/:id` (Admin). The body is multipart: `data` holds the
 * JSON of the fields being changed and `image` carries a new photo. The
 * browser sets the boundary, so no Content-Type is sent by hand.
 */
export const updateMemberProfile = (id: string, payload: FormData) =>
  request<IUser>({ url: `/admin/users/${id}`, method: "PATCH", data: payload });

/**
 * `GET /blogs/users/:id`: a member's newest published articles and their
 * published total. A failed request is a result flag, not a throw, so the card
 * shows an error with a retry instead of the empty state a new member gets.
 */
export const getMemberArticles = async (
  memberId: string,
): Promise<IMemberArticlePage> => {
  try {
    const { data, meta } = await request<IBlog[]>({
      url: `/blogs/users/${memberId}`,
      method: "GET",
      params: { page: 1, limit: MEMBER_ARTICLE_LIMIT },
    });

    return { result: data, total: meta?.total ?? data.length, failed: false };
  } catch {
    return { result: [], total: 0, failed: true };
  }
};

/** `GET /users/:id/followers`, whose rows wrap the account as `{ follower }`. */
export const getMemberFollowers = async (
  memberId: string,
): Promise<IPeoplePage> => {
  const { data, meta } = await request<IFollowRow[]>({
    url: `/users/${memberId}/followers`,
    method: "GET",
    params: { page: 1, limit: MEMBER_PEOPLE_LIMIT },
  });

  return {
    rows: data.flatMap((row) => (row.follower ? [row.follower] : [])),
    total: meta?.total,
  };
};

/** `GET /users/:id/following`, whose rows wrap the account as `{ following }`. */
export const getMemberFollowing = async (
  memberId: string,
): Promise<IPeoplePage> => {
  const { data, meta } = await request<IFollowRow[]>({
    url: `/users/${memberId}/following`,
    method: "GET",
    params: { page: 1, limit: MEMBER_PEOPLE_LIMIT },
  });

  return {
    rows: data.flatMap((row) => (row.following ? [row.following] : [])),
    total: meta?.total,
  };
};

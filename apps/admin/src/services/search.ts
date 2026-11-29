import { request } from "@/lib/api";

/**
 * `GET /admin/search?q=` (Admin), the palette's data source.
 *
 * The answer is the API's usual `{ data }` envelope, and `request` unwraps it
 * once, so the hook hands the palette `{ data: { blogs, members, categories } }`
 * in the same shape the site's service returned.
 */
export interface IAdminSearchBlog {
  _id?: string;
  title?: string;
  slug?: string;
}

export interface IAdminSearchMember {
  _id?: string;
  fullName?: string;
  username?: string;
  email?: string;
  profilePicture?: string;
}

export interface IAdminSearchCategory {
  _id?: string;
  name?: string;
}

export interface IAdminSearchPayload {
  blogs?: IAdminSearchBlog[];
  members?: IAdminSearchMember[];
  categories?: IAdminSearchCategory[];
}

export const searchAdmin = async (query: string) =>
  request<IAdminSearchPayload>({
    url: "/admin/search",
    method: "GET",
    params: { q: query },
  });

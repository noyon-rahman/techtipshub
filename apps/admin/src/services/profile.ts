import type { AxiosRequestConfig } from "axios";
import { ApiError, request, type ListMeta } from "@/lib/api";
import type {
  IBlog,
  ICategory,
  IReaderInterests,
  IUser,
  IUsernameAvailability,
  IUsernameChangeState,
  TSocialLink,
} from "@techtipshub/shared";

/**
 * The signed-in admin's own account.
 *
 * Everything here is a shared user route rather than an `/admin` one: the
 * profile describes whoever holds the session, so the API reads the account
 * from the request and no screen has to name an id.
 *
 * The API answers a success as `{ data, meta? }` and a refusal as
 * `{ error: { message } }`; the screens were written against the older
 * `{ success, message, data }` shape, so both readings are folded into it here
 * and no component has to know which contract a route uses.
 */

export interface IProfileBody<T> {
  success: boolean;
  message?: string;
  data?: T;
  meta?: ListMeta;
}

/**
 * One size limit for the profile photo, matching the site's other uploads.
 * The picker and the request share it so a file cannot be refused later by a
 * limit the person was never told about.
 */
export const IMAGE_MAX_BYTES = 4 * 1024 * 1024;

export const imageTooLargeMessage = (label: "profile photo" | "avatar") =>
  `That ${label} is too large. Use an image under 4 MB.`;

const fallbackMessage = (error: unknown, fallback: string) =>
  error instanceof ApiError ? error.message : fallback;

const read = async <T>(
  config: AxiosRequestConfig,
  fallback: string,
): Promise<IProfileBody<T>> => {
  try {
    const { data, meta } = await request<T>(config);

    return { success: true, data, meta };
  } catch (error) {
    return { success: false, message: fallbackMessage(error, fallback) };
  }
};

/** The full account record. The session answer carries only a summary. */
export const readProfile = () =>
  read<IUser>({ url: "/auth/me", method: "GET" }, "Your profile did not load.");

/**
 * `PATCH /users/update-profile`: the fields, and the photo when one was picked.
 *
 * `data` holds the JSON and `image` the file, which is why the request is
 * multipart even when no photo changed.
 */
export const updateProfile = (formData: FormData) =>
  read<IUser>(
    {
      url: "/users/update-profile",
      method: "PATCH",
      data: formData,
      headers: { "Content-Type": "multipart/form-data" },
    },
    "Your profile was not saved. Check your connection and try again.",
  );

/** `PUT /users/profile/update-social-links`: the whole list, in one write. */
export const updateSocialLinks = (socialLinks: TSocialLink[]) =>
  read<IUser>(
    {
      url: "/users/profile/update-social-links",
      method: "PUT",
      data: { socialLinks },
    },
    "Your profile was saved, but the links were not. Save again to retry them.",
  );

/** The handle lock, as the API holds it. Never guessed from a browser clock. */
export const readUsernameState = () =>
  read<IUsernameChangeState>(
    { url: "/users/username/state", method: "GET" },
    "Your username did not load.",
  );

export const checkUsernameAvailability = (username: string) =>
  read<IUsernameAvailability>(
    {
      url: "/users/username/availability",
      method: "GET",
      params: { username },
    },
    "That name could not be checked.",
  );

/** The handle saves by itself, through the same profile route. */
export const changeUsername = (username: string) =>
  read<IUsernameChangeState>(
    {
      url: "/users/update-profile",
      method: "PATCH",
      data: { username },
    },
    "Your username was not changed.",
  );

export const readInterests = () =>
  read<IReaderInterests>(
    { url: "/users/interests", method: "GET" },
    "Interests did not load.",
  );

export const saveInterests = (interests: string[]) =>
  read<IReaderInterests>(
    { url: "/users/interests", method: "PUT", data: { interests } },
    "Your interests were not saved.",
  );

export interface IMembership {
  success: boolean;
  subscribed: boolean;
  status: string | null;
  message: string;
}

/** Whether the account's own address is on the newsletter list. */
export const readNewsletterMembership = async (): Promise<IMembership> => {
  try {
    const { data } = await request<{
      subscribed: boolean;
      status: string | null;
    }>({ url: "/newsletter/membership", method: "GET" });

    return {
      success: true,
      subscribed: Boolean(data.subscribed),
      status: data.status ?? null,
      message: "",
    };
  } catch (error) {
    return {
      success: false,
      subscribed: false,
      status: null,
      message: fallbackMessage(error, "Your newsletter setting did not load."),
    };
  }
};

/**
 * Moving the switch. A success answers with no copy: the switch's own sentence
 * is what the member sees, the same as the site's profile.
 */
export const saveNewsletterMembership = async (
  subscribed: boolean,
): Promise<{ success: boolean; message: string }> => {
  try {
    await request({
      url: "/newsletter/membership",
      method: "PUT",
      data: { subscribed },
    });

    return { success: true, message: "" };
  } catch (error) {
    return {
      success: false,
      message: fallbackMessage(error, "Your newsletter setting was not saved."),
    };
  }
};

/** A member's published articles, newest first. Public, so no session needed. */
export const getBlogsByUserId = (
  userId: string,
  params?: Record<string, string>,
) =>
  read<IBlog[]>(
    { url: `/blogs/users/${userId}`, method: "GET", params },
    "Your articles did not load.",
  );

/** The topics a reader can pick from, with their published counts. */
export const getCategoryList = async (): Promise<ICategory[]> => {
  const { data } = await request<ICategory[]>({
    url: "/categories",
    method: "GET",
    // The picker shows the whole list, so it asks past the public page default.
    params: { limit: 100 },
  });

  return Array.isArray(data) ? data : [];
};

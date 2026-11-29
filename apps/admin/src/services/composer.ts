import { ApiError, request } from "@/lib/api";
import { COVER_TOO_LARGE } from "@/lib/upload-limits";
import { downscaleImage } from "@/components/screens/composer/image-downscale";
import type { IBlog, ICategory, IUser } from "@techtipshub/shared";

/**
 * The calls the article composer and the article editor make.
 *
 * Everything here answers through `request`, so a failure arrives as an
 * `ApiError` carrying the API's own sentence and status.
 */

/** A cover that is stored and owned by the API, not yet published. */
export interface ICoverAsset {
  url: string;
  publicId: string;
}

const UPLOAD_FAILED = "The upload did not finish. Try again.";
const SIGNED_OUT = "Your session ended. Sign in again to change the cover.";

/**
 * Multipart writes carry no `Content-Type` of their own.
 *
 * The shared client defaults to JSON, and axios serialises a `FormData` body
 * to JSON whenever that header is present. `false` tells axios to leave the
 * header out, which is what lets the browser add the multipart boundary the
 * API needs.
 */
const MULTIPART_NO_CONTENT_TYPE = false;

/**
 * What to tell the author when the upload is refused.
 *
 * The API's own sentence is used where it names something the author can act
 * on (a lost session, an oversized file); the rest are the API's path failing,
 * which the author can only answer by trying again.
 */
const describeUploadFailure = (error: unknown) => {
  const status = error instanceof ApiError ? error.status : undefined;

  if (status === 413) return COVER_TOO_LARGE;
  if (status === 401) return SIGNED_OUT;
  // 429 and 403 carry a reason worth repeating; 400 and 5xx are ours to fix,
  // and the API's wording for them ("Cloudinary upload failed") says nothing.
  if (status === 429 || status === 403) {
    return error instanceof ApiError && error.message
      ? error.message
      : UPLOAD_FAILED;
  }
  return UPLOAD_FAILED;
};

/**
 * Uploads a cover and returns what the article will point at.
 *
 * The file is shrunk first (see `downscaleImage`): the author waits through
 * this upload, and a 1600 px copy of a phone photo is a fraction of the bytes.
 * `onProgress` reads `null` once the body is out and only the API's Cloudinary
 * call is left, so the strip can say "finishing" instead of sitting at 100%.
 */
export const uploadCover = async (
  file: File,
  onProgress?: (fraction: number | null) => void,
): Promise<ICoverAsset> => {
  const reduced = await downscaleImage(file);
  const form = new FormData();
  form.append("image", reduced, reduced.name || "cover.jpg");

  let asset: Partial<ICoverAsset>;

  try {
    const { data } = await request<Partial<ICoverAsset>>({
      url: "/uploads/cover",
      method: "POST",
      data: form,
      headers: { "Content-Type": MULTIPART_NO_CONTENT_TYPE },
      onUploadProgress: (event) => {
        if (!event.total) return;
        onProgress?.(Math.min(1, event.loaded / event.total));
      },
    });
    asset = data;
  } catch (error) {
    throw new ApiError(describeUploadFailure(error));
  }

  if (!asset?.url || !asset.publicId) {
    // A 200 without a URL is the API and the panel disagreeing about the
    // shape, not something the author did.
    throw new ApiError(UPLOAD_FAILED);
  }

  onProgress?.(null);
  return { url: asset.url, publicId: asset.publicId };
};

/**
 * Deletes an asset this browser uploaded and never published.
 *
 * Never throws and never toasts: it runs while the author is replacing a cover
 * or leaving the composer, and a failure there is not theirs to answer. An
 * expired session skips the delete, because the API refuses it and the leave
 * the author is already making matters more than one orphaned image.
 */
export const deleteCoverAsset = async (publicId: string): Promise<void> => {
  try {
    await request<unknown>({
      url: "/uploads/asset",
      method: "DELETE",
      data: { publicId },
    });
  } catch {
    // Expired session, offline, or already gone: the asset is left in
    // Cloudinary, which is the acceptable outcome.
  }
};

/**
 * `POST /admin/blogs` (Admin) -> the stored article.
 *
 * An article written on someone's behalf. The body is multipart: `image` when
 * a cover file was picked, and `data` carrying the article JSON, whose
 * `userId` names the member whose byline it has and whose `publish` decides
 * whether it goes live now or waits in that member's list as a draft.
 */
export const createAdminArticle = (payload: FormData) =>
  request<IBlog>({
    url: "/admin/blogs",
    method: "POST",
    data: payload,
    headers: { "Content-Type": MULTIPART_NO_CONTENT_TYPE },
  });

/**
 * `PUT /admin/blogs/:id` (Admin), multipart.
 *
 * Appending the file is what tells the API to replace the stored cover;
 * omitting it leaves the current one alone.
 */
export const updateAdminArticle = ({
  id,
  payload,
}: {
  id: string;
  payload: FormData;
}) =>
  request<IBlog>({
    url: `/admin/blogs/${id}`,
    method: "PUT",
    data: payload,
    headers: { "Content-Type": MULTIPART_NO_CONTENT_TYPE },
  });

/**
 * `GET /admin/blogs/:id` (Admin) -> the article.
 *
 * The editor reads through the admin route, so opening it does not count as a
 * reader's view.
 */
export const getAdminArticle = (id: string) =>
  request<IBlog>({ url: `/admin/blogs/${id}`, method: "GET" });

/**
 * Every category, for a picker that has to show loading and failure states.
 *
 * The public list pages at ten by default, and a picker that silently cut the
 * list there would hide categories the author can see on the site. The bound
 * is the API's own page ceiling.
 */
export const getCategoryList = async (): Promise<ICategory[]> => {
  const { data } = await request<ICategory[]>({
    url: "/categories",
    method: "GET",
    params: { limit: 100 },
  });

  return data;
};

/**
 * `GET /admin/users`, searched on the server.
 *
 * The member list is paged, so typing a name finds a member on page 40 as
 * easily as one on page 1; filtering a page in the browser would not.
 */
export const searchActiveMembers = async ({
  limit,
  searchTerm,
}: {
  limit: number;
  searchTerm?: string;
}): Promise<IUser[]> => {
  const { data } = await request<IUser[]>({
    url: "/admin/users",
    method: "GET",
    params: { limit, searchTerm, status: "Active" },
  });

  return data;
};

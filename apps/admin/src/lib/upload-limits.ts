/**
 * One size limit for every image the panel uploads.
 *
 * The API stores covers in Cloudinary behind a multipart upload, and the
 * number has to cover the multipart envelope as well as the file: boundaries,
 * the article JSON, the part names. 4 MB leaves about half a megabyte for
 * that.
 *
 * Free of React imports so the pickers, the pre-save check and the upload
 * service can all read it.
 */
export const IMAGE_MAX_BYTES = 4 * 1024 * 1024;

/** The same limit for an article's cover, named for the place it applies. */
export const COVER_MAX_BYTES = IMAGE_MAX_BYTES;

/**
 * The wording for a file that is too big.
 *
 * Shared rather than repeated so the pickers, the pre-publish check and the
 * upload's 413 answer cannot drift into different phrasings.
 */
export const COVER_TOO_LARGE =
  "That cover is too large. Use an image under 4 MB.";

/**
 * The wording for an article body past the cap. The cover is uploaded on its
 * own, so an author told this one has only the article to shorten.
 */
export const ARTICLE_TOO_LARGE =
  "This article is too large to publish. Shorten it.";

export const tooLargeForCoverUpload = (sizeBytes: number): boolean =>
  sizeBytes > COVER_MAX_BYTES;

import { z } from "zod";

export const COMMENT_MAX_LENGTH = 2000;

const objectId = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid comment reference");

const content = z
  .string({ error: "Content is required" })
  .trim()
  .min(1, "Content cannot be empty")
  .max(
    COMMENT_MAX_LENGTH,
    `Comments are limited to ${COMMENT_MAX_LENGTH} characters`,
  );

const commentOnBlog = z.object({
  content,
  images: z.array(z.string()).max(4).optional(),
  /** The comment being replied to, top-level or a reply. */
  parent: objectId.optional(),
});

const updateComment = z
  .object({
    content: content.optional(),
    images: z.array(z.string()).max(4).optional(),
  })
  .strict();

export const commentValidationSchema = {
  commentOnBlog,
  updateComment,
};

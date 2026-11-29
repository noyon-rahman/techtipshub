/**
 * Articles hooks.
 *
 * useAdminBlogs({ page?, limit?, searchTerm?, sort?, category?, author?, status? })
 *   -> { rows: IBlog[], meta, isLoading, isFetching, isError, error, refetch, data }
 *
 * useTrashedBlogs({ page?, limit?, searchTerm? })
 *   -> same shape, from `GET /admin/blogs/trash`.
 *
 * useTrashCounts() -> data: { blogs?, users? }
 *
 * Mutations: useDeleteAdminBlog(), useDeleteAdminBlogPermanently(),
 * useDeleteAdminBlogsInBulk(), useDeleteAdminBlogsPermanentlyInBulk(),
 * useRestoreTrashedBlog(), useCreateAdminBlog(), usePublishAdminBlog().
 */
import {
  createAdminBlog,
  deleteAdminBlog,
  deleteAdminBlogPermanently,
  deleteAdminBlogsInBulk,
  deleteAdminBlogsPermanentlyInBulk,
  publishAdminBlog,
  readBlogPage,
} from "@/services/admin/blogs";
import type { IAdminBlogsParams, IAdminTrashParams } from "@/types/admin.type";
import type { IBlog } from "@/types";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  keepPreviousData,
  toAdminList,
  type IAdminList,
  type IAdminListResult,
} from "./admin-list";
import {
  adminBlogsOptions,
  adminTrashedBlogsOptions,
  adminTrashCountsOptions,
} from "@/queries/admin";
import { blogKeys, trashKeys } from "@/queries/keys";

/** The restore mutation is one implementation, in `admin-trash.ts`. */
export { useRestoreBlog as useRestoreTrashedBlog } from "./admin-trash";

export const ADMIN_BLOG_PAGE_SIZE = 10;

export type TAdminBlogParams = IAdminBlogsParams;
export type TTrashedBlogParams = IAdminTrashParams;

export const useAdminBlogs = (
  params: TAdminBlogParams = {},
): IAdminList<IBlog, IAdminListResult<IBlog>> => {
  const page = params.page ?? 1;
  const limit = params.limit ?? ADMIN_BLOG_PAGE_SIZE;
  const normalised: TAdminBlogParams = {
    page,
    limit,
    searchTerm: params.searchTerm || undefined,
    sort: params.sort || undefined,
    category: params.category || undefined,
    author: params.author || undefined,
    status: params.status || undefined,
  };

  const query = useQuery({
    ...adminBlogsOptions(normalised),
    select: (raw) => {
      const { rows, meta } = readBlogPage(raw, normalised);
      return { rows, meta, raw };
    },
    placeholderData: keepPreviousData,
  });

  return toAdminList(query);
};

export const useTrashedBlogs = (
  params: TTrashedBlogParams = {},
): IAdminList<IBlog, IAdminListResult<IBlog>> => {
  const page = params.page ?? 1;
  const limit = params.limit ?? ADMIN_BLOG_PAGE_SIZE;
  const normalised: TTrashedBlogParams = {
    page,
    limit,
    searchTerm: params.searchTerm || undefined,
    category: params.category || undefined,
    sort: params.sort || undefined,
  };

  const query = useQuery({
    ...adminTrashedBlogsOptions(normalised),
    select: (raw) => {
      const { rows, meta } = readBlogPage(raw, normalised);
      return { rows, meta, raw };
    },
    placeholderData: keepPreviousData,
  });

  return toAdminList(query);
};

/** Tab badges for the trash screen; a missing count shows no number. */
export const useTrashCounts = () => useQuery(adminTrashCountsOptions());

/** Moves an article to the trash; refreshes the list and both badges. */
export const useDeleteAdminBlog = () => {
  const queryClient = useQueryClient();

  return useMutation<
    any,
    Error,
    { id: string; reason?: string; onDeleted?: () => void }
  >({
    mutationKey: ["ADMIN_DELETE_BLOG"],
    mutationFn: async ({ id, reason }) => await deleteAdminBlog(id, reason),
    onSuccess: (data, variables) => {
      if (data?.success === false) {
        toast.error(data?.message || "The article could not be deleted.", {
          id: "admin-delete-blog",
        });
        return;
      }

      toast.success("Article moved to Trash.", { id: "admin-delete-blog" });

      queryClient.invalidateQueries({ queryKey: blogKeys.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.blogs.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
      variables.onDeleted?.();
    },
    onError: (error) => {
      toast.error(error?.message || "The article could not be deleted.", {
        id: "admin-delete-blog",
      });
    },
  });
};

/** Erases a trashed article for good; refreshes the trash and both badges. */
export const useDeleteAdminBlogPermanently = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: string; onDeleted?: () => void }>({
    mutationKey: ["ADMIN_DELETE_BLOG_PERMANENT"],
    mutationFn: async ({ id }) => await deleteAdminBlogPermanently(id),
    onSuccess: (data, variables) => {
      if (data?.success === false) {
        toast.error(data?.message || "The article could not be deleted.", {
          id: "admin-delete-blog-permanent",
        });
        return;
      }

      toast.success("Article deleted for good.", {
        id: "admin-delete-blog-permanent",
      });

      queryClient.invalidateQueries({ queryKey: trashKeys.blogs.all() });
      queryClient.invalidateQueries({ queryKey: blogKeys.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
      variables.onDeleted?.();
    },
    onError: (error) => {
      toast.error(error?.message || "The article could not be deleted.", {
        id: "admin-delete-blog-permanent",
      });
    },
  });
};

export const useCreateAdminBlog = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, FormData>({
    mutationKey: ["ADMIN_CREATE_BLOG"],
    mutationFn: async (payload) => await createAdminBlog(payload),
    onSuccess: (data) => {
      if (data?.success === false) {
        toast.error(data?.message || "The article could not be saved.", {
          id: "admin-create-blog",
        });
        return;
      }

      queryClient.invalidateQueries({ queryKey: blogKeys.all() });
    },
  });
};

export const useDeleteAdminBlogsInBulk = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string[]>({
    mutationKey: ["ADMIN_DELETE_BLOGS_BULK"],
    mutationFn: async (ids) => await deleteAdminBlogsInBulk(ids),
    onSuccess: (data) => {
      const deleted = Number(data?.data?.deleted ?? 0);
      const skipped = Number(data?.data?.skipped ?? 0);

      toast.success(
        `${deleted} ${deleted === 1 ? "article" : "articles"} moved to Trash${
          skipped > 0 ? `. ${skipped} were already there.` : "."
        }`,
        { id: "admin-delete-blogs-bulk" },
      );

      queryClient.invalidateQueries({ queryKey: blogKeys.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.blogs.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
    },
    onError: (error) => {
      toast.error(error.message, { id: "admin-delete-blogs-bulk" });
    },
  });
};

/** Erases picked trashed articles for good. */
export const useDeleteAdminBlogsPermanentlyInBulk = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string[]>({
    mutationKey: ["ADMIN_DELETE_BLOGS_PERMANENT_BULK"],
    mutationFn: async (ids) => await deleteAdminBlogsPermanentlyInBulk(ids),
    onSuccess: (data) => {
      const deleted = Number(data?.data?.deleted ?? 0);

      toast.success(
        `${deleted} ${deleted === 1 ? "article" : "articles"} deleted for good.`,
        { id: "admin-delete-blogs-permanent-bulk" },
      );

      queryClient.invalidateQueries({ queryKey: blogKeys.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.blogs.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
    },
    onError: (error) => {
      toast.error(error.message, { id: "admin-delete-blogs-permanent-bulk" });
    },
  });
};

/** Takes a draft live under its author's byline. */
export const usePublishAdminBlog = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: string; onPublished?: () => void }>({
    mutationKey: ["ADMIN_PUBLISH_BLOG"],
    mutationFn: async ({ id }) => await publishAdminBlog(id),
    onSuccess: (data, variables) => {
      if (data?.success === false) {
        toast.error(data?.message || "The draft could not be published.", {
          id: "admin-publish-blog",
        });
        return;
      }

      toast.success(
        data?.message || "Draft published. Readers can open it now.",
        { id: "admin-publish-blog" },
      );

      queryClient.invalidateQueries({ queryKey: blogKeys.all() });
      variables.onPublished?.();
    },
    onError: (error) => {
      toast.error(error?.message || "The draft could not be published.", {
        id: "admin-publish-blog",
      });
    },
  });
};

/**
 * Trash hooks.
 *
 * useTrashedUsers({ page?, limit?, searchTerm? })
 *   -> { data: <API envelope>, rows: ITrashedUser[], meta, isLoading,
 *        isFetching, isError, refetch }
 *
 * useTrashedBlogs lives in `admin-blogs.ts`.
 *
 * useTrashedUserCount() -> data: number | undefined   (member tab badge)
 * useTrashCounts()      -> data: { blogs?, users? }   (both tab badges)
 *
 * Mutations: useRestoreUser(), useRestoreBlog(), useDeleteUserPermanently(),
 * useDeleteUsersInBulk(), useDeleteUsersPermanentlyInBulk().
 */
import {
  deleteUserPermanently,
  deleteUsersInBulk,
  deleteUsersPermanentlyInBulk,
  readTrashedUserPage,
  restoreBlog,
  restoreUser,
  type ITrashParams,
} from "@/services/admin/trash";
import type { IAdminTrashParams, ITrashedUser } from "@/types/admin.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  keepPreviousData,
  toAdminList,
  type IAdminList,
  type IAdminListResult,
} from "./admin-list";
import {
  adminTrashedMembersOptions,
  adminTrashedUserCountOptions,
  adminTrashCountsOptions,
} from "@/queries/admin";
import { blogKeys, memberKeys, trashKeys } from "@/queries/keys";

export const TRASH_PAGE_SIZE = 10;

export type { ITrashParams };
export type TTrashedUserParams = IAdminTrashParams;

export { useTrashedBlogs } from "./admin-blogs";

export const useTrashedUsers = (
  params: TTrashedUserParams = {},
): IAdminList<ITrashedUser, IAdminListResult<ITrashedUser>> => {
  const page = params.page ?? 1;
  const limit = params.limit ?? TRASH_PAGE_SIZE;
  const normalised: TTrashedUserParams = {
    page,
    limit,
    searchTerm: params.searchTerm || undefined,
  };

  const query = useQuery({
    ...adminTrashedMembersOptions(normalised),
    select: (raw) => {
      const { rows, meta } = readTrashedUserPage(raw, normalised);
      return { rows, meta, raw };
    },
    placeholderData: keepPreviousData,
  });

  return toAdminList(query);
};

export const useTrashedUserCount = () =>
  useQuery(adminTrashedUserCountOptions());

export const useRestoreUser = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string>({
    mutationKey: ["RESTORE_USER"],
    mutationFn: async (id) => await restoreUser(id),
    onSuccess: (data) => {
      if (data?.success) {
        toast.success("Member restored.", { id: "restore-user" });
      } else if (data?.message) {
        toast.error(data.message, { id: "restore-user" });
      }
      queryClient.invalidateQueries({ queryKey: trashKeys.members.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
      queryClient.invalidateQueries({ queryKey: trashKeys.userCount() });
      queryClient.invalidateQueries({ queryKey: memberKeys.all() });
    },
    onError: (error) => {
      toast.error(error?.message || "The member could not be restored", {
        id: "restore-user-error",
      });
    },
  });
};

/** Erases a trashed member for good; refreshes the trash and both badges. */
export const useDeleteUserPermanently = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string>({
    mutationKey: ["DELETE_USER_PERMANENT"],
    mutationFn: async (id) => await deleteUserPermanently(id),
    onSuccess: (data) => {
      if (data?.success === false) {
        toast.error(data?.message || "The member could not be deleted.", {
          id: "delete-user-permanent",
        });
        return;
      }

      toast.success("Member deleted for good.", { id: "delete-user-permanent" });

      queryClient.invalidateQueries({ queryKey: trashKeys.members.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
      queryClient.invalidateQueries({ queryKey: trashKeys.userCount() });
      queryClient.invalidateQueries({ queryKey: memberKeys.all() });
    },
    onError: (error) => {
      toast.error(error?.message || "The member could not be deleted.", {
        id: "delete-user-permanent",
      });
    },
  });
};

export const useDeleteUsersInBulk = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string[]>({
    mutationKey: ["DELETE_USERS_BULK"],
    mutationFn: async (ids) => await deleteUsersInBulk(ids),
    onSuccess: (data) => {
      const deleted = Number(data?.data?.deleted ?? 0);
      const skipped = Number(data?.data?.skipped ?? 0);

      toast.success(
        `${deleted} ${deleted === 1 ? "member" : "members"} moved to Trash${
          skipped > 0 ? `. ${skipped} were already there.` : "."
        }`,
        { id: "delete-users-bulk" },
      );

      queryClient.invalidateQueries({ queryKey: trashKeys.members.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
      queryClient.invalidateQueries({ queryKey: trashKeys.userCount() });
      queryClient.invalidateQueries({ queryKey: memberKeys.all() });
      queryClient.invalidateQueries({ queryKey: blogKeys.all() });
    },
    onError: (error) => {
      toast.error(error?.message || "The members could not be deleted.", {
        id: "delete-users-bulk",
      });
    },
  });
};

/** Erases picked trashed members for good. */
export const useDeleteUsersPermanentlyInBulk = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string[]>({
    mutationKey: ["DELETE_USERS_PERMANENT_BULK"],
    mutationFn: async (ids) => await deleteUsersPermanentlyInBulk(ids),
    onSuccess: (data) => {
      const deleted = Number(data?.data?.deleted ?? 0);

      toast.success(
        `${deleted} ${deleted === 1 ? "member" : "members"} deleted for good.`,
        { id: "delete-users-permanent-bulk" },
      );

      queryClient.invalidateQueries({ queryKey: trashKeys.members.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
      queryClient.invalidateQueries({ queryKey: trashKeys.userCount() });
      queryClient.invalidateQueries({ queryKey: memberKeys.all() });
    },
    onError: (error) => {
      toast.error(error?.message || "The members could not be deleted.", {
        id: "delete-users-permanent-bulk",
      });
    },
  });
};

export const useRestoreBlog = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string>({
    mutationKey: ["RESTORE_BLOG"],
    mutationFn: async (id) => await restoreBlog(id),
    onSuccess: (data) => {
      if (data?.success) {
        toast.success("Article restored.", { id: "restore-blog" });
      } else if (data?.message) {
        toast.error(data.message, { id: "restore-blog" });
      }
      queryClient.invalidateQueries({ queryKey: trashKeys.blogs.all() });
      queryClient.invalidateQueries({ queryKey: blogKeys.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
    },
    onError: (error) => {
      toast.error(error?.message || "The article could not be restored", {
        id: "restore-blog-error",
      });
    },
  });
};

/** Re-export so the trash screen only needs one import. */
export const useTrashCounts = () => useQuery(adminTrashCountsOptions());

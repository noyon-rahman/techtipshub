/**
 * Category hooks.
 *
 * useAdminCategories({ searchTerm? })
 *   -> { data, rows, total, isLoading, isFetching, isError, refetch }
 *
 * Mutations: useCreateCategory(), useUpdateCategory(), useDeleteCategory(),
 * useDeleteCategoriesInBulk(), useTrashedCategories(), useRestoreCategory(),
 * useDeleteCategoryPermanently().
 */
import {
  createCategory,
  deleteCategoriesInBulk,
  deleteCategoriesPermanentlyInBulk,
  deleteCategory,
  getTrashedCategories,
  readCategoryList,
  restoreCategory,
  updateCategory,
  type ICategoryPayload,
} from "@/services/admin/categories";
import { readRows } from "@/services/admin/shared";
import type {
  IAdminCategoriesParams,
  IAdminCategory,
} from "@/types/admin.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  keepPreviousData,
  toAdminList,
  type IAdminList,
  type IAdminListResult,
} from "./admin-list";
import { adminCategoriesOptions } from "@/queries/admin";
import { categoryKeys, trashKeys } from "@/queries/keys";

export type TAdminCategoriesParams = IAdminCategoriesParams;

type TCategoryListResult = IAdminListResult<IAdminCategory> & { total: number };

export const useAdminCategories = (
  params: TAdminCategoriesParams = {},
): IAdminList<IAdminCategory, TCategoryListResult> & { total: number } => {
  const normalised = { searchTerm: params.searchTerm || undefined };

  const query = useQuery({
    ...adminCategoriesOptions(normalised),
    select: (raw) => {
      const { rows, total } = readCategoryList(raw);
      return {
        rows,
        total,
        meta: { page: 1, limit: total, total, totalPages: total > 0 ? 1 : 0 },
        raw,
      };
    },
    placeholderData: keepPreviousData,
  });

  const list = toAdminList<IAdminCategory, TCategoryListResult>(query);

  return { ...list, total: query.data?.total ?? 0 };
};

export const useCreateCategory = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, ICategoryPayload>({
    mutationKey: ["CREATE_CATEGORY"],
    mutationFn: async (payload) => await createCategory(payload),
    onSuccess: (data) => {
      if (data?.success) {
        toast.success(data?.message || "Category created", {
          id: "create-category",
        });
        queryClient.invalidateQueries({ queryKey: categoryKeys.all() });
      }
    },
    onError: (error) => {
      toast.error(error?.message || "The category could not be created", {
        id: "create-category-error",
      });
    },
  });
};

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: string; payload: ICategoryPayload }>({
    mutationKey: ["UPDATE_CATEGORY"],
    mutationFn: async (payload) => await updateCategory(payload),
    onSuccess: (data) => {
      if (data?.success) {
        toast.success(data?.message || "Category updated", {
          id: "update-category",
        });
        queryClient.invalidateQueries({ queryKey: categoryKeys.all() });
      }
    },
    onError: (error) => {
      toast.error(error?.message || "The category could not be updated", {
        id: "update-category-error",
      });
    },
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string>({
    mutationKey: ["DELETE_CATEGORY"],
    mutationFn: async (id) => await deleteCategory(id),
    onSuccess: (data) => {
      if (data?.success) {
        toast.success(data?.message || "Category deleted", {
          id: "delete-category",
        });
        queryClient.invalidateQueries({ queryKey: categoryKeys.all() });
      } else if (data?.message) {
        toast.error(data.message, { id: "delete-category" });
      }
    },
    onError: (error) => {
      toast.error(error?.message || "The category could not be deleted", {
        id: "delete-category-error",
      });
    },
  });
};

export const useDeleteCategoriesInBulk = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string[]>({
    mutationKey: ["DELETE_CATEGORIES_BULK"],
    mutationFn: async (ids) => await deleteCategoriesInBulk(ids),
    onSuccess: (data) => {
      const deleted = Number(data?.data?.deleted ?? 0);

      toast.success(
        `${deleted} ${deleted === 1 ? "category" : "categories"} moved to Trash.`,
        { id: "delete-categories-bulk" },
      );

      queryClient.invalidateQueries({ queryKey: categoryKeys.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.categories.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
    },
    onError: (error) => {
      toast.error(error.message, { id: "delete-categories-bulk" });
    },
  });
};

export const useTrashedCategories = () => {
  const query = useQuery({
    queryKey: trashKeys.categories.all(),
    queryFn: () => getTrashedCategories(),
    staleTime: 30_000,
  });

  return {
    rows: readRows<IAdminCategory>(query.data),
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};

export const useRestoreCategory = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string>({
    mutationKey: ["RESTORE_CATEGORY"],
    mutationFn: async (id) => await restoreCategory(id),
    onSuccess: () => {
      toast.success("Category restored.", { id: "restore-category" });

      queryClient.invalidateQueries({ queryKey: categoryKeys.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.categories.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
    },
    onError: (error) => {
      toast.error(error.message, { id: "restore-category" });
    },
  });
};

export const useDeleteCategoryPermanently = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, string | string[]>({
    mutationKey: ["DELETE_CATEGORY_PERMANENT"],
    mutationFn: async (ids) =>
      await deleteCategoriesPermanentlyInBulk(Array.isArray(ids) ? ids : [ids]),
    onSuccess: (_data, ids) => {
      const count = Array.isArray(ids) ? ids.length : 1;

      toast.success(
        `${count} ${count === 1 ? "category" : "categories"} deleted for good.`,
        { id: "delete-category-permanent" },
      );

      queryClient.invalidateQueries({ queryKey: categoryKeys.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.categories.all() });
      queryClient.invalidateQueries({ queryKey: trashKeys.counts() });
    },
    onError: (error) => {
      toast.error(error.message, { id: "delete-category-permanent" });
    },
  });
};

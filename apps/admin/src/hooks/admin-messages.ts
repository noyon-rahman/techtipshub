/**
 * Contact message hooks.
 *
 * useAdminMessages({ page?, limit?, status?, searchTerm? })
 *   -> { data, rows, meta, counts, isLoading, isFetching, isError, refetch }
 *
 * useContactMessages(...) is the same hook under its old name.
 *
 * useContactMessage(id, enabled?) -> one message
 * useUpdateContactStatus() -> mutate({ id, status })
 */
import {
  readMessagePage,
  updateContactStatus,
} from "@/services/admin/messages";
import type {
  IAdminMessagesParams,
  TContact,
  TContactCounts,
  TContactStatus,
} from "@/types/admin.type";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  keepPreviousData,
  toAdminList,
  type IAdminList,
  type IAdminListResult,
} from "./admin-list";
import { adminMessagesOptions, adminMessageDetailOptions } from "@/queries/admin";
import { messageKeys } from "@/queries/keys";

export const ADMIN_MESSAGE_PAGE_SIZE = 20;

export type TAdminMessagesParams = IAdminMessagesParams;

export type TAdminMessageList = IAdminList<
  TContact,
  IAdminListResult<TContact>
>;

/** `counts` as the messages screen reads it; missing totals read as zero. */
export const EMPTY_MESSAGE_COUNTS: TContactCounts = {
  new: 0,
  read: 0,
  archived: 0,
};

export const useAdminMessages = (
  params: TAdminMessagesParams = {},
): TAdminMessageList & { counts: TContactCounts } => {
  const page = params.page ?? 1;
  const limit = params.limit ?? ADMIN_MESSAGE_PAGE_SIZE;
  const status = params.status ?? "all";
  const normalised: TAdminMessagesParams = {
    page,
    limit,
    status,
    searchTerm: params.searchTerm || undefined,
  };

  const query = useQuery({
    ...adminMessagesOptions(normalised),
    select: (raw) => {
      const { rows, meta, counts } = readMessagePage(raw, normalised);
      return {
        rows,
        meta,
        counts: counts as unknown as Record<string, number>,
        raw,
      };
    },
    placeholderData: keepPreviousData,
  });

  const list = toAdminList<TContact, IAdminListResult<TContact>>(query);

  return {
    ...list,
    counts:
      (list.query.data?.counts as unknown as TContactCounts | undefined) ??
      EMPTY_MESSAGE_COUNTS,
  };
};

/** The pre-rename name; same hook, same result. */
export const useContactMessages = useAdminMessages;

export const useContactMessage = (id?: string, enabled = true) =>
  useQuery({
    ...adminMessageDetailOptions(id),
    enabled: Boolean(id) && enabled,
  });

export const useUpdateContactStatus = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: string; status: TContactStatus }>({
    mutationKey: ["ADMIN_UPDATE_CONTACT_STATUS"],
    mutationFn: async (payload) => await updateContactStatus(payload),
    onSuccess: (data, variables) => {
      if (data?.success === false) {
        toast.error(data?.message || "The message status was not saved.", {
          id: "admin-contact-status",
        });
        return;
      }

      toast.success(data?.message || "Message updated", {
        id: "admin-contact-status",
      });

      queryClient.invalidateQueries({ queryKey: messageKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: messageKeys.detail(variables.id),
      });
    },
    onError: (error) => {
      toast.error(error?.message || "The message status was not saved.", {
        id: "admin-contact-status",
      });
    },
  });
};

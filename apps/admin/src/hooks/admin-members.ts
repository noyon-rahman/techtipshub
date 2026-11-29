/**
 * Member hooks.
 *
 * useAdminMembers({ page?, limit?, searchTerm?, sort?, role?, status? })
 *   -> { data: <API envelope>, rows: IUser[], meta, isLoading, isFetching,
 *        isError, refetch }
 *
 * useFoundMember(id), useMemberFollowers(id), useMemberFollowing(id) read a
 * single member and the two follow lists.
 *
 * useUpdateMemberProfile() saves the profile editor's multipart body and
 * refreshes the member row plus every list that shows it.
 */
import { publicProfilePath } from "@/lib/blog-routes";
import {
  readMemberPage,
  updateMemberProfile,
} from "@/services/admin/members";
import type { IAdminMembersParams } from "@/types/admin.type";
import type { IFollower, IUser } from "@/types";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  keepPreviousData,
  toAdminList,
  type IAdminList,
  type IAdminListResult,
} from "./admin-list";
import {
  adminMembersOptions,
  adminMemberDetailOptions,
  adminMemberFollowersOptions,
  adminMemberFollowingOptions,
} from "@/queries/admin";
import { memberKeys, trashKeys } from "@/queries/keys";

/** Rows shown per follow list; the card says how many more there are. */
export const MEMBER_PEOPLE_LIMIT = 6;

export type TAdminMembersParams = IAdminMembersParams;

export const useAdminMembers = (
  params: TAdminMembersParams = {},
): IAdminList<IUser, IAdminListResult<IUser>> => {
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;
  const normalised: TAdminMembersParams = {
    page,
    limit,
    searchTerm: params.searchTerm || undefined,
    sort: params.sort || undefined,
    role: params.role,
    status: params.status,
  };

  const query = useQuery({
    ...adminMembersOptions(normalised),
    select: (raw) => {
      const { rows, meta } = readMemberPage(raw, normalised);
      return { rows, meta, raw };
    },
    placeholderData: keepPreviousData,
  });

  return toAdminList(query);
};

interface IListEnvelope<T> {
  success?: boolean;
  data?: T[];
  meta?: { total?: number };
}

const readRows = <T>(response: unknown): { rows: T[]; total?: number } => {
  const payload = response as IListEnvelope<T> | undefined;
  if (!payload || payload.success === false || !Array.isArray(payload.data)) {
    return { rows: [] };
  }
  return { rows: payload.data, total: payload.meta?.total };
};

export type TPersonRow = Pick<
  IFollower,
  "_id" | "fullName" | "username" | "profilePicture"
>;

export interface IPeoplePage {
  rows: TPersonRow[];
  total?: number;
}

export const useFoundMember = (memberId?: string) => {
  const query = useQuery({
    ...adminMemberDetailOptions(memberId),
  });

  return {
    member: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    isMissing: query.isSuccess && query.data === undefined,
    refetch: query.refetch,
  };
};

export const useMemberFollowers = (
  memberId?: string,
): UseQueryResult<IPeoplePage> =>
  useQuery({
    ...adminMemberFollowersOptions(memberId),
    select: (raw) => {
      const { rows, total } = readRows<{ follower?: TPersonRow }>(raw);
      return { rows: rows.flatMap((row) => row.follower ?? []), total };
    },
  });

export const useMemberFollowing = (
  memberId?: string,
): UseQueryResult<IPeoplePage> =>
  useQuery({
    ...adminMemberFollowingOptions(memberId),
    select: (raw) => {
      const { rows, total } = readRows<{ following?: TPersonRow }>(raw);
      return { rows: rows.flatMap((row) => row.following ?? []), total };
    },
  });

/** Where a member's public profile lives, once they have a username. */
export const memberProfileHref = (username?: string) =>
  username ? publicProfilePath(username) : undefined;

export const useUpdateMemberProfile = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, { id: string; payload: FormData }>({
    mutationKey: ["ADMIN_UPDATE_MEMBER"],
    mutationFn: async ({ id, payload }) =>
      await updateMemberProfile(id, payload),
    onSuccess: (_data, variables) => {
      toast.success("Profile saved", { id: "admin-update-member" });
      queryClient.invalidateQueries({
        queryKey: memberKeys.detail(variables.id),
      });
      queryClient.invalidateQueries({ queryKey: memberKeys.lists() });
      queryClient.invalidateQueries({ queryKey: trashKeys.members.all() });
    },
    onError: (error) => {
      toast.error(error?.message || "The profile could not be saved.", {
        id: "admin-update-member",
      });
    },
  });
};

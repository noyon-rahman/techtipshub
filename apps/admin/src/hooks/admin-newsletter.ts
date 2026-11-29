/**
 * Newsletter hooks, admin side.
 *
 * useNewsletterSubscribers — subscriber list with counts
 * useNewsletterCampaigns — campaign list
 * useCampaignSuggestion — heading + unsent articles for a new draft
 * useCampaign(id) — single campaign
 * useCampaignProgress(id) — polls while a campaign is sending
 *
 * Mutations: add/remove/delete subscriber, create/update/delete/preview/test/
 * start/continue campaign.
 */
import {
  addSubscriber,
  continueCampaign,
  createCampaign,
  deleteCampaign,
  deleteSubscriberPermanently,
  downloadSubscribersCsv,
  getCampaignProgress,
  readCampaignPage,
  readSubscriberPage,
  removeSubscriber,
  startCampaign,
  testCampaign,
  updateCampaign,
  previewCampaign,
  type ICampaign,
  type ICampaignProgress,
  type ICampaignSummary,
  type INewsletterCounts,
  type INewsletterSubscriber,
  type INewsletterSubscribersParams,
} from "@/services/admin/newsletter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import {
  keepPreviousData,
  toAdminList,
  type IAdminList,
  type IAdminListResult,
} from "./admin-list";
import {
  adminNewsletterSubscribersOptions,
  adminNewsletterCampaignsOptions,
  adminNewsletterCampaignDetailOptions,
  adminNewsletterCampaignProgressOptions,
  adminNewsletterSuggestionOptions,
} from "@/queries/admin";
import { newsletterKeys } from "@/queries/keys";

export const ADMIN_NEWSLETTER_PAGE_SIZE = 20;

export const EMPTY_SUBSCRIBER_COUNTS: INewsletterCounts = {
  active: 0,
  unsubscribed: 0,
  bounced: 0,
  complained: 0,
  total: 0,
};

export type TSubscriberList = IAdminList<
  INewsletterSubscriber,
  IAdminListResult<INewsletterSubscriber>
>;

export type TSubscriberParams = INewsletterSubscribersParams;

export const useNewsletterSubscribers = (
  params: TSubscriberParams = {},
  enabled = true,
) => {
  const page = params.page ?? 1;
  const limit = params.limit ?? ADMIN_NEWSLETTER_PAGE_SIZE;
  const normalised: TSubscriberParams = {
    page,
    limit,
    status: params.status ?? "all",
    source: params.source ?? "all",
    searchTerm: params.searchTerm || undefined,
    sort: params.sort || undefined,
  };

  const query = useQuery({
    ...adminNewsletterSubscribersOptions(normalised),
    select: (raw) => {
      const { rows, meta, counts } = readSubscriberPage(raw, normalised);
      return { rows, meta, counts: { ...counts }, raw };
    },
    enabled,
    placeholderData: keepPreviousData,
  });

  const list = toAdminList<
    INewsletterSubscriber,
    IAdminListResult<INewsletterSubscriber>
  >(query);

  return {
    ...list,
    counts:
      (query.data?.counts as INewsletterCounts | undefined) ??
      EMPTY_SUBSCRIBER_COUNTS,
  };
};

export const useAddSubscriber = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["ADMIN_NEWSLETTER_ADD"],
    mutationFn: addSubscriber,
    onSuccess: (data) => {
      const email = (data as { data?: { email?: string } })?.data?.email;
      toast.success(
        email ? `${email} is on the list.` : "The address is on the list.",
        { id: "admin-newsletter-add" },
      );
      queryClient.invalidateQueries({
        queryKey: newsletterKeys.subscribers.all(),
      });
    },
    onError: (error: Error) => {
      toast.error(error?.message || "The subscriber was not added.", {
        id: "admin-newsletter-add",
      });
    },
  });
};

export const useRemoveSubscriber = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["ADMIN_NEWSLETTER_REMOVE"],
    mutationFn: removeSubscriber,
    onSuccess: () => {
      toast.success("Removed. They won't get another campaign.", {
        id: "admin-newsletter-remove",
      });
      queryClient.invalidateQueries({
        queryKey: newsletterKeys.subscribers.all(),
      });
    },
    onError: (error: Error) => {
      toast.error(error?.message || "The subscriber was not removed.", {
        id: "admin-newsletter-remove",
      });
    },
  });
};

export const useDeleteSubscriberPermanently = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["ADMIN_NEWSLETTER_DELETE_PERMANENT"],
    mutationFn: deleteSubscriberPermanently,
    onSuccess: () => {
      toast.success("Subscriber permanently deleted.", {
        id: "admin-newsletter-delete-permanent",
      });
      queryClient.invalidateQueries({
        queryKey: newsletterKeys.subscribers.all(),
      });
    },
    onError: (error: Error) => {
      toast.error(error?.message || "The subscriber could not be deleted.", {
        id: "admin-newsletter-delete-permanent",
      });
    },
  });
};

export const useResubscribeSubscriber = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["ADMIN_NEWSLETTER_RESUBSCRIBE"],
    mutationFn: (subscriber: { name: string; email: string }) =>
      addSubscriber({
        name: subscriber.name,
        email: subscriber.email,
        sendWelcome: false,
      }),
    onSuccess: (data) => {
      const email = (data as { data?: { email?: string } })?.data?.email;
      toast.success(
        email ? `${email} is back on the list.` : "Subscriber restored.",
        { id: "admin-newsletter-resubscribe" },
      );
      queryClient.invalidateQueries({
        queryKey: newsletterKeys.subscribers.all(),
      });
    },
    onError: (error: Error) => {
      toast.error(error?.message || "Could not re-subscribe.", {
        id: "admin-newsletter-resubscribe",
      });
    },
  });
};

export const useExportSubscribers = () => {
  return useMutation({
    mutationKey: ["ADMIN_NEWSLETTER_EXPORT"],
    mutationFn: async () => {
      const blob = await downloadSubscribersCsv();
      const url = URL.createObjectURL(blob);
      const day = new Date().toISOString().slice(0, 10);
      const link = document.createElement("a");

      link.href = url;
      link.download = `newsletter-subscribers-${day}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);

      return blob.size;
    },
    onSuccess: () => {
      toast.success("The list was downloaded.", {
        id: "admin-newsletter-export",
      });
    },
    onError: (error: Error) => {
      toast.error(error?.message || "The export did not download.", {
        id: "admin-newsletter-export",
      });
    },
  });
};

/* ------------------------------------------------------------ campaigns */

export const useNewsletterCampaigns = (
  params: { page?: number; limit?: number } = {},
) => {
  const page = params.page ?? 1;
  const limit = params.limit ?? ADMIN_NEWSLETTER_PAGE_SIZE;
  const normalised = { page, limit };

  const query = useQuery({
    ...adminNewsletterCampaignsOptions(normalised),
    select: (raw) => {
      const { rows, meta } = readCampaignPage(raw, normalised);
      return { rows, meta, raw };
    },
    placeholderData: keepPreviousData,
  });

  return toAdminList<ICampaignSummary, IAdminListResult<ICampaignSummary>>(
    query,
  );
};

export const useCampaignSuggestion = (enabled = true) =>
  useQuery({ ...adminNewsletterSuggestionOptions(), enabled });

export const useCampaign = (id?: string) =>
  useQuery(adminNewsletterCampaignDetailOptions(id));

export const useCampaignProgress = (
  id?: string,
  options: { enabled?: boolean } = {},
) => {
  const opts = adminNewsletterCampaignProgressOptions(id);
  return useQuery<ICampaignProgress | undefined>({
    queryKey: opts.queryKey,
    // Cast removes the overly-specific key-type constraint on the fn signature.
    queryFn: opts.queryFn as () => Promise<ICampaignProgress | undefined>,
    enabled: Boolean(id) && (options.enabled ?? true),
    refetchInterval: (query) =>
      query.state.data?.status === "sending" ? 5_000 : false,
  });
};

const invalidateCampaign = (
  queryClient: ReturnType<typeof useQueryClient>,
  id?: string,
) => {
  queryClient.invalidateQueries({ queryKey: newsletterKeys.campaigns.all() });
  if (id) {
    queryClient.invalidateQueries({
      queryKey: newsletterKeys.campaigns.detail(id),
    });
    queryClient.invalidateQueries({
      queryKey: newsletterKeys.campaigns.progress(id),
    });
  }
};

export const useCreateCampaign = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["ADMIN_NEWSLETTER_CAMPAIGN_CREATE"],
    mutationFn: createCampaign,
    onSuccess: (data) => {
      const campaign = (data as { data?: ICampaign })?.data;
      invalidateCampaign(queryClient, campaign?._id);
      queryClient.invalidateQueries({ queryKey: newsletterKeys.suggestion() });
      toast.success("The draft is saved.", { id: "admin-newsletter-campaign" });
    },
    onError: (error) => {
      toast.error(error?.message || "The draft was not saved.", {
        id: "admin-newsletter-campaign",
      });
    },
  });
};

export const useUpdateCampaign = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["ADMIN_NEWSLETTER_CAMPAIGN_UPDATE"],
    mutationFn: updateCampaign,
    onSuccess: (_data, variables) => {
      invalidateCampaign(queryClient, variables.id);
      toast.success("The draft is saved.", { id: "admin-newsletter-campaign" });
    },
    onError: (error: Error) => {
      toast.error(error?.message || "The draft was not saved.", {
        id: "admin-newsletter-campaign",
      });
    },
  });
};

export const useDeleteCampaign = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["ADMIN_NEWSLETTER_CAMPAIGN_DELETE"],
    mutationFn: deleteCampaign,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: newsletterKeys.campaigns.all() });
      toast.success("The draft is deleted.", {
        id: "admin-newsletter-campaign",
      });
    },
    onError: (error: Error) => {
      toast.error(error?.message || "The draft was not deleted.", {
        id: "admin-newsletter-campaign",
      });
    },
  });
};

export const usePreviewCampaign = () =>
  useMutation({
    mutationKey: ["ADMIN_NEWSLETTER_CAMPAIGN_PREVIEW"],
    mutationFn: previewCampaign,
    onError: (error: Error) => {
      toast.error(error?.message || "The preview did not render.", {
        id: "admin-newsletter-preview",
      });
    },
  });

export const useTestCampaign = () =>
  useMutation({
    mutationKey: ["ADMIN_NEWSLETTER_CAMPAIGN_TEST"],
    mutationFn: testCampaign,
    onSuccess: (data) => {
      const address = (data as { data?: { sentTo?: string } })?.data?.sentTo;
      toast.success(
        address
          ? `A test copy is on its way to ${address}.`
          : "Test copy sent.",
        { id: "admin-newsletter-test" },
      );
    },
    onError: (error: Error) => {
      toast.error(error?.message || "The test copy was not sent.", {
        id: "admin-newsletter-test",
      });
    },
  });

export type StartCampaignInput =
  | string
  | { id: string; subscriberIds?: string[] };

export const useStartCampaign = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["ADMIN_NEWSLETTER_CAMPAIGN_START"],
    mutationFn: (input: StartCampaignInput) => {
      if (typeof input === "string") return startCampaign(input);
      return startCampaign(input.id, input.subscriberIds);
    },
    onSuccess: (_data, input) => {
      const id = typeof input === "string" ? input : input.id;
      invalidateCampaign(queryClient, id);
      toast.success(
        "The first batch is out. Press Continue for each further batch.",
        { id: "admin-newsletter-send" },
      );
    },
    onError: (error: Error) => {
      toast.error(error?.message || "The issue did not start sending.", {
        id: "admin-newsletter-send",
      });
    },
  });
};

export const useContinueCampaign = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ["ADMIN_NEWSLETTER_CAMPAIGN_CONTINUE"],
    mutationFn: continueCampaign,
    onSuccess: (_data, id) => {
      invalidateCampaign(queryClient, id);
    },
    onError: (error: Error) => {
      toast.error(error?.message || "The next batch did not go out.", {
        id: "admin-newsletter-send",
      });
    },
  });
};

import { getAdminActivity } from "@/services/admin/overview";
import { useQuery } from "@tanstack/react-query";
import { adminOverviewOptions } from "@/queries/admin";
import { activityKeys } from "@/queries/keys";

export const useAdminOverview = () => useQuery(adminOverviewOptions());

export const useAdminActivity = (days: number) =>
  useQuery({
    queryKey: activityKeys.logs(days),
    queryFn: () => getAdminActivity(days),
  });

import { useQuery } from "@tanstack/react-query";
import { adminActivityLogsOptions } from "@/queries/admin";

export const useAdminLogs = (limit = 100) =>
  useQuery(adminActivityLogsOptions(limit));

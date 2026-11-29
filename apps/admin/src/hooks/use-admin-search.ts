import { useQuery } from "@tanstack/react-query";
import { searchAdmin } from "@/services/search";

export const useAdminSearch = (query: string) => {
  return useQuery({
    queryKey: ["ADMIN_SEARCH", query],
    queryFn: async () => await searchAdmin(query),
    enabled: query.trim().length >= 2,
    staleTime: 30_000,
  });
};

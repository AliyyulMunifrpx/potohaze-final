import { useQuery } from "@tanstack/react-query";
import { fetchAdminDashboard } from "./api.js";

export function useAdminDashboard(tz) {
  return useQuery({
    queryKey: ["admin", "dashboard", tz ?? null],
    queryFn: () => fetchAdminDashboard(tz),
    staleTime: 60 * 1000,
  });
}

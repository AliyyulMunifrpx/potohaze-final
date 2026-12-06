import { useQuery } from "@tanstack/react-query";
import { fetchPackages } from "./api.js";

export function usePackages(enabled = true) {
  return useQuery({
    queryKey: ["packages"],
    queryFn: fetchPackages,
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

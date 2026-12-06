import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchBusiness,
  updateBusiness,
  uploadBusinessLogo,
  deleteBusinessLogo,
} from "./api.js"; // sesuaikan nama file api-nya

const BUSINESS_KEY = ["business"];

export function useBusiness() {
  return useQuery({
    queryKey: BUSINESS_KEY,
    queryFn: fetchBusiness,
    staleTime: 60 * 1000,
  });
}

// Simpan, unggah, dan hapus logo semuanya mengubah objek business, dan
// business_name juga dibaca dari /users/me, jadi dua-duanya diambil ulang.
function useBusinessMutation(mutationFn) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BUSINESS_KEY });
      queryClient.invalidateQueries({ queryKey: ["me"] });
    },
  });
}

// mutateAsync({ business_name?, instagram?, ... })
export const useUpdateBusiness = () => useBusinessMutation(updateBusiness);

// mutateAsync(file)
export const useUploadBusinessLogo = () =>
  useBusinessMutation(uploadBusinessLogo);

export const useDeleteBusinessLogo = () =>
  useBusinessMutation(deleteBusinessLogo);

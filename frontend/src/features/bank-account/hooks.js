import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchBankAccounts,
  createBankAccount,
  updateBankAccount,
  deleteBankAccount,
} from "./api.js"; // sesuaikan nama file api-nya

const BANK_KEY = ["bank-accounts"];

export function useBankAccounts() {
  return useQuery({
    queryKey: BANK_KEY,
    queryFn: fetchBankAccounts,
    staleTime: 60 * 1000,
  });
}

function useBankMutation(mutationFn) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BANK_KEY });
      // {rekening} di pesan chat diambil dari sini, jadi hasil render yang
      // tersimpan di cache ikut kadaluarsa
      queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === "booking" &&
          query.queryKey[2] === "chat-render",
      });
    },
  });
}

// mutateAsync(payload)
export const useCreateBankAccount = () => useBankMutation(createBankAccount);

// mutateAsync({ id, payload })
export const useUpdateBankAccount = () => useBankMutation(updateBankAccount);

// mutateAsync({ id })
export const useDeleteBankAccount = () => useBankMutation(deleteBankAccount);

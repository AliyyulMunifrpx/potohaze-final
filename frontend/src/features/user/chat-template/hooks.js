import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchChatTemplates,
  fetchChatPlaceholders,
  createChatTemplate,
  updateChatTemplate,
  deleteChatTemplate,
  renderChatTemplate,
  renderCustomerChatTemplate,
} from "./api.js"; // sesuaikan nama file api-nya

// options.enabled: tahan fetch sampai dibutuhkan (mis. modal baru dibuka)
export function useChatTemplates(params = {}, { enabled = true } = {}) {
  return useQuery({
    queryKey: ["chat-templates", "list", params],
    queryFn: () => fetchChatTemplates(params),
    enabled,
    staleTime: 30 * 1000,
  });
}

// Daftar placeholder hampir tidak pernah berubah
export function useChatPlaceholders({ enabled = true } = {}) {
  return useQuery({
    queryKey: ["chat-templates", "placeholders"],
    queryFn: fetchChatPlaceholders,
    enabled,
    staleTime: 60 * 60 * 1000,
  });
}

// Hasil render bergantung pada isi template dan data booking. Key-nya di bawah
// ["booking", id], jadi otomatis ikut kadaluarsa saat data booking / pembayaran
// berubah (invalidateQueries({ queryKey: ["booking", id] })).
export function useRenderChatTemplate(bookingId, templateId, paymentId = null) {
  return useQuery({
    queryKey: ["booking", bookingId, "chat-render", templateId, paymentId],
    queryFn: () =>
      renderChatTemplate({
        bookingId,
        templateId,
        params: paymentId ? { payment_id: paymentId } : undefined,
      }),
    enabled: Boolean(bookingId && templateId),
    staleTime: 0,
  });
}
export function useRenderCustomerChatTemplate(
  customerId,
  templateId,
  paymentId = null,
) {
  return useQuery({
    queryKey: ["customer", customerId, "chat-render", templateId, paymentId],
    queryFn: () =>
      renderCustomerChatTemplate({
        customerId,
        templateId,
        params: paymentId ? { payment_id: paymentId } : undefined,
      }),
    enabled: Boolean(customerId && templateId),
    staleTime: 0,
  });
}

function invalidateChatTemplates(queryClient) {
  queryClient.invalidateQueries({ queryKey: ["chat-templates"] });
  // Template berubah -> pesan hasil render yang tersimpan di cache jadi basi
  queryClient.invalidateQueries({
    predicate: (query) =>
      query.queryKey[0] === "booking" && query.queryKey[2] === "chat-render",
  });
}

// Dipanggil: mutateAsync(payload)
export function useCreateChatTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createChatTemplate,
    onSuccess: () => invalidateChatTemplates(queryClient),
  });
}

// Dipanggil: mutateAsync({ id, payload })
export function useUpdateChatTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateChatTemplate,
    onSuccess: () => invalidateChatTemplates(queryClient),
  });
}

// Dipanggil: mutateAsync({ id })
export function useDeleteChatTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteChatTemplate,
    onSuccess: () => invalidateChatTemplates(queryClient),
  });
}

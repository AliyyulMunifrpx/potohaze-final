import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  updateMe,
  uploadAvatar,
  deleteAvatar,
  changeEmail,
  changePassword,
} from "./api.js"; // sesuaikan nama file api-nya

// Samakan dengan queryKey di useMe (features/auth/hooks.js)
const ME_KEY = ["me"];

// Mutation yang mengubah data akun: ambil ulang /users/me setelahnya
function useMeMutation(mutationFn) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ME_KEY }),
  });
}

// mutateAsync({ name?, timezone? })
export const useUpdateProfile = () => useMeMutation(updateMe);

// mutateAsync(file)
export const useUploadAvatar = () => useMeMutation(uploadAvatar);

export const useDeleteAvatar = () => useMeMutation(deleteAvatar);

// mutateAsync(emailBaru). Email akun belum berubah sampai dikonfirmasi, jadi tidak ada yang di-refresh.
export function useChangeEmail() {
  return useMutation({ mutationFn: changeEmail });
}

// mutateAsync({ currentPassword, newPassword })
export function useChangePassword() {
  return useMutation({ mutationFn: changePassword });
}

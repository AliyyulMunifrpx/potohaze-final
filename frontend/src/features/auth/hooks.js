import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  googleLogin,
  login,
  registerUser,
  resendVerification,
  verifyEmail,
} from "./api.js";

export function useRegister() {
  return useMutation({
    mutationFn: registerUser,
  });
}
export function useResendVerification() {
  return useMutation({
    mutationFn: resendVerification,
  });
}
export function useVerifyEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: verifyEmail,
    onSuccess: (user) => {
      // cookie sudah ter-set; isi cache user supaya dashboard langsung tahu sudah login
      queryClient.setQueryData(["me"], user); // sesuaikan query key "me" yang kamu pakai
    },
  });
}
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: (user) => {
      // isi cache user supaya dashboard langsung tahu sudah login
      queryClient.setQueryData(["me"], user); // sesuaikan query key "me"
    },
  });
}
export function useGoogleLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: googleLogin,
    onSuccess: (user) => {
      queryClient.setQueryData(["me"], user);
    },
  });
}
import { forgotPassword, resetPassword } from "./api.js"; // gabungkan dengan import yang sudah ada

export function useForgotPassword() {
  return useMutation({ mutationFn: forgotPassword });
}

export function useResetPassword() {
  return useMutation({ mutationFn: resetPassword });
}
import { useQuery } from "@tanstack/react-query"; // gabungkan dengan import yang sudah ada
import { fetchMe } from "./api.js";

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: fetchMe,
    staleTime: 5 * 60 * 1000,
    retry: false, // 401 tidak perlu diulang
  });
}

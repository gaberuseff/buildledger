import {toast} from "@heroui/react";
import {useMutation, useQueryClient} from "@tanstack/react-query";
import {useNavigate} from "@tanstack/react-router";
import {loginWithEmail} from "../../../services/api-auth";
import {authKeys} from "../queries/authQueryOptions";

export function useLogin() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const {mutate: login, isPending: isLoggingIn} = useMutation({
    mutationFn: loginWithEmail,
    onSuccess: (profile) => {
      const firstName = profile.full_name.split(" ")[0];

      queryClient.setQueryData(authKeys.currentUser, profile);
      navigate({to: "/", replace: true});
      toast.success(`مرحبًا بك، ${firstName}!`);
    },

    onError: (error: Error) => {
      toast.warning(error.message);
    },
  });

  return {login, isLoggingIn};
}

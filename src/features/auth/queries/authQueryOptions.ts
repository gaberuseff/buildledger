import {queryOptions} from "@tanstack/react-query";
import {getCurrentAuthUser} from "../../../services/api-auth";

export const authKeys = {
  currentUser: ["auth", "current-user"] as const,
};

export const currentUserQueryOptions = () =>
  queryOptions({
    queryKey: authKeys.currentUser,
    queryFn: getCurrentAuthUser,
  });

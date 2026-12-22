import {useQuery} from "@tanstack/react-query";
import {currentUserQueryOptions} from "../queries/authQueryOptions";

export function useCurrentUser() {
  return useQuery(currentUserQueryOptions());
}

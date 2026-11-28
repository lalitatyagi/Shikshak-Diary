import { useQuery } from "@tanstack/react-query";
import { homeResponseSchema, type HomeResponse } from "@classroom-tracker/shared";
import { apiFetch } from "../api";

export function useHome() {
  return useQuery({
    queryKey: ["home"],
    queryFn: async (): Promise<HomeResponse> =>
      homeResponseSchema.parse(await apiFetch<unknown>("/home")),
  });
}

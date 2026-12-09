import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./client";

/** A record that doesn't exist, or a refused request, isn't worth asking for again. */
function shouldRetry(failures: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
  return failures < 1;
}

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Only this app changes the data, and every change invalidates what it
        // affects (spec 2.7), so a fetched list stays good for a while.
        staleTime: 30_000,
        retry: shouldRetry,
      },
      mutations: { retry: false },
    },
  });
}

"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { ApiError } from "@/lib/api-client";

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // With SSR we want a staleTime above 0 to avoid refetching immediately
        staleTime: 30 * 1000,
        // Client errors (401, 404, validation...) won't succeed on retry
        retry: (failureCount, error) =>
          !(error instanceof ApiError && error.status < 500) &&
          failureCount < 3,
      },
    },
  });

let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  // Server: always make a new client. Browser: reuse a single client.
  if (typeof window === "undefined") return createQueryClient();
  return (browserQueryClient ??= createQueryClient());
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

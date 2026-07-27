import { createRouter as createTanStackRouter } from "@tanstack/react-router"
import { QueryClient } from "@tanstack/react-query"
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query"
import { EuroleagueApiError, EuroleagueNetworkError } from "euroleague-api"
import { routeTree } from "./routeTree.gen"

export interface RouterContext {
  queryClient: QueryClient
}

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (
    error instanceof EuroleagueApiError ||
    error instanceof EuroleagueNetworkError
  ) {
    return false
  }

  return failureCount < 1
}

export function getRouter() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Euroleague season data changes a few times a week at most.
        staleTime: 1000 * 60 * 5,
        // The SDK already retries API and network failures with rate-limit-aware
        // backoff. Retrying them here would repeat the entire SDK retry cycle.
        retry: shouldRetryQuery,
        refetchOnWindowFocus: false,
      },
    },
  })

  const router = createTanStackRouter({
    routeTree,
    context: { queryClient } satisfies RouterContext,
    basepath: import.meta.env.BASE_URL,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
  })

  setupRouterSsrQueryIntegration({ router, queryClient, wrapQueryClient: true })

  return router
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}

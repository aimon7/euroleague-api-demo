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
        // The SDK already retries retryable API (429/5xx) and network failures
        // with backoff. Other API errors are not useful to retry here.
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
    // Ignore ephemeral chart filters so toggling shotView/shotClass reuses
    // the same scroll slot instead of jumping to the top.
    getScrollRestorationKey: (location) => {
      const params = new URLSearchParams()
      const search = location.search as Record<string, unknown>
      for (const key of Object.keys(search).sort()) {
        if (key === "shotView" || key === "shotClass") continue
        const value = search[key]
        if (value == null || value === "") continue
        params.set(key, String(value))
      }
      const qs = params.toString()
      return qs ? `${location.pathname}?${qs}` : location.pathname
    },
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

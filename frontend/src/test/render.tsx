import { QueryClient } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { createMemoryRouter, type RouteObject } from "react-router";
import type { ReactNode } from "react";
import { App } from "@/App";

/**
 * A query client for one test: no retries, and data put in its cache stays
 * fresh, so a test can give a screen its data without a server.
 */
export function testQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: Infinity }, mutations: { retry: false } },
  });
}

/** Renders routes inside the app's providers, at an address. */
export function renderRoutes(routes: RouteObject[], path = "/", queryClient = testQueryClient()) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const result = render(<App router={router} queryClient={queryClient} />);
  return { ...result, router, queryClient };
}

/** Renders one element at an address, inside the app's providers. */
export function renderAt(element: ReactNode, path = "/", queryClient = testQueryClient()) {
  return renderRoutes([{ path: "*", element }], path, queryClient);
}

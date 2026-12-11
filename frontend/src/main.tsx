import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/instrument-serif/400-italic.css";
import "./styles/theme.css";

import { notifyManager } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { prefetchSection } from "./api/prefetch";
import { makeQueryClient } from "./api/queryClient";
import { App } from "./App";
import { routes } from "./routes";

// Screens hear about fetched data straight away, rather than in a later
// timer task that can let the browser draw a frame without it first (PERF-1).
notifyManager.setScheduler(queueMicrotask);

const router = createBrowserRouter(routes);
const queryClient = makeQueryClient();

// A section's data is asked for as soon as its address is opened, before the
// screen draws (PERF-1).
let pathname = router.state.location.pathname;
prefetchSection(queryClient, pathname);
router.subscribe((state) => {
  if (state.location.pathname === pathname) return;
  pathname = state.location.pathname;
  prefetchSection(queryClient, pathname);
});

// No StrictMode: Accountable always runs on Vite's development server, where
// StrictMode renders everything twice, and the board with the large data set
// needs that time (spec 2.11).
createRoot(document.getElementById("root")!).render(<App router={router} queryClient={queryClient} />);

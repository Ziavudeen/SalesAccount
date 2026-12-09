import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/instrument-serif/400-italic.css";
import "./styles/theme.css";

import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { makeQueryClient } from "./api/queryClient";
import { App } from "./App";
import { routes } from "./routes";

const router = createBrowserRouter(routes);
const queryClient = makeQueryClient();

// No StrictMode: Accountable always runs on Vite's development server, where
// StrictMode renders everything twice, and the board with the large data set
// needs that time (spec 2.11).
createRoot(document.getElementById("root")!).render(<App router={router} queryClient={queryClient} />);

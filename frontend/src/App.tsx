import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { RouterProvider, type createBrowserRouter } from "react-router";
import { IconSprite } from "@/components/ui/icon";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

type Router = ReturnType<typeof createBrowserRouter>;

export function App({ router, queryClient }: { router: Router; queryClient: QueryClient }) {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300}>
        <IconSprite />
        {/* No transitions: nothing loads on navigation, and a table's search,
            sort and page must be in the address before the next click. */}
        <RouterProvider router={router} useTransitions={false} />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

import { Toaster as Sonner } from "sonner";

/** Messages after a change: white panels with the deeper shadow, bottom right. */
export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      gap={10}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-[360px] items-center gap-3 rounded-card bg-panel px-4 py-3 font-sans text-[14px] leading-5 text-ink shadow-lift",
          title: "font-medium",
          description: "text-[13px] text-ink-muted",
          icon: "flex-none",
          error: "[&_[data-icon]]:text-raspberry-strong",
          success: "[&_[data-icon]]:text-sea-green-strong",
          actionButton:
            "ml-auto h-8 flex-none rounded-[8px] bg-page px-3 text-[13px] font-semibold text-ink transition-colors duration-150 hover:bg-line",
          cancelButton: "h-8 flex-none rounded-[8px] px-3 text-[13px] font-semibold text-ink-muted hover:bg-page",
        },
      }}
    />
  );
}

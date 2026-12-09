import { Button } from "./ui/button";

/** A request that failed: "Couldn't load the deals. Check that Accountable is still running, then try again." */
export function ErrorState({ what, onRetry }: { what: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-panel bg-panel px-6 py-6 shadow-panel">
      <p className="text-[14px]">Couldn't load {what}. Check that Accountable is still running, then try again.</p>
      {onRetry && (
        <Button variant="quiet" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

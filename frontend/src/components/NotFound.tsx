import { Link } from "react-router";
import { PageHeader } from "./PageHeader";
import { buttonVariants } from "./ui/button";
import { useDocumentTitle } from "./useDocumentTitle";

/** Any address the app doesn't know (spec 2.7). */
export function NotFoundPage() {
  useDocumentTitle("Page not found");
  return (
    <>
      <PageHeader title="Page not found" />
      <div className="flex flex-col items-start gap-4 rounded-panel bg-panel px-6 py-6 shadow-panel">
        <p>There's nothing at this address.</p>
        <Link to="/" className={buttonVariants({ variant: "quiet", size: "sm" })}>
          Go to the dashboard
        </Link>
      </div>
    </>
  );
}

/** "This deal doesn't exist. It may have been deleted." with a link back to the table (spec 2.8). */
export function RecordNotFound({ noun, tablePath, tableName }: { noun: string; tablePath: string; tableName: string }) {
  const title = `${noun[0].toUpperCase()}${noun.slice(1)} not found`;
  useDocumentTitle(title);
  return (
    <>
      <PageHeader title={title} />
      <div className="flex flex-col items-start gap-4 rounded-panel bg-panel px-6 py-6 shadow-panel">
        <p>This {noun} doesn't exist. It may have been deleted.</p>
        <Link to={tablePath} className={buttonVariants({ variant: "quiet", size: "sm" })}>
          Back to {tableName}
        </Link>
      </div>
    </>
  );
}

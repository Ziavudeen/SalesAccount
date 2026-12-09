import { Outlet } from "react-router";
import { Sidebar } from "./Sidebar";

export function AppShell() {
  return (
    <div className="grid min-h-screen grid-cols-[96px_minmax(0,1fr)]">
      <Sidebar />
      <main className="min-w-0 px-9 pt-7 pb-10">
        <Outlet />
      </main>
    </div>
  );
}

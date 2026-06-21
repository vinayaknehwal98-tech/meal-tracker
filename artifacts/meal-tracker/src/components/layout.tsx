import React from "react";
import { BottomNav } from "./bottom-nav";
import { NotificationsManager } from "./notifications-manager";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col max-w-[430px] mx-auto w-full relative shadow-2xl overflow-hidden pb-[72px]">
      <NotificationsManager />
      <main className="flex-1 flex flex-col w-full h-full overflow-y-auto">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
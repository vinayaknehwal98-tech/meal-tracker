import React from "react";
import { Link, useLocation } from "wouter";
import { Activity, LayoutDashboard, Utensils, Target } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/log", icon: Utensils, label: "Log" },
    { href: "/progress", icon: Activity, label: "Progress" },
    { href: "/goals", icon: Target, label: "Goals" },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground w-full pb-16 md:pb-0 md:flex-row">
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border md:relative md:w-64 md:border-t-0 md:border-r md:flex md:flex-col md:h-screen hidden">
        <div className="p-6">
          <h1 className="text-2xl font-black text-primary tracking-tighter uppercase tracking-tight">BulkMate</h1>
        </div>
        <div className="flex-1 px-4 space-y-2">
          {navItems.map((item) => {
            const active = location === item.href;
            return (
              <Link key={item.href} href={item.href} className={`flex items-center gap-3 px-4 py-3 rounded-md transition-colors font-medium ${active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}>
                <item.icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border flex justify-around p-2">
        {navItems.map((item) => {
          const active = location === item.href;
          return (
            <Link key={item.href} href={item.href} className={`flex flex-col items-center p-2 rounded-md transition-colors ${active ? 'text-primary' : 'text-muted-foreground'}`}>
              <item.icon className="w-6 h-6" />
              <span className="text-[10px] font-medium mt-1 uppercase">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <main className="flex-1 w-full flex flex-col min-h-0 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}

import React from "react";
import { Link, useLocation } from "wouter";
import { Home, BarChart2 } from "lucide-react";

export function BottomNav() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", icon: Home, label: "HOME" },
    { href: "/progress", icon: BarChart2, label: "PROGRESS" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-t border-border flex justify-around max-w-[430px] mx-auto pb-safe">
      {navItems.map((item) => {
        const active = location === item.href;
        return (
          <Link key={item.href} href={item.href} className={`flex flex-col items-center py-3 px-6 transition-colors ${active ? 'text-primary' : 'text-muted-foreground'}`}>
            <item.icon className="w-6 h-6 mb-1" />
            <span className="text-[10px] font-black tracking-widest">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
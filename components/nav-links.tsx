"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HandCoins, LayoutDashboard, Plus, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { href: "/contributors", label: "Contributors", short: "People", icon: Users },
  { href: "/payments", label: "Payments", short: "Payments", icon: HandCoins },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/payments") return pathname === "/payments" || /^\/payments\/\d+/.test(pathname);
  return pathname.startsWith(href);
}

/** Without a pathname nothing is highlighted: used as the Suspense fallback. */
export function SidebarNavList({ pathname = "" }: { pathname?: string }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5 text-sm">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2.5 transition-colors",
              active
                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                : "text-sidebar-foreground hover:bg-sidebar-accent/60",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SidebarNav() {
  return <SidebarNavList pathname={usePathname()} />;
}

export function BottomNav() {
  return <BottomNavList pathname={usePathname()} />;
}

export function BottomNavList({ pathname = "" }: { pathname?: string }) {
  const recording = pathname.startsWith("/payments/new");
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      {ITEMS.map(({ href, short, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-16 flex-col items-center justify-center gap-1 text-[11px]",
              active ? "font-semibold text-primary" : "text-muted-foreground",
            )}
          >
            <Icon className="size-5" aria-hidden />
            {short}
          </Link>
        );
      })}
      <Link
        href="/payments/new"
        aria-current={recording ? "page" : undefined}
        className={cn(
          "flex h-16 flex-col items-center justify-center gap-1 text-[11px]",
          recording ? "font-semibold text-primary" : "text-muted-foreground",
        )}
      >
        <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Plus className="size-4" aria-hidden />
        </span>
        Record
      </Link>
    </nav>
  );
}

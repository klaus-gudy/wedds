import { Suspense } from "react";
import Link from "next/link";
import { ChevronsUpDown, Heart } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import { BottomNav, BottomNavList, SidebarNav, SidebarNavList } from "@/components/nav-links";
import { UserMenu } from "@/components/user-menu";
import { getCurrentEvent, requireUser } from "@/lib/auth";
import { EVENT_TYPES } from "@/lib/events";
import { formatDate } from "@/lib/format";

/** The signed-in user's current event, and their account, from Postgres. */
async function AccountPanel() {
  const user = await requireUser();
  const event = await getCurrentEvent(user.id);
  return (
    <>
      <Link
        href="/events"
        className="group rounded-lg border bg-card px-3.5 py-3 shadow-sm hover:border-primary/40"
        aria-label={event ? `${event.name}: switch or edit events` : "Create an event"}
      >
        {event ? (
          <>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              {EVENT_TYPES[event.type]}
              <ChevronsUpDown className="size-3.5 group-hover:text-foreground" aria-hidden />
            </div>
            <div className="mt-0.5 text-sm font-semibold">{event.name}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {formatDate(event.eventDate.toISOString())}
              {event.venue ? ` · ${event.venue}` : ""}
            </div>
          </>
        ) : (
          <div className="text-sm font-medium text-primary">Create your first event</div>
        )}
      </Link>
      <div className="order-last mt-auto">
        <UserMenu user={user} />
      </div>
    </>
  );
}

async function MobileAccount() {
  const user = await requireUser();
  const event = await getCurrentEvent(user.id);
  return (
    <>
      <Link
        href="/events"
        className="ml-3 flex min-w-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium hover:bg-sidebar-accent"
      >
        <span className="truncate">{event?.name ?? "Events"}</span>
        <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
      <form action={signOut} className="ml-auto">
        <button type="submit" className="h-9 rounded-lg px-3 text-sm text-muted-foreground hover:bg-sidebar-accent">
          Sign out <span className="sr-only">{user.name}</span>
        </button>
      </form>
    </>
  );
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Heart className="size-4" aria-hidden />
      </span>
      <span className="font-serif text-2xl leading-none">Wedds</span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh">
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col gap-6 border-r bg-sidebar px-4 py-6 md:flex print:hidden">
        <div className="px-2">
          <Logo />
        </div>
        <Suspense fallback={<div className="h-[74px] rounded-lg border bg-card" />}>
          <AccountPanel />
        </Suspense>
        <Suspense fallback={<SidebarNavList />}>
          <SidebarNav />
        </Suspense>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center border-b bg-sidebar px-4 md:hidden print:hidden">
          <Logo />
          <Suspense>
            <MobileAccount />
          </Suspense>
        </header>
        <main className="flex-1 px-4 pt-6 pb-28 md:px-10 md:pt-8 md:pb-12">
          <div className="mx-auto flex max-w-6xl flex-col gap-6">{children}</div>
        </main>
      </div>
      <Suspense fallback={<BottomNavList />}>
        <BottomNav />
      </Suspense>
    </div>
  );
}

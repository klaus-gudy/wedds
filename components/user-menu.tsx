import { LogOut } from "lucide-react";
import { signOut } from "@/app/(auth)/actions";
import type { CurrentUser } from "@/lib/auth";
import { initials } from "@/lib/format";
import { formatPhone } from "@/lib/phone";

export function UserMenu({ user }: { user: CurrentUser }) {
  return (
    <div className="flex items-center gap-2.5 px-2">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
        {initials(user.name)}
      </span>
      <div className="min-w-0 flex-1 text-[13px]">
        <div className="truncate font-medium">{user.name}</div>
        <div className="truncate text-xs text-muted-foreground">{formatPhone(user.phoneNumber)}</div>
      </div>
      <form action={signOut}>
        <button
          type="submit"
          aria-label="Sign out"
          title="Sign out"
          className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
        >
          <LogOut className="size-4" aria-hidden />
        </button>
      </form>
    </div>
  );
}

import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ContributorRow, Wedding } from "@/lib/data";
import { reminderMessage, whatsappLink } from "@/lib/messages";

/** Opens WhatsApp with a Kiswahili reminder already typed in. */
export function RemindLink({
  contributor,
  wedding,
  size = "sm",
}: {
  contributor: Pick<ContributorRow, "name" | "phone" | "pledged" | "balance">;
  wedding: Wedding;
  size?: "sm" | "lg";
}) {
  if (!contributor.phone || contributor.balance <= 0) return null;
  const text = reminderMessage({
    name: contributor.name,
    pledged: contributor.pledged,
    balance: contributor.balance,
    wedding,
  });
  return (
    <Button asChild variant="outline" size={size}>
      <a
        href={whatsappLink(contributor.phone, text)}
        target="_blank"
        rel="noreferrer"
        aria-label={`Send ${contributor.name} a WhatsApp reminder`}
      >
        <MessageCircle aria-hidden />
        Remind
      </a>
    </Button>
  );
}

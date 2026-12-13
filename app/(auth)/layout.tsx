import { Heart } from "lucide-react";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex min-h-svh flex-col items-center bg-background px-4 py-10 sm:py-16">
      <div className="mb-8 flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Heart className="size-4.5" aria-hidden />
        </span>
        <span className="font-serif text-3xl leading-none">Wedds</span>
      </div>
      <div className="w-full max-w-md">{children}</div>
    </main>
  );
}

import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create an account · Wedds" };

async function Gate() {
  if (await getCurrentUser()) redirect("/");
  return <SignUpForm />;
}

export default function SignUpPage() {
  return (
    <Card className="px-2 py-7">
      <CardHeader>
        <h1 className="font-serif text-3xl">Start your event</h1>
        <CardDescription>
          Create an account and your first event. You’ll be its owner and can invite your committee later.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<div className="h-[520px] animate-pulse rounded-lg bg-muted" />}>
          <Gate />
        </Suspense>
      </CardContent>
    </Card>
  );
}

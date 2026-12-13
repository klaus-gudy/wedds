import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in · Wedds" };

async function Gate({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getCurrentUser()) redirect("/");
  const { next } = await searchParams;
  return <SignInForm next={typeof next === "string" ? next : "/"} />;
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <Card className="px-2 py-7">
      <CardHeader>
        <h1 className="font-serif text-3xl">Karibu tena</h1>
        <CardDescription>Sign in with your phone number to manage your event’s contributions.</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-muted" />}>
          <Gate searchParams={searchParams as Promise<{ next?: string }>} />
        </Suspense>
      </CardContent>
    </Card>
  );
}

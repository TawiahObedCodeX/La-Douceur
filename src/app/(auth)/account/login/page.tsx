import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/auth-forms";
import { Card } from "@/components/ui/display";
import { getSession } from "@/lib/auth";
import { safeNextPath } from "@/lib/redirects";

export const metadata = { title: "Sign In" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  const next = safeNextPath(params.next) || undefined;
  if (session) redirect(next ?? (session.role === "ADMIN" ? "/admin/dashboard" : "/account"));

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="mb-6 text-center">
        <p className="eyebrow">Welcome back</p>
        <h1 className="mt-2 font-display text-2xl text-ash-800 sm:text-3xl">Sign in</h1>
        <p className="mt-2 text-sm text-ash-500">Access your orders and check out faster.</p>
      </div>
      <Card className="p-5 sm:p-6">
        <LoginForm next={next} />
      </Card>
      <p className="mt-4 text-center text-xs text-ash-400">
        <Link href="/orders/track" className="underline">Tracking an order? Use your tracking link instead.</Link>
      </p>
    </div>
  );
}

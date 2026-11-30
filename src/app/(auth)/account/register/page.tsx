import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/auth-forms";
import { Card } from "@/components/ui/display";
import { getSession } from "@/lib/auth";
import { safeNextPath } from "@/lib/redirects";

export const metadata = { title: "Create Account" };
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  const next = safeNextPath(params.next) || undefined;
  if (session) redirect(next ?? "/account");

  return (
    <div className="mx-auto w-full max-w-lg">
      <div className="mb-6 text-center">
        <p className="eyebrow">Join La Douceur</p>
        <h1 className="mt-2 font-display text-2xl text-ash-800 sm:text-3xl">Create your account</h1>
        <p className="mt-2 text-sm text-ash-500">Keep your details ready and track previous orders.</p>
      </div>
      <Card className="p-5 sm:p-6">
        <RegisterForm next={next} />
      </Card>
    </div>
  );
}

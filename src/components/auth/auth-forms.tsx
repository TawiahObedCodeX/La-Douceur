"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { withNext } from "@/lib/redirects";

type Role = "CUSTOMER" | "ADMIN";

async function submitAuth(endpoint: string, body: unknown) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json();
  if (!response.ok || !payload.ok) {
    throw new Error(payload.error?.message ?? "Request failed.");
  }
  return payload.data.user as { id: string; role: Role; firstName: string };
}

export function LoginForm({ next }: { next?: string } = {}) {
  const router = useRouter();
  const { notify } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      const user = await submitAuth("/api/auth/login", {
        email: form.get("email"),
        password: form.get("password"),
      });
      notify(`Welcome back, ${user.firstName}.`);
      router.push(next ?? (user.role === "ADMIN" ? "/admin/dashboard" : "/account"));
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field label="Email address" htmlFor="email" required>
        <Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={Boolean(error)} />
      </Field>
      <Field label="Password" htmlFor="password" required>
        <Input id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={Boolean(error)} />
      </Field>
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      <Button type="submit" size="lg" loading={loading} className="w-full">Sign In</Button>
      <p className="text-center text-sm text-ash-500">
        New here? <Link href={withNext("/account/register", next)} className="font-medium text-ash-800 underline">Create an account</Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string } = {}) {
  const router = useRouter();
  const { notify } = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      await submitAuth("/api/auth/register", {
        firstName: form.get("firstName"),
        lastName: form.get("lastName"),
        email: form.get("email"),
        phone: form.get("phone") || undefined,
        password: form.get("password"),
      });
      notify("Your account is ready.");
      router.push(next ?? "/account");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to create account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" htmlFor="firstName" required>
          <Input id="firstName" name="firstName" autoComplete="given-name" required />
        </Field>
        <Field label="Last name" htmlFor="lastName" required>
          <Input id="lastName" name="lastName" autoComplete="family-name" required />
        </Field>
      </div>
      <Field label="Email address" htmlFor="email" required>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label="Phone number" htmlFor="phone" required>
        <Input id="phone" name="phone" type="tel" autoComplete="tel" required />
      </Field>
      <Field label="Password" htmlFor="password" hint="At least 8 characters." required>
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
      <Button type="submit" size="lg" loading={loading} className="w-full">Create Account</Button>
      <p className="text-center text-sm text-ash-500">
        Already have an account? <Link href={withNext("/account/login", next)} className="font-medium text-ash-800 underline">Sign in</Link>
      </p>
    </form>
  );
}

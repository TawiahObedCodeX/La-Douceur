export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ash-50/60 px-4 py-10 sm:px-6">
      <div className="w-full max-w-lg">{children}</div>
    </div>
  );
}

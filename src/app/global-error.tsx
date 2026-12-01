"use client";

import { useEffect } from "react";
import "./globals.css";
import { ErrorContent } from "@/components/errors/error-content";
import { ErrorIllustration } from "@/components/errors/error-illustration";
import { ErrorStatus } from "@/components/errors/error-status";
import { ERROR_PRESETS } from "@/components/errors/error-presets";

/**
 * Root error boundary. Replaces the root layout, so it must render its own
 * html/body and stay completely self-contained (no router, auth or cart
 * providers). It intentionally has no store navbar or footer.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const preset = ERROR_PRESETS.generic;

  useEffect(() => {
    console.error("[La Douceur GlobalError]", error.name, error.digest ?? "");
  }, [error]);

  return (
    <html lang="en">
      <body className="bg-ash-50 text-ash-800 antialiased">
        <div
          className="relative flex min-h-[100svh] flex-col overflow-x-clip bg-ash-50 text-ash-800"
          data-error-page="global-generic"
        >
          <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
            <div className="ld-anim-bg-orb absolute -right-24 -top-24 h-72 w-72 rounded-full bg-citrus-300/20 blur-3xl" />
            <div className="ld-anim-bg-orb absolute -bottom-28 -left-24 h-80 w-80 rounded-full bg-ash-100/50 blur-3xl" />
          </div>

          <main className="relative z-10 flex flex-1 items-center justify-center px-5 py-12 sm:px-8 sm:py-16 lg:py-20">
            <section
              aria-labelledby="error-page-heading"
              className="mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-14"
            >
              <div className="flex items-center justify-center lg:col-span-5">
                <div className="w-full max-w-[230px] min-[375px]:max-w-[260px] sm:max-w-[310px] lg:max-w-[370px]">
                  <ErrorIllustration type={preset.illustrationType} code={preset.errorCode} />
                </div>
              </div>

              <div className="flex w-full flex-col items-center lg:col-span-7 lg:items-start">
                <ErrorStatus
                  kind={preset.kind}
                  errorCode={preset.errorCode}
                  statusLabel={preset.statusLabel}
                />
                <ErrorContent heading={preset.heading} description={preset.description} />
                <div className="ld-stagger-4 mt-7 flex w-full flex-col items-stretch gap-3 sm:mt-8 sm:w-auto sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => reset()}
                    className="ld-btn inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-full bg-ash-800 px-6 py-3 text-[14px] font-medium text-white hover:bg-ash-900 sm:w-auto"
                  >
                    Try Again
                  </button>
                  <a
                    href="/"
                    className="ld-btn inline-flex min-h-[46px] w-full items-center justify-center rounded-full border border-ash-200 bg-white px-6 py-3 text-[14px] font-medium text-ash-800 hover:border-ash-500 hover:bg-ash-50 sm:w-auto"
                  >
                    Back to Home
                  </a>
                </div>
              </div>
            </section>
          </main>
        </div>
      </body>
    </html>
  );
}

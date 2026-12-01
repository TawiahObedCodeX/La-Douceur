"use client";

import { ErrorActions } from "./error-actions";
import { ErrorContent } from "./error-content";
import { ErrorIllustration } from "./error-illustration";
import { ErrorStatus } from "./error-status";
import type { ErrorPageProps } from "./types";

/**
 * Full-screen La Douceur error experience.
 * Deliberately renders without the store navbar or footer so recovery
 * actions stay the only way out of the page. Fluid from 320px to 4K.
 */
export function ErrorPage({
  kind,
  errorCode,
  statusLabel,
  heading,
  description,
  illustrationType,
  primaryAction,
  secondaryAction,
  tertiaryAction,
  supportInfo,
  isRetrying,
  retryFeedback,
  onRetry,
}: ErrorPageProps) {
  return (
    <div
      className="relative flex min-h-[100svh] flex-col overflow-x-clip bg-ash-50 text-ash-800"
      data-error-page={kind}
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
              <ErrorIllustration type={illustrationType} code={errorCode} />
            </div>
          </div>

          <div className="flex w-full flex-col items-center lg:col-span-7 lg:items-start">
            <ErrorStatus kind={kind} errorCode={errorCode} statusLabel={statusLabel} />
            <ErrorContent heading={heading} description={description} supportInfo={supportInfo} />
            <ErrorActions
              primaryAction={primaryAction}
              secondaryAction={secondaryAction}
              tertiaryAction={tertiaryAction}
              isRetrying={isRetrying}
              retryFeedback={retryFeedback}
              onRetry={onRetry}
            />
          </div>
        </section>
      </main>
    </div>
  );
}

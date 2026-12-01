interface ErrorContentProps {
  heading: string;
  description: string;
  supportInfo?: string;
}

export function ErrorContent({ heading, description, supportInfo }: ErrorContentProps) {
  return (
    <div className="mt-5 space-y-3.5 text-center sm:mt-6 lg:text-left">
      <h1
        id="error-page-heading"
        className="ld-stagger-2 text-balance font-display text-[1.75rem] font-medium leading-[1.14] tracking-[-0.02em] text-ash-800 sm:text-[2.25rem] lg:text-[2.625rem]"
      >
        {heading}
      </h1>
      <p className="ld-stagger-3 mx-auto max-w-[46ch] text-[15px] leading-[1.65] text-ash-600 sm:text-[16px] lg:mx-0">
        {description}
      </p>
      {supportInfo && (
        <p className="ld-stagger-3 mx-auto max-w-[46ch] text-[13px] leading-[1.55] text-ash-500 lg:mx-0">
          {supportInfo}
        </p>
      )}
    </div>
  );
}

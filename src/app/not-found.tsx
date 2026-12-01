import { ErrorPage } from "@/components/errors/error-page";
import { ERROR_PRESETS } from "@/components/errors/error-presets";

export default function NotFound() {
  const preset = ERROR_PRESETS["404"];

  return (
    <ErrorPage
      kind={preset.kind}
      errorCode={preset.errorCode}
      statusLabel={preset.statusLabel}
      heading={preset.heading}
      description={preset.description}
      illustrationType={preset.illustrationType}
      primaryAction={{ label: "Explore Our Menu", intent: "menu", href: "/menu" }}
      secondaryAction={{ label: "Back to Home", intent: "home", href: "/" }}
      tertiaryAction={{ label: "Go Back", intent: "back" }}
    />
  );
}

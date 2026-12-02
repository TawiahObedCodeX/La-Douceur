"use client";

import { useEffect, useRef, useState } from "react";
import Image, { type ImageProps } from "next/image";
import { cn } from "@/lib/utils";

/**
 * A drop-in next/image replacement for fill images. A brand shimmer sits
 * behind the image until the bitmap has loaded (or failed), then it is removed
 * from the DOM so no animation continues behind finished media.
 *
 * The parent element must be positioned (all current usages are relative or
 * absolute containers with a defined aspect ratio).
 */
export function LoadingImage({
  className,
  placeholderClassName,
  onLoad,
  onError,
  ...props
}: ImageProps & { placeholderClassName?: string }) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [settled, setSettled] = useState(false);

  // Cached images can complete before hydration attaches the load handler.
  useEffect(() => {
    if (imageRef.current?.complete) setSettled(true);
  }, []);

  return (
    <>
      {!settled && (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0",
            placeholderClassName ?? "skeleton-shine",
          )}
        />
      )}
      <Image
        {...props}
        ref={imageRef}
        onLoad={(event) => {
          setSettled(true);
          onLoad?.(event);
        }}
        onError={(event) => {
          setSettled(true);
          onError?.(event);
        }}
        className={className}
      />
    </>
  );
}

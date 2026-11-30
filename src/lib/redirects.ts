/** Keeps return URLs on this site so post-authentication redirects cannot be abused. */
export function safeNextPath(value: string | string[] | undefined, fallback = ""): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\") || /%5c/i.test(raw)) return fallback;
  if (/[\u0000-\u001F\u007F]/.test(raw)) return fallback;

  try {
    const url = new URL(raw, "http://local.invalid");
    if (url.origin !== "http://local.invalid") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function withNext(path: string, next?: string): string {
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}

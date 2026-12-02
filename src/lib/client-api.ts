const DEFAULT_TIMEOUT_MS = 20_000;

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const controller = new AbortController();
  let timedOut = false;

  const timer =
    timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;

  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: isFormData
        ? options.headers
        : {
            "Content-Type": "application/json",
            ...(options.headers ?? {}),
          },
    });
    const payload = await response.json();
    if (!response.ok || !payload.ok) {
      throw new Error(payload.error?.message ?? "Request failed.");
    }
    return payload.data as T;
  } catch (error) {
    if (timedOut) {
      throw new Error("The request took too long. Please check your connection and try again.");
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("The request was cancelled.");
    }
    throw error;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

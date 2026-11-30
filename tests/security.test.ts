import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("payment configuration", () => {
  it("keeps online payments disabled with no providers configured", async () => {
    vi.stubEnv("PAYMENT_ENABLED", "false");
    vi.resetModules();
    const { paymentConfig } = await import("@/config/payments");

    expect(paymentConfig.enabled).toBe(false);
    expect(paymentConfig.providers).toEqual([]);
    expect(paymentConfig.message).toContain("No online payment");
  });
});

describe("session tokens", () => {
  it("signs, verifies and rejects tampered sessions", async () => {
    vi.stubEnv("AUTH_SECRET", "test-secret-that-is-long-enough-for-signing");
    const {
      SESSION_COOKIE,
      sessionCookieOptions,
      signSession,
      verifySession,
    } = await import("@/lib/session-token");

    const token = await signSession({
      sub: "user-1",
      email: "customer@example.com",
      role: "CUSTOMER",
      firstName: "Ada",
    });

    await expect(verifySession(token)).resolves.toMatchObject({
      sub: "user-1",
      email: "customer@example.com",
      role: "CUSTOMER",
    });
    await expect(verifySession(`${token}tampered`)).resolves.toBeNull();
    await expect(verifySession(null)).resolves.toBeNull();

    expect(SESSION_COOKIE).toBe("ld_session");
    expect(sessionCookieOptions).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 604800,
    });
  });
});

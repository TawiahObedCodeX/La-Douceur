import { describe, expect, it, vi } from "vitest";
import { dispatchNotification, registerNotificationProvider } from "@/lib/notifications";

const event = {
  type: "ORDER_PLACED" as const,
  orderId: "order-1",
  orderNumber: "LD-20261128-ABCD",
  customerEmail: "customer@example.com",
};

describe("notification interface", () => {
  it("is a safe no-op with no registered providers", async () => {
    await expect(dispatchNotification(event)).resolves.toBeUndefined();
  });

  it("dispatches to registered providers and isolates failures", async () => {
    const failing = vi.fn().mockRejectedValue(new Error("provider down"));
    const succeeding = vi.fn().mockResolvedValue(undefined);
    registerNotificationProvider({ name: "failing", send: failing });
    registerNotificationProvider({ name: "succeeding", send: succeeding });

    await expect(dispatchNotification(event)).resolves.toBeUndefined();
    expect(failing).toHaveBeenCalledWith(event);
    expect(succeeding).toHaveBeenCalledWith(event);
  });
});

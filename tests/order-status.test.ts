import { describe, expect, it } from "vitest";
import { ConflictError } from "@/lib/api";
import { assertTransition, canTransition } from "@/lib/orders";
import { ORDER_FLOW, STATUS_LABELS, orderStatusTone } from "@/lib/order-status";

describe("order status transitions", () => {
  it("allows only the next step or cancellation", () => {
    expect(canTransition("ORDER_PLACED", "CONFIRMED")).toBe(true);
    expect(canTransition("ORDER_PLACED", "CANCELLED")).toBe(true);
    expect(canTransition("ORDER_PLACED", "PREPARING")).toBe(false);
    expect(canTransition("OUT_FOR_DELIVERY", "DELIVERED")).toBe(true);
    expect(canTransition("DELIVERED", "CANCELLED")).toBe(false);
    expect(canTransition("CANCELLED", "ORDER_PLACED")).toBe(false);
  });

  it("treats an unchanged status as a no-op and rejects invalid jumps", () => {
    expect(assertTransition("PREPARING", "PREPARING")).toBe(false);
    expect(() => assertTransition("ORDER_PLACED", "DELIVERED")).toThrow(ConflictError);
  });

  it("keeps cancellation outside the visual delivery flow", () => {
    expect(ORDER_FLOW.map((step) => step.status)).toEqual([
      "ORDER_PLACED",
      "CONFIRMED",
      "PREPARING",
      "READY_FOR_DISPATCH",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
    ]);
    expect(STATUS_LABELS.CANCELLED).toBe("Cancelled");
    expect(orderStatusTone("DELIVERED")).toBe("success");
    expect(orderStatusTone("CANCELLED")).toBe("danger");
  });
});

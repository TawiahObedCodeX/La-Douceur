/**
 * Notification seam. No external email/SMS provider is configured for this release, so
 * dispatch is intentionally a no-op until a provider is registered. Provider failures
 * never invalidate an order or an admin update.
 */

export type NotificationEvent =
  | {
      type: "ORDER_PLACED";
      orderId: string;
      orderNumber: string;
      customerEmail: string;
    }
  | {
      type: "ORDER_STATUS_CHANGED";
      orderId: string;
      orderNumber: string;
      status: string;
    };

export interface NotificationProvider {
  name: string;
  send(event: NotificationEvent): Promise<void>;
}

const providers: NotificationProvider[] = [];

export function registerNotificationProvider(provider: NotificationProvider) {
  providers.push(provider);
}

export async function dispatchNotification(event: NotificationEvent) {
  for (const provider of providers) {
    try {
      await provider.send(event);
    } catch {
      // Notification delivery must never break the underlying order workflow.
    }
  }
}

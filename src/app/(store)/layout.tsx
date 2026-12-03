import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ChatbotWidget } from "@/components/chatbot/chatbot-widget";
import { getCartView } from "@/lib/cart";
import { getSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [{ pricing, session }, settings] = await Promise.all([getCartView(), getSettings()]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        cartCount={pricing.itemCount}
        signedIn={Boolean(session)}
        isAdmin={session?.role === "ADMIN"}
        businessName={settings.businessName}
        logo={settings.logo}
      />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <ChatbotWidget businessName={settings.businessName} logo={settings.logo} />
    </div>
  );
}

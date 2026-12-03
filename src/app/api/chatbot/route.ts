import { ApiError, fail, ok, parseJson } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { getChatbotConfig } from "@/lib/chatbot/config";
import { getChatbotPublicStatus, handleChat } from "@/lib/chatbot/service";
import { DEFAULT_CHATBOT_CONFIG } from "@/lib/chatbot/types";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { chatRequestSchema } from "@/lib/validation";
import type { ChatSession } from "@/lib/chatbot/types";

export async function GET() {
  try {
    return ok(await getChatbotPublicStatus());
  } catch (error) {
    console.error("Chatbot status failed:", error);
    return ok({
      enabled: false,
      mode: "unavailable",
      businessName: "La Douceur",
      welcomeMessage: DEFAULT_CHATBOT_CONFIG.welcomeMessage,
      suggestedQuestions: DEFAULT_CHATBOT_CONFIG.suggestedQuestions,
      availabilityMessage: DEFAULT_CHATBOT_CONFIG.availabilityMessage,
      maxMessages: 20,
    });
  }
}

export async function POST(request: Request) {
  try {
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > 64_000) {
      throw new ApiError("The message is too large. Please shorten it and try again.", 413, "PAYLOAD_TOO_LARGE");
    }

    rateLimit(clientKey(request, "chatbot"), Number(process.env.CHATBOT_RATE_LIMIT ?? 20), 60_000);

    const input = chatRequestSchema.parse(await parseJson(request));
    const [session, config] = await Promise.all([getSession(), getChatbotConfig()]);
    const chatSession: ChatSession = session
      ? { sub: session.sub, role: session.role, firstName: session.firstName }
      : null;

    const response = await handleChat(input, chatSession, config);
    return ok(response);
  } catch (error) {
    return fail(error);
  }
}

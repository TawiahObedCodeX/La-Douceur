import { fail, ok, parseJson } from "@/lib/api";
import { appendChatbotFeedback } from "@/lib/chatbot/config";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { chatbotFeedbackSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "chatbot-feedback"), 10, 60_000);
    const input = chatbotFeedbackSchema.parse(await parseJson(request));
    await appendChatbotFeedback(input);
    return ok({ recorded: true });
  } catch (error) {
    return fail(error);
  }
}

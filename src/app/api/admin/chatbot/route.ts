import { fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import {
  getChatbotConfig,
  getChatbotFeedback,
  isChatbotEnvEnabled,
  writeChatbotConfig,
} from "@/lib/chatbot/config";
import { getProviderStatus } from "@/lib/chatbot/provider";
import { chatbotConfigSchema } from "@/lib/validation";

export async function GET() {
  try {
    await adminContext();
    const [config, feedback] = await Promise.all([getChatbotConfig(), getChatbotFeedback()]);
    const provider = getProviderStatus();
    const helpful = feedback.filter((entry) => entry.helpful).length;
    const notHelpful = feedback.length - helpful;

    return ok({
      config,
      provider,
      envEnabled: isChatbotEnvEnabled(),
      stats: {
        totalFeedback: feedback.length,
        helpful,
        notHelpful,
        helpfulRate: feedback.length > 0 ? Math.round((helpful / feedback.length) * 100) : null,
      },
      feedback: [...feedback].reverse().slice(0, 50),
    });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await adminContext();
    const input = chatbotConfigSchema.parse(await parseJson(request));
    await writeChatbotConfig(input);
    await audit({
      userId: admin.id,
      action: "CHATBOT_SETTINGS_UPDATED",
      entityType: "ChatbotSettings",
      entityId: "store-settings",
      details: {
        enabled: input.enabled,
        suggestedQuestions: input.suggestedQuestions.length,
        faqs: input.faqs.length,
      },
    });
    return ok({ config: input });
  } catch (error) {
    return fail(error);
  }
}

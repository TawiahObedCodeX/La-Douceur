export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
};

export type ChatPageContext = {
  path?: string;
  productSlug?: string;
};

export type ChatSession = {
  sub: string;
  role: "CUSTOMER" | "ADMIN";
  firstName: string;
} | null;

export type ChatbotMode = "ai" | "faq" | "unavailable";

export type ChatbotFaq = {
  question: string;
  answer: string;
};

export type ChatbotConfig = {
  enabled: boolean;
  welcomeMessage: string;
  suggestedQuestions: string[];
  availabilityMessage: string;
  faqs: ChatbotFaq[];
};

export type ChatbotFeedbackEntry = {
  id: string;
  helpful: boolean;
  topic: string | null;
  note: string | null;
  createdAt: string;
};

export type ChatbotStatus = {
  enabled: boolean;
  mode: ChatbotMode;
  businessName: string;
  welcomeMessage: string;
  suggestedQuestions: string[];
  availabilityMessage: string;
  maxMessages: number;
};

export type ChatResponse = {
  message: string;
  mode: ChatbotMode;
  suggestions: string[];
  degraded: boolean;
};

export const DEFAULT_CHATBOT_CONFIG: ChatbotConfig = {
  enabled: true,
  welcomeMessage:
    "Hello! Welcome to La Douceur. I'm your virtual assistant, here to help you explore our menu, learn about our products, place orders and get delivery information. How can I help you today?",
  suggestedQuestions: [
    "Explore Our Menu",
    "What Products Do You Offer?",
    "How Do I Place an Order?",
    "Do You Offer Delivery?",
    "Track My Order",
    "Contact La Douceur",
  ],
  availabilityMessage:
    "Our virtual assistant is temporarily unavailable. Please try again shortly or contact our team for assistance.",
  faqs: [],
};

export const DEFAULT_SUGGESTIONS = DEFAULT_CHATBOT_CONFIG.suggestedQuestions;

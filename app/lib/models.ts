export const FREE_MODELS = [
  { id: "openai/gpt-oss-120b:free", label: "GPT-OSS 120B" },
  { id: "openai/gpt-oss-20b:free", label: "GPT-OSS 20B" },
  { id: "meta-llama/llama-3.3-70b-instruct:free", label: "Llama 3.3 70B" },
  { id: "deepseek/deepseek-chat-v3-0324:free", label: "DeepSeek Chat v3" },
] as const;

export const DEFAULT_MODEL = FREE_MODELS[0].id;

export const FREE_MODEL_IDS: string[] = FREE_MODELS.map((m) => m.id);

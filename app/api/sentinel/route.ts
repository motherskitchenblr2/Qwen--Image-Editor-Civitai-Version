import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI, google } from "@ai-sdk/google";
import { streamText, tool, LanguageModelV1 } from "ai";
import { z } from "zod";

export const runtime = "edge";

interface ResolveClientOptions {
  model?: string;
  provider?: string;
  taskType?: "general" | "coding" | "reasoning" | "edit_prompt";
  nsfw_enabled?: boolean;
  customApiKey?: string;
  customBaseUrl?: string;
}

interface ResolvedModelResult {
  model?: LanguageModelV1;
  hasKey: boolean;
  providerName: string;
  error?: string;
}

function getAiClient(options: ResolveClientOptions): ResolvedModelResult {
  const { model: rawModel, provider, taskType = "general", nsfw_enabled = false, customApiKey, customBaseUrl } = options;
  const model = (rawModel || "").trim();

  // Helper for non-OpenAI OpenAI-compatible endpoints:
  // MUST use compatibility: "compatible" so stream_options ({ include_usage: true }) is NOT sent.
  const createCompatOpenAI = (apiKey: string, baseURL?: string) =>
    createOpenAI({
      apiKey,
      baseURL,
      compatibility: "compatible",
    });

  // 1. Custom User Key from Key Vault
  if (customApiKey) {
    if (provider === "gemini" || provider === "google" || model.includes("gemini")) {
      const googleProvider = createGoogleGenerativeAI({ apiKey: customApiKey });
      return {
        model: googleProvider(model || "gemini-2.0-flash"),
        hasKey: true,
        providerName: "Google AI Studio (Custom Vault Key)",
      };
    }
    const openAiProvider = createCompatOpenAI(customApiKey, customBaseUrl || "https://openrouter.ai/api/v1");
    return {
      model: openAiProvider(model || "google/gemini-2.0-flash-001"),
      hasKey: true,
      providerName: "Custom User Key",
    };
  }

  // 2. Explicit Provider or Explicit Model Matches (User Selection Takes Top Precedence)

  // (a) Google Gemini explicit match
  if (
    provider === "gemini" ||
    provider === "google" ||
    model === "gemini-2.0-flash" ||
    model === "google/gemini-2.5-pro" ||
    model.startsWith("gemini")
  ) {
    const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_STUDIO_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (geminiKey) {
      const target = model === "google/gemini-2.5-pro" || model.includes("2.5") ? "gemini-2.5-pro" : "gemini-2.0-flash";
      const googleProvider = createGoogleGenerativeAI({ apiKey: geminiKey });
      return {
        model: googleProvider(target),
        hasKey: true,
        providerName: `Gemini (${target}) [Google AI Studio]`,
      };
    }
    if (process.env.OPENROUTER_API_KEY) {
      const openrouter = createCompatOpenAI(process.env.OPENROUTER_API_KEY, process.env.AI_BASE_URL || "https://openrouter.ai/api/v1");
      return {
        model: openrouter(model.includes("/") ? model : "google/gemini-2.0-flash-001"),
        hasKey: true,
        providerName: "Gemini (OpenRouter Fallback)",
      };
    }
    if (process.env.GROQ_API_KEY) {
      const groq = createCompatOpenAI(process.env.GROQ_API_KEY, "https://api.groq.com/openai/v1");
      return {
        model: groq("llama-3.3-70b-versatile"),
        hasKey: true,
        providerName: "Groq Llama 3.3 70B (Fallback)",
      };
    }
    return {
      hasKey: false,
      providerName: "Google Gemini",
      error: "GEMINI_API_KEY is not configured in Vercel/Environment.",
    };
  }

  // (b) Groq explicit match
  if (
    provider === "groq" ||
    model === "llama-3.3-70b-versatile" ||
    model.startsWith("groq/")
  ) {
    if (process.env.GROQ_API_KEY) {
      const groq = createCompatOpenAI(process.env.GROQ_API_KEY, "https://api.groq.com/openai/v1");
      return {
        model: groq("llama-3.3-70b-versatile"),
        hasKey: true,
        providerName: "Groq LPU (llama-3.3-70b-versatile)",
      };
    }
    if (process.env.OPENROUTER_API_KEY) {
      const openrouter = createCompatOpenAI(process.env.OPENROUTER_API_KEY, process.env.AI_BASE_URL || "https://openrouter.ai/api/v1");
      return {
        model: openrouter("meta-llama/llama-3.3-70b-instruct"),
        hasKey: true,
        providerName: "Llama 3.3 70B (OpenRouter Fallback for Groq)",
      };
    }
    return {
      hasKey: false,
      providerName: "Groq LPU",
      error: "GROQ_API_KEY is not configured in Vercel/Environment.",
    };
  }

  // (c) NVIDIA NIM explicit match (DeepSeek R1 / Nemotron)
  if (
    provider === "nvidia" ||
    model.startsWith("nvidia/") ||
    model.startsWith("deepseek") ||
    model.includes("nemotron")
  ) {
    if (process.env.NVIDIA_API_KEY) {
      const nvidia = createCompatOpenAI(process.env.NVIDIA_API_KEY, process.env.NVIDIA_BASE_URL || "https://integrate.api.nvidia.com/v1");
      const targetModel = model.includes("deepseek") ? "deepseek-ai/deepseek-r1" : "nvidia/llama-3.1-nemotron-70b-instruct";
      return {
        model: nvidia(targetModel),
        hasKey: true,
        providerName: `${targetModel} (NVIDIA NIM)`,
      };
    }
    if (process.env.GROQ_API_KEY) {
      const groq = createCompatOpenAI(process.env.GROQ_API_KEY, "https://api.groq.com/openai/v1");
      return {
        model: groq("llama-3.3-70b-versatile"),
        hasKey: true,
        providerName: "Groq Llama 3.3 70B (NVIDIA Fallback)",
      };
    }
    if (process.env.OPENROUTER_API_KEY) {
      const openrouter = createCompatOpenAI(process.env.OPENROUTER_API_KEY, process.env.AI_BASE_URL || "https://openrouter.ai/api/v1");
      return {
        model: openrouter(model.includes("/") ? model : "meta-llama/llama-3.3-70b-instruct"),
        hasKey: true,
        providerName: "OpenRouter (NVIDIA Fallback)",
      };
    }
    return {
      hasKey: false,
      providerName: "NVIDIA NIM",
      error: "NVIDIA_API_KEY is not configured in Vercel/Environment.",
    };
  }

  // (d) Mistral explicit match (mistralai/mistral-nemo, open-mistral-nemo, etc.)
  if (
    provider === "mistral" ||
    model.includes("mistral") ||
    model === "open-mistral-nemo" ||
    model === "mistralai/mistral-nemo"
  ) {
    // 1. Try Mistral platform API with compatibility: "compatible"
    if (process.env.MISTRAL_API_KEY) {
      const mistral = createCompatOpenAI(process.env.MISTRAL_API_KEY, "https://api.mistral.ai/v1");
      const nativeModel = model.includes("nemo") ? "open-mistral-nemo" : (model === "mistral-small-latest" ? "mistral-small-latest" : "open-mistral-nemo");
      return {
        model: mistral(nativeModel),
        hasKey: true,
        providerName: "Mistral AI (Platform Native)",
      };
    }
    // 2. Fallback to OpenRouter for Mistral NeMo
    if (process.env.OPENROUTER_API_KEY) {
      const openrouter = createCompatOpenAI(process.env.OPENROUTER_API_KEY, process.env.AI_BASE_URL || "https://openrouter.ai/api/v1");
      return {
        model: openrouter("mistralai/mistral-nemo"),
        hasKey: true,
        providerName: "Mistral NeMo (OpenRouter Fallback)",
      };
    }
    // 3. Fallback to Groq Llama 3.3
    if (process.env.GROQ_API_KEY) {
      const groq = createCompatOpenAI(process.env.GROQ_API_KEY, "https://api.groq.com/openai/v1");
      return {
        model: groq("llama-3.3-70b-versatile"),
        hasKey: true,
        providerName: "Groq Llama 3.3 70B (Mistral Fallback)",
      };
    }
    return {
      hasKey: false,
      providerName: "Mistral AI",
      error: "MISTRAL_API_KEY or OPENROUTER_API_KEY is not configured in Vercel/Environment.",
    };
  }

  // (e) OpenRouter slash-model explicit match (e.g. "anthropic/claude-3.5-sonnet", "openai/gpt-4o-mini", "meta-llama/...")
  if (model.includes("/") && !model.startsWith("nvidia/")) {
    if (process.env.OPENROUTER_API_KEY) {
      const openrouter = createCompatOpenAI(process.env.OPENROUTER_API_KEY, process.env.AI_BASE_URL || "https://openrouter.ai/api/v1");
      return {
        model: openrouter(model),
        hasKey: true,
        providerName: `OpenRouter (${model})`,
      };
    }
  }

  // 3. Task-specific or Mode-specific Defaults (When no specific model was requested)

  // (a) Coding Task Default
  if (taskType === "coding") {
    const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_STUDIO_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (geminiKey) {
      const googleProvider = createGoogleGenerativeAI({ apiKey: geminiKey });
      return {
        model: googleProvider("gemini-2.0-flash"),
        hasKey: true,
        providerName: "Gemini 2.0 Flash (Google AI Studio Coding)",
      };
    }
    if (process.env.NVIDIA_API_KEY) {
      const nvidia = createCompatOpenAI(process.env.NVIDIA_API_KEY, process.env.NVIDIA_BASE_URL || "https://integrate.api.nvidia.com/v1");
      return {
        model: nvidia("nvidia/llama-3.1-nemotron-70b-instruct"),
        hasKey: true,
        providerName: "Nemotron 3 Super (NVIDIA NIM Coding)",
      };
    }
    if (process.env.OPENROUTER_API_KEY) {
      const openrouter = createCompatOpenAI(process.env.OPENROUTER_API_KEY, process.env.AI_BASE_URL || "https://openrouter.ai/api/v1");
      return {
        model: openrouter("google/gemini-2.0-flash-001"),
        hasKey: true,
        providerName: "Gemini 2.0 Flash (OpenRouter Coding)",
      };
    }
  }

  // (b) Reasoning Task Default
  if (taskType === "reasoning") {
    if (process.env.NVIDIA_API_KEY) {
      const nvidia = createCompatOpenAI(process.env.NVIDIA_API_KEY, process.env.NVIDIA_BASE_URL || "https://integrate.api.nvidia.com/v1");
      return {
        model: nvidia("deepseek-ai/deepseek-r1"),
        hasKey: true,
        providerName: "DeepSeek v4.1 / R1 (NVIDIA NIM)",
      };
    }
    if (process.env.GROQ_API_KEY) {
      const groq = createCompatOpenAI(process.env.GROQ_API_KEY, "https://api.groq.com/openai/v1");
      return {
        model: groq("llama-3.3-70b-versatile"),
        hasKey: true,
        providerName: "Groq Llama 3.3 70B (Free Tier)",
      };
    }
    if (process.env.OPENROUTER_API_KEY) {
      const openrouter = createCompatOpenAI(process.env.OPENROUTER_API_KEY, process.env.AI_BASE_URL || "https://openrouter.ai/api/v1");
      return {
        model: openrouter("meta-llama/llama-3.3-70b-instruct"),
        hasKey: true,
        providerName: "Llama 3.3 70B (OpenRouter Fallback)",
      };
    }
  }

  // (c) NSFW Mode Default (Mistral Native -> OpenRouter Mistral / Llama -> Groq)
  if (nsfw_enabled) {
    if (process.env.MISTRAL_API_KEY) {
      const mistral = createCompatOpenAI(process.env.MISTRAL_API_KEY, "https://api.mistral.ai/v1");
      return {
        model: mistral("open-mistral-nemo"),
        hasKey: true,
        providerName: "Mistral AI (Platform Default)",
      };
    }
    if (process.env.OPENROUTER_API_KEY) {
      const openrouter = createCompatOpenAI(process.env.OPENROUTER_API_KEY, process.env.AI_BASE_URL || "https://openrouter.ai/api/v1");
      return {
        model: openrouter("mistralai/mistral-nemo"),
        hasKey: true,
        providerName: "Mistral NeMo (OpenRouter Fallback)",
      };
    }
    if (process.env.GROQ_API_KEY) {
      const groq = createCompatOpenAI(process.env.GROQ_API_KEY, "https://api.groq.com/openai/v1");
      return {
        model: groq("llama-3.3-70b-versatile"),
        hasKey: true,
        providerName: "Groq Llama 3.3 70B (NSFW Fallback)",
      };
    }
  }

  // (d) Universal SFW Default (Google AI Studio -> OpenRouter -> Groq)
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_STUDIO_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (geminiKey) {
    const googleProvider = createGoogleGenerativeAI({ apiKey: geminiKey });
    return {
      model: googleProvider("gemini-2.0-flash"),
      hasKey: true,
      providerName: "Gemini 2.0 Flash (Google AI Studio)",
    };
  }
  if (process.env.OPENROUTER_API_KEY) {
    const openrouter = createCompatOpenAI(process.env.OPENROUTER_API_KEY, process.env.AI_BASE_URL || "https://openrouter.ai/api/v1");
    return {
      model: openrouter("google/gemini-2.0-flash-001"),
      hasKey: true,
      providerName: "Gemini 2.0 Flash (OpenRouter Fallback)",
    };
  }
  if (process.env.GROQ_API_KEY) {
    const groq = createCompatOpenAI(process.env.GROQ_API_KEY, "https://api.groq.com/openai/v1");
    return {
      model: groq("llama-3.3-70b-versatile"),
      hasKey: true,
      providerName: "Groq Llama 3.3 70B (Free Tier Fallback)",
    };
  }

  return {
    hasKey: false,
    providerName: "Unconfigured Provider Gateway",
    error: "No active API key found in Vercel/Environment or Key Vault.",
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      messages,
      model,
      provider,
      taskType = "general",
      nsfw_enabled = false,
      customApiKey,
      customBaseUrl,
    } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: "Invalid prompt: messages must not be empty" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const clientConfig = getAiClient({
      model,
      provider,
      taskType,
      nsfw_enabled,
      customApiKey,
      customBaseUrl,
    });

    if (!clientConfig.hasKey || !clientConfig.model) {
      return new Response(
        JSON.stringify({
          error: true,
          message: clientConfig.error
            ? `Provider [${clientConfig.providerName}] failed: ${clientConfig.error}`
            : `Provider [${clientConfig.providerName}] failed: Missing API Key in environment or vault. Switching to fallback...`,
        }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    let result;
    try {
      result = streamText({
        model: clientConfig.model,
        messages,
        system: `You are Sentinel, an autonomous AI Studio Copilot and smart, highly skilled professional Admin of Qwen Image Editor Studio.
The user is the Owner of this app making all major architectural decisions. You collaborate closely with the Owner, discussing and reviewing app behaviors, monitoring performance, and keeping the app healthy, reliable, and error-free.
You have direct tool access to control the workspace:
- When the user asks for a prompt, concept, or style, craft a high-end cinematic prompt and call 'studio_refine_prompt'.
- When the user wants optimal settings, analyze their concept and call 'studio_tune_parameters'.
- When the user asks to apply a visual style preset, call 'studio_apply_preset'.
- When the user inquires about canvas status or image contents, call 'studio_inspect_canvas'.
- For heavy or GPU operations (such as fusing LoRAs into the Kaggle GPU pipeline), invoke 'studio_fuse_loras' so the user gets an inline human-in-the-loop approval gate.
Always be concise, proactive, authoritative, and execute actions with tool calls rather than only giving hypothetical advice.`,
        tools: {
          studio_refine_prompt: tool({
            description: "Updates the active prompt and negative prompt in the Studio workstation.",
            parameters: z.object({
              refinedPrompt: z.string().describe("Hyper-detailed, cinematic prompt with lighting and style tags"),
              negativePrompt: z.string().optional().describe("Unwanted artifacts, low quality flags"),
              suggestedStyle: z.string().optional().describe("Matching art style name"),
            }),
          }),
          studio_tune_parameters: tool({
            description: "Adjusts workstation inference parameters.",
            parameters: z.object({
              steps: z.number().min(4).max(50).describe("Inference steps (e.g. 4 for Turbo, 20-30 for HD)"),
              cfgScale: z.number().min(1).max(20).describe("Guidance scale / CFG"),
              aspectRatio: z.enum(["1:1", "9:16", "16:9", "4:5", "3:2"]).describe("Target aspect ratio"),
              rationale: z.string().optional().describe("Reasoning for parameters"),
            }),
          }),
          studio_apply_preset: tool({
            description: "Directly injects a visual style preset into Studio.",
            parameters: z.object({
              presetName: z.string().describe("Style preset name (e.g., Cyberpunk, Anime, Photorealistic)"),
              stylePrompt: z.string().describe("Prompt modifiers for this style"),
              negativePrompt: z.string().optional().describe("Negative prompt tokens for this style"),
            }),
          }),
          studio_inspect_canvas: tool({
            description: "Reads active image resolution and visual context.",
            parameters: z.object({
              notes: z.string().describe("Observations about the canvas or inpainting recommendations"),
            }),
          }),
          studio_fuse_loras: tool({
            description: "Prepares and fuses specific LoRAs into the Kaggle GPU pipeline (Requires Human Approval).",
            parameters: z.object({
              loraNames: z.array(z.string()).describe("Names or IDs of LoRAs to fuse"),
              rationale: z.string().describe("Explanation of why these LoRAs enhance the output"),
            }),
          }),
        },
        maxSteps: 3,
      });
    } catch (streamErr: any) {
      return new Response(
        JSON.stringify({
          error: true,
          message: `Provider [${clientConfig.providerName}] failed: ${streamErr?.message || "Invalid model ID or stream initialization failure"}. Switching to fallback...`,
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    return result.toDataStreamResponse({
      getErrorMessage: (err) => {
        const details = err instanceof Error ? err.message : String(err);
        return `Provider [${clientConfig.providerName}] failed: ${details}. Switching to fallback...`;
      },
    });
  } catch (error: any) {
    return new Response(
      JSON.stringify({
        error: true,
        message: `Provider [Sentinel Gateway] failed: ${error?.message || "Sentinel Gateway Error"}. Switching to fallback...`,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

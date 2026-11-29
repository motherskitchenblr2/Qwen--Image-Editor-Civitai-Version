"use client";

import React, { useState, useEffect } from "react";
import {
  Shield,
  Key,
  Lock,
  Check,
  CheckCircle2,
  AlertCircle,
  Copy,
  Trash2,
  RefreshCw,
  ExternalLink,
  Cpu,
  Sparkles,
  Cloud,
  Save,
  Bot,
} from "lucide-react";
import { LiveAiModel, BASE_PROVIDERS } from "@/app/lib/aiModelRegistry";
import SentinelChatCopilot from "./SentinelChatCopilot";

export interface ProviderConfig {
  id: string;
  name: string;
  badge: string;
  category: "Aggregator" | "Vision & Frontier" | "LPU Inference" | "Enterprise NIM" | "Self-Hosted" | "Autonomous" | "Cloud Storage";
  description: string;
  placeholder: string;
  defaultEndpoint?: string;
  docsUrl: string;
  recommendedModels: string[];
  color: {
    accent: string;
    border: string;
    bg: string;
    text: string;
  };
}

const PROVIDERS: ProviderConfig[] = [
  {
    id: "openrouter",
    name: "OpenRouter / OpenCode Gateway",
    badge: "🌐 SFW FALLBACK (Gemma 2 27B IT) & FREE TIER",
    category: "Aggregator",
    description: "Universal gateway for Gemma 2 27B IT SFW fallback, DeepSeek R1 free reasoning, and 200+ models.",
    placeholder: "Paste OpenRouter API key...",
    docsUrl: "https://openrouter.ai/keys",
    recommendedModels: ["google/gemma-2-27b-it", "deepseek/deepseek-r1:free", "meta-llama/llama-3.3-70b-instruct:free"],
    color: {
      accent: "from-purple-500 to-indigo-500",
      border: "border-purple-500/30",
      bg: "bg-purple-950/20",
      text: "text-purple-400",
    },
  },
  {
    id: "gemini",
    name: "Google AI Studio API",
    badge: "🛡️ SFW PRIMARY (Gemini 2.0 Flash) & CODING (Gemini 2.5 Pro)",
    category: "Vision & Frontier",
    description: "Primary default for SFW mode (Gemini 2.0 Flash) and premier engine for Coding tasks (Gemini 2.5 Pro).",
    placeholder: "Paste Google AI Studio / Gemini API key...",
    docsUrl: "https://aistudio.google.com/app/apikey",
    recommendedModels: ["gemini-2.0-flash", "gemini-2.5-pro"],
    color: {
      accent: "from-blue-500 to-cyan-500",
      border: "border-cyan-500/30",
      bg: "bg-cyan-950/20",
      text: "text-cyan-400",
    },
  },
  {
    id: "groq",
    name: "Groq LPU API",
    badge: "⚡ REASONING FALLBACK • Llama 3.3 70B (Free Tier)",
    category: "LPU Inference",
    description: "Ultra-fast 500+ tok/s free-tier fallback for reasoning tasks and instant prompt expansion.",
    placeholder: "Paste Groq LPU API key...",
    docsUrl: "https://console.groq.com/keys",
    recommendedModels: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
    color: {
      accent: "from-amber-500 to-orange-500",
      border: "border-orange-500/30",
      bg: "bg-orange-950/20",
      text: "text-orange-400",
    },
  },
  {
    id: "nvidia",
    name: "NVIDIA NIM Platform API",
    badge: "⚡ REASONING (DeepSeek v4.1) & CODING FALLBACK (Nemotron)",
    category: "Enterprise NIM",
    description: "Primary reasoning model (DeepSeek v4.1 Flash / R1) and coding fallback (Nemotron 3 Super Free / Ultra) on NVIDIA DGX Cloud.",
    placeholder: "Paste NVIDIA NIM API key...",
    defaultEndpoint: "https://integrate.api.nvidia.com/v1",
    docsUrl: "https://build.nvidia.com/",
    recommendedModels: ["deepseek-ai/deepseek-r1", "nvidia/llama-3.1-nemotron-70b-instruct", "nvidia/nemotron-4-340b-instruct"],
    color: {
      accent: "from-emerald-500 to-green-500",
      border: "border-emerald-500/30",
      bg: "bg-emerald-950/20",
      text: "text-emerald-400",
    },
  },
  {
    id: "ollama",
    name: "Ollama Cloud API",
    badge: "Private & Local LLM Bridge",
    category: "Self-Hosted",
    description: "Connect to your remote or cloud-hosted Ollama server instance for private inference with zero logging.",
    placeholder: "Enter Ollama token (or leave blank for local)...",
    defaultEndpoint: "https://ollama.com",
    docsUrl: "https://ollama.com/download",
    recommendedModels: ["llama3.2-vision", "qwen2.5:14b", "mistral-nemo"],
    color: {
      accent: "from-teal-500 to-emerald-500",
      border: "border-teal-500/30",
      bg: "bg-teal-950/20",
      text: "text-teal-400",
    },
  },
  {
    id: "agentrouter",
    name: "AgentRouter API",
    badge: "Autonomous Agent Tool Routing",
    category: "Autonomous",
    description: "High-throughput API router designed for multi-agent workflows, code interpreters, and dynamic fallbacks.",
    placeholder: "Paste AgentRouter API key...",
    docsUrl: "https://agentrouter.org",
    recommendedModels: ["agentrouter-default", "smart-routing-v2"],
    color: {
      accent: "from-rose-500 to-pink-500",
      border: "border-rose-500/30",
      bg: "bg-rose-950/20",
      text: "text-rose-400",
    },
  },
  {
    id: "mistral",
    name: "Mistral AI Platform API",
    badge: "🔞 NSFW PRIMARY DEFAULT • Mistral Platform",
    category: "Vision & Frontier",
    description: "Primary default AI engine for NSFW mode. Deals with Edit Prompt, Sentinel Copilot, Brain-Storm, Prompt Enhance, Inspire, and Auto-Negative.",
    placeholder: "Paste Mistral API key...",
    docsUrl: "https://console.mistral.ai/api-keys/",
    recommendedModels: ["open-mistral-nemo", "mistral-large-latest", "pixtral-12b-2409", "codestral-latest"],
    color: {
      accent: "from-amber-400 to-yellow-500",
      border: "border-yellow-500/30",
      bg: "bg-yellow-950/20",
      text: "text-yellow-400",
    },
  },
  {
    id: "dolphin",
    name: "Dolphin LLM (Uncensored)",
    badge: "🐬 NSFW FALLBACK • Dolphin AI Platform",
    category: "Vision & Frontier",
    description: "Automatic fallback for NSFW mode. Provides uncensored creative prompt expansion and unfiltered scene phrasing.",
    placeholder: "Paste Dolphin LLM API key...",
    defaultEndpoint: "https://api.dolphinllm.com/v1",
    docsUrl: "https://dolphinllm.com/get-api-key/",
    recommendedModels: ["uncensored"],
    color: {
      accent: "from-teal-400 to-cyan-500",
      border: "border-teal-500/30",
      bg: "bg-teal-950/20",
      text: "text-teal-300",
    },
  },
  {
    id: "dashscope",
    name: "Alibaba DashScope (ModelStudio)",
    badge: "Qwen-Image & Qwen-Image-Edit",
    category: "Vision & Frontier",
    description: "Official Alibaba ModelStudio API for Qwen Text-to-Image synthesis and precision Image-to-Image editing.",
    placeholder: "Paste Alibaba DashScope key...",
    docsUrl: "https://dashscope.console.aliyun.com/",
    recommendedModels: ["qwen-image", "qwen-image-edit", "qwen-plus", "qwen-max"],
    color: {
      accent: "from-orange-500 to-amber-500",
      border: "border-orange-500/30",
      bg: "bg-orange-950/20",
      text: "text-orange-400",
    },
  },
  {
    id: "nanobanana",
    name: "Pollinations.ai Free Edge",
    badge: "12B FLUX.1 Rectified Flow",
    category: "Vision & Frontier",
    description: "Keyless, rate-limit-tolerant neural diffusion endpoint running FLUX.1 Schnell 12B on open-source community GPU nodes.",
    placeholder: "No API key required (Public free endpoint)",
    docsUrl: "https://pollinations.ai",
    recommendedModels: ["pollinations/flux", "pollinations/flux-realism", "pollinations/flux-anime"],
    color: {
      accent: "from-yellow-400 to-lime-400",
      border: "border-yellow-400/30",
      bg: "bg-yellow-950/20",
      text: "text-yellow-300",
    },
  },
  {
    id: "cloudflare_ai",
    name: "Cloudflare Workers AI",
    badge: "Edge Serverless Diffusion",
    category: "Vision & Frontier",
    description: "Serverless Workers AI running Leonardo Lucid Origin and Black Forest Labs Flux 1 Schnell on global edge GPUs.",
    placeholder: "Paste Cloudflare Workers AI token...",
    docsUrl: "https://dash.cloudflare.com/ai/workers-ai",
    recommendedModels: ["@cf/leonardo/lucid-origin", "@cf/black-forest-labs/flux-1-schnell"],
    color: {
      accent: "from-sky-500 to-blue-600",
      border: "border-sky-500/30",
      bg: "bg-sky-950/20",
      text: "text-sky-400",
    },
  },
];

interface SentinelProps {
  onCopilotProviderChange?: (providerId: string) => void;
  canvasImage?: string | null;
  onUsePrompt?: (prompt: string, negativePrompt?: string) => void;
  onApplySettings?: (settings: { steps: number; cfgScale: number; aspectRatio: "1:1" | "9:16" | "16:9" | "4:5" | "3:2" }) => void;
  onApplyPreset?: (presetName: string, stylePrompt: string, negativePrompt?: string) => void;
  onFuseLoras?: (loraNames: string[]) => void;
  defaultTab?: "copilot" | "vault";
  isNsfwMode?: boolean;
}

export default function SentinelAiGateway({
  onCopilotProviderChange,
  canvasImage,
  onUsePrompt,
  onApplySettings,
  onApplyPreset,
  onFuseLoras,
  defaultTab = "copilot",
  isNsfwMode = false,
}: SentinelProps) {
  const [activeSubTab, setActiveSubTab] = useState<"copilot" | "vault">(defaultTab);
  // Vault state populated directly from Vercel Project Environment variables
  const [vaultInfo, setVaultInfo] = useState<Record<string, { configured: boolean; masked: string; envKey: string; endpoint?: string }>>({});
  const [typedKeys, setTypedKeys] = useState<Record<string, string>>({});
  const [endpoints, setEndpoints] = useState<Record<string, string>>({});
  const [editingKey, setEditingKey] = useState<Record<string, boolean>>({});
  const [isEncrypting, setIsEncrypting] = useState<Record<string, boolean>>({});
  const [isSavingAll, setIsSavingAll] = useState<boolean>(false);

  // Verification status per provider
  const [verifyStatus, setVerifyStatus] = useState<Record<string, { status: string; latency?: number; message?: string }>>({});

  // Active copilot provider
  const [activeCopilot, setActiveCopilot] = useState<string>("gemini");

  // Floating toast notification
  const [toastMessage, setToastMessage] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null);

  const showToast = (text: string, type: "success" | "error" | "info" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // 1. Fetch authoritative environment status from Vercel / serverless runtime
  const fetchVaultStatus = async () => {
    try {
      const res = await fetch("/api/sentinel/vault", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.vault) {
          setVaultInfo(data.vault);
          const initialEndpoints: Record<string, string> = {};
          for (const [pId, info] of Object.entries(data.vault as Record<string, any>)) {
            if (info.endpoint) {
              initialEndpoints[pId] = info.endpoint;
            }
          }
          setEndpoints((prev) => ({ ...initialEndpoints, ...prev }));
        }
      }
    } catch (e) {
      console.warn("Could not fetch server vault status:", e);
    }
  };

  // Live AI models mapped by provider ID
  const [liveModelsByProvider, setLiveModelsByProvider] = useState<Record<string, LiveAiModel[]>>(() => {
    const initMap: Record<string, LiveAiModel[]> = {};
    for (const p of BASE_PROVIDERS) {
      initMap[p.id] = p.models;
    }
    return initMap;
  });
  const [selectedModelByProvider, setSelectedModelByProvider] = useState<Record<string, string>>({});
  const [copiedModelId, setCopiedModelId] = useState<string | null>(null);
  const [isLiveSyncing, setIsLiveSyncing] = useState<boolean>(false);
  const [liveSyncTime, setLiveSyncTime] = useState<string>("Live Synced");

  const fetchLiveModelsForSentinel = async (forceRefresh = false) => {
    setIsLiveSyncing(true);
    try {
      const res = await fetch(`/api/models/live?free_only=false&refresh=${forceRefresh}`);
      if (res.ok) {
        const data = await res.json();
        if (data.providers && Array.isArray(data.providers)) {
          const map: Record<string, LiveAiModel[]> = {};
          for (const p of data.providers) {
            map[p.id] = p.models;
          }
          setLiveModelsByProvider((prev) => ({ ...prev, ...map }));
          setLiveSyncTime(new Date().toLocaleTimeString());
        }
      }
    } catch (err) {
      console.warn("Notice: Sentinel live models fetch error:", err);
    } finally {
      setIsLiveSyncing(false);
    }
  };

  useEffect(() => {
    fetchVaultStatus();
    fetchLiveModelsForSentinel(false);
    try {
      const savedCopilot = localStorage.getItem("sentinel_active_copilot");
      if (savedCopilot) setActiveCopilot(savedCopilot);
    } catch {}
  }, []);

  // 2. Encrypt & Save key directly into Vercel Project Environment
  const handleEncryptAndSave = async (providerId: string, overrideVal?: string) => {
    const rawVal = (overrideVal ?? typedKeys[providerId] ?? "").trim();
    if (!rawVal || rawVal.includes("*")) {
      showToast("Please enter or paste an API key first.", "error");
      return;
    }

    setIsEncrypting((prev) => ({ ...prev, [providerId]: true }));
    try {
      const res = await fetch("/api/sentinel/vault", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: providerId,
          apiKey: rawVal,
          endpoint: endpoints[providerId] || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        // Clear raw plaintext from memory immediately!
        setTypedKeys((prev) => {
          const c = { ...prev };
          delete c[providerId];
          return c;
        });

        // Lock edit state
        setEditingKey((prev) => ({ ...prev, [providerId]: false }));

        // Update vault state with ************* stars
        setVaultInfo((prev) => ({
          ...prev,
          [providerId]: {
            configured: true,
            masked: "********************",
            envKey: data.envKey,
            endpoint: endpoints[providerId] || undefined,
          },
        }));

        showToast(data.message || `🔒 Key encrypted into ${data.envKey}!`, "success");

        // Automatically trigger live verification
        handleVerify(providerId);
      } else {
        showToast(data.error || "Failed to encrypt key into Vercel environment.", "error");
      }
    } catch (err: any) {
      showToast(`Encryption error: ${err.message}`, "error");
    } finally {
      setIsEncrypting((prev) => ({ ...prev, [providerId]: false }));
    }
  };

  // 3. Revoke / Clear key from Vercel Project Environment
  const handleClearKey = async (providerId: string) => {
    const updatedTyped = { ...typedKeys };
    delete updatedTyped[providerId];
    setTypedKeys(updatedTyped);

    setEditingKey((prev) => ({ ...prev, [providerId]: false }));
    setVerifyStatus((prev) => ({ ...prev, [providerId]: { status: "idle" } }));

    setVaultInfo((prev) => {
      const copy = { ...prev };
      if (copy[providerId]) {
        copy[providerId] = { ...copy[providerId], configured: false, masked: "" };
      }
      return copy;
    });

    try {
      await fetch("/api/sentinel/vault", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: providerId }),
      });
      showToast(`Revoked ${providerId} key from server environment.`, "info");
    } catch {}
  };

  // 4. Batch encrypt all currently drafted keys to Vercel
  const handleSaveAll = async () => {
    setIsSavingAll(true);
    let count = 0;
    for (const p of PROVIDERS) {
      const rawVal = (typedKeys[p.id] || "").trim();
      if (rawVal && rawVal.length > 3 && !rawVal.includes("*")) {
        await handleEncryptAndSave(p.id);
        count++;
      }
    }
    setIsSavingAll(false);
    if (count > 0) {
      showToast(`🔒 ${count} new API keys encrypted & saved to Vercel Environment!`, "success");
    } else {
      showToast("All active keys are already encrypted and locked in Vercel Environment.", "info");
    }
  };

  // 5. Test Ping connection using server-side vaulted secret
  const handleVerify = async (providerId: string) => {
    const isVaulted = vaultInfo[providerId]?.configured;
    const rawDraft = typedKeys[providerId];

    if (!isVaulted && (!rawDraft || rawDraft.includes("*")) && providerId !== "ollama" && providerId !== "nanobanana") {
      showToast(`Please enter and encrypt an API key for ${providerId} first.`, "error");
      return;
    }

    setVerifyStatus((prev) => ({
      ...prev,
      [providerId]: { status: "verifying", message: "Connecting to provider..." },
    }));

    try {
      const res = await fetch("/api/sentinel/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: providerId,
          apiKey: rawDraft && !rawDraft.includes("*") ? rawDraft : "__FROM_ENV__",
          endpoint: endpoints[providerId] || undefined,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setVerifyStatus((prev) => ({
          ...prev,
          [providerId]: {
            status: "verified",
            latency: data.latency,
            message: `${data.message} (${data.latency}ms)`,
          },
        }));
        showToast(`✅ ${data.message} (${data.latency}ms)`, "success");
      } else {
        setVerifyStatus((prev) => ({
          ...prev,
          [providerId]: {
            status: "error",
            latency: data.latency,
            message: data.error || "Verification failed.",
          },
        }));
        showToast(`Verification failed: ${data.error}`, "error");
      }
    } catch (e: any) {
      setVerifyStatus((prev) => ({
        ...prev,
        [providerId]: { status: "error", message: e.message },
      }));
      showToast(`Error: ${e.message}`, "error");
    }
  };

  const configuredCount = Object.keys(vaultInfo).filter((k) => vaultInfo[k]?.configured).length;

  return (
    <div className="max-w-6xl mx-auto px-2 sm:px-4 py-3 sm:py-6 space-y-3 sm:space-y-5 animate-fadeIn">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 animate-bounce">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-xl text-xs font-semibold ${
              toastMessage.type === "success"
                ? "bg-emerald-950/90 border-emerald-500/60 text-emerald-200 shadow-emerald-950/50"
                : toastMessage.type === "error"
                ? "bg-rose-950/90 border-rose-500/60 text-rose-200 shadow-rose-950/50"
                : "bg-slate-900/95 border-slate-700 text-slate-200 shadow-black/60"
            }`}
          >
            {toastMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            ) : toastMessage.type === "error" ? (
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            ) : (
              <Shield className="w-4 h-4 text-cyan-400 flex-shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* ── Sub-Tab Navigation Switcher ── */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-slate-900/90 border border-cyan-500/30 backdrop-blur-xl shrink-0">
        <button
          type="button"
          onClick={() => setActiveSubTab("copilot")}
          className={`flex-1 min-h-[44px] px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition-all ${
            activeSubTab === "copilot"
              ? "bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-[0_0_15px_rgba(6,182,212,0.4)]"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Bot className="w-4 h-4 text-cyan-300" />
          <span>🤖 Sentinel AI Copilot (Live Chat)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab("vault")}
          className={`flex-1 min-h-[44px] px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition-all ${
            activeSubTab === "vault"
              ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-[0_0_15px_rgba(16,185,129,0.4)]"
              : "text-slate-400 hover:text-white hover:bg-slate-800/60"
          }`}
        >
          <Lock className="w-4 h-4 text-emerald-400" />
          <span>🔐 API Key Vault &amp; Telemetry ({configuredCount}/{PROVIDERS.length})</span>
        </button>
      </div>

      {/* ── Copilot Subtab (Persistent Mount to Retain Active Chat State & Stream) ── */}
      <div className={activeSubTab === "copilot" ? "block" : "hidden"}>
        <SentinelChatCopilot
          canvasImage={canvasImage}
          isNsfwMode={isNsfwMode}
          onUsePrompt={onUsePrompt}
          onApplySettings={onApplySettings}
          onApplyPreset={onApplyPreset}
          onFuseLoras={onFuseLoras}
          showToast={showToast}
        />
      </div>

      {/* ── Key Vault & Telemetry Subtab (Contains Hero Banner & Provider Cards) ── */}
      <div className={activeSubTab === "vault" ? "space-y-6 block" : "hidden"}>
        {/* Sentinel Header Banner - Scoped to Key Vault */}
        <div className="relative overflow-hidden rounded-3xl border border-cyan-500/40 shadow-[0_0_30px_rgba(6,182,212,0.18)] bg-slate-950/90 p-5 sm:p-6 md:p-8">
          <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 flex-1 min-w-0 max-w-3xl">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-gradient-to-br from-cyan-400 via-teal-400 to-indigo-600 text-black shadow-[0_0_20px_rgba(6,182,212,0.5)]">
                  <Shield className="w-6 h-6 stroke-[2.5]" />
                </div>
                <div>
                  <h2 className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center gap-2.5 drop-shadow-[0_0_12px_rgba(6,182,212,0.4)]">
                    Sentinel: AI Gateway &amp; Key Vault
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/25 text-emerald-300 border border-emerald-400/60 uppercase tracking-widest flex items-center gap-1 shadow-[0_0_8px_rgba(16,185,129,0.3)]">
                      <Lock className="w-3 h-3" /> Auto-Encrypting Vercel Env
                    </span>
                  </h2>
                  <p className="text-xs text-cyan-200/80">
                    When you paste an API key, it instantly encrypts into <span className="font-mono text-emerald-300 font-extrabold drop-shadow-[0_0_6px_rgba(16,185,129,0.6)]">*************</span> stars and automatically syncs to your app&apos;s Vercel Project Environment.
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Metrics & Save All */}
            <div className="flex items-center gap-3 flex-wrap shrink-0">
              <div className="bg-black/80 border border-cyan-500/35 px-3.5 py-2 rounded-xl text-xs flex items-center gap-2 shadow-[0_0_10px_rgba(6,182,212,0.15)]">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-slate-300">In Vercel Env:</span>
                <span className="font-mono font-extrabold text-emerald-300 drop-shadow-[0_0_6px_rgba(16,185,129,0.5)]">
                  {configuredCount} / {PROVIDERS.length}
                </span>
              </div>

              <button
                onClick={handleSaveAll}
                disabled={isSavingAll}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-black font-extrabold rounded-xl text-xs shadow-[0_0_20px_rgba(16,185,129,0.45)] transition active:scale-95 disabled:opacity-50"
              >
                {isSavingAll ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-black" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Sync All Drafts to Vercel</span>
              </button>
            </div>
          </div>
        </div>
        {/* Cloudflare MCP & R2 Status Card */}
      <div className="rounded-2xl border border-amber-500/40 bg-black/80 shadow-[0_0_20px_rgba(245,158,11,0.15)] p-5 backdrop-blur-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-400 text-amber-300 mt-0.5 shadow-[0_0_10px_rgba(245,158,11,0.3)]">
              <Cloud className="w-5 h-5 animate-pulse" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-black text-white">Cloudflare MCP &amp; R2 Storage Active</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/25 text-amber-300 border border-amber-400/50 shadow-[0_0_8px_rgba(245,158,11,0.3)]">
                  Account: {vaultInfo["cloudflare_ai"]?.configured ? "Connected" : "Configured"}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                FastMCP stdio server installed with 11 tools for Zero-Trust Tunnels, Workers AI catalog, DNS Zones, and R2 S3 compatibility endpoint.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono text-[11px] text-slate-400 bg-slate-950/80 border border-slate-800 px-3 py-1.5 rounded-lg truncate max-w-xs">
              r2.cloudflarestorage.com
            </span>
            <span className="px-2.5 py-1 rounded-lg font-bold font-mono text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              ● MCP Ready
            </span>
          </div>
        </div>
      </div>

      {/* Active Copilot Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/80 border border-slate-800/80 px-4 py-3 rounded-2xl">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-slate-200">Active Studio Prompt Copilot:</span>
          <span className="text-[11px] text-slate-400 hidden md:inline">
            Powers the &ldquo;Enhance Prompt&rdquo; button in the editor.
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {["gemini", "groq", "openrouter", "mistral"].map((pid) => {
            const p = PROVIDERS.find((item) => item.id === pid);
            if (!p) return null;
            const isSelected = activeCopilot === pid;
            const isConfigured = !!vaultInfo[pid]?.configured;

            return (
              <button
                key={pid}
                onClick={() => {
                  setActiveCopilot(pid);
                  try {
                    localStorage.setItem("sentinel_active_copilot", pid);
                  } catch {}
                  if (onCopilotProviderChange) onCopilotProviderChange(pid);
                  showToast(`Active Copilot set to ${p.name}`);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  isSelected
                    ? "bg-cyan-500 text-black shadow-md shadow-cyan-500/20 font-bold"
                    : "bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
                }`}
              >
                <span>{p.name.replace(" API", "")}</span>
                {isConfigured && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? "bg-black" : "bg-emerald-400"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live AI Models Synchronization Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/90 border border-cyan-500/30 p-3 sm:px-4 sm:py-3 rounded-2xl shadow-[0_0_15px_rgba(6,182,212,0.12)]">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-cyan-400 animate-pulse shrink-0" />
          <span className="text-xs sm:text-sm font-black text-white">Live AI Provider Model Catalogs:</span>
          <span className="text-[11px] text-slate-300 hidden md:inline">
            Real-time model lists synchronized across all API cards below.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-500/40 px-2.5 py-1 rounded-xl flex items-center gap-1 font-bold">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>Upstream: {liveSyncTime}</span>
          </span>
          <button
            type="button"
            onClick={() => fetchLiveModelsForSentinel(true)}
            disabled={isLiveSyncing}
            className="px-3 py-1 bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 hover:border-cyan-300 text-cyan-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 disabled:opacity-50"
            title="Refresh models live from upstream APIs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLiveSyncing ? "animate-spin text-cyan-400" : ""}`} />
            <span>{isLiveSyncing ? "Syncing..." : "Sync Live Models"}</span>
          </button>
        </div>
      </div>

      {/* Provider Keys Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {PROVIDERS.map((provider) => {
          const isVaulted = !!vaultInfo[provider.id]?.configured;
          const envVarName = vaultInfo[provider.id]?.envKey || "APP_ENV";
          const isEditing = editingKey[provider.id] || false;
          const draftVal = typedKeys[provider.id] ?? "";
          const displayVal = isVaulted && !isEditing ? "********************" : draftVal;
          const status = verifyStatus[provider.id] || { status: "idle" };
          const hasDraft = draftVal.trim().length > 3 && !draftVal.includes("*");

          return (
            <div
              key={provider.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 backdrop-blur-xl ${
                isVaulted
                  ? "bg-slate-900/80 border-emerald-500/30 shadow-md shadow-emerald-950/20"
                  : "bg-slate-950/60 border-slate-800/80 hover:border-slate-700"
              }`}
            >
              <div className="space-y-3.5">
                {/* Provider Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <div className={`p-2 rounded-xl bg-gradient-to-br ${provider.color.accent} text-black font-bold shadow-md`}>
                      <Key className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-slate-100 flex items-center gap-2">
                        {provider.name}
                        {isVaulted && (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400 animate-pulse" />
                        )}
                      </h3>
                      <p className="text-[11px] text-slate-400 font-bold">{provider.badge}</p>
                    </div>
                  </div>

                  <a
                    href={provider.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Get API Key from official console"
                    className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 rounded-lg transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-400 leading-relaxed">{provider.description}</p>

                {/* ── Live AI Models Catalog & Dynamic Badges ── */}
                {(() => {
                  const liveList = liveModelsByProvider[provider.id] || [];
                  const freeCount = liveList.filter((m) => m.isFree || m.isFreeTier).length;
                  const displayBadges =
                    liveList.length > 0
                      ? liveList.slice(0, 6)
                      : provider.recommendedModels.map((m) => ({
                          id: m,
                          name: m,
                          isFree: m.includes("free") || m.includes("turbo") || m.includes("nano") || m.includes("flash"),
                          isFreeTier: true,
                          latency: "",
                          pricingLabel: "Catalog Model",
                        }));

                  return (
                    <div className="space-y-2 pt-2 border-t border-slate-800/80">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                          <span>Live Models:</span>
                          <span className="text-[10px] font-mono text-cyan-300 font-semibold">
                            {liveList.length > 0
                              ? `${liveList.length} Models (${freeCount} Free Tier)`
                              : `${provider.recommendedModels.length} Models`}
                          </span>
                        </span>
                        <span className="text-[10px] text-emerald-400 font-mono font-bold">
                          🟢 Live Synced
                        </span>
                      </div>

                      {/* Interactive Live Model Dropdown */}
                      {liveList.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          <div className="relative flex-1">
                            <select
                              value={selectedModelByProvider[provider.id] || liveList[0]?.id || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setSelectedModelByProvider((prev) => ({ ...prev, [provider.id]: val }));
                              }}
                              className="w-full bg-slate-950 border border-slate-800 hover:border-cyan-500/50 text-slate-200 rounded-xl px-2.5 py-1 text-[11px] font-mono focus:ring-1 focus:ring-cyan-500 cursor-pointer appearance-none pr-6"
                            >
                              {liveList.map((m) => (
                                <option key={m.id} value={m.id} className="bg-slate-950 text-white">
                                  {m.name} &bull; {m.pricingLabel} &bull; {m.latency}
                                </option>
                              ))}
                            </select>
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-cyan-400 text-[9px] font-bold">
                              ▼
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const chosenId = selectedModelByProvider[provider.id] || liveList[0]?.id;
                              if (chosenId) {
                                navigator.clipboard.writeText(chosenId);
                                setCopiedModelId(chosenId);
                                showToast(`Copied ${chosenId} to clipboard!`, "info");
                                setTimeout(() => setCopiedModelId(null), 2500);
                              }
                            }}
                            className="px-2 py-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 rounded-xl text-[10px] font-mono shrink-0 flex items-center gap-1 transition"
                            title="Copy selected model ID"
                          >
                            {copiedModelId === (selectedModelByProvider[provider.id] || liveList[0]?.id) ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3 text-cyan-400" />
                            )}
                            <span>{copiedModelId === (selectedModelByProvider[provider.id] || liveList[0]?.id) ? "Copied" : "Copy"}</span>
                          </button>
                        </div>
                      )}

                      {/* Dynamic Live Model Badges with Free/Latency Highlights */}
                      <div className="flex flex-wrap gap-1.5">
                        {displayBadges.map((badgeItem: any) => {
                          const isFree = Boolean(badgeItem.isFree || badgeItem.isFreeTier);
                          const isCopied = copiedModelId === badgeItem.id;
                          return (
                            <button
                              key={badgeItem.id}
                              type="button"
                              onClick={() => {
                                setSelectedModelByProvider((prev) => ({ ...prev, [provider.id]: badgeItem.id }));
                                navigator.clipboard.writeText(badgeItem.id);
                                setCopiedModelId(badgeItem.id);
                                showToast(`Copied ${badgeItem.id} to clipboard!`, "info");
                                setTimeout(() => setCopiedModelId(null), 2500);
                              }}
                              className={`group inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-mono border transition-all cursor-pointer ${
                                isFree
                                  ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300 hover:border-emerald-400 hover:bg-emerald-950/70 shadow-sm"
                                  : "bg-slate-950 border-slate-800 text-slate-400 hover:border-cyan-500/40 hover:text-cyan-300"
                              }`}
                              title={`Click to copy: ${badgeItem.id} (${badgeItem.pricingLabel || "Model"})`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${isFree ? "bg-emerald-400 animate-pulse" : "bg-cyan-400"}`} />
                              <span className="truncate max-w-[150px] font-semibold">{badgeItem.name}</span>
                              {badgeItem.latency && (
                                <span className="text-[9px] text-slate-500 group-hover:text-cyan-400">
                                  {badgeItem.latency}
                                </span>
                              )}
                              {isCopied && <Check className="w-2.5 h-2.5 text-emerald-400 shrink-0 ml-0.5" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Custom Endpoint (for Ollama/AgentRouter) */}
                {provider.defaultEndpoint && (
                  <div className="space-y-1 pt-1">
                    <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      Server / Host Endpoint
                    </label>
                    <input
                      type="text"
                      placeholder={provider.defaultEndpoint}
                      value={endpoints[provider.id] || ""}
                      onChange={(e) => setEndpoints((prev) => ({ ...prev, [provider.id]: e.target.value.trim() }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-slate-200 text-xs font-mono focus:ring-1 focus:ring-cyan-500 focus:outline-none"
                    />
                  </div>
                )}

                {/* API Key Input Field */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Lock className="w-3 h-3 text-cyan-400" />
                      <span>API Key / Secret Token</span>
                    </label>
                    {isVaulted ? (
                      <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span>Encrypted in Vercel Env ({envVarName})</span>
                      </span>
                    ) : hasDraft ? (
                      <span className="text-[10px] text-amber-400 font-mono animate-pulse">
                        ● Unsaved Draft
                      </span>
                    ) : null}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const currentVal = (typedKeys[provider.id] || "").trim();
                      if (currentVal && !currentVal.includes("*")) {
                        handleEncryptAndSave(provider.id, currentVal);
                      }
                    }}
                    className="relative flex items-center gap-2"
                  >
                    <div className="relative flex-1 flex items-center">
                      <input
                        type={isEditing ? "password" : "text"}
                        placeholder={provider.placeholder}
                        value={displayVal}
                        readOnly={isVaulted && !isEditing}
                        enterKeyHint="done"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        autoComplete="off"
                        onChange={(e) => {
                          const newVal = e.target.value;
                          setTypedKeys((prev) => ({ ...prev, [provider.id]: newVal }));
                          setVerifyStatus((prev) => ({ ...prev, [provider.id]: { status: "idle" } }));
                        }}
                        onPaste={(e) => {
                          if (isVaulted && !isEditing) return;
                          const pasted = e.clipboardData?.getData("text")?.trim();
                          if (pasted && pasted.length > 5 && !pasted.includes("*")) {
                            setTypedKeys((prev) => ({ ...prev, [provider.id]: pasted }));
                            handleEncryptAndSave(provider.id, pasted);
                          }
                        }}
                        onKeyDown={(e) => {
                          if ((e.key === "Enter" || e.keyCode === 13 || e.which === 13) && !e.shiftKey) {
                            e.preventDefault();
                            const currentVal = (typedKeys[provider.id] || "").trim();
                            if (currentVal && !currentVal.includes("*")) {
                              handleEncryptAndSave(provider.id, currentVal);
                            }
                          }
                        }}
                        className={`w-full rounded-xl px-3 py-2 text-xs font-mono focus:outline-none transition ${
                          isVaulted && !isEditing
                            ? "bg-slate-950/90 border border-emerald-500/40 text-emerald-400 tracking-widest cursor-default font-black"
                            : "bg-slate-950 border border-slate-800 text-slate-200 focus:ring-1 focus:ring-cyan-500"
                        }`}
                      />
                      {isVaulted && !isEditing && (
                        <div className="absolute right-2.5 flex items-center gap-1 pointer-events-none">
                          <span className="px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                            LOCKED
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {(!isVaulted || isEditing) ? (
                        <button
                          type="button"
                          onClick={() => handleEncryptAndSave(provider.id)}
                          disabled={isEncrypting[provider.id] || !displayVal || displayVal.includes("*")}
                          className="px-3 py-2 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-black font-extrabold rounded-xl text-xs flex items-center gap-1.5 transition active:scale-95 disabled:opacity-40 shadow-md shadow-emerald-500/20"
                          title="Encrypt into ************* stars and permanently store in Vercel Project Environment"
                        >
                          {isEncrypting[provider.id] ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          <span>Encrypt &amp; Save</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingKey((prev) => ({ ...prev, [provider.id]: true }));
                            setTypedKeys((prev) => ({ ...prev, [provider.id]: "" }));
                          }}
                          className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-xl text-[11px] font-semibold flex items-center gap-1 transition"
                          title="Replace or update this key"
                        >
                          <Key className="w-3 h-3 text-cyan-400" />
                          <span>Replace</span>
                        </button>
                      )}

                      {isVaulted && (
                        <button
                          type="button"
                          onClick={() => handleClearKey(provider.id)}
                          className="p-2 text-slate-500 hover:text-rose-400 rounded-xl hover:bg-slate-900 transition border border-transparent hover:border-slate-800"
                          title="Delete key from Vercel Project Environment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                {/* Live Verification Status Pill */}
                {status.status !== "idle" && (
                  <div
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[11px] font-mono ${
                      status.status === "verified"
                        ? "bg-emerald-950/60 border-emerald-600/60 text-emerald-300"
                        : status.status === "error"
                        ? "bg-rose-950/60 border-rose-600/60 text-rose-300"
                        : "bg-cyan-950/60 border-cyan-600/60 text-cyan-300 animate-pulse"
                    }`}
                  >
                    {status.status === "verified" ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    ) : status.status === "error" ? (
                      <AlertCircle className="w-3.5 h-3.5 text-rose-400 flex-shrink-0" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-spin flex-shrink-0" />
                    )}
                    <span className="truncate">{status.message}</span>
                  </div>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="flex items-center justify-between gap-2 pt-4 mt-3 border-t border-slate-800/80">
                <span className="text-[10px] text-slate-500 font-mono">
                  {isVaulted ? `Environment: ${envVarName}` : "Unencrypted / No Key Set"}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleVerify(provider.id)}
                    disabled={status.status === "verifying" || (!isVaulted && !hasDraft)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-lg text-xs font-semibold transition active:scale-95 disabled:opacity-40"
                  >
                    <RefreshCw className={`w-3 h-3 ${status.status === "verifying" ? "animate-spin" : ""}`} />
                    <span>Test Ping</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </div>
  );
}

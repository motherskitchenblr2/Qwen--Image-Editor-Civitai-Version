"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  Upload,
  Download,
  RefreshCw,
  Image as ImageIcon,
  ExternalLink,
  Power,
  Settings,
  Check,
  Shield,
  Eye,
  EyeOff,
  Maximize2,
  X,
} from "lucide-react";
import ImagePreviewModal, { PreviewMediaData } from "./components/ImagePreviewModal";
import NeonGlowEyeIcon from "./components/NeonGlowEyeIcon";
import CivitaiLoraHub from "./components/CivitaiLoraHub";
import SentinelAiGateway from "./components/SentinelAiGateway";
import SentinelAgentModal from "./components/SentinelAgentModal";
import AiGeneratorHub from "./components/AiGeneratorHub";
import AgenticHealthGuardianModal from "./components/AgenticHealthGuardianModal";
import NsfwBlockedModal from "./components/NsfwBlockedModal";
import Header from "./components/Header";
import {
  isNsfwContent,
  isImageFileNsfw,
  isNsfwModeActive,
  setNsfwModeActive,
  triggerNsfwBlockedModal,
} from "./lib/nsfwFilter";
import {
  StudioLayout,
  ControlPanel,
  CanvasWorkspace,
  LoraModal,
  HistoryRibbon,
  LoRAItem,
  BackendLoRA,
} from "./components/studio";

export default function ImageEditorStudio() {
  // Navigation Tabs: Studio & Editor | AI Generator Hub | Civitai.red LoRA Hub | Outputs Gallery | Sentinel Gateway
  const [activeTab, setActiveTab] = useState<"studio" | "generators" | "loras" | "gallery" | "sentinel">("studio");
  const [studioMode, setStudioMode] = useState<"edit" | "generate">("edit");
  const [selectedStudioModel, setSelectedStudioModel] = useState<string>("nano-banana");
  const [selectedStudioProvider, setSelectedStudioProvider] = useState<string>("nanobanana");
  const [isEnhancingPrompt, setIsEnhancingPrompt] = useState<boolean>(false);

  // Floating Toast Notification
  const [toastMessage, setToastMessage] = useState<{ text: string; type: "success" | "error" | "info" } | null>(null);

  const showToast = (text: string, type: "success" | "error" | "info" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Backend connection
  const [backendUrl, setBackendUrl] = useState<string>("");
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isCheckingHealth, setIsCheckingHealth] = useState<boolean>(false);
  const [vramStats, setVramStats] = useState<any>(null);

  // Editor states
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [prompt, setPrompt] = useState<string>("Turn this image into a cyberpunk masterpiece with neon lighting and high details");
  const [negativePrompt, setNegativePrompt] = useState<string>("blurry, distorted, low quality, deformed, artifacts, oversaturated, high contrast, washed out, low resolution");
  const [trueCfgScale, setTrueCfgScale] = useState<number>(1.0);
  const [guidanceScale, setGuidanceScale] = useState<number>(1.0);
  const [steps, setSteps] = useState<number>(6);
  const [seed, setSeed] = useState<number | "">("");
  const [generationElapsed, setGenerationElapsed] = useState<number>(0);

  // LoRA states
  const [availableLoras, setAvailableLoras] = useState<BackendLoRA[]>([]);
  const [activeLoras, setActiveLoras] = useState<LoRAItem[]>([]);
  const [selectedDropdownLora, setSelectedDropdownLora] = useState<string>("");
  const [isFusingLora, setIsFusingLora] = useState<boolean>(false);
  const [fusedStatusMessage, setFusedStatusMessage] = useState<string>("");
  const [isLoraModalOpen, setIsLoraModalOpen] = useState<boolean>(false);
  const [isSentinelModalOpen, setIsSentinelModalOpen] = useState<boolean>(false);
  const [inpaintMask, setInpaintMask] = useState<string | null>(null);

  // Quick Downloader states
  const [civitaiUrl, setCivitaiUrl] = useState<string>("");
  const [loraCustomName, setLoraCustomName] = useState<string>("");
  const [isDownloadingLora, setIsDownloadingLora] = useState<boolean>(false);

  // GPU & Quota states
  const [isShuttingDown, setIsShuttingDown] = useState<boolean>(false);
  const [isStartingGpu, setIsStartingGpu] = useState<boolean>(false);
  const [isModelReady, setIsModelReady] = useState<boolean>(false);
  const [modelStatusMessage, setModelStatusMessage] = useState<string>("");
  const [bootMessage, setBootMessage] = useState<string>("");
  const [showAdvancedUrl, setShowAdvancedUrl] = useState<boolean>(false);

  // Auto-Shutdown Watchdog schedule states (Default: 5 Minutes Recommended)
  const [autoShutdownEnabled, setAutoShutdownEnabled] = useState<boolean>(true);
  const [idleTimeoutMinutes, setIdleTimeoutMinutes] = useState<number>(5);
  const [tempAutoShutdownEnabled, setTempAutoShutdownEnabled] = useState<boolean>(true);
  const [tempIdleTimeoutMinutes, setTempIdleTimeoutMinutes] = useState<number>(5);
  const [isSavingIdleTimeout, setIsSavingIdleTimeout] = useState<boolean>(false);
  const [idleSaveSuccessMessage, setIdleSaveSuccessMessage] = useState<string>("");
  const [backendIdleStatus, setBackendIdleStatus] = useState<any>(null);

  // Async Progress Tracking
  const [generationProgress, setGenerationProgress] = useState<number>(0);
  const [generationStep, setGenerationStep] = useState<number>(0);
  const [totalGenerationSteps, setTotalGenerationSteps] = useState<number>(25);
  const [generationStatusText, setGenerationStatusText] = useState<string>("");

  // Gallery
  const [gallery, setGallery] = useState<string[]>([]);
  const [galleryPreviewMedia, setGalleryPreviewMedia] = useState<PreviewMediaData | null>(null);
  const [viewMode, setViewMode] = useState<"result" | "original">("result");

  // Smart NSFW Blur Overlay for Gallery
  const [galleryNsfwBlur, setGalleryNsfwBlur] = useState<boolean>(true);
  const [galleryBlurOverrides, setGalleryBlurOverrides] = useState<Record<number, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("qwen_nsfw_blur_overlay");
      if (saved !== null) {
        setGalleryNsfwBlur(saved === "true");
      }
    } catch {}
  }, []);

  const handleToggleGalleryBlur = () => {
    setGalleryNsfwBlur((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("qwen_nsfw_blur_overlay", String(next));
      } catch {}
      return next;
    });
  };

  const isGalleryCardBlurred = (idx: number): boolean => {
    if (idx in galleryBlurOverrides) {
      return galleryBlurOverrides[idx];
    }
    return galleryNsfwBlur;
  };

  const toggleGalleryCardBlur = (idx: number) => {
    const currentlyBlurred = isGalleryCardBlurred(idx);
    setGalleryBlurOverrides((prev) => ({
      ...prev,
      [idx]: !currentlyBlurred,
    }));
  };

  const handleRevealAllGallery = () => {
    setGalleryNsfwBlur(false);
    try {
      localStorage.setItem("qwen_nsfw_blur_overlay", "false");
    } catch {}
    setGalleryBlurOverrides({});
  };

  // NSFW / SFW Mode Controller state (Default: SFW safe mode)
  const [isNsfwMode, setIsNsfwMode] = useState<boolean>(false);

  useEffect(() => {
    setIsNsfwMode(isNsfwModeActive());
    const handleNsfwSync = (e: any) => {
      setIsNsfwMode(Boolean(e.detail?.enabled));
    };
    window.addEventListener("nsfw-mode-changed", handleNsfwSync);
    return () => window.removeEventListener("nsfw-mode-changed", handleNsfwSync);
  }, []);

  const handleToggleNsfwMode = (enabled: boolean) => {
    setIsNsfwMode(enabled);
    setNsfwModeActive(enabled);
    try {
      localStorage.setItem("sentinel_active_copilot", enabled ? "mistral" : "gemini");
    } catch {}
    if (showToast) {
      showToast(
        enabled
          ? "🔞 18+ Unrestricted NSFW Mode Activated: Defaulting to Mistral AI (Fallback: Dolphin AI)"
          : "🛡️ SFW Safe Mode Activated: Defaulting to Gemini 2.0 Flash (Google AI Studio)",
        enabled ? "info" : "success"
      );
    }
  };

  // Day / Night Theme Controller ("night" | "day")
  const [theme, setTheme] = useState<"night" | "day">("night");

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("qwen_studio_theme") as "night" | "day" | null;
      if (savedTheme === "day" || savedTheme === "night") {
        setTheme(savedTheme);
        document.documentElement.setAttribute("data-theme", savedTheme);
        if (savedTheme === "day") {
          document.body.classList.add("theme-day");
          document.documentElement.classList.add("theme-day");
        } else {
          document.body.classList.remove("theme-day");
          document.documentElement.classList.remove("theme-day");
        }
      }
    } catch (_) {}
  }, []);

  const handleToggleTheme = (newTheme: "night" | "day") => {
    setTheme(newTheme);
    try {
      localStorage.setItem("qwen_studio_theme", newTheme);
      document.documentElement.setAttribute("data-theme", newTheme);
      if (newTheme === "day") {
        document.body.classList.add("theme-day");
        document.documentElement.classList.add("theme-day");
      } else {
        document.body.classList.remove("theme-day");
        document.documentElement.classList.remove("theme-day");
      }
    } catch (_) {}
    if (showToast) {
      showToast(
        newTheme === "day"
          ? "☀️ Neumorphic Dashboard Off-White Day Theme Activated"
          : "🌙 Cyberpunk Night Theme Activated",
        "info"
      );
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const localLoraInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingLocalLora, setIsUploadingLocalLora] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  // Auto-discover live backend from Google Drive & Vercel Registry & Kaggle Session State
  const autoDiscoverBackend = async () => {
    try {
      // 1. Check if candidate URL is already active directly from browser
      let candidate = backendUrl;
      if (!candidate && typeof window !== "undefined") {
        candidate = localStorage.getItem("qwen_backend_url") || "";
      }
      candidate = candidate ? candidate.trim().replace(/\/+$/, "") : "";

      if (candidate && (candidate.startsWith("http://") || candidate.startsWith("https://"))) {
        try {
          const directPing = await fetch(`${candidate}/api/health`, {
            signal: AbortSignal.timeout(3000),
          });
          if (directPing.ok) {
            const hData = await directPing.json();
            setBackendUrl(candidate);
            setIsConnected(true);
            setIsStartingGpu(false);
            setBootMessage("");
            localStorage.setItem("qwen_backend_url", candidate);

            const ready = Boolean(hData.model_ready);
            setIsModelReady(ready);
            setModelStatusMessage(hData.message || (ready ? "Dual Tesla T4 Ready" : "Warming up pipeline in GPU VRAM..."));
            if (hData.vram) setVramStats(hData.vram);
            fetchAvailableLoras(candidate);

            // Fetch idle timeout watchdog schedule from backend
            try {
              const idleRes = await fetch(`${candidate}/api/settings/idle-timeout`);
              if (idleRes.ok) {
                const idleData = await idleRes.json();
                setAutoShutdownEnabled(idleData.enabled);
                setIdleTimeoutMinutes(idleData.timeout_minutes);
                setTempAutoShutdownEnabled(idleData.enabled);
                setTempIdleTimeoutMinutes(idleData.timeout_minutes);
                setBackendIdleStatus(idleData);
              }
            } catch {}

            // Sync to server registry
            fetch("/api/tunnel", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ url: candidate }),
            }).catch(() => {});

            return candidate;
          }
        } catch {
          // Direct probe failed; proceed with server discovery
        }
      }

      const query = candidate ? `?candidate_url=${encodeURIComponent(candidate)}` : "";
      const res = await fetch(`/api/backend/status${query}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const { coordinated_state, is_alive, tunnel_url, kernel_status, model_ready, model_message, vram } = data;

        if (is_alive && tunnel_url) {
          const cleanUrl = tunnel_url.replace(/\/+$/, "");
          setBackendUrl(cleanUrl);
          setIsConnected(true);
          setIsStartingGpu(false);
          setBootMessage("");
          localStorage.setItem("qwen_backend_url", cleanUrl);

          const ready = Boolean(model_ready);
          setIsModelReady(ready);
          setModelStatusMessage(model_message || (ready ? "Dual Tesla T4 Ready" : "Warming up pipeline in GPU VRAM..."));
          if (vram) setVramStats(vram);
          fetchAvailableLoras(cleanUrl);

          // Fetch idle timeout watchdog schedule from backend
          try {
            const idleRes = await fetch(`${cleanUrl}/api/settings/idle-timeout`);
            if (idleRes.ok) {
              const idleData = await idleRes.json();
              setAutoShutdownEnabled(idleData.enabled);
              setIdleTimeoutMinutes(idleData.timeout_minutes);
              setTempAutoShutdownEnabled(idleData.enabled);
              setTempIdleTimeoutMinutes(idleData.timeout_minutes);
              setBackendIdleStatus(idleData);
            }
          } catch {}

          return cleanUrl;
        } else if (coordinated_state === "warming_up" || kernel_status === "RUNNING") {
          // If already connected via a direct tunnel, preserve connection
          if (!isConnected) {
            setIsStartingGpu(true);
            setIsConnected(false);
            setIsModelReady(false);
            setBootMessage("Dual Tesla T4s active on Kaggle (~90s)... Auto-connecting tunnel.");
          }
        } else if (coordinated_state === "queued" || kernel_status === "QUEUED") {
          if (!isConnected) {
            setIsStartingGpu(true);
            setIsConnected(false);
            setIsModelReady(false);
            setBootMessage("Kaggle GPU session queued... Waiting for worker allocation.");
          }
        } else {
          // Offline / stopped
          if (!isShuttingDown) {
            setIsConnected(false);
            setIsModelReady(false);
            setIsStartingGpu(false);
            setBootMessage("");
            setBackendUrl("");
          }
        }
      }
    } catch (e) {
      console.warn("Backend status coordinator check error:", e);
    }
    return null;
  };

  // Mount effect: load saved and initiate auto-discovery polling
  useEffect(() => {
    // 1. Immediately restore cached LoRAs from browser storage (0ms flash, zero data loss on refresh)
    try {
      const cachedLoras = localStorage.getItem("qwen_vault_loras");
      if (cachedLoras) {
        const parsed = JSON.parse(cachedLoras);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setAvailableLoras(parsed);
        }
      }
    } catch (e) {
      console.warn("Cached LoRAs load error:", e);
    }

    // 2. Load permanent Google Drive Vault catalog from server
    fetch("/api/vault/loras")
      .then((res) => res.json())
      .then((data) => {
        if (data.loras && Array.isArray(data.loras) && data.loras.length > 0) {
          setAvailableLoras((prev) => {
            const map = new Map<string, BackendLoRA>();
            data.loras.forEach((l: BackendLoRA) => map.set(l.filename, l));
            prev.forEach((l) => {
              if (map.has(l.filename)) {
                map.set(l.filename, { ...map.get(l.filename)!, ...l });
              } else {
                map.set(l.filename, l);
              }
            });
            const merged = Array.from(map.values());
            try {
              localStorage.setItem("qwen_vault_loras", JSON.stringify(merged));
            } catch {}
            return merged;
          });
        }
      })
      .catch((err) => console.warn("Google Drive Vault catalog fetch:", err));

    // 3. Immediately restore saved backend URL and perform health check
    try {
      const savedBackend = localStorage.getItem("qwen_backend_url");
      if (savedBackend) {
        const cleanSaved = savedBackend.replace(/\/+$/, "");
        setBackendUrl(cleanSaved);
      }
    } catch {}

    // 4. Restore idle timeout watchdog preferences
    try {
      const savedIdleM = localStorage.getItem("qwen_idle_timeout_minutes");
      if (savedIdleM) {
        const m = parseInt(savedIdleM, 10);
        if ([5, 10, 15, 30].includes(m)) {
          setIdleTimeoutMinutes(m);
          setTempIdleTimeoutMinutes(m);
        }
      }
      const savedIdleEnabled = localStorage.getItem("qwen_idle_timeout_enabled");
      if (savedIdleEnabled !== null) {
        const en = savedIdleEnabled === "true";
        setAutoShutdownEnabled(en);
        setTempAutoShutdownEnabled(en);
      }
    } catch {}

    autoDiscoverBackend();
    const interval = setInterval(() => {
      autoDiscoverBackend();
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const checkBackend = async (urlToCheck?: string) => {
    setIsCheckingHealth(true);
    try {
      const target = (urlToCheck || backendUrl || "").trim().replace(/\/+$/, "");
      if (target && (target.startsWith("http://") || target.startsWith("https://"))) {
        try {
          const directPing = await fetch(`${target}/api/health`, {
            signal: AbortSignal.timeout(3500),
          });
          if (directPing.ok) {
            const hData = await directPing.json();
            setBackendUrl(target);
            setIsConnected(true);
            setIsStartingGpu(false);
            setBootMessage("");
            localStorage.setItem("qwen_backend_url", target);

            const ready = Boolean(hData.model_ready);
            setIsModelReady(ready);
            setModelStatusMessage(hData.message || (ready ? "Dual Tesla T4 Ready" : "Warming up pipeline in GPU VRAM..."));
            if (hData.vram) setVramStats(hData.vram);
            fetchAvailableLoras(target);

            fetch("/api/tunnel", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ url: target }),
            }).catch(() => {});
            return;
          }
        } catch {}
      }
      await autoDiscoverBackend();
    } finally {
      setIsCheckingHealth(false);
    }
  };

  const handleStartGpu = async (forceRestartInput: boolean | any = false) => {
    const forceRestart = forceRestartInput === true;
    setIsStartingGpu(true);
    setBootMessage(forceRestart ? "Force restarting Kaggle GPU session..." : "Checking Kaggle Dual Tesla T4 GPU status...");
    try {
      const res = await fetch("/api/backend/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force_restart: forceRestart }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.status === "already_running" && data.tunnel_url) {
          setBootMessage("GPU is already online! Connecting...");
          setBackendUrl(data.tunnel_url);
          await checkBackend(data.tunnel_url);
          setIsStartingGpu(false);
          setBootMessage("");
          return;
        }

        setBootMessage(data.message || "Kaggle booting Dual T4s (~90s)... Auto-connecting when ready.");
        let connectedUrl: string | null = null;
        let attempts = 0;
        while (!connectedUrl && attempts < 35) {
          await new Promise((r) => setTimeout(r, 4000));
          attempts++;
          connectedUrl = await autoDiscoverBackend();
          if (connectedUrl) break;
        }
        if (!connectedUrl) {
          setBootMessage("Still warming up models on Kaggle. It will auto-connect momentarily...");
        }
      } else {
        setIsStartingGpu(false);
        setBootMessage("");
        alert(`Launch response: ${data.message || "Could not reach Kaggle API."}`);
      }
    } catch (e: any) {
      setIsStartingGpu(false);
      setBootMessage("");
      const errorMsg = e instanceof Error ? e.message : typeof e === "string" ? e : "Could not initialize GPU session.";
      alert(`Launch error: ${errorMsg}`);
    }
  };

  const handleShutdownGpu = async () => {
    if (!confirm("Are you sure you want to stop the Kaggle GPU backend? This will deallocate the GPU instance immediately to protect your quota.")) {
      return;
    }
    setIsShuttingDown(true);
    try {
      const targetUrl = backendUrl || (typeof window !== "undefined" ? localStorage.getItem("qwen_backend_url") || "" : "");
      const res = await fetch("/api/backend/stop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidate_url: targetUrl }),
      });
      const data = await res.json().catch(() => ({}));
      setIsConnected(false);
      setIsModelReady(false);
      setIsStartingGpu(false);
      setBootMessage("");
      setBackendUrl("");
      localStorage.removeItem("qwen_backend_url");
      alert(data.message || "✅ Kaggle GPU backend stopped and deallocated! All rolling GPU queues cleared.");
    } catch {
      setIsConnected(false);
      setIsModelReady(false);
      setIsStartingGpu(false);
      setBootMessage("");
      setBackendUrl("");
      localStorage.removeItem("qwen_backend_url");
      alert("✅ Shutdown signal sent! Tunnel is disconnected and GPU is powering down.");
    } finally {
      setIsShuttingDown(false);
    }
  };

  const handleSaveIdleTimeout = async () => {
    setIsSavingIdleTimeout(true);
    setIdleSaveSuccessMessage("");
    try {
      setAutoShutdownEnabled(tempAutoShutdownEnabled);
      setIdleTimeoutMinutes(tempIdleTimeoutMinutes);
      localStorage.setItem("qwen_idle_timeout_enabled", String(tempAutoShutdownEnabled));
      localStorage.setItem("qwen_idle_timeout_minutes", String(tempIdleTimeoutMinutes));

      if (backendUrl && isConnected) {
        const cleanUrl = backendUrl.replace(/\/+$/, "");
        const res = await fetch(`${cleanUrl}/api/settings/idle-timeout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            enabled: tempAutoShutdownEnabled,
            timeout_minutes: tempIdleTimeoutMinutes,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          setIdleSaveSuccessMessage(`✅ Saved! Auto-shutdown active for ${tempIdleTimeoutMinutes} minutes.`);
          setBackendIdleStatus(data);
        } else {
          setIdleSaveSuccessMessage(`Saved locally (${tempIdleTimeoutMinutes} min). Will sync on connect.`);
        }
      } else {
        setIdleSaveSuccessMessage(`Saved locally (${tempIdleTimeoutMinutes} min). Takes effect on GPU start.`);
      }
    } catch (e: any) {
      setIdleSaveSuccessMessage(`Saved locally (${tempIdleTimeoutMinutes} min).`);
    } finally {
      setIsSavingIdleTimeout(false);
      setTimeout(() => setIdleSaveSuccessMessage(""), 5000);
    }
  };

  const handleCancelIdleTimeout = () => {
    setTempAutoShutdownEnabled(autoShutdownEnabled);
    setTempIdleTimeoutMinutes(idleTimeoutMinutes);
    setIdleSaveSuccessMessage("");
    setShowAdvancedUrl(false);
  };

  // Close Settings dialog on Escape key
  useEffect(() => {
    if (!showAdvancedUrl) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTempAutoShutdownEnabled(autoShutdownEnabled);
        setTempIdleTimeoutMinutes(idleTimeoutMinutes);
        setIdleSaveSuccessMessage("");
        setShowAdvancedUrl(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showAdvancedUrl, autoShutdownEnabled, idleTimeoutMinutes]);

  const fetchAvailableLoras = async (baseUrl?: string) => {
    try {
      const url = baseUrl ? `/api/loras?backend_url=${encodeURIComponent(baseUrl)}` : `/api/loras`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const backendLoras: BackendLoRA[] = data.loras || [];
        setAvailableLoras((prev) => {
          const map = new Map<string, BackendLoRA>();
          prev.forEach((l) => map.set(l.filename, l));
          backendLoras.forEach((bl) => {
            const existing = map.get(bl.filename);
            if (existing) {
              map.set(bl.filename, { ...existing, ...bl });
            } else {
              map.set(bl.filename, bl);
            }
          });
          const merged = Array.from(map.values());
          try {
            localStorage.setItem("qwen_vault_loras", JSON.stringify(merged));
          } catch {}
          return merged;
        });
      }
    } catch (e) {
      console.error("Failed to fetch LoRAs:", e);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!isNsfwMode && isImageFileNsfw(file.name)) {
        triggerNsfwBlockedModal();
        if (e.target) e.target.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        setOriginalImage(uploadEvent.target?.result as string);
        setEditedImage(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEnhancePrompt = async () => {
    if (!prompt.trim()) return;
    if (!isNsfwMode && isNsfwContent(prompt)) {
      triggerNsfwBlockedModal();
      return;
    }
    setIsEnhancingPrompt(true);
    try {
      const activeCopilot = localStorage.getItem("sentinel_active_copilot") || "gemini";

      const res = await fetch("/api/sentinel/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          provider: activeCopilot,
          nsfw_enabled: isNsfwMode,
        }),
      });

      if (res.status === 403) {
        triggerNsfwBlockedModal();
        return;
      }

      if (res.ok) {
        const data = await res.json();
        if (data.enhancedPrompt) {
          setPrompt(data.enhancedPrompt);
        }
      }
    } catch (e) {
      console.warn("Enhance prompt error:", e);
    } finally {
      setIsEnhancingPrompt(false);
    }
  };

  // ── LoRA Dropdown & GPU Fusing Logic ──────────────────────────────
  const handleSelectLoraFromDropdown = (filename: string) => {
    if (!filename) {
      setSelectedDropdownLora("");
      setActiveLoras([]);
      return;
    }
    const lora = availableLoras.find((l) => l.filename === filename || l.name === filename);
    if (!lora) return;

    // Single Selected LoRA Mode: guarantees only the chosen LoRA from the dropdown is loaded & fused
    setSelectedDropdownLora(filename);
    setActiveLoras([{ name: lora.name, scale: lora.scale || 0.8 }]);

    if (lora.trigger_words && !prompt.includes(lora.trigger_words)) {
      setPrompt((prev) => `${prev}, ${lora.trigger_words}`);
    }
  };

  const handleLocalLoraFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".safetensors")) {
      showToast("Please select a valid .safetensors LoRA file.", "error");
      if (localLoraInputRef.current) localLoraInputRef.current.value = "";
      return;
    }

    if (!backendUrl || !isConnected) {
      showToast("Kaggle GPU backend is offline. Local weights require an active GPU tunnel to stream. Connect GPU or provide a Civitai/Drive link.", "info");
      const safeFilename = file.name.replace(/[^a-zA-Z0-9_.-]/g, "_");
      const cleanFilename = safeFilename.endsWith(".safetensors") ? safeFilename : `${safeFilename}.safetensors`;
      const loraName = file.name.replace(".safetensors", "");

      try {
        await fetch("/api/vault/loras", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: loraName,
            filename: cleanFilename,
            size_mb: Math.round((file.size / (1024 * 1024)) * 100) / 100,
          }),
        });
      } catch {}

      const newLora = {
        name: loraName,
        filename: cleanFilename,
        size_mb: Math.round((file.size / (1024 * 1024)) * 100) / 100,
        is_active: false,
      };

      setAvailableLoras((prev) => {
        const filtered = prev.filter((l) => l.filename !== cleanFilename);
        const updated = [newLora, ...filtered];
        try {
          localStorage.setItem("qwen_vault_loras", JSON.stringify(updated));
        } catch {}
        return updated;
      });

      setSelectedDropdownLora(cleanFilename);
      setActiveLoras([{ name: loraName, scale: 0.8, filename: cleanFilename }]);
      setFusedStatusMessage(`✅ LoRA "${loraName}" registered in Studio! Selected & ready.`);
      setTimeout(() => setFusedStatusMessage(""), 6000);
      if (localLoraInputRef.current) localLoraInputRef.current.value = "";
      return;
    }

    setIsUploadingLocalLora(true);
    setUploadProgress(0);
    setFusedStatusMessage(`Uploading local LoRA "${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)} MB)...`);

    try {
      const cleanUrl = backendUrl.replace(/\/+$/, "");
      const formData = new FormData();
      formData.append("file", file);
      formData.append("name", file.name.replace(".safetensors", ""));

      // Use XMLHttpRequest for real-time progress percentage
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `${cleanUrl}/api/loras/upload`);

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percent = Math.round((event.loaded / event.total) * 100);
            setUploadProgress(percent);
            setFusedStatusMessage(`Uploading local LoRA: ${percent}%...`);
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve();
          } else {
            reject(new Error(`Upload failed with HTTP ${xhr.status}: ${xhr.statusText}`));
          }
        };

        xhr.onerror = () => reject(new Error("Network connection error during LoRA upload."));
        xhr.send(formData);
      });

      // Register in local Next.js Vault registry
      try {
        await fetch("/api/vault/loras", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: file.name.replace(".safetensors", ""),
            filename: file.name.endsWith(".safetensors") ? file.name : `${file.name}.safetensors`,
            size_mb: Math.round((file.size / (1024 * 1024)) * 100) / 100,
          }),
        });
      } catch {}

      // Refresh available LoRAs from backend
      await fetchAvailableLoras(cleanUrl);

      // Clean filename for auto-selection
      const safeFilename = file.name.replace(/[^a-zA-Z0-9_.-]/g, "_");
      const cleanFilename = safeFilename.endsWith(".safetensors") ? safeFilename : `${safeFilename}.safetensors`;
      const loraName = file.name.replace(".safetensors", "");

      // Auto-select ONLY this uploaded LoRA as requested
      setSelectedDropdownLora(cleanFilename);
      setActiveLoras([{ name: loraName, scale: 0.8, filename: cleanFilename }]);

      setFusedStatusMessage(`✅ LoRA "${loraName}" uploaded! Selected & ready to fuse into GPU.`);
      showToast(`✅ LoRA "${loraName}" successfully uploaded to GPU storage!`, "success");
      setTimeout(() => setFusedStatusMessage(""), 6000);
    } catch (err: any) {
      console.error("Upload LoRA error:", err);
      showToast(`Local LoRA upload error: ${err.message || err}`, "error");
      setFusedStatusMessage("");
    } finally {
      setIsUploadingLocalLora(false);
      setUploadProgress(0);
      if (localLoraInputRef.current) localLoraInputRef.current.value = "";
    }
  };

  const handleFuseLora = async (lorasToFuse = activeLoras) => {
    if (!backendUrl || !isConnected) {
      showToast("Please turn on or connect the Kaggle Dual T4 GPU first.", "info");
      return;
    }
    if (!isModelReady) {
      showToast(`The Dual T4 GPU model pipeline is still warming up (${modelStatusMessage || "loading weights into VRAM"}). Please wait for Ready status.`, "info");
      return;
    }
    if (lorasToFuse.length === 0) {
      showToast("Please select at least one LoRA from the catalog or active stack.", "info");
      return;
    }

    setIsFusingLora(true);
    setFusedStatusMessage("Fetching & verifying LoRA weights in GPU storage (1/2)...");
    try {
      const cleanUrl = backendUrl ? backendUrl.replace(/\/+$/, "") : "";
      
      // Auto-step message to indicate fusion into VRAM
      setTimeout(() => {
        if (isFusingLora) {
          setFusedStatusMessage("Fusing LoRA weights into GPU DiT layers (2/2)...");
        }
      }, 1800);

      const res = await fetch("/api/loras/load", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loras: lorasToFuse.map((l) => ({
            name: l.name,
            scale: l.scale ?? 0.8,
            id: l.id,
            downloadUrl: l.downloadUrl,
            download_url: l.downloadUrl,
            googleDriveId: l.googleDriveId || (l as any).gdrive_id,
            google_drive_id: l.googleDriveId || (l as any).gdrive_id,
            filename: l.filename,
            trigger_words: l.trigger_words,
          })),
          backend_url: cleanUrl || undefined,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || err.error || "Failed to fuse LoRA on GPU");
      }

      const data = await res.json();
      const fusedCount = Object.keys(data.active_loras || {}).length;
      if (fusedCount === 0) {
        setFusedStatusMessage(`⚠️ LoRA weights could not be verified in GPU storage.`);
        showToast("⚠️ LoRA weights could not be loaded into GPU VRAM.", "info");
      } else {
        setFusedStatusMessage(`✅ ${fusedCount} LoRA(s) fused into GPU VRAM!`);
        showToast(`✅ Successfully loaded & fused ${fusedCount} LoRA(s) into GPU DiT layers!`, "success");
      }
      setTimeout(() => setFusedStatusMessage(""), 6000);
      fetchAvailableLoras(cleanUrl);
    } catch (e: any) {
      showToast(`LoRA Fuse error: ${e.message}`, "error");
      setFusedStatusMessage("");
    } finally {
      setIsFusingLora(false);
    }
  };

  const handleUnloadLoras = async () => {
    if (!backendUrl || !isConnected) return;
    setIsFusingLora(true);
    setFusedStatusMessage("Unloading LoRAs from GPU and restoring base Qwen model...");
    try {
      const cleanUrl = backendUrl.replace(/\/+$/, "");
      await fetch(`${cleanUrl}/api/loras/unload`, { method: "POST" });
      setActiveLoras([]);
      setFusedStatusMessage("✅ All LoRAs unloaded. Base model restored.");
      showToast("✅ All LoRAs unloaded. Base model restored.", "success");
      setTimeout(() => setFusedStatusMessage(""), 4000);
      fetchAvailableLoras(cleanUrl);
    } catch (e: any) {
      showToast(`Unload error: ${e.message}`, "error");
    } finally {
      setIsFusingLora(false);
    }
  };

  // Called from CivitaiLoraHub when user clicks "Use in Studio"
  const handleSelectForStudio = (loraFilename: string, triggerWords?: string[], downloadUrl?: string, loraId?: string | number) => {
    const lora = availableLoras.find((l) => l.filename === loraFilename || l.name === loraFilename) || {
      name: loraFilename.replace(".safetensors", ""),
      filename: loraFilename,
      size_mb: 0,
      is_active: false,
      downloadUrl,
      id: loraId,
    };

    if (!activeLoras.some((l) => l.name === lora.name)) {
      setActiveLoras((prev) => [
        ...prev.slice(-2),
        {
          name: lora.name,
          scale: 0.8,
          id: lora.id || loraId,
          downloadUrl: lora.downloadUrl || (lora as any).download_url || downloadUrl,
          googleDriveId: lora.googleDriveId || (lora as any).google_drive_id || (lora as any).gdrive_id,
          filename: lora.filename,
        },
      ]);
    }

    if (triggerWords && triggerWords.length > 0) {
      const words = triggerWords.join(", ");
      if (!prompt.includes(words)) {
        setPrompt((prev) => `${prev}, ${words}`);
      }
    }

    showToast(`LoRA "${lora.name}" added to Studio stack!`, "success");
    setActiveTab("studio");
  };

  const handleToggleLoraInStack = (lora: BackendLoRA) => {
    setActiveLoras((prev) => {
      const exists = prev.some((l) => l.name === lora.name);
      if (exists) {
        return prev.filter((l) => l.name !== lora.name);
      }
      if (prev.length >= 3) {
        showToast("Maximum 3 LoRAs can be stacked simultaneously", "info");
        return prev;
      }
      return [
        ...prev,
        {
          name: lora.name,
          scale: 0.8,
          id: lora.id,
          downloadUrl: lora.downloadUrl || (lora as any).download_url,
          googleDriveId: lora.googleDriveId || (lora as any).google_drive_id || (lora as any).gdrive_id,
          filename: lora.filename,
          trigger_words: lora.trigger_words,
        },
      ];
    });
  };

  const handleUpdateLoraScale = (name: string, scale: number) => {
    setActiveLoras((prev) =>
      prev.map((item) => (item.name === name ? { ...item, scale } : item))
    );
  };

  const handleInjectTriggers = (triggers: string) => {
    if (!prompt.includes(triggers)) {
      setPrompt((prev) => (prev ? `${prev}, ${triggers}` : triggers));
      showToast("Inserted trigger words into prompt!", "success");
    }
  };

  const handleApplyCopilotPrompt = (refinedPrompt: string, negPrompt?: string) => {
    setPrompt(refinedPrompt);
    if (negPrompt) setNegativePrompt(negPrompt);
    showToast("✨ Applied refined prompt to Studio workstation!", "success");
  };

  const handleApplyCopilotSettings = (settings: {
    steps: number;
    cfgScale: number;
    aspectRatio: "1:1" | "9:16" | "16:9" | "4:5" | "3:2";
  }) => {
    setSteps(settings.steps);
    setGuidanceScale(settings.cfgScale);
    setTrueCfgScale(settings.cfgScale);
    showToast(`⚙️ Tuned Studio parameters (Steps: ${settings.steps}, CFG: ${settings.cfgScale}, Ratio: ${settings.aspectRatio})`, "success");
  };

  const handleApplyCopilotPreset = (presetName: string, stylePrompt: string, negPrompt?: string) => {
    setPrompt((prev) => `${prev ? prev + ", " : ""}${stylePrompt}`);
    if (negPrompt) {
      setNegativePrompt((prev) => `${prev ? prev + ", " : ""}${negPrompt}`);
    }
    showToast(`🎨 Applied visual preset: ${presetName}`, "success");
  };

  const handleApplyCopilotFuseLoras = (loraNames: string[]) => {
    const matched = availableLoras.filter((l) =>
      loraNames.some(
        (n) =>
          l.name.toLowerCase().includes(n.toLowerCase()) ||
          l.filename.toLowerCase().includes(n.toLowerCase())
      )
    );
    if (matched.length > 0) {
      const selected = matched.slice(0, 3).map((m) => ({
        name: m.name,
        scale: 0.8,
        filename: m.filename,
        downloadUrl: m.downloadUrl,
        googleDriveId: m.googleDriveId,
      }));
      setActiveLoras(selected);
      handleFuseLora(selected);
      showToast(`📦 Staged & fusing ${selected.length} LoRA(s) into GPU storage!`, "success");
    } else {
      showToast(`⚠️ No cached LoRAs found matching [${loraNames.join(", ")}]. Check Civitai Hub.`, "info");
    }
  };

  const handleQuickDownloadLora = async () => {
    if (!civitaiUrl || !backendUrl || !isConnected) return;
    setIsDownloadingLora(true);
    try {
      const cleanUrl = backendUrl.replace(/\/+$/, "");
      const res = await fetch(`${cleanUrl}/api/loras/download`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: civitaiUrl,
          name: loraCustomName || undefined,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Download failed");
      }

      const data = await res.json();
      setCivitaiUrl("");
      setLoraCustomName("");
      fetchAvailableLoras(cleanUrl);
      showToast(`✅ LoRA "${data.name}" saved to 5 TB Google Drive Vault and ready for inference!`, "success");
    } catch (e: any) {
      showToast(`Download error: ${e.message}`, "error");
    } finally {
      setIsDownloadingLora(false);
    }
  };

  // ── Unified Inference Engine (Kaggle GPU + Cloud AI Models) ─────
  const handleGenerate = async () => {
    // Determine provider & engine routing
    const isPollinations =
      selectedStudioProvider === "nanobanana" ||
      selectedStudioProvider === "pollinations" ||
      selectedStudioProvider?.toLowerCase().includes("pollinations") ||
      selectedStudioProvider?.toLowerCase().includes("banana") ||
      selectedStudioModel === "nano-banana" ||
      selectedStudioModel.startsWith("pollinations/");

    const isKaggle =
      !isPollinations &&
      (selectedStudioProvider === "kaggle" ||
       selectedStudioProvider?.toLowerCase().includes("kaggle") ||
       selectedStudioModel === "kaggle-gpu");

    // Validation based on mode & model
    if (isKaggle) {
      if (studioMode === "edit" && !originalImage) {
        alert("Please upload a source image for Image-to-Image editing on Kaggle GPU.");
        return;
      }
      if (!backendUrl || !isConnected) {
        alert("Dual Tesla T4 GPU is offline. Click 'Turn On GPU' or switch engine to 'Nano Banana' or 'Alibaba Qwen Cloud' for instant generation!");
        return;
      }
    } else {
      if (studioMode === "edit" && !originalImage) {
        alert("Please upload a source image for Image Editing mode.");
        return;
      }
    }

    if (!prompt || !prompt.trim()) {
      alert("Please enter a prompt.");
      return;
    }

    if (!isNsfwMode && (isNsfwContent(prompt) || isNsfwContent(negativePrompt))) {
      triggerNsfwBlockedModal();
      return;
    }

    setIsGenerating(true);
    setGenerationProgress(0);
    setGenerationStep(0);
    setGenerationElapsed(0);

    const timer = setInterval(() => {
      setGenerationElapsed((prev) => prev + 1);
    }, 1000);

    try {
      if (isKaggle) {
        setTotalGenerationSteps(Number(steps));
        setGenerationStatusText(
          Number(steps) <= 4
            ? "⚡ Initializing 4-Step Rapid Inference (~15-25s)..."
            : !originalImage
            ? "⚡ Initializing Kaggle GPU Text-to-Image synthesis..."
            : "Initializing GPU inference job..."
        );

        const cleanUrl = backendUrl.replace(/\/+$/, "");
        const payload = {
          image_base64: originalImage || null,
          prompt: prompt,
          negative_prompt: negativePrompt,
          true_cfg_scale: Number(trueCfgScale),
          guidance_scale: Number(guidanceScale),
          num_inference_steps: Number(steps),
          seed: seed === "" ? null : Number(seed),
          loras: activeLoras,
          mask_base64: inpaintMask || undefined,
          async_mode: true,
        };

        const res = await fetch("/api/edit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            nsfw_enabled: isNsfwMode,
            backend_url: cleanUrl || undefined,
          }),
        });

        if (res.status === 403) {
          triggerNsfwBlockedModal();
          return;
        }

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          const errMsg = errData.detail || errData.error || `GPU Request failed (${res.status})`;
          if (res.status === 503) {
            showToast(`⚠️ Kaggle GPU: ${errMsg}`, "error");
          }
          throw new Error(errMsg);
        }

        const data = await res.json();

        if (data.task_id) {
          setGenerationStatusText(Number(steps) <= 4 ? "⚡ Rapid job queued on GPU DiT layers..." : `Task ${data.task_id} queued on Dual Tesla T4s...`);
          let completed = false;
          let attempts = 0;
          const maxAttempts = 300;

          while (!completed && attempts < maxAttempts) {
            await new Promise((resolve) => setTimeout(resolve, 1500));
            attempts++;

            try {
              const statusUrl = cleanUrl
                ? `/api/edit/status/${data.task_id}?backend_url=${encodeURIComponent(cleanUrl)}`
                : `/api/edit/status/${data.task_id}`;
              const statusRes = await fetch(statusUrl);
              if (statusRes.ok) {
                const statusData = await statusRes.json();
                if (statusData.status === "completed" && statusData.image_base64) {
                  setEditedImage(statusData.image_base64);
                  setGallery((prev) => [statusData.image_base64, ...prev]);
                  setViewMode("result");
                  setGenerationStatusText("Completed in Rapid Time!");
                  completed = true;
                  break;
                } else if (statusData.status === "failed") {
                  throw new Error(statusData.error || "Inference failed on GPU");
                } else {
                  const totalSt = statusData.total_steps || Number(steps);
                  const currSt = statusData.step || 0;
                  const pct = typeof statusData.progress === "number" && statusData.progress > 0
                    ? Math.round(statusData.progress)
                    : (totalSt > 0 ? Math.round((currSt / totalSt) * 100) : 0);
                  setGenerationProgress(pct);
                  setGenerationStep(currSt);
                  setTotalGenerationSteps(totalSt);
                  if (statusData.stage) {
                    setGenerationStatusText(`${statusData.stage} (${pct}%)`);
                  } else if (currSt === 0) {
                    const elapsedSec = Math.round(attempts * 1.5);
                    setGenerationStatusText(`⚡ Encoding prompt & image features (${elapsedSec}s)...`);
                  } else if (totalSt <= 4) {
                    setGenerationStatusText(`⚡ Rapid Step ${currSt}/${totalSt} (${pct}%)`);
                  } else {
                    setGenerationStatusText(`Step ${currSt}/${totalSt} (${pct}%)`);
                  }
                }
              }
            } catch (pollErr: any) {
              console.warn("Status poll warning:", pollErr);
            }
          }

          if (!completed) {
            throw new Error("Generation timed out.");
          }
        } else if (data.image_base64) {
          setEditedImage(data.image_base64);
          setGallery((prev) => [data.image_base64, ...prev]);
          setViewMode("result");
        }
      } else {
        // Cloud API Engine: Pollinations (Nano Banana Turbo), Alibaba Qwen Cloud, Google Imagen 3, Hugging Face Hub, Cloudflare Workers AI
        const isHf = !isPollinations && (selectedStudioModel.startsWith("huggingface/") || selectedStudioModel.startsWith("hf/") || (selectedStudioModel.includes("/") && !selectedStudioModel.includes("@cf/")));
        const modelLabel =
          selectedStudioModel === "nano-banana"
            ? "Nano Banana Turbo"
            : selectedStudioModel.startsWith("pollinations/")
            ? selectedStudioModel.replace("pollinations/", "")
            : selectedStudioModel;

        setGenerationStatusText(
          isPollinations
            ? `⚡ Synthesizing with Pollinations AI (${modelLabel})...`
            : selectedStudioModel === "google-imagen"
            ? "Synthesizing with Google Gemini Vision Engine..."
            : isHf
            ? `Synthesizing with Hugging Face (${selectedStudioModel.split("/").pop()})...`
            : selectedStudioModel === "qwen-cloud"
            ? `Synthesizing with Alibaba ${studioMode === "edit" ? "qwen-image-edit" : "qwen-image"}...`
            : "Synthesizing with Cloud AI Engine..."
        );
        setGenerationProgress(35);

        const targetCloudModel =
          selectedStudioModel === "qwen-cloud"
            ? (studioMode === "edit" ? "qwen-image-edit" : "qwen-image")
            : selectedStudioModel === "google-imagen"
            ? "google-imagen"
            : selectedStudioModel === "cf-lucid"
            ? "@cf/leonardo/lucid-origin"
            : selectedStudioModel === "cf-flux"
            ? "@cf/black-forest-labs/flux-1-schnell"
            : selectedStudioModel;

        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: prompt.trim(),
            negative_prompt: negativePrompt,
            model: targetCloudModel,
            mode: studioMode,
            image_base64: originalImage || undefined,
            mask_base64: inpaintMask || undefined,
            seed: seed === "" ? null : Number(seed),
            nsfw_enabled: isNsfwMode,
          }),
        });

        if (res.status === 403) {
          triggerNsfwBlockedModal();
          return;
        }

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (data.code === "QUOTA_EXHAUSTED" || res.status === 402) {
            throw new Error(data.error || "Alibaba Cloud quota exhausted on free tier. Switched recommendation to Nano Banana.");
          }
          throw new Error(data.error || `Cloud generation failed (${res.status})`);
        }

        const outImg = data.image_url || data.image_base64;
        if (!outImg) {
          throw new Error("No image data returned from generator engine.");
        }

        setGenerationProgress(100);
        setGenerationStatusText("Generated successfully!");
        setEditedImage(outImg);
        setGallery((prev) => [outImg, ...prev]);
        setViewMode("result");
      }
    } catch (e: any) {
      console.error("Generation failed:", e);
      showToast(e.message || "Generation notice", "error");
    } finally {
      clearInterval(timer);
      setIsGenerating(false);
      if (isKaggle && isConnected) {
        checkBackend();
      }
    }
  };

  return (
    <div className={`flex flex-col h-[100dvh] max-h-[100dvh] overflow-hidden bg-transparent text-slate-100 font-sans selection:bg-cyan-500 selection:text-black relative ${theme === "day" ? "theme-day" : "theme-night"}`}>
      {/* ── Top Unified Header Bar (Frozen at Top of Viewport) ── */}
      <Header
        theme={theme}
        onToggleTheme={handleToggleTheme}
        isNsfwMode={isNsfwMode}
        onToggleNsfwMode={handleToggleNsfwMode}
        isConnected={isConnected}
        isModelReady={isModelReady}
        modelStatusMessage={modelStatusMessage}
        isStartingGpu={isStartingGpu}
        isShuttingDown={isShuttingDown}
        onStartGpu={() => handleStartGpu(false)}
        onShutdownGpu={handleShutdownGpu}
        showAdvancedUrl={showAdvancedUrl}
        onToggleAdvancedUrl={() => setShowAdvancedUrl(!showAdvancedUrl)}
        activeTab={activeTab}
        onNavigateTab={(tab) => setActiveTab(tab)}
        availableLorasCount={availableLoras.length}
        galleryCount={gallery.length}
      />

      {/* Booting Notification Banner */}
      {bootMessage && (
        <div className="bg-cyan-950/70 border-b border-cyan-800/80 px-6 py-2 flex items-center justify-between text-xs text-cyan-200">
          <span className="flex items-center gap-2 font-medium">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
            {bootMessage}
          </span>
          <span className="text-cyan-400/80 text-[11px]">Auto-discovering endpoint via Drive Vault...</span>
        </div>
      )}

      {/* ── Settings: GPU Configuration Modal / Drawer ── */}
      {showAdvancedUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCancelIdleTimeout();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/85 backdrop-blur-md animate-fadeIn"
        >
          <div className="w-full max-w-4xl bg-slate-950 border border-cyan-500/50 rounded-2xl sm:rounded-3xl shadow-[0_15px_50px_rgba(0,0,0,0.9),0_0_30px_rgba(6,182,212,0.25)] flex flex-col max-h-[96dvh] sm:max-h-[90vh] overflow-hidden text-slate-100 font-sans relative animate-scaleUp">
            {/* Header (Sticky at top of dialog) */}
            <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-cyan-500/30 bg-slate-900/95 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-400 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.35)] shrink-0">
                  <Settings className="w-4 h-4 animate-spin-slow" />
                </div>
                <div>
                  <h3 id="settings-dialog-title" className="text-sm sm:text-base font-extrabold text-white flex items-center gap-2">
                    Settings: GPU Configuration Card
                  </h3>
                  <p className="text-[10px] sm:text-[11px] text-cyan-300/70">
                    Configure backend ingress and schedule automatic GPU shutdown to preserve your quota.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelIdleTimeout}
                className="text-slate-400 hover:text-cyan-300 text-xs px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-cyan-950/50 border border-slate-700/60 hover:border-cyan-500/40 transition shrink-0 flex items-center gap-1 active:scale-95"
                aria-label="Close Settings"
              >
                <X className="w-4 h-4" />
                <span className="hidden sm:inline">Close</span>
              </button>
            </div>

            {/* Scrollable Body Container (Touch pan & smooth scrolling enabled) */}
            <div className="flex-1 overflow-y-auto overscroll-contain touch-pan-y px-4 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5 [scrollbar-width:thin] [-webkit-overflow-scrolling:touch]">

            {/* Ingress Link Connection */}
            <div className="bg-black/70 border border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.12)] rounded-xl p-3.5 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                  <ExternalLink className="w-3.5 h-3.5 text-cyan-400" /> Cloudflare Tunnel Ingress URL
                </span>
                <span className={`text-[11px] font-mono px-2 py-0.5 rounded font-bold shadow-sm ${
                  isConnected ? "bg-emerald-500/25 text-emerald-300 border border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.3)] animate-neon-emerald" : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                }`}>
                  {isConnected ? "● Tunnel Active" : "○ Disconnected"}
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="https://your-tunnel.trycloudflare.com (Auto-discovered from Drive Vault)"
                  value={backendUrl}
                  onChange={(e) => setBackendUrl(e.target.value)}
                  className="flex-1 bg-slate-900/90 border border-cyan-500/30 rounded-lg px-3 py-1.5 text-slate-200 text-xs font-mono focus:border-cyan-400 focus:shadow-[0_0_10px_rgba(6,182,212,0.3)] focus:outline-none"
                />
                <button
                  onClick={() => checkBackend()}
                  disabled={isCheckingHealth}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 bg-cyan-950/70 hover:bg-cyan-900/80 text-cyan-300 rounded-lg font-semibold border border-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.2)] transition text-xs"
                >
                  <RefreshCw className={`w-3 h-3 ${isCheckingHealth ? "animate-spin" : ""}`} />
                  Verify Link
                </button>
              </div>
            </div>

            {/* ── Global NSFW / SFW Content Mode Controller Card ── */}
            <div className="bg-black/70 border border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.15)] rounded-xl p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Shield className={`w-4 h-4 ${isNsfwMode ? "text-rose-400 animate-pulse" : "text-emerald-400"}`} />
                    <span className="text-xs font-extrabold text-white uppercase tracking-wide">
                      Global Content Mode &amp; Safety Filter
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      isNsfwMode
                        ? "bg-rose-500/20 text-rose-300 border border-rose-500/50 shadow-[0_0_10px_rgba(244,63,94,0.3)] animate-pulse"
                        : "bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 shadow-[0_0_10px_rgba(16,185,129,0.25)]"
                    }`}>
                      {isNsfwMode ? "🔞 18+ Unrestricted NSFW" : "🛡️ SFW Safe Mode"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Master toggle that comprehensively controls image generations, source uploads, prompt brainstorming, and Sentinel AI chat across the entire application.
                  </p>
                </div>
              </div>

              {/* SFW / NSFW Mode Selection Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* SFW Safe Mode Option */}
                <label
                  onClick={() => handleToggleNsfwMode(false)}
                  className={`flex flex-col p-3 rounded-xl border cursor-pointer select-none transition-all ${
                    !isNsfwMode
                      ? "bg-emerald-500/15 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                      : "bg-slate-950/80 border-slate-800 hover:border-emerald-500/40 hover:bg-slate-900/80"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="nsfw_mode_selector"
                        checked={!isNsfwMode}
                        onChange={() => handleToggleNsfwMode(false)}
                        className="w-4 h-4 accent-emerald-400 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-emerald-400" /> SFW Safe Mode
                      </span>
                    </div>
                    <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500/25 text-emerald-300 border border-emerald-400/60 rounded font-mono font-bold leading-none">
                      DEFAULT
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 pl-6 leading-relaxed">
                    Strict content safety. Blocks adult, explicit, or inappropriate prompts, uploads, and AI chat. Any attempt triggers <span className="font-mono text-cyan-300">&quot;NSFW Blocked by Admin&quot;</span> popup modal.
                  </p>
                </label>

                {/* NSFW Unrestricted Mode Option */}
                <label
                  onClick={() => handleToggleNsfwMode(true)}
                  className={`flex flex-col p-3 rounded-xl border cursor-pointer select-none transition-all ${
                    isNsfwMode
                      ? "bg-rose-500/20 border-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.35)]"
                      : "bg-slate-950/80 border-slate-800 hover:border-rose-500/40 hover:bg-slate-900/80"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="nsfw_mode_selector"
                        checked={isNsfwMode}
                        onChange={() => handleToggleNsfwMode(true)}
                        className="w-4 h-4 accent-rose-400 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="text-sm leading-none">🔞</span> 18+ Unrestricted NSFW Mode
                      </span>
                    </div>
                    <span className="text-[9px] px-1.5 py-0.5 bg-rose-500/25 text-rose-300 border border-rose-400/60 rounded font-mono font-bold leading-none">
                      UNLOCKED
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 pl-6 leading-relaxed">
                    Completely unlocks all generation engines, image edits, brainstorming, and AI chat for unfiltered adult &amp; creative workflows.
                  </p>
                </label>
              </div>
            </div>

            {/* ── Auto-Shutdown Watchdog Schedule Card ── */}
            <div className="bg-black/70 border border-amber-500/40 shadow-[0_0_20px_rgba(245,158,11,0.12)] rounded-xl p-4 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Power className="w-4 h-4 text-amber-400 animate-pulse" />
                    <span className="text-xs font-extrabold text-white uppercase tracking-wide">
                      Schedule Turn Off GPU Automatically if Not Used
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-400/50 shadow-[0_0_10px_rgba(245,158,11,0.25)]">
                      Quota Protection
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Automatically stops and terminates the Kaggle GPU container if no edits or API requests are made within the scheduled inactivity time window.
                  </p>
                </div>
              </div>

              {/* Master Checkbox */}
              <label className="flex items-center gap-2.5 cursor-pointer select-none bg-slate-900/80 border border-cyan-500/30 px-3 py-2 rounded-lg hover:border-cyan-400 transition">
                <input
                  type="checkbox"
                  checked={tempAutoShutdownEnabled}
                  onChange={(e) => setTempAutoShutdownEnabled(e.target.checked)}
                  className="w-4 h-4 accent-cyan-400 rounded bg-black cursor-pointer"
                />
                <span className="text-xs font-semibold text-white">
                  Enable Automatic GPU Turn Off when Inactive
                </span>
              </label>

              {/* Checkbox Options Grid: 5, 10, 15, 30 minutes */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-cyan-300/80 uppercase tracking-wider">
                  Select Inactivity Duration (Minutes):
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { m: 5, label: "5 Minutes", badge: "Default (Recommended)", isDefault: true, color: "text-emerald-300", desc: "Recommended default quota saver" },
                    { m: 10, label: "10 Minutes", badge: "Quick Edits", isDefault: false, color: "text-cyan-300", desc: "Turns off after 10m idle" },
                    { m: 15, label: "15 Minutes", badge: "Standard", isDefault: false, color: "text-cyan-300", desc: "Turns off after 15m idle" },
                    { m: 30, label: "30 Minutes", badge: "Extended Work", isDefault: false, color: "text-amber-300", desc: "Turns off after 30m idle" },
                  ].map((opt) => {
                    const isSelected = tempAutoShutdownEnabled && tempIdleTimeoutMinutes === opt.m;
                    return (
                      <label
                        key={opt.m}
                        className={`flex flex-col p-2.5 rounded-xl border cursor-pointer select-none transition-all relative overflow-hidden ${
                          isSelected
                            ? "bg-cyan-500/20 border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.35)]"
                            : "bg-slate-950/80 border-slate-800 hover:border-cyan-500/40 hover:bg-slate-900/80"
                        } ${!tempAutoShutdownEnabled ? "opacity-40 cursor-not-allowed" : ""}`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <input
                            type="checkbox"
                            disabled={!tempAutoShutdownEnabled}
                            checked={isSelected}
                            onChange={() => {
                              setTempAutoShutdownEnabled(true);
                              setTempIdleTimeoutMinutes(opt.m);
                            }}
                            className="w-4 h-4 accent-cyan-400 rounded bg-black cursor-pointer"
                          />
                          <span className={`text-[10px] font-mono font-bold ${opt.color}`}>
                            {opt.badge}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="text-xs font-bold text-white">
                            {opt.label}
                          </span>
                          {opt.isDefault && (
                            <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500/25 text-emerald-300 border border-emerald-400/60 rounded font-mono font-bold leading-none shadow-[0_0_8px_rgba(16,185,129,0.3)]">
                              DEFAULT
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-0.5">
                          {opt.desc}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Status and Active Info */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-slate-800/80">
                <div className="flex items-center gap-2 text-slate-300">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
                  <span>Active Schedule:</span>
                  <span className="font-mono font-bold text-cyan-300 drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]">
                    {autoShutdownEnabled ? `Auto-stop after ${idleTimeoutMinutes} minutes idle (Recommended Default: 5 min)` : "Disabled (Manual Stop Only)"}
                  </span>
                </div>
                {backendIdleStatus?.current_idle_seconds !== undefined && isConnected && (
                  <span className="text-[11px] font-mono text-cyan-400/80">
                    Current idle: {Math.round(backendIdleStatus.current_idle_seconds)}s
                  </span>
                )}
              </div>

              {/* Success Notification */}
              {idleSaveSuccessMessage && (
                <div className="bg-emerald-950/80 border border-emerald-500/80 px-3 py-2 rounded-lg text-xs text-emerald-200 flex items-center gap-2 animate-fadeIn font-semibold shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                  <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                  <span>{idleSaveSuccessMessage}</span>
                </div>
              )}

              {/* Action Buttons: Emergency Halt, Cancel and Save */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-800/60 pb-8 sm:pb-2">
                <button
                  type="button"
                  onClick={handleShutdownGpu}
                  disabled={isShuttingDown}
                  title="Immediately supersedes and deallocates any running or queued Kaggle GPU workers to fix rolling icons"
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 bg-rose-950/80 hover:bg-rose-900 border border-rose-500/70 text-rose-200 rounded-lg text-xs font-semibold shadow-[0_0_15px_rgba(244,63,94,0.3)] transition active:scale-95 disabled:opacity-50"
                >
                  <Power className={`w-3.5 h-3.5 ${isShuttingDown ? "animate-spin" : ""}`} />
                  <span>{isShuttingDown ? "Halting Kaggle..." : "Halt & Dismiss All Kaggle GPU Sessions"}</span>
                </button>
                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={handleCancelIdleTimeout}
                    className="flex-1 sm:flex-initial px-4 py-2.5 sm:py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-semibold transition text-center active:scale-95"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveIdleTimeout}
                    disabled={isSavingIdleTimeout}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-5 py-2.5 sm:py-2 bg-gradient-to-r from-cyan-400 to-teal-400 hover:from-cyan-300 hover:to-teal-300 text-black font-extrabold rounded-lg text-xs shadow-[0_0_20px_rgba(6,182,212,0.5)] hover:shadow-[0_0_30px_rgba(6,182,212,0.8)] transition active:scale-95 disabled:opacity-50"
                  >
                    {isSavingIdleTimeout ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Save Settings</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )}

      {/* ── UNIVERSAL SCROLLABLE VIEWPORT CONTAINER ── */}
      <main className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden relative scrollbar-thin scrollbar-thumb-slate-800 -webkit-overflow-scrolling-touch">
        {/* ── Autonomous Sentinel AI Gateway & Copilot Workspace (Mounted persistently to retain streaming & chat state) ── */}
        <div className={activeTab === "sentinel" ? "w-full pb-28 lg:pb-8 block" : "hidden"}>
          <SentinelAiGateway
            canvasImage={originalImage || editedImage}
            isNsfwMode={isNsfwMode}
            onUsePrompt={handleApplyCopilotPrompt}
            onApplySettings={handleApplyCopilotSettings}
            onApplyPreset={handleApplyCopilotPreset}
            onFuseLoras={handleApplyCopilotFuseLoras}
          />
        </div>

        {activeTab === "generators" ? (
          <div className="w-full pb-28 lg:pb-8">
            <AiGeneratorHub
              onSendToStudio={(imageUrl, promptText) => {
                setOriginalImage(imageUrl);
                setEditedImage(null);
                if (promptText) setPrompt(promptText);
                setStudioMode("edit");
                setActiveTab("studio");
              }}
            />
          </div>
        ) : activeTab === "loras" ? (
          <div className="w-full pb-28 lg:pb-8">
            <CivitaiLoraHub
              backendUrl={backendUrl}
              isConnected={isConnected}
              isModelReady={isModelReady}
              availableLoras={availableLoras}
              onLoraDownloaded={(name) => {
                if (backendUrl) fetchAvailableLoras(backendUrl);
              }}
              onSelectForStudio={handleSelectForStudio}
            />
          </div>
        ) : activeTab === "gallery" ? (
          <div className="flex-1 max-w-7xl mx-auto w-full p-4 sm:p-6 pb-28 lg:pb-8 space-y-6 animate-fadeIn">
            <div className="flex items-center justify-between border-b border-cyan-500/30 pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-white flex items-center gap-2 drop-shadow-[0_0_10px_rgba(6,182,212,0.4)]">
                  <ImageIcon className="w-5 h-5 text-cyan-400 animate-pulse" />
                  Persistent Output Gallery
                </h2>
                <p className="text-xs text-cyan-300/80">All outputs auto-sync to Google Drive `AI_Storage/outputs/`</p>
              </div>
              <div className="flex items-center gap-2.5">
                {/* Smartest Blur Overlay Watermark Toggle Button for Gallery */}
                <button
                  type="button"
                  onClick={handleToggleGalleryBlur}
                  title={galleryNsfwBlur ? "Click to Disable Blur overlay across Gallery visuals" : "Click to Enable Blur overlay across Gallery visuals"}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all duration-200 active:scale-95 shadow-sm cursor-pointer select-none ${
                    galleryNsfwBlur
                      ? "bg-rose-950/60 hover:bg-rose-950/80 border-rose-500/60 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.3)]"
                      : "bg-emerald-950/50 hover:bg-emerald-950/70 border-emerald-500/50 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.25)]"
                  }`}
                >
                  {galleryNsfwBlur ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                      <span>Blur: ON</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Blur: OFF</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab("studio")}
                  className="px-4 py-2 bg-slate-900 hover:bg-cyan-950/60 border border-cyan-500/40 rounded-xl text-xs font-bold text-cyan-300 flex items-center gap-1.5 shadow-[0_0_12px_rgba(6,182,212,0.2)] transition active:scale-95"
                >
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Back to Editor</span>
                </button>
              </div>
            </div>

            {gallery.length === 0 ? (
              <div className="bg-black/60 border border-cyan-500/35 shadow-[0_0_25px_rgba(6,182,212,0.15)] rounded-3xl p-16 text-center space-y-3">
                <ImageIcon className="w-12 h-12 text-cyan-500/50 mx-auto animate-pulse" />
                <p className="text-sm font-bold text-white">No images generated in this session yet</p>
                <p className="text-xs text-slate-300">
                  Uploaded images and edits are automatically mirrored to your 5 TB Google Drive Vault.
                </p>
                <button
                  onClick={() => setActiveTab("studio")}
                  className="mt-2 px-6 py-2.5 bg-gradient-to-r from-cyan-400 to-indigo-500 text-black font-extrabold text-xs rounded-xl shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:shadow-[0_0_30px_rgba(6,182,212,0.7)] transition active:scale-95"
                >
                  Create First Edit
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {gallery.map((img, idx) => {
                  const cardBlurred = isGalleryCardBlurred(idx);
                  return (
                    <div
                      key={idx}
                      className="group bg-slate-950/90 border border-cyan-500/35 hover:border-cyan-400 rounded-2xl overflow-hidden flex flex-col hover:shadow-[0_0_25px_rgba(6,182,212,0.35)] transition-all duration-300 relative"
                    >
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() =>
                          setGalleryPreviewMedia({
                            src: img,
                            title: `Creation #${gallery.length - idx}`,
                            subtitle: "Studio Generated Output",
                            downloadFileName: `qwen_creation_${gallery.length - idx}.png`,
                            isNsfw: true,
                            blurOverlay: cardBlurred,
                            onRevealAll: handleRevealAllGallery,
                            actionButton: {
                              label: "Refine in Studio",
                              onClick: () => {
                                setOriginalImage(img);
                                setEditedImage(null);
                                setActiveTab("studio");
                              },
                            },
                          })
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setGalleryPreviewMedia({
                              src: img,
                              title: `Creation #${gallery.length - idx}`,
                              subtitle: "Studio Generated Output",
                              downloadFileName: `qwen_creation_${gallery.length - idx}.png`,
                              isNsfw: true,
                              blurOverlay: cardBlurred,
                              onRevealAll: handleRevealAllGallery,
                              actionButton: {
                                label: "Refine in Studio",
                                onClick: () => {
                                  setOriginalImage(img);
                                  setEditedImage(null);
                                  setActiveTab("studio");
                                },
                              },
                            });
                          }
                        }}
                        className="aspect-square bg-slate-950 relative overflow-hidden cursor-pointer group/thumb focus:outline-none focus:ring-2 focus:ring-cyan-400"
                        title="Click to view full uncropped preview"
                      >
                        {/* Ambient Blurred Background (Ensures zero black void while keeping uncropped foreground) */}
                        <img
                          src={img}
                          alt=""
                          aria-hidden="true"
                          className={`absolute inset-0 w-full h-full object-cover filter blur-xl opacity-35 scale-125 pointer-events-none transition-all duration-300 ${
                            cardBlurred ? "blur-3xl saturate-200" : ""
                          }`}
                        />
                        {/* Foreground 100% Uncropped Media */}
                        <img
                          src={img}
                          alt={`Output ${idx + 1}`}
                          className={`relative z-10 w-full h-full object-contain group-hover/thumb:scale-105 transition-all duration-300 ${
                            cardBlurred ? "filter blur-2xl scale-110 saturate-150" : "filter blur-none scale-100"
                          }`}
                        />

                        {/* Smart Blur Frosted Glass Overlay for Gallery Visuals */}
                        {cardBlurred && (
                          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-3 bg-slate-950/60 backdrop-blur-xl border border-rose-500/25 transition-all duration-300">
                            <div className="flex flex-col items-center text-center gap-1.5 p-3 rounded-2xl bg-black/85 border border-rose-500/35 backdrop-blur-md shadow-2xl max-w-[92%]">
                              <NeonGlowEyeIcon color="magenta" className="w-8 h-8" />
                              <span className="text-[10px] font-black tracking-wider text-rose-300 uppercase drop-shadow-[0_0_10px_rgba(244,63,94,0.5)]">
                                Sensitive Visual
                              </span>
                              <p className="text-[9px] text-slate-300 leading-tight">
                                Smart Blur Overlay Active
                              </p>
                              <div className="w-full flex flex-col gap-1.5 mt-1">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    toggleGalleryCardBlur(idx);
                                  }}
                                  className="w-full px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 text-white text-[10px] font-extrabold flex items-center justify-center gap-1.5 shadow-md shadow-rose-500/30 transition-transform active:scale-95 cursor-pointer"
                                  title="Reveal this visual only"
                                >
                                  <Eye className="w-3 h-3 text-white" />
                                  <span>Reveal Visual</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    handleRevealAllGallery();
                                  }}
                                  className="w-full px-3 py-1 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-rose-500/40 hover:border-rose-400 text-rose-200 hover:text-white text-[9.5px] font-bold flex items-center justify-center gap-1.5 shadow-sm transition-transform active:scale-95 cursor-pointer"
                                  title="Disable blur and reveal all gallery creations"
                                >
                                  <EyeOff className="w-3 h-3 text-rose-400" />
                                  <span>Reveal All</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Hover / Tap Hint Indicator */}
                        <div className="absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover/thumb:opacity-100 transition-opacity bg-black/40 backdrop-blur-[2px]">
                          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cyan-500/90 text-black font-extrabold text-xs shadow-[0_0_15px_rgba(6,182,212,0.6)]">
                            <Maximize2 className="w-3.5 h-3.5" />
                            Tap to Expand
                          </span>
                        </div>

                        {/* Tiny Watermark Type Blur Toggle Badge (Top Right) */}
                        <div className="absolute top-2.5 right-2.5 z-25">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                              toggleGalleryCardBlur(idx);
                            }}
                            title={cardBlurred ? "Click watermark to disable Blur overlay" : "Click watermark to enable Blur overlay"}
                            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shadow-lg backdrop-blur-md transition-all active:scale-90 border cursor-pointer select-none ${
                              cardBlurred
                                ? "bg-rose-950/90 hover:bg-rose-900 border-rose-500/60 text-rose-300 shadow-rose-950/60 hover:shadow-[0_0_12px_rgba(244,63,94,0.5)]"
                                : "bg-black/85 hover:bg-black/95 border-emerald-500/50 text-emerald-300 hover:shadow-[0_0_12px_rgba(16,185,129,0.4)]"
                            }`}
                          >
                            {cardBlurred ? (
                              <>
                                <EyeOff className="w-2.5 h-2.5 text-rose-400 animate-pulse" />
                                <span>Unblur</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-2.5 h-2.5 text-emerald-400" />
                                <span>Blur</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                      <div className="p-3 bg-slate-950 flex items-center justify-between gap-2 border-t border-slate-800">
                        <span className="text-[11px] font-mono text-cyan-300/80">Creation #{gallery.length - idx}</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setOriginalImage(img);
                              setEditedImage(null);
                              setActiveTab("studio");
                            }}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-cyan-950/70 border border-slate-700 hover:border-cyan-500/50 text-[11px] font-semibold text-slate-200 hover:text-cyan-200 rounded-lg transition"
                            title="Send back to editor for iterative refinement"
                          >
                            Refine
                          </button>
                          <a
                            href={img}
                            download={`qwen_creation_${idx + 1}.png`}
                            className="p-1.5 bg-cyan-400 hover:bg-cyan-300 text-black rounded-lg shadow-[0_0_10px_rgba(6,182,212,0.4)] transition"
                            title="Download full quality PNG"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── Fullscreen High-Resolution Lightbox Preview Modal for Gallery ── */}
            <ImagePreviewModal
              isOpen={Boolean(galleryPreviewMedia)}
              onClose={() => setGalleryPreviewMedia(null)}
              media={galleryPreviewMedia}
            />
          </div>
        ) : activeTab === "sentinel" ? null : (
          /* ── TWO-COLUMN STUDIO & LIVE CANVAS WORKSPACE ─────────────── */
          <StudioLayout
            controlPanel={
              <ControlPanel
                studioMode={studioMode}
                setStudioMode={setStudioMode}
                selectedStudioModel={selectedStudioModel}
                setSelectedStudioModel={setSelectedStudioModel}
                selectedStudioProvider={selectedStudioProvider}
                setSelectedStudioProvider={setSelectedStudioProvider}
                prompt={prompt}
                setPrompt={setPrompt}
                negativePrompt={negativePrompt}
                setNegativePrompt={setNegativePrompt}
                handleEnhancePrompt={handleEnhancePrompt}
                isEnhancingPrompt={isEnhancingPrompt}
                showToast={showToast}
                trueCfgScale={trueCfgScale}
                setTrueCfgScale={setTrueCfgScale}
                guidanceScale={guidanceScale}
                setGuidanceScale={setGuidanceScale}
                steps={steps}
                setSteps={setSteps}
                seed={seed}
                setSeed={setSeed}
                activeLoras={activeLoras}
                setActiveLoras={setActiveLoras}
                availableLoras={availableLoras}
                onOpenLoraModal={() => setIsLoraModalOpen(true)}
                onOpenSentinelModal={() => setIsSentinelModalOpen(true)}
                handleFuseLora={handleFuseLora}
                handleUnloadLoras={handleUnloadLoras}
                isFusingLora={isFusingLora}
                fusedStatusMessage={fusedStatusMessage}
                isConnected={isConnected}
                isModelReady={isModelReady}
                modelStatusMessage={modelStatusMessage}
                handleGenerate={handleGenerate}
                isGenerating={isGenerating}
                originalImage={originalImage}
                generationStatusText={generationStatusText}
                generationProgress={generationProgress}
                generationElapsed={generationElapsed}
                onSwitchToCloud={() => {
                  setIsGenerating(false);
                  setSelectedStudioModel("nano-banana");
                  setGenerationStatusText("");
                }}
              />
            }
            canvasWorkspace={
              <CanvasWorkspace
                originalImage={originalImage}
                editedImage={editedImage}
                studioMode={studioMode}
                onUploadImage={handleImageUpload}
                onSendResultToInput={() => {
                  if (editedImage) {
                    setOriginalImage(editedImage);
                    setEditedImage(null);
                    showToast("Result sent to input for iterative refinement!", "success");
                  }
                }}
                onMaskChange={setInpaintMask}
                fileInputRef={fileInputRef}
                isGenerating={isGenerating}
                generationProgress={generationProgress}
                history={gallery}
                historyRibbon={
                  <HistoryRibbon
                    gallery={gallery}
                    activeImage={editedImage || originalImage}
                    onSelectImage={(img) => {
                      setEditedImage(img);
                      setViewMode("result");
                    }}
                    onSendToInput={(img) => {
                      setOriginalImage(img);
                      setEditedImage(null);
                      showToast("Image sent to input for iterative refinement!", "success");
                    }}
                    onClearHistory={() => setGallery([])}
                  />
                }
              />
            }
          />
        )}
      </main>

      {/* Hidden LoRA File Input for Local Safetensors */}
      <input
        type="file"
        ref={localLoraInputRef}
        onChange={handleLocalLoraFileChange}
        accept=".safetensors"
        className="hidden"
      />

      {/* ── LoRA Studio & Multi-Stack Manager Modal ── */}
      <LoraModal
        isOpen={isLoraModalOpen}
        onClose={() => setIsLoraModalOpen(false)}
        availableLoras={availableLoras}
        activeLoras={activeLoras}
        onToggleLora={handleToggleLoraInStack}
        onUpdateLoraScale={handleUpdateLoraScale}
        onInjectTriggers={handleInjectTriggers}
        onFuseLoras={() => handleFuseLora(activeLoras)}
        onUnloadLoras={handleUnloadLoras}
        isFusing={isFusingLora}
        isModelReady={isModelReady}
        isConnected={isConnected}
        onBrowseLocal={() => localLoraInputRef.current?.click()}
        isUploadingLocal={isUploadingLocalLora}
        uploadProgress={uploadProgress}
        civitaiUrl={civitaiUrl}
        setCivitaiUrl={setCivitaiUrl}
        loraCustomName={loraCustomName}
        setLoraCustomName={setLoraCustomName}
        onQuickDownload={handleQuickDownloadLora}
        isDownloading={isDownloadingLora}
        onOpenCivitaiHub={() => {
          setIsLoraModalOpen(false);
          setActiveTab("loras");
        }}
      />

      {/* ── Autonomous Sentinel Agentic Copilot Workspace Modal ── */}
      <SentinelAgentModal
        isOpen={isSentinelModalOpen}
        onClose={() => setIsSentinelModalOpen(false)}
        canvasImage={originalImage || editedImage}
        activePrompt={prompt}
        isNsfwMode={isNsfwMode}
        onApplyPrompt={handleApplyCopilotPrompt}
        onApplySettings={handleApplyCopilotSettings}
        onApplyPreset={handleApplyCopilotPreset}
        onFuseLoras={handleApplyCopilotFuseLoras}
        showToast={showToast}
      />

      {/* ── Agentic AI Health Guardian Floating Modal & Doctor ── */}
      <AgenticHealthGuardianModal
        onNavigateTab={(tab) => setActiveTab(tab)}
        onTurnOnGpu={() => handleStartGpu()}
        showToast={showToast}
        onApplyPromptToStudio={(newPrompt, newNegative) => {
          setPrompt(newPrompt);
          if (newNegative) setNegativePrompt(newNegative);
          setActiveTab("studio");
        }}
      />

      {/* ── Strict NSFW Blocked by Admin Modal ── */}
      <NsfwBlockedModal onOpenSettings={() => setShowAdvancedUrl(true)} />

      {/* ── Floating Toast Notification Banner ── */}
      {toastMessage && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold shadow-2xl backdrop-blur-xl animate-fadeIn ${
            toastMessage.type === "success"
              ? "bg-emerald-950/90 border-emerald-500/50 text-emerald-200 shadow-emerald-500/20"
              : toastMessage.type === "error"
              ? "bg-rose-950/90 border-rose-500/50 text-rose-200 shadow-rose-500/20"
              : "bg-cyan-950/90 border-cyan-500/50 text-cyan-200 shadow-cyan-500/20"
          }`}
        >
          <span>{toastMessage.text}</span>
        </div>
      )}
    </div>
  );
}

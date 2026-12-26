
import { useEffect, useRef, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { Turnstile } from "@marsidev/react-turnstile";
import {
  AlertCircle,
  AlertTriangle,
  Download,
  KeyRound,
  Loader2,
  Menu,
  Moon,
  Sun,
  Play,
  Shield,
  Trash2,
  Undo2,
  Volume2,
  Wand2,
  X,
} from "lucide-react";

import { ApiKeyModal, ApiKeyPanel } from "./components/ApiKeyModal";
import { AccessGate } from "./components/AccessGate";
import { AudioPlayer } from "./components/AudioPlayer";
import { LandingHero } from "./components/LandingHero";
import { ExperienceSections } from "./components/ExperienceSections";

import type {
  EnhanceExpressionSuccess,
  ExpressionLevel,
  GeneratedTake,
  GenerationStatus,
  ModelQuotaError,
  SupportedTtsModel,
  SupportedVoice,
  TtsApiError,
  TtsApiSuccess,
} from "./types";

import {
  base64ToWavData,
  extractWaveformPeaks,
  formatTime,
} from "./utils/audio";

const MAX_TEXT_LENGTH = 8000;
const MAX_STYLE_LENGTH = 500;

const MODEL_OPTIONS: ReadonlyArray<{
  id: SupportedTtsModel;
  title: string;
  subtitle: string;
}> = [
    {
      id: "gemini-3.8-flash-tts",
      title: "3.8 Flash TTS",
      subtitle: "Flagship expressive delivery",
    },
    {
      id: "gemini-3.8-flash-lite-tts",
      title: "3.8 Flash-Lite TTS",
      subtitle: "Fast, lightweight synthesis",
    },
    {
      id: "gemini-2.5-flash-preview-tts",
      title: "2.5 Flash Preview TTS",
      subtitle: "2.5 preview voice synthesis",
    },
  ];

const VOICE_OPTIONS: ReadonlyArray<{
  id: SupportedVoice;
  description: string;
}> = [
    { id: "Leda", description: "Youthful · Female" },
    { id: "Achernar", description: "Soft · Female" },
    { id: "Achird", description: "Friendly · Male" },
    { id: "Algenib", description: "Gravelly · Male" },
    { id: "Algieba", description: "Smooth · Male" },
    { id: "Alnilam", description: "Firm · Male" },
    { id: "Aoede", description: "Breezy · Female" },
    { id: "Autonoe", description: "Bright · Female" },
    { id: "Callirrhoe", description: "Easy-going · Female" },
    { id: "Charon", description: "Informative · Male" },
    { id: "Despina", description: "Smooth · Female" },
    { id: "Enceladus", description: "Breathy · Male" },
    { id: "Erinome", description: "Clear · Female" },
    { id: "Fenrir", description: "Excitable · Male" },
    { id: "Gacrux", description: "Mature · Female" },
    { id: "Iapetus", description: "Clear · Male" },
    { id: "Kore", description: "Firm · Female" },
    { id: "Laomedeia", description: "Upbeat · Female" },
    { id: "Orus", description: "Firm · Male" },
    { id: "Puck", description: "Upbeat · Male" },
    { id: "Pulcherrima", description: "Forward · Female" },
    { id: "Rasalgethi", description: "Informative · Male" },
    { id: "Sadachbia", description: "Lively · Male" },
    { id: "Sadaltager", description: "Knowledgeable · Male" },
    { id: "Schedar", description: "Even · Male" },
    { id: "Sulafat", description: "Warm · Female" },
    { id: "Umbriel", description: "Easy-going · Male" },
    { id: "Vindemiatrix", description: "Gentle · Female" },
    { id: "Zephyr", description: "Bright · Female" },
    { id: "Zubenelgenubi", description: "Casual · Male" },
  ];

const TONE_PRESETS = [
  {
    label: "Natural conversation",
    instruction: "",
  },
  {
    label: "Warm and friendly",
    instruction:
      "Warm, approachable, and genuinely friendly with gentle conversational warmth",
  },
  {
    label: "Calm and soothing",
    instruction:
      "Calm, soothing, unhurried delivery with soft breathing and relaxed pauses",
  },
  {
    label: "Storytelling",
    instruction:
      "Engaging, expressive storytelling with natural lift and vivid narrative flow",
  },
  {
    label: "Professional narration",
    instruction:
      "Clear, poised, articulate narration with balanced pacing and clean phrasing",
  },
  {
    label: "Emotional storytelling",
    instruction:
      "Thoughtful, emotionally resonant storytelling with subtle warmth and reflective pauses",
  },
  {
    label: "Podcast host",
    instruction:
      "Relaxed, natural podcast host cadence with authentic conversational inflection",
  },
  {
    label: "Slow and thoughtful",
    instruction:
      "Measured, reflective, deliberate pacing with thoughtful pauses between ideas",
  },
  {
    label: "Fast and energetic",
    instruction:
      "Crisp, lively, energetic pacing while staying articulate and natural",
  },
] as const;

const EXPRESSION_LEVEL_OPTIONS: ReadonlyArray<{
  id: ExpressionLevel;
  label: string;
  hint: string;
}> = [
  { id: "natural", label: "Natural", hint: "Subtle conversational warmth" },
  { id: "expressive", label: "Expressive", hint: "Lively emotion & natural pauses" },
  { id: "vivid", label: "Vivid", hint: "Rich, dramatic vocal phrasing" },
];

const EXPRESSION_CUES: ReadonlyArray<{
  label: string;
  token: string;
}> = [
  { label: "Breath", token: "<breath> " },
  { label: "Laugh", token: "<laugh> " },
  { label: "Gasp", token: "<gasp> " },
  { label: "Sigh", token: "<sigh> " },
  { label: "Pause", token: " — " },
  { label: "Trail off", token: "... " },
];

const SAMPLE_SCRIPTS = [
  {
    label: "Conversational",
    text: "Hey there! Honestly, the best way to test how natural a voice sounds isn't with a stiff announcement—it's with everyday conversation. Notice how the pacing shifts a little when an idea turns, or how a quick pause lets a point land before moving on.",
    style: "",
  },
  {
    label: "Storytelling",
    text: "At the edge of the harbor, the morning fog lifted just enough to reveal the brass bell on the old wooden pier.\n\nNo one had rung it in twenty winters, yet the rope still swayed gently in the tide, as if waiting for someone to remember why it mattered.",
    style:
      "Thoughtful, emotionally resonant storytelling with subtle warmth and reflective pauses",
  },
  {
    label: "Podcast Intro",
    text: "Welcome back to the show. Today we're digging into something surprisingly simple: why the way something is said matters just as much as the words on the page.",
    style:
      "Relaxed, natural podcast host cadence with authentic conversational inflection",
  },
] as const;

function maskApiKey(key: string): string {
  if (!key) return "";
  if (key.length <= 10) return "••••••••••";
  return `${key.slice(0, 6)}••••••••••••${key.slice(-4)}`;
}

export default function App() {
  // BYOK key remains in React memory only.
  const [userApiKey, setUserApiKey] = useState<string>("");

  // Cloudflare Turnstile configuration.
  const TURNSTILE_SITE_KEY =
    import.meta.env.VITE_TURNSTILE_SITE_KEY || "";

  const [ttsCaptchaToken, setTtsCaptchaToken] = useState("");
  const [ttsCaptchaWidgetKey, setTtsCaptchaWidgetKey] = useState(0);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") return "dark";

    return window.localStorage.getItem("leda-theme") === "light"
      ? "light"
      : "dark";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("leda-theme", theme);
  }, [theme]);

  const [selectedModel, setSelectedModel] =
    useState<SupportedTtsModel>("gemini-3.8-flash-tts");

  // Leda remains the default voice.
  const [selectedVoice, setSelectedVoice] =
    useState<SupportedVoice>("Leda");

  const [text, setText] = useState(
    "Hey Welcome to Leda Voice Studio. Notice how natural speech flows when the pacing rises and falls like a real conversation, rather than reading every word at the exact same speed."
  );

  const [style, setStyle] = useState("");
  const [expressionLevel, setExpressionLevel] =
    useState<ExpressionLevel>("expressive");
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [originalTextBackup, setOriginalTextBackup] = useState<string | null>(
    null
  );
  const [enhanceNotice, setEnhanceNotice] = useState<string | null>(null);
  const [status, setStatus] = useState<GenerationStatus>("idle");
  const [progressNote, setProgressNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [quotaErrorsByModel, setQuotaErrorsByModel] = useState<
    Partial<Record<SupportedTtsModel, ModelQuotaError>>
  >({});

  const [takes, setTakes] = useState<GeneratedTake[]>([]);
  const [activeTakeId, setActiveTakeId] = useState<string | null>(null);

  const studioRef = useRef<HTMLElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const takesRef = useRef<GeneratedTake[]>([]);

  takesRef.current = takes;

  useEffect(() => {
    return () => {
      for (const take of takesRef.current) {
        URL.revokeObjectURL(take.audioUrl);
      }
    };
  }, []);

  const hasApiKey = userApiKey.trim().length > 0;
  const isGenerating = status === "generating";

  const activeTake =
    takes.find((take) => take.id === activeTakeId) ?? takes[0] ?? null;

  const trimmedText = text.trim();
  const wordCount = trimmedText ? trimmedText.split(/\s+/).length : 0;

  const selectedStyleLabel =
    TONE_PRESETS.find(
      (preset) => preset.instruction === style.trim()
    )?.label ?? (style.trim() || "Natural conversation (default)");

  const selectedVoiceDescription =
    VOICE_OPTIONS.find((voice) => voice.id === selectedVoice)?.description ??
    "";

  const activeModelQuotaError = quotaErrorsByModel[selectedModel];

  const handleStartCreating = () => {
    setMobileMenuOpen(false);

    studioRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });

    setTimeout(() => {
      if (hasApiKey) {
        textareaRef.current?.focus();
      }
    }, 350);
  };

  const handleSaveApiKey = (newKey: string) => {
    setUserApiKey(newKey);
    setError(null);

    if (status === "error") {
      setStatus("idle");
    }
  };

  const handleClearApiKey = () => {
    setUserApiKey("");
    setError(null);
    setStatus("idle");
    setQuotaErrorsByModel({});
  };

  const handleSelectModel = (modelId: SupportedTtsModel) => {
    setSelectedModel(modelId);
    setError(null);

    if (status === "error") {
      setStatus("idle");
    }
  };

  const handleSelectVoice = (voiceName: SupportedVoice) => {
    setSelectedVoice(voiceName);
    setError(null);

    if (status === "error") {
      setStatus("idle");
    }
  };

  const synthesizeSpeech = async (
    targetText: string,
    targetStyle: string,
    targetModel: SupportedTtsModel,
    targetVoice: SupportedVoice,
    targetExpressionLevel: ExpressionLevel = expressionLevel
  ) => {
    if (!hasApiKey) {
      setIsSettingsOpen(true);
      return;
    }

    // Require the public Turnstile site key.
    if (!TURNSTILE_SITE_KEY) {
      setError(
        "CAPTCHA is not configured. Please contact the site administrator."
      );
      setStatus("error");
      return;
    }

    // A fresh CAPTCHA token is required for every request.
    if (!ttsCaptchaToken) {
      setError(
        "Please complete the CAPTCHA verification before generating speech."
      );
      setStatus("error");
      return;
    }

    const cleanText = targetText.trim();
    const cleanStyle = targetStyle.trim();

    if (!cleanText) {
      setError("Please enter or paste some text before generating speech.");
      setStatus("error");
      textareaRef.current?.focus();
      return;
    }

    setError(null);
    setStatus("generating");

    setProgressNote(
      cleanText.length > 1150
        ? `Synthesizing multi-section speech with ${targetVoice} on ${targetModel}...`
        : `Synthesizing speech with ${targetVoice} on ${targetModel}...`
    );

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-gemini-api-key": userApiKey,
          "x-turnstile-token": ttsCaptchaToken,
        },
        body: JSON.stringify({
          model: targetModel,
          voice: targetVoice,
          text: cleanText,
          style: cleanStyle,
          expressionLevel: targetExpressionLevel,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | TtsApiSuccess
        | TtsApiError
        | null;

      if (!response.ok) {
        const message =
          payload && "error" in payload && payload.error
            ? payload.error
            : `Request to ${targetModel} failed with status ${response.status}.`;

        const isQuotaError =
          response.status === 429 ||
          (payload && "code" in payload && payload.code === "QUOTA_EXCEEDED");

        if (isQuotaError) {
          const isDaily = Boolean(
            payload && "isDailyQuota" in payload && payload.isDailyQuota
          );

          setQuotaErrorsByModel((previous) => ({
            ...previous,
            [targetModel]: {
              message,
              isDailyQuota: isDaily,
              occurredAt: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            },
          }));
        }

        setError(message);
        setStatus("error");
        setProgressNote(null);
        return;
      }

      if (
        !payload ||
        !("audioBase64" in payload) ||
        !payload.audioBase64
      ) {
        setError(
          `${targetModel} returned an unexpected response without valid audio data.`
        );
        setStatus("error");
        setProgressNote(null);
        return;
      }

      setQuotaErrorsByModel((previous) => {
        if (!previous[targetModel]) return previous;

        const next = { ...previous };
        delete next[targetModel];

        return next;
      });

      const { blob, bytes } = base64ToWavData(payload.audioBase64);
      const waveformPeaks = extractWaveformPeaks(bytes, 56);
      const audioUrl = URL.createObjectURL(blob);

      const nextTake: GeneratedTake = {
        id: crypto.randomUUID(),
        text: cleanText,
        style: cleanStyle,
        appliedStyle:
          payload.appliedStyle ??
          (cleanStyle || "Natural conversation (default)"),
        expressionLevel: payload.expressionLevel ?? targetExpressionLevel,
        voiceName: payload.voiceName,
        model: payload.model,
        audioUrl,
        waveformPeaks,
        byteLength: payload.byteLength || blob.size,
        durationSeconds: payload.durationSeconds,
        chunkCount: payload.chunkCount ?? 1,
        createdAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setTakes((previous) => [nextTake, ...previous]);
      setActiveTakeId(nextTake.id);
      setStatus("success");
      setProgressNote(null);
    } catch {
      setError(
        `Unable to reach the speech synthesis service for ${targetModel}. Check your connection and try again.`
      );

      setStatus("error");
      setProgressNote(null);
    } finally {
      // Turnstile tokens are single-use. Require a fresh token next time.
      setTtsCaptchaToken("");
      setTtsCaptchaWidgetKey((previous) => previous + 1);
    }
  };

  const handleGenerate = async (event?: React.FormEvent) => {
    if (event) {
      event.preventDefault();
    }

    await synthesizeSpeech(
      text,
      style,
      selectedModel,
      selectedVoice,
      expressionLevel
    );
  };

  const handleRegenerate = async (take: GeneratedTake) => {
    if (isGenerating || isEnhancing) return;

    const targetExpression = take.expressionLevel ?? expressionLevel;

    setText(take.text);
    setStyle(take.style);
    setSelectedVoice(take.voiceName);
    setExpressionLevel(targetExpression);

    await synthesizeSpeech(
      take.text,
      take.style,
      selectedModel,
      take.voiceName,
      targetExpression
    );
  };

  const handleDownloadWav = (take: GeneratedTake) => {
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .slice(0, 19);

    const link = document.createElement("a");
    link.href = take.audioUrl;
    link.download = `${take.voiceName.toLowerCase()}-speech-${timestamp}.wav`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteTake = (id: string) => {
    setTakes((previous) => {
      const target = previous.find((item) => item.id === id);

      if (target) {
        URL.revokeObjectURL(target.audioUrl);
      }

      const remaining = previous.filter((item) => item.id !== id);

      if (activeTakeId === id) {
        setActiveTakeId(remaining[0]?.id ?? null);
      }

      return remaining;
    });
  };

  const handleClearScript = () => {
    setText("");
    setError(null);
    setOriginalTextBackup(null);
    setEnhanceNotice(null);

    if (status === "error") {
      setStatus("idle");
    }

    textareaRef.current?.focus();
  };

  const handleLoadSample = (
    sample: (typeof SAMPLE_SCRIPTS)[number]
  ) => {
    setText(sample.text);
    setStyle(sample.style);
    setError(null);
    setOriginalTextBackup(null);
    setEnhanceNotice(null);

    if (status === "error") {
      setStatus("idle");
    }

    textareaRef.current?.focus();
  };

  const insertExpressionCue = (token: string) => {
    const textarea = textareaRef.current;

    if (!textarea) {
      setText((previous) => {
        const separator =
          previous.length > 0 && !/\s$/.test(previous) && !token.startsWith(" ")
            ? " "
            : "";
        const next = `${previous}${separator}${token}`;
        return next.slice(0, MAX_TEXT_LENGTH);
      });
      setEnhanceNotice(null);
      return;
    }

    const start = textarea.selectionStart ?? text.length;
    const end = textarea.selectionEnd ?? text.length;
    const before = text.slice(0, start);
    const after = text.slice(end);
    const needsLeadingSpace =
      before.length > 0 && !/\s$/.test(before) && !token.startsWith(" ");
    const insertion = `${needsLeadingSpace ? " " : ""}${token}`;
    const nextValue = `${before}${insertion}${after}`;

    if (nextValue.length > MAX_TEXT_LENGTH) {
      setError(
        `Script exceeds the ${MAX_TEXT_LENGTH.toLocaleString()}-character limit.`
      );
      return;
    }

    setText(nextValue);
    setError(null);
    setEnhanceNotice(null);

    requestAnimationFrame(() => {
      const nextCursor = start + insertion.length;
      textarea.focus();
      textarea.setSelectionRange(nextCursor, nextCursor);
    });
  };

  const handleEnhanceExpressions = async () => {
    if (isEnhancing || isGenerating) return;

    if (!hasApiKey) {
      setIsSettingsOpen(true);
      return;
    }

    if (!TURNSTILE_SITE_KEY) {
      setError(
        "CAPTCHA is not configured. Please contact the site administrator."
      );
      setStatus("error");
      return;
    }

    if (!ttsCaptchaToken) {
      setError(
        "Please complete the security verification below before adding AI expression cues."
      );
      return;
    }

    if (!trimmedText) {
      setError("Please enter or paste some text before adding expression cues.");
      textareaRef.current?.focus();
      return;
    }

    setError(null);
    setEnhanceNotice(null);
    setIsEnhancing(true);

    try {
      const response = await fetch("/api/enhance-expression", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-gemini-api-key": userApiKey,
          "x-turnstile-token": ttsCaptchaToken,
        },
        body: JSON.stringify({
          text: trimmedText,
          style: style.trim(),
          expressionLevel,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | EnhanceExpressionSuccess
        | TtsApiError
        | null;

      if (!response.ok) {
        const message =
          payload && "error" in payload && payload.error
            ? payload.error
            : `Unable to add expression cues (HTTP ${response.status}).`;

        setError(message);
        return;
      }

      if (!payload || !("enhancedText" in payload) || !payload.enhancedText) {
        setError("The enhancement service returned an empty script.");
        return;
      }

      setOriginalTextBackup(text);
      setText(payload.enhancedText);
      setEnhanceNotice(
        payload.cueCount > 0
          ? `Added ${payload.cueCount} expression ${
              payload.cueCount === 1 ? "cue" : "cues"
            }. Complete verification below when ready to generate.`
          : "Refined phrasing cues. Complete verification below when ready to generate."
      );
    } catch {
      setError(
        "Unable to reach the expression enhancement service. Check your connection and try again."
      );
    } finally {
      setIsEnhancing(false);
      // Turnstile tokens are single-use. Reset so the next request gets a fresh token.
      setTtsCaptchaToken("");
      setTtsCaptchaWidgetKey((previous) => previous + 1);
    }
  };

  const handleUndoEnhance = () => {
    if (originalTextBackup === null) return;

    setText(originalTextBackup);
    setOriginalTextBackup(null);
    setEnhanceNotice(null);
    setError(null);
    textareaRef.current?.focus();
  };

  const handleTextareaKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (
      (event.metaKey || event.ctrlKey) &&
      event.key === "Enter"
    ) {
      event.preventDefault();

      if (!isGenerating && !isEnhancing && hasApiKey) {
        void handleGenerate();
      }
    }
  };

  return (
    <>
      <AccessGate>
        <MotionConfig reducedMotion="user">
          <div className="min-h-screen flex flex-col bg-white text-[#1d1d1f]">
            {/* Top Navigation */}
            <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-black/[0.08]">
              <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
                <a
                  href="#overview"
                  className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-[#1d1d1f] whitespace-nowrap shrink-0"
                >
                  <img
                    src="/logo.png"
                    alt="Leda Voice Studio"
                    className="h-8 w-auto object-contain"
                  />
                  <span>Leda Studio</span>
                </a>

                <nav
                  aria-label="Primary navigation"
                  className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6e6e73]"
                >
                  <a href="#overview" className="hover:text-[#0071e3] transition-colors whitespace-nowrap shrink-0">
                    Overview
                  </a>
                  <a href="#capabilities" className="hover:text-[#0071e3] transition-colors whitespace-nowrap shrink-0">
                    Capabilities
                  </a>
                  <a href="#studio" className="hover:text-[#0071e3] transition-colors whitespace-nowrap shrink-0">
                    Studio
                  </a>
                  <a href="#legal" className="hover:text-[#0071e3] transition-colors whitespace-nowrap shrink-0">
                    Terms & Privacy
                  </a>
                  <a href="#security" className="hover:text-[#0071e3] transition-colors whitespace-nowrap shrink-0">
                    Security
                  </a>
                </nav>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setTheme((current) =>
                        current === "dark" ? "light" : "dark"
                      )
                    }
                    aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                    title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.12] bg-white/60 text-[#424245] transition-all duration-300 hover:-translate-y-0.5 hover:text-[#0071e3] cursor-pointer"
                  >
                    {theme === "dark" ? (
                      <Sun className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Moon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1d1d1f] bg-[#f5f5f7] border border-black/[0.12] hover:bg-black/[0.04] rounded-full transition-colors whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#0071e3]" aria-hidden="true" />
                    {hasApiKey ? "API Key Active" : "Set API Key"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen((previous) => !previous)}
                    aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={mobileMenuOpen}
                    className="md:hidden w-10 h-10 rounded-lg border border-black/[0.12] text-[#424245] hover:text-[#0071e3] flex items-center justify-center cursor-pointer"
                  >
                    {mobileMenuOpen ? (
                      <X className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Menu className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {mobileMenuOpen && (
                <nav
                  aria-label="Mobile navigation"
                  className="md:hidden border-t border-black/[0.08] bg-white px-6 py-4 flex flex-col gap-3 text-sm text-[#424245]"
                >
                  {[
                    ["#overview", "Overview"],
                    ["#capabilities", "Capabilities"],
                    ["#studio", "Studio"],
                    ["#legal", "Terms & Privacy"],
                    ["#security", "Security"],
                  ].map(([href, label]) => (
                    <a
                      key={href}
                      href={href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="py-1.5 hover:text-[#0071e3]"
                    >
                      {label}
                    </a>
                  ))}
                </nav>
              )}
            </header>

            <main className="flex-1">
              <LandingHero onStartCreating={handleStartCreating} />

              {/* Voice Studio Workspace */}
              <section
                ref={studioRef}
                id="studio"
                aria-label="Voice Studio Workspace"
                className="max-w-[1200px] mx-auto px-6 py-16 sm:py-20"
              >
                <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                  <div className="flex flex-col gap-2">
                    <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1d1d1f] text-balance">
                      Voice Studio
                    </h2>

                    <p className="text-xs sm:text-sm text-[#6e6e73]">
                      Voice: {selectedVoice}{" "}
                      <span aria-hidden="true">·</span>{" "}
                      Active Model:{" "}
                      <span className="font-mono text-[#424245]">
                        {selectedModel}
                      </span>{" "}
                      <span aria-hidden="true">·</span>{" "}
                      Style: {selectedStyleLabel}
                    </p>
                  </div>

                  {hasApiKey && (
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(true)}
                      className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#424245] bg-[#f5f5f7] border border-black/[0.10] hover:border-black/[0.18] hover:text-[#0071e3] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#0071e3]" aria-hidden="true" />
                      Key:{" "}
                      <span className="font-mono">
                        {maskApiKey(userApiKey)}
                      </span>
                    </button>
                  )}
                </div>

                {!hasApiKey ? (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.35,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="max-w-2xl mx-auto rounded-lg border border-black/[0.10] bg-[#f5f5f7] p-6 sm:p-8"
                  >
                    <ApiKeyPanel
                      variant="inline"
                      hasKey={false}
                      maskedPreview=""
                      onSaveKey={handleSaveApiKey}
                      onClearKey={handleClearApiKey}
                    />
                  </motion.div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Column */}
                    <form
                      id="script-editor"
                      onSubmit={handleGenerate}
                      className="lg:col-span-7 bg-[#f5f5f7] border border-black/[0.09] rounded-lg p-6 flex flex-col gap-6"
                    >
                      {/* Model Selector */}
                      <div
                        id="model-selector"
                        className="flex flex-col gap-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#1d1d1f]">
                            Gemini TTS Model
                          </span>

                          <span className="text-xs font-mono text-[#6e6e73]">
                            Active: {selectedModel}
                          </span>
                        </div>

                        <div
                          role="radiogroup"
                          aria-label="Select Gemini TTS model"
                          className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                        >
                          {MODEL_OPTIONS.map((option) => {
                            const isSelected =
                              selectedModel === option.id;

                            const quotaInfo =
                              quotaErrorsByModel[option.id];

                            return (
                              <button
                                key={option.id}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                disabled={isGenerating}
                                onClick={() =>
                                  handleSelectModel(option.id)
                                }
                                className={`text-left rounded-lg border px-3.5 py-3 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${isSelected
                                    ? "border-[#0071e3]/80 bg-[#0071e3]/[0.08] text-[#1d1d1f]"
                                    : "border-black/[0.09] bg-white text-[#424245] hover:border-black/[0.18] hover:text-[#0071e3]"
                                  }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold truncate text-[#1d1d1f]">
                                    {option.title}
                                  </span>

                                  {quotaInfo && (
                                    <AlertTriangle
                                      className="w-3.5 h-3.5 text-amber-400 shrink-0"
                                      aria-label="Quota limit reached"
                                    />
                                  )}
                                </div>

                                <p className="text-[11px] font-mono text-[#86868b] mt-0.5 truncate">
                                  {option.id}
                                </p>

                                <p
                                  className={`text-[11px] mt-1.5 truncate ${quotaInfo
                                      ? "text-amber-300 font-medium"
                                      : "text-[#6e6e73]"
                                    }`}
                                >
                                  {quotaInfo
                                    ? quotaInfo.isDailyQuota
                                      ? "Daily quota exhausted"
                                      : "Rate limit reached"
                                    : option.subtitle}
                                </p>
                              </button>
                            );
                          })}
                        </div>

                        {activeModelQuotaError && !error && (
                          <div
                            role="status"
                            className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
                          >
                            <AlertTriangle
                              className="w-4 h-4 text-amber-400 mt-0.5 shrink-0"
                              aria-hidden="true"
                            />

                            <span>
                              {activeModelQuotaError.message} (Recorded at{" "}
                              {activeModelQuotaError.occurredAt})
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Voice Selector */}
                      <div
                        id="voice-selector"
                        className="pt-5 border-t border-black/[0.07] flex flex-col gap-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="tts-voice-select"
                            className="text-sm font-semibold text-[#1d1d1f]"
                          >
                            AI Voice
                          </label>

                          <span className="text-xs text-[#86868b]">
                            {VOICE_OPTIONS.length} available voices
                          </span>
                        </div>

                        <select
                          id="tts-voice-select"
                          value={selectedVoice}
                          disabled={isGenerating}
                          onChange={(event) =>
                            handleSelectVoice(
                              event.target.value as SupportedVoice
                            )
                          }
                          className="w-full rounded-lg border border-black/[0.10] bg-white px-4 py-3 text-sm text-[#1d1d1f] focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/20 transition-colors disabled:opacity-50"
                        >
                          {VOICE_OPTIONS.map((voice) => (
                            <option key={voice.id} value={voice.id}>
                              {voice.id} — {voice.description}
                              {voice.id === "Leda" ? " (Default)" : ""}
                            </option>
                          ))}
                        </select>

                        <p className="text-xs text-[#86868b]">
                          Selected: {selectedVoice} ·{" "}
                          {selectedVoiceDescription}
                        </p>
                      </div>

                      {/* Script Textarea Header */}
                      <div className="pt-5 border-t border-black/[0.07] flex flex-wrap items-center justify-between gap-3">
                        <label
                          htmlFor="tts-text-input"
                          className="text-sm font-semibold text-[#1d1d1f]"
                        >
                          Script to Read Aloud
                        </label>

                        <div className="flex items-center gap-3 text-xs">
                          <span className="text-[#86868b] hidden sm:inline">
                            Samples:
                          </span>

                          {SAMPLE_SCRIPTS.map((sample) => (
                            <button
                              key={sample.label}
                              type="button"
                              onClick={() => handleLoadSample(sample)}
                              className="text-[#6e6e73] hover:text-[#0071e3] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {sample.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Script Textarea */}
                      <div className="flex flex-col gap-2">
                        <textarea
                          ref={textareaRef}
                          id="tts-text-input"
                          value={text}
                          onChange={(event) => {
                            setText(event.target.value);

                            if (enhanceNotice) {
                              setEnhanceNotice(null);
                            }

                            if (error) {
                              setError(null);
                            }

                            if (status === "error") {
                              setStatus("idle");
                            }
                          }}
                          onKeyDown={handleTextareaKeyDown}
                          disabled={isEnhancing}
                          rows={7}
                          maxLength={MAX_TEXT_LENGTH}
                          placeholder="Type or paste the text you want your selected voice to read aloud. Use punctuation and paragraph breaks for natural breathing..."
                          className="w-full rounded-lg border border-black/[0.10] bg-white px-4 py-3.5 text-[15px] leading-relaxed text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/20 transition-colors resize-y min-h-[185px] disabled:opacity-60"
                        />

                        <div className="flex items-center justify-between text-xs text-[#86868b]">
                          <span className="font-mono tabular-nums">
                            {wordCount}{" "}
                            {wordCount === 1 ? "word" : "words"}{" "}
                            <span aria-hidden="true">·</span>{" "}
                            {text.length.toLocaleString()} /{" "}
                            {MAX_TEXT_LENGTH.toLocaleString()} chars
                          </span>

                          {text.length > 0 && (
                            <button
                              type="button"
                              disabled={isEnhancing}
                              onClick={handleClearScript}
                              className="text-[#6e6e73] hover:text-[#0071e3] transition-colors cursor-pointer disabled:opacity-50"
                            >
                              Clear text
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expression & Vocal Cues */}
                      <div
                        id="expression-controls"
                        className="pt-5 border-t border-black/[0.07] flex flex-col gap-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#1d1d1f]">
                            Expression &amp; Vocal Cues
                          </span>

                          <div
                            role="radiogroup"
                            aria-label="Expression intensity"
                            className="inline-flex items-center rounded-lg border border-black/[0.10] bg-white p-0.5 gap-0.5"
                          >
                            {EXPRESSION_LEVEL_OPTIONS.map((option) => {
                              const isSelected = expressionLevel === option.id;

                              return (
                                <button
                                  key={option.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  title={option.hint}
                                  disabled={isGenerating || isEnhancing}
                                  onClick={() => setExpressionLevel(option.id)}
                                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                    isSelected
                                      ? "bg-[#0071e3] text-white"
                                      : "text-[#6e6e73] hover:text-[#0071e3]"
                                  }`}
                                >
                                  {option.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs text-[#86868b] mr-1">
                            Insert cue:
                          </span>

                          {EXPRESSION_CUES.map((cue) => (
                            <button
                              key={cue.label}
                              type="button"
                              disabled={isGenerating || isEnhancing}
                              onClick={() => insertExpressionCue(cue.token)}
                              className="px-2.5 py-1 text-xs font-medium rounded-md border border-black/[0.10] bg-white text-[#6e6e73] hover:text-[#0071e3] hover:border-[#0071e3]/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              + {cue.label}
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={handleEnhanceExpressions}
                            disabled={
                              isEnhancing ||
                              isGenerating ||
                              !trimmedText ||
                              !ttsCaptchaToken ||
                              !TURNSTILE_SITE_KEY
                            }
                            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#0071e3]/40 bg-[#0071e3]/[0.08] text-[#0071e3] hover:bg-[#0071e3]/[0.14] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isEnhancing ? (
                              <>
                                <Loader2
                                  className="w-3.5 h-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                                Adding expressions...
                              </>
                            ) : (
                              <>
                                <Wand2
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                Auto-add expressions (AI)
                              </>
                            )}
                          </button>

                          {originalTextBackup !== null && (
                            <button
                              type="button"
                              onClick={handleUndoEnhance}
                              disabled={isEnhancing || isGenerating}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-black/[0.10] bg-white text-[#6e6e73] hover:text-[#0071e3] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                            >
                              <Undo2
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              Undo
                            </button>
                          )}

                          {!ttsCaptchaToken &&
                            TURNSTILE_SITE_KEY &&
                            !isEnhancing && (
                              <span className="text-[11px] text-[#86868b]">
                                Complete verification below to run AI cues.
                              </span>
                            )}
                        </div>

                        {enhanceNotice && (
                          <p
                            role="status"
                            className="text-xs text-[#0071e3]"
                          >
                            {enhanceNotice}
                          </p>
                        )}

                        <p className="text-[11px] text-[#86868b] leading-relaxed">
                          Native vocal cue tags perform directly on{" "}
                          <span className="font-mono">gemini-3.8-flash-tts</span>{" "}
                          and automatically convert to smooth pauses and tone
                          hints on 3.8 Flash-Lite and 2.5 Flash Preview.
                        </p>
                      </div>

                      {/* Delivery Style */}
                      <div
                        id="tone-presets"
                        className="pt-5 border-t border-black/[0.07] flex flex-col gap-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="tts-style-input"
                            className="text-sm font-semibold text-[#1d1d1f]"
                          >
                            Speaking Style{" "}
                            <span className="font-normal text-[#86868b]">
                              (Optional)
                            </span>
                          </label>

                          {style.trim().length > 0 && (
                            <button
                              type="button"
                              onClick={() => setStyle("")}
                              className="text-xs text-[#6e6e73] hover:text-[#0071e3] transition-colors cursor-pointer"
                            >
                              Use natural default
                            </button>
                          )}
                        </div>

                        <input
                          id="tts-style-input"
                          type="text"
                          value={style}
                          onChange={(event) =>
                            setStyle(event.target.value)
                          }
                          maxLength={MAX_STYLE_LENGTH}
                          placeholder="Leave blank for natural conversation, or enter custom speaking instructions..."
                          className="w-full rounded-lg border border-black/[0.10] bg-white px-4 py-2.5 text-sm text-[#1d1d1f] placeholder:text-[#86868b] focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/20 transition-colors"
                        />

                        <div
                          className="flex flex-wrap items-center gap-1.5 pt-1"
                          role="group"
                          aria-label="Speaking style presets"
                        >
                          {TONE_PRESETS.map((preset) => {
                            const isSelected =
                              style.trim() === preset.instruction;

                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() =>
                                  setStyle(preset.instruction)
                                }
                                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${isSelected
                                    ? "bg-[#1d1d1f] text-white border-[#1d1d1f]"
                                    : "bg-white border-black/[0.10] text-[#6e6e73] hover:text-[#0071e3] hover:border-black/[0.20]"
                                  }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Generation Progress */}
                      {isGenerating && progressNote && (
                        <div
                          role="status"
                          aria-live="polite"
                          className="flex items-center gap-2.5 rounded-lg border border-[#0071e3]/30 bg-[#0071e3]/10 px-4 py-3 text-xs font-medium text-[#0071e3]"
                        >
                          <Loader2
                            className="w-4 h-4 animate-spin text-[#0071e3] shrink-0"
                            aria-hidden="true"
                          />

                          <span>{progressNote}</span>
                        </div>
                      )}

                      {/* Error Alert */}
                      {error && (
                        <div
                          role="alert"
                          className="flex items-start justify-between gap-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
                        >
                          <div className="flex items-start gap-2.5">
                            <AlertCircle
                              className="w-4 h-4 text-red-400 mt-0.5 shrink-0"
                              aria-hidden="true"
                            />

                            <span>{error}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setError(null)}
                            aria-label="Dismiss error"
                            className="text-red-300 hover:text-[#0071e3] p-0.5 shrink-0 cursor-pointer"
                          >
                            <X className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      )}

                      {/* Cloudflare Turnstile CAPTCHA */}
                      <div className="pt-5 border-t border-black/[0.07] flex flex-col gap-3">
                        <div>
                          <h3 className="text-sm font-semibold text-[#1d1d1f]">
                            Security Verification
                          </h3>
                          <p className="text-xs text-[#6e6e73] mt-1">
                            Complete this verification before generating speech.
                          </p>
                        </div>

                        {TURNSTILE_SITE_KEY ? (
                          <Turnstile
                            key={ttsCaptchaWidgetKey}
                            siteKey={TURNSTILE_SITE_KEY}
                            onSuccess={(token) => {
                              setTtsCaptchaToken(token);
                              setError(null);
                            }}
                            onExpire={() => {
                              setTtsCaptchaToken("");
                            }}
                            onError={() => {
                              setTtsCaptchaToken("");
                              setError(
                                "CAPTCHA verification failed. Please try again."
                              );
                            }}
                          />
                        ) : (
                          <p className="text-sm text-red-500">
                            CAPTCHA site key is missing. Please check your environment configuration.
                          </p>
                        )}
                      </div>

                      {/* Primary Action */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                        <button
                          type="submit"
                          disabled={
                            isGenerating ||
                            isEnhancing ||
                            !trimmedText ||
                            !ttsCaptchaToken ||
                            !TURNSTILE_SITE_KEY
                          }
                          className="inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#1d1d1f] hover:bg-[#424245] disabled:bg-zinc-800 disabled:text-[#86868b] disabled:cursor-not-allowed rounded-full transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
                        >
                          {isGenerating ? (
                            <>
                              <Loader2
                                className="w-4 h-4 animate-spin"
                                aria-hidden="true"
                              />
                              Generating Speech...
                            </>
                          ) : (
                            <>
                              <Volume2
                                className="w-4 h-4"
                                aria-hidden="true"
                              />
                              Generate Speech
                            </>
                          )}
                        </button>

                        <span className="text-xs text-[#86868b]">
                          Press{" "}
                          <kbd className="font-mono text-[#424245]">
                            Ctrl
                          </kbd>{" "}
                          +{" "}
                          <kbd className="font-mono text-[#424245]">
                            Enter
                          </kbd>{" "}
                          to generate
                        </span>
                      </div>
                    </form>

                    {/* Right Column: Audio Player & History */}
                    <div className="lg:col-span-5 flex flex-col gap-6">
                      <AudioPlayer
                        take={activeTake}
                        isGenerating={isGenerating}
                        status={status}
                        selectedModel={selectedModel}
                        selectedStyleLabel={selectedStyleLabel}
                        onDownload={handleDownloadWav}
                        onRegenerate={handleRegenerate}
                      />

                      <section
                        id="take-history"
                        aria-label="Generated takes in this session"
                        className="bg-[#f5f5f7] border border-black/[0.09] rounded-lg p-6 flex flex-col gap-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-base font-semibold tracking-tight text-[#1d1d1f]">
                            Recent Takes
                          </h2>

                          <span className="text-xs font-mono tabular-nums text-[#86868b]">
                            {takes.length}{" "}
                            {takes.length === 1 ? "take" : "takes"}
                          </span>
                        </div>

                        {takes.length === 0 ? (
                          <p className="text-xs text-[#86868b] py-4 border-t border-black/[0.07]">
                            Generated clips from this session will appear
                            here so you can compare voices, models, and
                            delivery styles, regenerate, or re-download WAV
                            files.
                          </p>
                        ) : (
                          <ul className="divide-y divide-black/[0.07] border-t border-black/[0.07]">
                            {takes.map((item) => {
                              const isActive =
                                activeTake?.id === item.id;

                              return (
                                <li
                                  key={item.id}
                                  className="py-3 flex items-start justify-between gap-3"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setActiveTakeId(item.id)
                                    }
                                    className="flex-1 min-w-0 text-left group cursor-pointer"
                                  >
                                    <div className="flex items-center gap-2">
                                      <Play
                                        className={`w-3.5 h-3.5 shrink-0 ${isActive
                                            ? "text-[#0071e3]"
                                            : "text-[#86868b] group-hover:text-[#0071e3]"
                                          }`}
                                        aria-hidden="true"
                                      />

                                      <span
                                        className={`text-sm font-medium truncate ${isActive
                                            ? "text-[#1d1d1f]"
                                            : "text-[#424245] group-hover:text-[#0071e3]"
                                          }`}
                                      >
                                        {item.text}
                                      </span>
                                    </div>

                                    <p className="text-xs text-[#86868b] mt-1 pl-5.5 truncate">
                                      <span className="font-semibold text-[#424245]">
                                        {item.voiceName}
                                      </span>{" "}
                                      <span aria-hidden="true">·</span>{" "}
                                      {item.model}{" "}
                                      <span aria-hidden="true">·</span>{" "}
                                      {item.appliedStyle}{" "}
                                      <span aria-hidden="true">·</span>{" "}
                                      <span className="font-mono tabular-nums">
                                        {formatTime(
                                          item.durationSeconds ?? 0
                                        )}
                                      </span>{" "}
                                      <span aria-hidden="true">·</span>{" "}
                                      {item.createdAt}
                                    </p>
                                  </button>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDownloadWav(item)
                                      }
                                      aria-label="Download WAV"
                                      title="Download WAV"
                                      className="w-8 h-8 rounded-md text-[#6e6e73] hover:text-[#0071e3] hover:bg-black/[0.04] flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <Download
                                        className="w-4 h-4"
                                        aria-hidden="true"
                                      />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDeleteTake(item.id)
                                      }
                                      aria-label="Remove take"
                                      title="Remove take"
                                      className="w-8 h-8 rounded-md text-[#86868b] hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <Trash2
                                        className="w-4 h-4"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </section>
                    </div>
                  </div>
                )}
              </section>

              <ExperienceSections />

              {/* BYOK Security */}
              <section
                id="security"
                aria-label="BYOK security and usage responsibility"
                className="border-t border-black/[0.08] bg-[#f5f5f7]"
              >
                <div className="max-w-[1200px] mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                  <div className="md:col-span-5 flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-[#424245]">
                      <Shield
                        className="w-4 h-4 text-[#0071e3]"
                        aria-hidden="true"
                      />

                      <h2 className="text-lg font-semibold tracking-tight text-[#1d1d1f]">
                        BYOK Security &amp; Trust Boundary
                      </h2>
                    </div>

                    <p className="text-sm text-[#6e6e73] leading-relaxed">
                      Every user supplies their own Gemini API key from
                      Google AI Studio and is responsible for their own API
                      usage, quota, and billing.
                    </p>
                  </div>

                  <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-[#6e6e73] leading-relaxed">
                    <div>
                      <h3 className="text-sm font-medium text-[#1d1d1f] mb-1.5">
                        Browser &amp; Network Handling
                      </h3>

                      <p>
                        Keys are held strictly in React in-memory state for
                        the active tab only—never saved to{" "}
                        <code className="font-mono text-[#424245]">
                          localStorage
                        </code>
                        ,{" "}
                        <code className="font-mono text-[#424245]">
                          sessionStorage
                        </code>
                        , cookies, or URLs—and sent only via HTTPS request
                        headers.
                      </p>
                    </div>

                    <div>
                      <h3 className="text-sm font-medium text-[#1d1d1f] mb-1.5">
                        Server Request Execution
                      </h3>

                      <p>
                        The backend forwards your key in request-scoped
                        memory to Google&apos;s Gemini API and discards it
                        immediately after synthesis. Because requests proxy
                        through the backend, the server operator technically
                        processes the key in transit.
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            </main>

            {/* Footer */}
            <footer className="border-t border-black/[0.08] bg-white">
              <div className="mx-auto max-w-[1200px] px-6 py-8">
                <div className="flex flex-col gap-7 border-b border-black/[0.08] pb-7 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#86868b]">
                      Designed &amp; developed by
                    </p>

                    <h2 className="text-base font-semibold text-[#1d1d1f]">
                      Sravankumar
                    </h2>

                    <p className="mt-1 text-xs text-[#86868b]">
                      Independent Developer · Creator of Leda Voice Studio
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
                    <a
                      href="mailto:sravanedubilli@gmail.com"
                      className="text-[#424245] hover:text-[#0071e3]"
                    >
                      sravanedubilli@gmail.com
                    </a>

                    <a
                      href="https://github.com/sravan747"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#424245] hover:text-[#0071e3]"
                    >
                      GitHub
                    </a>

                    <a
                      href="https://sravannkumar.vercel.app/"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#424245] hover:text-[#0071e3]"
                    >
                      Portfolio
                    </a>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-5 text-xs text-[#86868b]">
                  <span>Leda Voice Studio · Default voice: Leda</span>

                  <div className="flex flex-wrap gap-4">
                    <a href="#legal" className="hover:text-[#0071e3]">
                      Terms
                    </a>

                    <a href="#legal" className="hover:text-[#0071e3]">
                      Privacy
                    </a>

                    <a href="#legal" className="hover:text-[#0071e3]">
                      Cookies
                    </a>

                    <span>BYOK · 24 kHz Mono WAV</span>
                  </div>
                </div>
              </div>
            </footer>

            <ApiKeyModal
              isOpen={isSettingsOpen}
              hasKey={hasApiKey}
              maskedPreview={maskApiKey(userApiKey)}
              onSaveKey={handleSaveApiKey}
              onClearKey={handleClearApiKey}
              onClose={() => setIsSettingsOpen(false)}
            />
          </div>
        </MotionConfig>
      </AccessGate>
    </>
  );
}

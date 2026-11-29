
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Turnstile } from "@marsidev/react-turnstile";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type { ValidateKeyResponse } from "../types";

type AppTheme = "dark" | "light";

function useAppTheme(): AppTheme {
  const [theme, setTheme] = useState<AppTheme>(() =>
    typeof document !== "undefined" &&
    document.documentElement.dataset.theme === "light"
      ? "light"
      : "dark"
  );

  useEffect(() => {
    const root = document.documentElement;

    const updateTheme = () => {
      setTheme(root.dataset.theme === "light" ? "light" : "dark");
    };

    updateTheme();

    const observer = new MutationObserver(updateTheme);

    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  return theme;
}

interface ApiKeyPanelProps {
  hasKey: boolean;
  maskedPreview: string;
  onSaveKey: (key: string) => void;
  onClearKey: () => void;
  variant?: "inline" | "modal";
  onClose?: () => void;
}

const TURNSTILE_SITE_KEY =
  import.meta.env.VITE_TURNSTILE_SITE_KEY || "";

export function ApiKeyPanel({
  hasKey,
  maskedPreview,
  onSaveKey,
  onClearKey,
  variant = "inline",
  onClose,
}: ApiKeyPanelProps) {
  const theme = useAppTheme();
  const isDark = theme === "dark";

  const [draftKey, setDraftKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [validationSuccess, setValidationSuccess] = useState<string | null>(null);

  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaWidgetKey, setCaptchaWidgetKey] = useState(0);

  const colors = {
    heading: isDark ? "text-white" : "text-[#1d1d1f]",
    body: isDark ? "text-zinc-400" : "text-[#6e6e73]",
    label: isDark ? "text-zinc-300" : "text-[#424245]",
    muted: isDark ? "text-zinc-500" : "text-[#86868b]",
    border: isDark ? "border-white/[0.10]" : "border-black/[0.09]",
    surface: isDark ? "bg-[#18181b]" : "bg-white",
    input: isDark
      ? "bg-[#09090b] text-white border-white/[0.14] placeholder:text-zinc-500"
      : "bg-white text-[#1d1d1f] border-black/[0.12] placeholder:text-[#86868b]",
    hover: isDark ? "hover:bg-white/[0.06]" : "hover:bg-black/[0.04]",
    divider: isDark ? "border-white/[0.10]" : "border-black/[0.08]",
  };

  useEffect(() => {
    setValidationError(null);
    setValidationSuccess(null);
  }, [hasKey]);

  const handleValidateAndSave = async (event: React.FormEvent) => {
    event.preventDefault();

    const cleaned = draftKey.trim();

    if (!cleaned) {
      setValidationError(
        "Please paste your Gemini API key from Google AI Studio."
      );
      return;
    }

    if (cleaned.length < 20 || /\s/.test(cleaned)) {
      setValidationError(
        "That key format looks invalid. Gemini API keys contain no spaces and are at least 20 characters."
      );
      return;
    }

    if (!TURNSTILE_SITE_KEY) {
      setValidationError(
        "CAPTCHA is not configured. Please contact the site administrator."
      );
      return;
    }

    if (!captchaToken) {
      setValidationError(
        "Please complete the CAPTCHA verification before continuing."
      );
      return;
    }

    setValidationError(null);
    setValidationSuccess(null);
    setIsValidating(true);

    try {
      const response = await fetch("/api/validate-key", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-gemini-api-key": cleaned,
          "x-turnstile-token": captchaToken,
        },
        body: "{}",
      });

      const data = (await response.json().catch(() => null)) as
        | ValidateKeyResponse
        | null;

      if (!response.ok || !data?.valid) {
        setValidationError(
          data?.error ||
            "Could not verify this Gemini API key. Check that it is active in Google AI Studio."
        );
        return;
      }

      onSaveKey(cleaned);
      setDraftKey("");
      setShowKey(false);
      setValidationSuccess("API key verified for this session.");

      if (variant === "modal" && onClose) {
        setTimeout(() => {
          onClose();
        }, 450);
      }
    } catch {
      setValidationError(
        "Unable to reach the key verification endpoint. Check your connection and try again."
      );
    } finally {
      setIsValidating(false);
      setCaptchaToken("");
      setCaptchaWidgetKey((previous) => previous + 1);
    }
  };

  const handleClear = () => {
    setDraftKey("");
    setShowKey(false);
    setValidationError(null);
    setValidationSuccess(null);
    onClearKey();
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2.5">
            <KeyRound
              className="w-4 h-4 text-[#0071e3] shrink-0"
              aria-hidden="true"
            />

            <h2
              className={`text-lg font-semibold tracking-tight ${colors.heading}`}
            >
              {hasKey
                ? "Gemini API Key Settings"
                : "Connect Your Gemini API Key"}
            </h2>
          </div>

          <p className={`text-sm leading-relaxed max-w-xl ${colors.body}`}>
            Leda Voice Studio uses a strict Bring Your Own Key (BYOK)
            architecture. Every speech request uses only your own Gemini API
            key and quota.
          </p>
        </div>

        {variant === "modal" && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close API key settings"
            className={`w-9 h-9 rounded-lg border ${colors.border} ${colors.body} hover:text-[#0071e3] ${colors.hover} flex items-center justify-center transition-colors shrink-0 cursor-pointer`}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Active key */}
      {hasKey && (
        <div
          className={`flex flex-wrap items-center justify-between gap-4 rounded-lg border ${colors.border} ${colors.surface} px-4 py-3.5`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <CheckCircle2
              className="w-4 h-4 text-emerald-400 shrink-0"
              aria-hidden="true"
            />

            <div className="min-w-0">
              <p className={`text-xs font-medium ${colors.heading}`}>
                Active session key verified
              </p>

              <p className={`text-xs font-mono ${colors.body} mt-0.5 truncate`}>
                {maskedPreview}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-400 border border-red-500/25 bg-red-500/10 hover:bg-red-500/20 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Clear Key
          </button>
        </div>
      )}

      {/* API key form */}
      <form
        onSubmit={handleValidateAndSave}
        className="flex flex-col gap-4"
        autoComplete="off"
      >
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor={`byok-key-input-${variant}`}
              className={`text-xs font-medium ${colors.label}`}
            >
              {hasKey ? "Replace Gemini API Key" : "Gemini API Key"}
            </label>

            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-[#0071e3] hover:underline underline-offset-4 transition-colors"
            >
              Get your key in Google AI Studio
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>

          <div className="relative flex items-center">
            <input
              id={`byok-key-input-${variant}`}
              name="gemini-byok-key"
              type={showKey ? "text" : "password"}
              value={draftKey}
              onChange={(event) => {
                setDraftKey(event.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Paste your AIza... key from Google AI Studio"
              autoComplete="off"
              spellCheck={false}
              data-lpignore="true"
              className={`w-full rounded-lg border pl-4 pr-12 py-3 text-sm font-mono focus:border-[#0071e3] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/20 transition-colors ${colors.input}`}
            />

            <button
              type="button"
              onClick={() => setShowKey((previous) => !previous)}
              aria-label={showKey ? "Hide API key" : "Show API key"}
              className={`absolute right-2.5 w-8 h-8 rounded-md ${colors.body} hover:text-[#0071e3] ${colors.hover} flex items-center justify-center transition-colors cursor-pointer`}
            >
              {showKey ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Cloudflare Turnstile */}
        <div className="flex flex-col gap-2">
          <p className={`text-xs font-medium ${colors.label}`}>
            Security verification
          </p>

          {TURNSTILE_SITE_KEY ? (
            <div className="min-h-[65px] flex items-center">
              <Turnstile
                key={`${captchaWidgetKey}-${theme}`}
                siteKey={TURNSTILE_SITE_KEY}
                onSuccess={(token) => {
                  setCaptchaToken(token);
                  setValidationError(null);
                }}
                onExpire={() => {
                  setCaptchaToken("");
                }}
                onError={() => {
                  setCaptchaToken("");
                  setValidationError(
                    "CAPTCHA could not load. Please refresh the page and try again."
                  );
                }}
                options={{
                  theme: isDark ? "dark" : "light",
                  size: "normal",
                }}
              />
            </div>
          ) : (
            <p className="text-xs text-red-500">
              CAPTCHA site key is missing. Please configure
              VITE_TURNSTILE_SITE_KEY.
            </p>
          )}
        </div>

        {/* Errors */}
        {validationError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400"
          >
            <AlertCircle
              className="w-4 h-4 text-red-400 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <span>{validationError}</span>
          </div>
        )}

        {/* Success */}
        {validationSuccess && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-400"
          >
            <CheckCircle2
              className="w-4 h-4 text-emerald-400 shrink-0"
              aria-hidden="true"
            />
            <span>{validationSuccess}</span>
          </div>
        )}

        {/* Submit */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="submit"
            disabled={
              isValidating ||
              !draftKey.trim() ||
              !captchaToken ||
              !TURNSTILE_SITE_KEY
            }
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1d1d1f] hover:bg-[#424245] disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
          >
            {isValidating ? (
              <>
                <Loader2
                  className="w-4 h-4 animate-spin"
                  aria-hidden="true"
                />
                Verifying Key...
              </>
            ) : hasKey ? (
              "Verify & Replace Key"
            ) : (
              "Verify & Continue"
            )}
          </button>

          <span className={`text-xs ${colors.muted}`}>
            Session memory only · Never saved to browser storage
          </span>
        </div>
      </form>

      {/* Trust and billing notice */}
      <div
        className={`pt-4 border-t ${colors.divider} flex items-start gap-2.5 text-xs ${colors.body} leading-relaxed`}
      >
        <ShieldCheck
          className={`w-4 h-4 ${colors.body} mt-0.5 shrink-0`}
          aria-hidden="true"
        />

        <div className="flex flex-col gap-1">
          <p>
            <strong className={`font-medium ${colors.label}`}>
              Trust &amp; billing notice:
            </strong>{" "}
            Your key is kept in browser memory for this tab only and sent over
            HTTPS to this app&apos;s backend solely to execute your Gemini TTS
            requests, then discarded immediately. It is never written to
            cookies,{" "}
            <code className={`font-mono ${colors.label}`}>localStorage</code>,
            or any database.
          </p>

          <p>
            You are responsible for your own Gemini API quota, usage, and
            billing in Google AI Studio.
          </p>
        </div>
      </div>
    </div>
  );
}

interface ApiKeyModalProps {
  isOpen: boolean;
  hasKey: boolean;
  maskedPreview: string;
  onSaveKey: (key: string) => void;
  onClearKey: () => void;
  onClose: () => void;
}

export function ApiKeyModal({
  isOpen,
  hasKey,
  maskedPreview,
  onSaveKey,
  onClearKey,
  onClose,
}: ApiKeyModalProps) {
  const theme = useAppTheme();
  const isDark = theme === "dark";

  useEffect(() => {
    if (!isOpen) return;

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleEsc);

    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm ${
            isDark ? "bg-black/85" : "bg-white/90"
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="Gemini API key settings"
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`w-full max-w-xl rounded-lg border p-6 sm:p-7 shadow-2xl ${
              isDark
                ? "border-white/[0.12] bg-[#18181b] text-white shadow-black/50"
                : "border-black/[0.12] bg-[#f5f5f7] text-[#1d1d1f]"
            }`}
          >
            <ApiKeyPanel
              variant="modal"
              hasKey={hasKey}
              maskedPreview={maskedPreview}
              onSaveKey={onSaveKey}
              onClearKey={onClearKey}
              onClose={onClose}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

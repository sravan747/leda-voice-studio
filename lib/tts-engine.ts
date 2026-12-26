
import { GoogleGenAI } from "@google/genai";

export const SUPPORTED_VOICES = [
  "Leda",
  "Achernar",
  "Achird",
  "Algenib",
  "Algieba",
  "Alnilam",
  "Aoede",
  "Autonoe",
  "Callirrhoe",
  "Charon",
  "Despina",
  "Enceladus",
  "Erinome",
  "Fenrir",
  "Gacrux",
  "Iapetus",
  "Kore",
  "Laomedeia",
  "Orus",
  "Puck",
  "Pulcherrima",
  "Rasalgethi",
  "Sadachbia",
  "Sadaltager",
  "Schedar",
  "Sulafat",
  "Umbriel",
  "Vindemiatrix",
  "Zephyr",
  "Zubenelgenubi",
] as const;

export type SupportedVoice = (typeof SUPPORTED_VOICES)[number];

export const DEFAULT_VOICE: SupportedVoice = "Leda";

export function isSupportedVoice(value: string): value is SupportedVoice {
  return (SUPPORTED_VOICES as readonly string[]).includes(value);
}

export const MAX_TEXT_LENGTH = 8000;
export const MAX_STYLE_LENGTH = 500;
export const MAX_CHUNK_CHARS = 1150;
export const GENERATION_DEADLINE_MS = 50_000;

export const SUPPORTED_MODELS = [
  "gemini-3.8-flash-tts",
  "gemini-3.8-flash-lite-tts",
  "gemini-2.5-flash-preview-tts",
] as const;

export type SupportedModel = (typeof SUPPORTED_MODELS)[number];

export const DEFAULT_MODEL: SupportedModel = "gemini-3.8-flash-tts";

export const DEFAULT_SPEAKING_INSTRUCTION =
  "Speak naturally like a real human having a relaxed, engaging conversation. Use natural conversational rhythm, subtle pitch variation, expressive but restrained intonation, realistic pauses, and smooth sentence transitions. Emphasize important words naturally. Avoid monotone delivery, robotic pacing, exaggerated pronunciation, and artificial enthusiasm. Sound warm, clear, confident, and genuinely human.";

interface ParsedWav {
  audioFormat: number;
  numChannels: number;
  sampleRate: number;
  bitsPerSample: number;
  pcmData: Buffer;
}

interface TextChunk {
  text: string;
  pauseAfterMs: number;
}

export interface ApiRequestLike {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  ip?: string;
  socket?: { remoteAddress?: string };
  body?: unknown;
  on?: (event: string, listener: (chunk: Buffer) => void) => void;
}

export interface ApiResponseLike {
  status: (code: number) => ApiResponseLike;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export function isSupportedModel(value: string): value is SupportedModel {
  return (SUPPORTED_MODELS as readonly string[]).includes(value);
}

function getHeaderString(
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string {
  const lower = name.toLowerCase();
  const raw = headers[lower] ?? headers[name];

  if (Array.isArray(raw)) {
    return typeof raw[0] === "string" ? raw[0].trim() : "";
  }

  return typeof raw === "string" ? raw.trim() : "";
}

/**
 * Verify a Cloudflare Turnstile token.
 *
 * The secret key remains server-side.
 * Tokens are single-use and expire, so the frontend must
 * obtain a fresh token for every protected API request.
 */
async function verifyTurnstileToken(
  req: ApiRequestLike,
  res: ApiResponseLike,
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  const token = getHeaderString(
    req.headers,
    "x-turnstile-token",
  );

  if (!secret) {
    res.status(503).json({
      error: "CAPTCHA verification is not configured.",
      code: "CAPTCHA_NOT_CONFIGURED",
    });

    return false;
  }

  if (!token || token.length > 2048) {
    res.status(403).json({
      error: "Please complete the CAPTCHA verification.",
      code: "CAPTCHA_REQUIRED",
    });

    return false;
  }

  try {
    const verificationResponse = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          secret,
          response: token,
        }),
        signal: AbortSignal.timeout(8000),
      },
    );

    if (!verificationResponse.ok) {
      throw new Error("Turnstile verification service unavailable.");
    }

    const result = await verificationResponse.json() as {
      success?: boolean;
      "error-codes"?: string[];
      hostname?: string;
    };

    if (!result.success) {
      console.error("Turnstile verification failed:", {
        errorCodes: result["error-codes"],
        hostname: result.hostname,
      });

      res.status(403).json({
        error: "CAPTCHA verification failed. Please try again.",
        code: "CAPTCHA_FAILED",
      });

      return false;
    }

    return true;
  } catch {
    res.status(503).json({
      error: "Unable to verify CAPTCHA right now. Please try again.",
      code: "CAPTCHA_VERIFICATION_UNAVAILABLE",
    });

    return false;
  }
}

function isSecureTransportOrLocal(req: ApiRequestLike): boolean {
  const host = getHeaderString(req.headers, "host").toLowerCase();

  const isLocalHost =
    host.startsWith("localhost:") ||
    host === "localhost" ||
    host.startsWith("127.0.0.1:") ||
    host === "127.0.0.1" ||
    host.startsWith("[::1]:") ||
    host === "[::1]";

  if (process.env.NODE_ENV !== "production" && isLocalHost) {
    return true;
  }

  const forwardedProto = getHeaderString(
    req.headers,
    "x-forwarded-proto",
  ).toLowerCase();

  return forwardedProto.split(",")[0].trim() === "https";
}

function hasSameOrigin(req: ApiRequestLike): boolean {
  const origin = getHeaderString(req.headers, "origin");

  if (!origin) return true;

  try {
    const originUrl = new URL(origin);
    const host = getHeaderString(req.headers, "host").toLowerCase();

    return (
      originUrl.host.toLowerCase() === host &&
      (originUrl.protocol === "https:" ||
        (process.env.NODE_ENV !== "production" &&
          originUrl.hostname === "localhost"))
    );
  } catch {
    return false;
  }
}

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

const rateLimitBuckets = new Map<string, RateLimitBucket>();

function enforceRateLimit(
  req: ApiRequestLike,
  res: ApiResponseLike,
  bucketName: string,
  limit: number,
  windowMs: number,
): boolean {
  const realIp = getHeaderString(req.headers, "x-real-ip");

  const forwardedFor = getHeaderString(
    req.headers,
    "x-forwarded-for",
  )
    .split(",")[0]
    .trim();

  const ip =
    req.ip ||
    realIp ||
    req.socket?.remoteAddress ||
    forwardedFor ||
    "unknown";

  const key = `${bucketName}:${ip}`;
  const now = Date.now();
  const bucket = rateLimitBuckets.get(key);

  if (!bucket || now >= bucket.resetAt) {
    rateLimitBuckets.set(key, {
      count: 1,
      resetAt: now + windowMs,
    });
  } else if (bucket.count >= limit) {
    res.setHeader(
      "Retry-After",
      String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))),
    );

    res.status(429).json({
      error: "Too many requests. Please wait a moment before trying again.",
      code: "RATE_LIMITED",
    });

    return false;
  } else {
    bucket.count += 1;
  }

  if (rateLimitBuckets.size > 5000) {
    for (const [bucketKey, value] of rateLimitBuckets) {
      if (now >= value.resetAt) {
        rateLimitBuckets.delete(bucketKey);
      }
    }
  }

  return true;
}

function extractAndValidateUserApiKey(
  req: ApiRequestLike,
):
  | { ok: true; apiKey: string }
  | {
    ok: false;
    status: number;
    code: string;
    error: string;
  } {
  if (!isSecureTransportOrLocal(req)) {
    return {
      ok: false,
      status: 400,
      code: "INSECURE_TRANSPORT",
      error: "User API keys must only be transmitted over HTTPS.",
    };
  }

  if (!hasSameOrigin(req)) {
    return {
      ok: false,
      status: 403,
      code: "ORIGIN_NOT_ALLOWED",
      error: "This request origin is not allowed.",
    };
  }

  const rawKey = getHeaderString(
    req.headers,
    "x-gemini-api-key",
  );

  if (!rawKey) {
    return {
      ok: false,
      status: 401,
      code: "MISSING_USER_API_KEY",
      error:
        "No Gemini API key was provided. Please enter your own Gemini API key in Settings.",
    };
  }

  if (
    rawKey.length < 20 ||
    rawKey.length > 256 ||
    /[\s\x00-\x1f\x7f]/.test(rawKey) ||
    rawKey === "MY_GEMINI_API_KEY"
  ) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_KEY_FORMAT",
      error:
        "The supplied Gemini API key format looks invalid. Paste a valid key from Google AI Studio.",
    };
  }

  return {
    ok: true,
    apiKey: rawKey,
  };
}

function createRequestScopedAiClient(
  userApiKey: string,
): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: userApiKey,
    apiVersion: "v1beta",
    httpOptions: {
      retryOptions: {
        attempts: 1,
      },
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

export const EXPRESSION_LEVELS = [
  "natural",
  "expressive",
  "vivid",
] as const;

export type ExpressionLevel = (typeof EXPRESSION_LEVELS)[number];

export const DEFAULT_EXPRESSION_LEVEL: ExpressionLevel = "expressive";

const ENHANCE_MODEL = "gemini-4-hydrogen";

const VOCAL_CUE_REGEX =
  /<(breath|laugh|chuckle|gasp|sigh|whisper|smile|yawn|cough)>/gi;

const VOCAL_CUE_DESCRIPTIONS: Record<string, string> = {
  breath: "take a soft, realistic breath at natural pauses",
  laugh: "include a light, genuine chuckle or smile in the voice where humorous",
  chuckle: "include a warm, subtle chuckle where lighthearted",
  gasp: "give a brief, natural intake of surprise where unexpected",
  sigh: "let out a gentle, quiet sigh on reflective or weary moments",
  whisper: "drop momentarily into a soft, intimate hushed tone",
  smile: "speak with a noticeable, warm smile in the voice",
  yawn: "sound gently tired or sleepy on soft moments",
  cough: "clear the throat lightly if appropriate",
};

const EXPRESSION_LEVEL_GUIDANCE: Record<ExpressionLevel, string> = {
  natural:
    "Keep the emotion subtle and grounded, with natural everyday rhythm, gentle warmth, and realistic pauses.",
  expressive:
    "Use noticeably expressive human emotion throughout: emphasize important words naturally, lift your pitch gently on questions and moments of surprise, slow down slightly on thoughtful or emotional phrases, add realistic breaths before turning points, and let your voice mirror the feeling of each sentence without sounding theatrical.",
  vivid:
    "Deliver a richly expressive, emotionally alive performance like an acclaimed storyteller or host: shape clear emotional contrast between calm, warm, surprised, and energetic phrases, lean naturally into key words with pitch and timing variation, let authentic smiles, breaths, or quiet sighs color emotional moments, and keep it genuinely human—never cheesy or cartoonish.",
};

export function isExpressionLevel(value: string): value is ExpressionLevel {
  return (EXPRESSION_LEVELS as readonly string[]).includes(value);
}

function prepareTextForModel(
  text: string,
  model: SupportedModel,
): { processedText: string; cueHints: string[] } {
  const detectedSet = new Set<string>();
  const matches = text.matchAll(VOCAL_CUE_REGEX);
  for (const match of matches) {
    const cue = match[1]?.toLowerCase();
    if (cue && VOCAL_CUE_DESCRIPTIONS[cue]) {
      detectedSet.add(cue);
    }
  }

  const cueHints = Array.from(detectedSet).map(
    (cue) => VOCAL_CUE_DESCRIPTIONS[cue],
  );

  // gemini-3.8-flash-tts natively performs inline vocal cue tags (<laugh>, <gasp>, <breath>, etc.).
  if (model === "gemini-3.8-flash-tts") {
    return { processedText: text, cueHints };
  }

  // Strip angle-bracket tags on lite/2.5 models so they are never pronounced literally,
  // converting breath/sigh cues into light rhythmic pauses.
  const processedText = text
    .replace(VOCAL_CUE_REGEX, (_full, rawTag: string) => {
      const tag = rawTag.toLowerCase();
      if (tag === "breath" || tag === "sigh") {
        return ", ";
      }
      return " ";
    })
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.!?;:])/g, "$1")
    .trim();

  return { processedText, cueHints };
}

function buildSpeakingInstruction(
  userStyle: string,
  expressionLevel: ExpressionLevel = DEFAULT_EXPRESSION_LEVEL,
  cueHints: string[] = [],
): string {
  const cleaned = userStyle.trim();
  const levelGuide = EXPRESSION_LEVEL_GUIDANCE[expressionLevel];
  const cueGuide =
    cueHints.length > 0
      ? ` Where the passage calls for emotional beats, ${cueHints.join("; ")}.`
      : "";

  if (!cleaned) {
    return `${DEFAULT_SPEAKING_INSTRUCTION} ${levelGuide}${cueGuide}`;
  }

  return (
    "Speak like a real, expressive human speaker—never mechanical or robotic. " +
    "Use natural conversational rhythm, realistic breathing and pauses, subtle pitch variation, " +
    "smooth sentence transitions, and natural emphasis on key words. " +
    `${levelGuide}${cueGuide} ` +
    `Apply this delivery style faithfully without exaggerating or overacting: ${cleaned}`
  );
}

function normalizePreservingWording(input: string): string {
  return input
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function chunkTextNaturally(text: string): TextChunk[] {
  if (text.length <= MAX_CHUNK_CHARS) {
    return [{ text, pauseAfterMs: 0 }];
  }

  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: TextChunk[] = [];
  let buffer = "";

  const flushBuffer = (pauseAfterMs: number) => {
    if (buffer.trim()) {
      chunks.push({
        text: buffer.trim(),
        pauseAfterMs,
      });

      buffer = "";
    }
  };

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx += 1) {
    const paragraph = paragraphs[pIdx];
    const isLastParagraph = pIdx === paragraphs.length - 1;

    if (paragraph.length <= MAX_CHUNK_CHARS) {
      const candidate = buffer
        ? `${buffer}\n\n${paragraph}`
        : paragraph;

      if (candidate.length <= MAX_CHUNK_CHARS) {
        buffer = candidate;
      } else {
        flushBuffer(220);
        buffer = paragraph;
      }

      continue;
    }

    flushBuffer(220);

    const sentences =
      paragraph.match(/[^.!?]+(?:[.!?]+["'”’)\]]*|\s*$)/g) ??
      [paragraph];

    let sentenceGroup = "";

    for (const rawSentence of sentences) {
      const sentence = rawSentence.trim();

      if (!sentence) continue;

      if (sentence.length > MAX_CHUNK_CHARS) {
        if (sentenceGroup) {
          chunks.push({
            text: sentenceGroup.trim(),
            pauseAfterMs: 90,
          });

          sentenceGroup = "";
        }

        const clauses = sentence.split(/(?<=[,;:])\s+/);
        let clauseGroup = "";

        for (const clause of clauses) {
          const nextClause = clauseGroup
            ? `${clauseGroup} ${clause}`
            : clause;

          if (nextClause.length <= MAX_CHUNK_CHARS) {
            clauseGroup = nextClause;
          } else {
            if (clauseGroup) {
              chunks.push({
                text: clauseGroup.trim(),
                pauseAfterMs: 60,
              });
            }

            clauseGroup = clause;
          }
        }

        if (clauseGroup) {
          chunks.push({
            text: clauseGroup.trim(),
            pauseAfterMs: 90,
          });
        }

        continue;
      }

      const nextGroup = sentenceGroup
        ? `${sentenceGroup} ${sentence}`
        : sentence;

      if (nextGroup.length <= MAX_CHUNK_CHARS) {
        sentenceGroup = nextGroup;
      } else {
        chunks.push({
          text: sentenceGroup.trim(),
          pauseAfterMs: 90,
        });

        sentenceGroup = sentence;
      }
    }

    if (sentenceGroup) {
      chunks.push({
        text: sentenceGroup.trim(),
        pauseAfterMs: isLastParagraph ? 0 : 220,
      });
    }
  }

  flushBuffer(0);

  if (chunks.length > 0) {
    chunks[chunks.length - 1].pauseAfterMs = 0;
  }

  return chunks;
}

function wrapPcmWithWavHeader(
  pcmBuffer: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16,
  audioFormat = 1,
): Buffer {
  const byteRate =
    sampleRate * numChannels * (bitsPerSample / 8);

  const blockAlign =
    numChannels * (bitsPerSample / 8);

  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0, 4, "ascii");
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8, 4, "ascii");
  header.write("fmt ", 12, 4, "ascii");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(audioFormat, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36, 4, "ascii");
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function parseWavOrPcm(
  rawBuffer: Buffer,
  mimeType?: string,
): ParsedWav {
  const hasRiffHeader =
    rawBuffer.length >= 44 &&
    rawBuffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    rawBuffer.subarray(8, 12).toString("ascii") === "WAVE";

  if (hasRiffHeader) {
    let audioFormat = 1;
    let numChannels = 1;
    let sampleRate = 24000;
    let bitsPerSample = 16;
    let pcmData: Buffer | null = null;

    let offset = 12;

    while (offset + 8 <= rawBuffer.length) {
      const chunkId = rawBuffer
        .subarray(offset, offset + 4)
        .toString("ascii");

      const chunkSize = rawBuffer.readUInt32LE(offset + 4);
      const payloadStart = offset + 8;
      const payloadEnd = Math.min(
        rawBuffer.length,
        payloadStart + chunkSize,
      );

      if (
        chunkId === "fmt " &&
        payloadEnd - payloadStart >= 16
      ) {
        audioFormat = rawBuffer.readUInt16LE(payloadStart);
        numChannels = rawBuffer.readUInt16LE(payloadStart + 2);
        sampleRate = rawBuffer.readUInt32LE(payloadStart + 4);
        bitsPerSample = rawBuffer.readUInt16LE(payloadStart + 14);
      } else if (chunkId === "data") {
        pcmData = rawBuffer.subarray(payloadStart, payloadEnd);
      }

      offset = payloadStart + chunkSize + (chunkSize % 2);
    }

    if (pcmData && pcmData.length > 0) {
      return {
        audioFormat,
        numChannels,
        sampleRate,
        bitsPerSample,
        pcmData,
      };
    }
  }

  let sampleRate = 24000;

  if (mimeType) {
    const rateMatch = /rate=(\d+)/i.exec(mimeType);

    if (rateMatch?.[1]) {
      const parsedRate = Number.parseInt(rateMatch[1], 10);

      if (
        Number.isFinite(parsedRate) &&
        parsedRate >= 8000 &&
        parsedRate <= 96000
      ) {
        sampleRate = parsedRate;
      }
    }
  }

  const alignedLen =
    rawBuffer.length - (rawBuffer.length % 2);

  return {
    audioFormat: 1,
    numChannels: 1,
    sampleRate,
    bitsPerSample: 16,
    pcmData: rawBuffer.subarray(0, alignedLen),
  };
}

function applyMicroSpliceFade(
  pcmBuffer: Buffer,
  sampleRate: number,
  numChannels: number,
  bitsPerSample: number,
): Buffer {
  if (bitsPerSample !== 16 || pcmBuffer.length < 16) {
    return pcmBuffer;
  }

  const copy = Buffer.from(pcmBuffer);

  const fadeSamples = Math.min(
    Math.floor(sampleRate * 0.004),
    Math.floor(copy.length / (2 * numChannels) / 4),
  );

  for (let i = 0; i < fadeSamples; i += 1) {
    const gain = i / fadeSamples;

    for (let ch = 0; ch < numChannels; ch += 1) {
      const startByte = (i * numChannels + ch) * 2;
      const startSample = copy.readInt16LE(startByte);

      copy.writeInt16LE(
        Math.round(startSample * gain),
        startByte,
      );

      const endFrame =
        copy.length / (2 * numChannels) - 1 - i;

      const endByte = (endFrame * numChannels + ch) * 2;
      const endSample = copy.readInt16LE(endByte);

      copy.writeInt16LE(
        Math.round(endSample * gain),
        endByte,
      );
    }
  }

  return copy;
}

function concatenateParsedWavChunks(
  parts: Array<{
    wav: ParsedWav;
    pauseAfterMs: number;
  }>,
): {
  wavBuffer: Buffer;
  durationSeconds: number;
} {
  if (parts.length === 0) {
    throw new Error("No audio chunks were returned by the TTS model.");
  }

  const first = parts[0].wav;

  const {
    sampleRate,
    numChannels,
    bitsPerSample,
    audioFormat,
  } = first;

  for (const { wav } of parts) {
    if (
      wav.sampleRate !== sampleRate ||
      wav.numChannels !== numChannels ||
      wav.bitsPerSample !== bitsPerSample ||
      wav.audioFormat !== audioFormat
    ) {
      throw new Error(
        "The TTS service returned inconsistent audio formats between chunks.",
      );
    }
  }

  if (
    audioFormat !== 1 ||
    bitsPerSample !== 16 ||
    numChannels < 1 ||
    numChannels > 2
  ) {
    throw new Error(
      "The TTS service returned an unsupported PCM audio format.",
    );
  }

  const bytesPerSample = bitsPerSample / 8;
  const byteRate =
    sampleRate * numChannels * bytesPerSample;

  if (parts.length === 1) {
    const wavBuffer = wrapPcmWithWavHeader(
      first.pcmData,
      sampleRate,
      numChannels,
      bitsPerSample,
      audioFormat,
    );

    return {
      wavBuffer,
      durationSeconds: first.pcmData.length / byteRate,
    };
  }

  const buffersToJoin: Buffer[] = [];
  let totalPcmBytes = 0;

  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];

    const cleanPcm = applyMicroSpliceFade(
      part.wav.pcmData,
      sampleRate,
      numChannels,
      bitsPerSample,
    );

    buffersToJoin.push(cleanPcm);
    totalPcmBytes += cleanPcm.length;

    if (
      i < parts.length - 1 &&
      part.pauseAfterMs > 0
    ) {
      const silenceFrames = Math.round(
        (sampleRate * part.pauseAfterMs) / 1000,
      );

      const silenceBytes =
        silenceFrames * numChannels * bytesPerSample;

      buffersToJoin.push(Buffer.alloc(silenceBytes));
      totalPcmBytes += silenceBytes;
    }
  }

  const combinedPcm = Buffer.concat(
    buffersToJoin,
    totalPcmBytes,
  );

  const wavBuffer = wrapPcmWithWavHeader(
    combinedPcm,
    sampleRate,
    numChannels,
    bitsPerSample,
    audioFormat,
  );

  return {
    wavBuffer,
    durationSeconds: combinedPcm.length / byteRate,
  };
}

function formatGeminiError(
  err: unknown,
  modelUsed: SupportedModel | typeof ENHANCE_MODEL | "validation",
): {
  status: number;
  message: string;
  code: string;
  isDailyQuota?: boolean;
} {
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof err === "string"
        ? err
        : "Unknown error";

  const statusFromErr =
    typeof err === "object" &&
      err !== null &&
      "status" in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  const lower = rawMessage.toLowerCase();

  if (
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("API key not valid") ||
    rawMessage.includes("API key is invalid")
  ) {
    return {
      status: 401,
      code: "API_KEY_INVALID",
      message:
        "Your Gemini API key was rejected as invalid. Please check or replace your key in Settings.",
    };
  }

  if (
    rawMessage.includes("RESOURCE_EXHAUSTED") ||
    statusFromErr === 429 ||
    lower.includes("quota") ||
    lower.includes("rate limit")
  ) {
    const isDailyQuota =
      lower.includes("perday") ||
      lower.includes("per_day") ||
      lower.includes("per day") ||
      lower.includes("daily") ||
      lower.includes("limit: 0") ||
      lower.includes("exceeded your current quota") ||
      lower.includes("generate_requests_per_model_per_day");

    return {
      status: 429,
      code: "QUOTA_EXCEEDED",
      isDailyQuota,
      message: isDailyQuota
        ? `Daily quota exhausted on your API key for ${modelUsed}. Switch to another model in the selector or wait until your daily quota resets.`
        : `Rate limit or quota reached on your API key for ${modelUsed}. Automatic retries are disabled—switch models or wait before trying again.`,
    };
  }

  if (statusFromErr === 400) {
    return {
      status: 400,
      code: "INVALID_ARGUMENT",
      message:
        rawMessage || `The request to ${modelUsed} was rejected.`,
    };
  }

  if (
    rawMessage.includes("PERMISSION_DENIED") ||
    statusFromErr === 403 ||
    statusFromErr === 401
  ) {
    return {
      status: 403,
      code: "PERMISSION_DENIED",
      message:
        "Permission denied by the Gemini API for this API key. Verify the key is active in Google AI Studio.",
    };
  }

  if (
    rawMessage.includes("NOT_FOUND") ||
    statusFromErr === 404
  ) {
    return {
      status: 404,
      code: "MODEL_NOT_FOUND",
      message: `Model ${modelUsed} is unavailable or unsupported for your API key. Select another model in the selector.`,
    };
  }

  if (rawMessage.includes("TIMEOUT_BUDGET_EXCEEDED")) {
    return {
      status: 504,
      code: "GENERATION_TIMEOUT",
      message:
        "Audio generation approached the serverless timeout limit. Try shortening your script or splitting it into smaller sections.",
    };
  }

  return {
    status: 502,
    code: "UPSTREAM_ERROR",
    message:
      rawMessage || `Failed to generate speech with ${modelUsed}.`,
  };
}

async function synthesizeChunkWithModel(
  ai: GoogleGenAI,
  model: SupportedModel,
  voiceName: SupportedVoice,
  text: string,
  instruction: string,
): Promise<ParsedWav> {
  const supportsSpeechMetadata =
    model.startsWith("gemini-3.8-");

  const contents = [
    {
      role: "user" as const,
      parts: [
        supportsSpeechMetadata
          ? {
            text,
            speechMetadata: {
              style: instruction,
            },
          }
          : {
            text: `Say with this delivery (${instruction}):\n${text}`,
          },
      ],
    },
  ];

  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName,
          },
        },
      },
    },
  });

  const candidateParts =
    response.candidates?.[0]?.content?.parts ?? [];

  const audioPart = candidateParts.find(
    (p) => Boolean(p.inlineData?.data),
  );

  const base64Audio = audioPart?.inlineData?.data;
  const mimeType = audioPart?.inlineData?.mimeType;

  if (!base64Audio) {
    throw new Error(
      `${model} did not return valid audio data for this passage.`,
    );
  }

  const rawBuffer = Buffer.from(base64Audio, "base64");
  const parsed = parseWavOrPcm(rawBuffer, mimeType);

  if (parsed.pcmData.length === 0) {
    throw new Error(`${model} returned an empty audio stream.`);
  }

  return parsed;
}

async function readJsonBody(
  req: ApiRequestLike,
): Promise<Record<string, unknown>> {
  if (
    req.body &&
    typeof req.body === "object" &&
    !Array.isArray(req.body)
  ) {
    return req.body as Record<string, unknown>;
  }

  if (typeof req.body === "string") {
    try {
      const parsed = JSON.parse(req.body) as unknown;

      if (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
      ) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return {};
    }
  }

  if (typeof req.on === "function") {
    const chunks: Buffer[] = [];

    await new Promise<void>((resolve, reject) => {
      let total = 0;

      req.on!("data", (chunk: Buffer) => {
        total += chunk.length;

        if (total > 262_144) {
          reject(new Error("Payload too large"));
          return;
        }

        chunks.push(chunk);
      });

      req.on!("end", () => resolve());
      req.on!("error", (err) => reject(err));
    });

    if (chunks.length > 0) {
      try {
        const parsed = JSON.parse(
          Buffer.concat(chunks).toString("utf8"),
        ) as unknown;

        if (
          parsed &&
          typeof parsed === "object" &&
          !Array.isArray(parsed)
        ) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        return {};
      }
    }
  }

  return {};
}

function setSecurityResponseHeaders(
  res: ApiResponseLike,
): void {
  res.setHeader(
    "Cache-Control",
    "no-store, no-cache, must-revalidate",
  );
  res.setHeader("Pragma", "no-cache");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  res.setHeader(
    "Cross-Origin-Resource-Policy",
    "same-origin",
  );
  res.setHeader("X-DNS-Prefetch-Control", "off");
  res.setHeader("Origin-Agent-Cluster", "?1");
}

export function handleHealthRequest(
  req: ApiRequestLike,
  res: ApiResponseLike,
): void {
  setSecurityResponseHeaders(res);

  if (req.method && req.method !== "GET") {
    res.status(405).json({
      error: "Method not allowed.",
    });
    return;
  }

  res.status(200).json({
    ok: true,
    byok: true,
    voice: DEFAULT_VOICE,
    supportedVoices: SUPPORTED_VOICES,
    model: DEFAULT_MODEL,
    supportedModels: SUPPORTED_MODELS,
  });
}

export async function handleValidateKeyRequest(
  req: ApiRequestLike,
  res: ApiResponseLike,
): Promise<void> {
  setSecurityResponseHeaders(res);

  if (req.method !== "POST") {
    res.status(405).json({
      error: "Method not allowed.",
    });
    return;
  }

  if (
    !enforceRateLimit(
      req,
      res,
      "validate-key",
      8,
      15 * 60 * 1000,
    )
  ) {
    return;
  }

  // CAPTCHA verification before Gemini API key validation.
  const captchaValid = await verifyTurnstileToken(req, res);

  if (!captchaValid) {
    return;
  }

  const keyCheck = extractAndValidateUserApiKey(req);

  if (keyCheck.ok === false) {
    res.status(keyCheck.status).json({
      valid: false,
      error: keyCheck.error,
      code: keyCheck.code,
    });
    return;
  }

  const ai = createRequestScopedAiClient(keyCheck.apiKey);

  try {
    await ai.models.list({
      config: {
        pageSize: 1,
      },
    });

    res.status(200).json({
      valid: true,
    });
  } catch (err: unknown) {
    const { status, message, code } = formatGeminiError(
      err,
      "validation",
    );

    const safeMessage = message
      .split(keyCheck.apiKey)
      .join("[redacted]");

    res.status(status).json({
      valid: false,
      error: safeMessage,
      code,
    });
  }
}

export async function handleTtsRequest(
  req: ApiRequestLike,
  res: ApiResponseLike,
): Promise<void> {
  setSecurityResponseHeaders(res);

  if (req.method !== "POST") {
    res.status(405).json({
      error: "Method not allowed.",
    });
    return;
  }

  if (
    !enforceRateLimit(
      req,
      res,
      "tts",
      6,
      60 * 1000,
    )
  ) {
    return;
  }

  // CAPTCHA verification before any Gemini request.
  const captchaValid = await verifyTurnstileToken(req, res);

  if (!captchaValid) {
    return;
  }

  const keyCheck = extractAndValidateUserApiKey(req);

  if (keyCheck.ok === false) {
    res.status(keyCheck.status).json({
      error: keyCheck.error,
      code: keyCheck.code,
    });
    return;
  }

  let body: Record<string, unknown>;

  try {
    body = await readJsonBody(req);
  } catch {
    res.status(413).json({
      error: "Request body exceeds the maximum allowed size.",
      code: "PAYLOAD_TOO_LARGE",
    });
    return;
  }

  const rawText =
    typeof body.text === "string" ? body.text : "";

  const rawStyle =
    typeof body.style === "string"
      ? body.style.trim()
      : "";

  const requestedModel =
    typeof body.model === "string" && body.model.trim()
      ? body.model.trim()
      : DEFAULT_MODEL;

  const requestedVoice =
    typeof body.voice === "string" && body.voice.trim()
      ? body.voice.trim()
      : DEFAULT_VOICE;

  if (!isSupportedModel(requestedModel)) {
    res.status(400).json({
      error: `Unsupported model "${requestedModel}". Choose one of: ${SUPPORTED_MODELS.join(", ")}.`,
      code: "INVALID_MODEL",
    });
    return;
  }

  if (!isSupportedVoice(requestedVoice)) {
    res.status(400).json({
      error: `Unsupported voice "${requestedVoice}". Choose one of: ${SUPPORTED_VOICES.join(", ")}.`,
      code: "INVALID_VOICE",
    });
    return;
  }

  const normalizedText =
    normalizePreservingWording(rawText);

  if (!normalizedText) {
    res.status(400).json({
      error: "Please enter some text to convert into speech.",
      code: "EMPTY_TEXT",
      model: requestedModel,
      voiceName: requestedVoice,
    });
    return;
  }

  if (normalizedText.length > MAX_TEXT_LENGTH) {
    res.status(400).json({
      error: `Text exceeds the ${MAX_TEXT_LENGTH.toLocaleString()} character limit.`,
      code: "TEXT_TOO_LONG",
      model: requestedModel,
      voiceName: requestedVoice,
    });
    return;
  }

  if (rawStyle.length > MAX_STYLE_LENGTH) {
    res.status(400).json({
      error: `Speaking style instruction exceeds the ${MAX_STYLE_LENGTH} character limit.`,
      code: "STYLE_TOO_LONG",
      model: requestedModel,
      voiceName: requestedVoice,
    });
    return;
  }

  const rawExpressionLevel =
    typeof body.expressionLevel === "string" && body.expressionLevel.trim()
      ? body.expressionLevel.trim().toLowerCase()
      : DEFAULT_EXPRESSION_LEVEL;

  if (!isExpressionLevel(rawExpressionLevel)) {
    res.status(400).json({
      error: `Unsupported expression level "${rawExpressionLevel}". Choose one of: ${EXPRESSION_LEVELS.join(", ")}.`,
      code: "INVALID_EXPRESSION_LEVEL",
      model: requestedModel,
      voiceName: requestedVoice,
    });
    return;
  }

  const { processedText, cueHints } = prepareTextForModel(
    normalizedText,
    requestedModel,
  );

  const effectiveInstruction = buildSpeakingInstruction(
    rawStyle,
    rawExpressionLevel,
    cueHints,
  );

  const chunks = chunkTextNaturally(processedText);
  const startedAt = Date.now();

  const ai = createRequestScopedAiClient(keyCheck.apiKey);

  try {
    const synthesizedParts: Array<{
      wav: ParsedWav;
      pauseAfterMs: number;
    }> = [];

    for (const chunk of chunks) {
      if (
        Date.now() - startedAt >
        GENERATION_DEADLINE_MS
      ) {
        throw new Error("TIMEOUT_BUDGET_EXCEEDED");
      }

      const wav = await synthesizeChunkWithModel(
        ai,
        requestedModel,
        requestedVoice,
        chunk.text,
        effectiveInstruction,
      );

      synthesizedParts.push({
        wav,
        pauseAfterMs: chunk.pauseAfterMs,
      });
    }

    const {
      wavBuffer,
      durationSeconds,
    } = concatenateParsedWavChunks(synthesizedParts);

    res.status(200).json({
      audioBase64: wavBuffer.toString("base64"),
      mimeType: "audio/wav",
      byteLength: wavBuffer.length,
      durationSeconds,
      voiceName: requestedVoice,
      model: requestedModel,
      chunkCount: chunks.length,
      expressionLevel: rawExpressionLevel,
      appliedStyle:
        rawStyle || "Natural conversation (default)",
    });
  } catch (err: unknown) {
    const {
      status,
      message,
      code,
      isDailyQuota,
    } = formatGeminiError(err, requestedModel);

    const safeMessage = message
      .split(keyCheck.apiKey)
      .join("[redacted]");

    res.status(status).json({
      error: safeMessage,
      code,
      isDailyQuota: Boolean(isDailyQuota),
      model: requestedModel,
      voiceName: requestedVoice,
    });
  }
}

/**
 * Inserts subtle, natural inline vocal expression cues into a script
 * without rewriting or removing any of the user's words.
 */
export async function handleEnhanceExpressionRequest(
  req: ApiRequestLike,
  res: ApiResponseLike,
): Promise<void> {
  setSecurityResponseHeaders(res);

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  if (!enforceRateLimit(req, res, "enhance-expression", 10, 60 * 1000)) {
    return;
  }

  const captchaValid = await verifyTurnstileToken(req, res);
  if (!captchaValid) {
    return;
  }

  const keyCheck = extractAndValidateUserApiKey(req);
  if (keyCheck.ok === false) {
    res.status(keyCheck.status).json({
      error: keyCheck.error,
      code: keyCheck.code,
    });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    res.status(413).json({
      error: "Request body exceeds the maximum allowed size.",
      code: "PAYLOAD_TOO_LARGE",
    });
    return;
  }

  const rawText = typeof body.text === "string" ? body.text : "";
  const rawStyle = typeof body.style === "string" ? body.style.trim() : "";
  const rawLevel =
    typeof body.expressionLevel === "string" && body.expressionLevel.trim()
      ? body.expressionLevel.trim().toLowerCase()
      : DEFAULT_EXPRESSION_LEVEL;

  const expressionLevel: ExpressionLevel = isExpressionLevel(rawLevel)
    ? rawLevel
    : DEFAULT_EXPRESSION_LEVEL;

  const normalizedText = normalizePreservingWording(rawText);
  if (!normalizedText) {
    res.status(400).json({
      error: "Enter some text before adding automatic expressions.",
      code: "EMPTY_TEXT",
    });
    return;
  }

  if (normalizedText.length > MAX_TEXT_LENGTH) {
    res.status(400).json({
      error: `Text exceeds the ${MAX_TEXT_LENGTH.toLocaleString()} character limit.`,
      code: "TEXT_TOO_LONG",
    });
    return;
  }

  const ai = createRequestScopedAiClient(keyCheck.apiKey);

  const systemInstruction = [
    "You prepare scripts for natural, human-sounding Gemini Text-to-Speech.",
    "STRICT RULES:",
    "1. Preserve every single original word, meaning, and paragraph break from the user's text. Do NOT rewrite, summarize, translate, reorder, or delete any words.",
    "2. Insert subtle, natural inline vocal cues and punctuation pauses ONLY where a real human speaker would breathe, hesitate, smile, chuckle, sigh, or react emotionally.",
    "3. Allowed inline vocal cue tags (use sparingly, only when natural): <breath>, <laugh>, <gasp>, <sigh>.",
    "4. You may also add tasteful em-dashes (—) or ellipses (...) for natural conversational pacing.",
    `5. Intensity: ${expressionLevel === "vivid" ? "vivid and emotionally rich (but still believable and human)" : expressionLevel === "natural" ? "light and understated (mostly breaths and soft pauses)" : "expressive and warm (well-placed breaths, subtle emotional beats, natural pauses)"}.`,
    rawStyle ? `6. Desired speaking style context: ${rawStyle}` : "",
    "7. Output ONLY the enhanced script text itself. No explanations, no markdown code fences, and no surrounding quotes.",
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const response = await ai.models.generateContent({
      model: ENHANCE_MODEL,
      contents: normalizedText,
      config: {
        systemInstruction,
      },
    });

    const enhancedText = (response.text ?? "").trim();
    if (!enhancedText) {
      throw new Error("Could not generate expression cues for this text.");
    }

    const matches = enhancedText.match(VOCAL_CUE_REGEX) ?? [];
    res.status(200).json({
      enhancedText,
      cueCount: matches.length,
      model: ENHANCE_MODEL,
    });
  } catch (err: unknown) {
    const { status, message, code } = formatGeminiError(err, ENHANCE_MODEL);
    const safeMessage = message
      .split(keyCheck.apiKey)
      .join("[redacted]");
    res.status(status).json({
      error: safeMessage,
      code,
      model: ENHANCE_MODEL,
    });
  }
}

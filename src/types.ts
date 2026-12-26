
export type SupportedTtsModel =
  | "gemini-3.8-flash-tts"
  | "gemini-3.8-flash-lite-tts"
  | "gemini-2.5-flash-preview-tts";

export type SupportedVoice =
  | "Achernar"
  | "Achird"
  | "Algenib"
  | "Algieba"
  | "Alnilam"
  | "Aoede"
  | "Autonoe"
  | "Callirrhoe"
  | "Charon"
  | "Despina"
  | "Enceladus"
  | "Erinome"
  | "Fenrir"
  | "Gacrux"
  | "Iapetus"
  | "Kore"
  | "Laomedeia"
  | "Leda"
  | "Orus"
  | "Puck"
  | "Pulcherrima"
  | "Rasalgethi"
  | "Sadachbia"
  | "Sadaltager"
  | "Schedar"
  | "Sulafat"
  | "Umbriel"
  | "Vindemiatrix"
  | "Zephyr"
  | "Zubenelgenubi";

export type ExpressionLevel = "natural" | "expressive" | "vivid";

export interface GeneratedTake {
  id: string;
  text: string;
  style: string;
  appliedStyle: string;
  expressionLevel?: ExpressionLevel;
  voiceName: SupportedVoice;
  model: SupportedTtsModel | string;
  audioUrl: string;
  waveformPeaks: number[];
  byteLength: number;
  durationSeconds: number | null;
  chunkCount: number;
  createdAt: string;
}

export interface TtsApiSuccess {
  audioBase64: string;
  mimeType: string;
  byteLength: number;
  durationSeconds: number | null;
  voiceName: SupportedVoice;
  model: SupportedTtsModel | string;
  chunkCount?: number;
  appliedStyle?: string;
  expressionLevel?: ExpressionLevel;
}

export interface EnhanceExpressionSuccess {
  enhancedText: string;
  cueCount: number;
  model: string;
}

export interface TtsApiError {
  error: string;
  code?: string;
  isDailyQuota?: boolean;
  model?: string;
}

export interface ValidateKeyResponse {
  valid: boolean;
  error?: string;
  code?: string;
}

export interface ModelQuotaError {
  message: string;
  isDailyQuota: boolean;
  occurredAt: string;
}

export type GenerationStatus = "idle" | "generating" | "success" | "error";

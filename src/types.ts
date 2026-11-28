export type SupportedTtsModel =
  | "gemini-3.8-flash-tts"
  | "gemini-3.8-flash-lite-tts"
  | "gemini-2.5-flash-preview-tts";

export interface GeneratedTake {
  id: string;
  text: string;
  style: string;
  appliedStyle: string;
  voiceName: string;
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
  voiceName: string;
  model: SupportedTtsModel | string;
  chunkCount?: number;
  appliedStyle?: string;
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

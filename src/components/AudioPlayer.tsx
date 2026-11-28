import { useEffect, useRef, useState } from "react";
import {
  Download,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import type {
  GeneratedTake,
  GenerationStatus,
  SupportedTtsModel,
} from "../types";
import { formatBytes, formatTime } from "../utils/audio";

interface AudioPlayerProps {
  take: GeneratedTake | null;
  isGenerating: boolean;
  status: GenerationStatus;
  selectedModel: SupportedTtsModel;
  selectedStyleLabel: string;
  onDownload: (take: GeneratedTake) => void;
  onRegenerate: (take: GeneratedTake) => void;
}

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5] as const;

export function AudioPlayer({
  take,
  isGenerating,
  status,
  selectedModel,
  selectedStyleLabel,
  onDownload,
  onRegenerate,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const waveformRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [isDraggingWave, setIsDraggingWave] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    setPlaybackError(null);
    setCurrentTime(0);
    setDuration(take?.durationSeconds ?? 0);

    if (!take) {
      setIsPlaying(false);
      return;
    }

    audio.load();
    audio.volume = isMuted ? 0 : volume;
    audio.playbackRate = playbackRate;

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    }
  }, [take?.id]);

  const togglePlayPause = async () => {
    const audio = audioRef.current;
    if (!audio || !take) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      try {
        setPlaybackError(null);
        await audio.play();
        setIsPlaying(true);
      } catch {
        setPlaybackError("Unable to play audio in this browser session.");
        setIsPlaying(false);
      }
    }
  };

  const handleRestart = async () => {
    const audio = audioRef.current;
    if (!audio || !take) return;
    audio.currentTime = 0;
    setCurrentTime(0);
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const seekToTime = (nextTime: number) => {
    const audio = audioRef.current;
    const maxDur = effectiveDuration > 0 ? effectiveDuration : 0;
    const clamped = Math.max(0, Math.min(maxDur, nextTime));
    if (audio) {
      audio.currentTime = clamped;
    }
    setCurrentTime(clamped);
  };

  const handleWaveformPointer = (clientX: number) => {
    if (!waveformRef.current || effectiveDuration <= 0) return;
    const rect = waveformRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    seekToTime(ratio * effectiveDuration);
  };

  const handleSeekInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    seekToTime(Number(event.target.value));
  };

  const handleVolumeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextVol = Number(event.target.value);
    setVolume(nextVol);
    if (nextVol > 0 && isMuted) {
      setIsMuted(false);
    }
  };

  const effectiveDuration = duration > 0 ? duration : take?.durationSeconds ?? 0;
  const progressRatio =
    effectiveDuration > 0 ? Math.min(1, currentTime / effectiveDuration) : 0;
  const effectiveVolume = isMuted ? 0 : volume;
  const volumePercent = Math.round(effectiveVolume * 100);

  const statusLabel =
    status === "generating"
      ? "Generating audio"
      : status === "success"
        ? "Audio ready"
        : status === "error"
          ? "Generation failed"
          : "Ready";

  const waveformBars = take?.waveformPeaks ?? [];

  return (
    <section
      id="audio-player"
      aria-label="Audio player and export"
      className="bg-[#f5f5f7] border border-black/[0.09] rounded-lg p-6 flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold tracking-tight text-[#1d1d1f]">
            Audio Playback
          </h2>
          <p className="text-xs text-[#6e6e73] mt-1">
            {take ? (
              <span>
                Voice: {take.voiceName} · {take.model} ·{" "}
                <span className="font-mono tabular-nums">{formatBytes(take.byteLength)}</span>
              </span>
            ) : (
              <span>Voice: Leda (Locked) · Active Model: {selectedModel}</span>
            )}
          </p>
        </div>

        {take && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => onRegenerate(take)}
              title={`Regenerate using ${selectedModel}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#424245] bg-white border border-black/[0.12] hover:bg-white/[0.045] hover:text-[#0071e3] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isGenerating ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Regenerate
            </button>
            <button
              type="button"
              onClick={() => onDownload(take)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1d1d1f] hover:bg-[#424245] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download WAV
            </button>
          </div>
        )}
      </div>

      {/* Metadata Grid */}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3.5 border-t border-black/[0.07] text-xs">
        <div>
          <dt className="text-[#86868b]">Locked Voice</dt>
          <dd className="text-[#1d1d1f] font-medium mt-0.5">
            {take?.voiceName ?? "Leda"}
          </dd>
        </div>
        <div>
          <dt className="text-[#86868b]">Status</dt>
          <dd
            className={`font-medium mt-0.5 ${
              status === "error"
                ? "text-red-400"
                : status === "success"
                  ? "text-emerald-400"
                  : status === "generating"
                    ? "text-[#0071e3]"
                    : "text-[#424245]"
            }`}
          >
            {statusLabel}
          </dd>
        </div>
        <div>
          <dt className="text-[#86868b]">Active Model</dt>
          <dd className="text-[#424245] font-mono mt-0.5 truncate" title={selectedModel}>
            {selectedModel}
          </dd>
        </div>
        <div>
          <dt className="text-[#86868b]">Speaking Style</dt>
          <dd
            className="text-[#424245] mt-0.5 truncate"
            title={take?.appliedStyle ?? selectedStyleLabel}
          >
            {take?.appliedStyle ?? selectedStyleLabel}
          </dd>
        </div>
      </dl>

      <audio
        ref={audioRef}
        src={take?.audioUrl}
        preload="metadata"
        onTimeUpdate={() => {
          if (audioRef.current && !isDraggingWave) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
            setDuration(audioRef.current.duration);
          }
        }}
        onDurationChange={() => {
          if (audioRef.current && Number.isFinite(audioRef.current.duration)) {
            setDuration(audioRef.current.duration);
          }
        }}
        onEnded={() => {
          setIsPlaying(false);
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onError={() => {
          setIsPlaying(false);
          setPlaybackError("The generated audio stream could not be decoded.");
        }}
      />

      {isGenerating ? (
        <div className="py-6 border-t border-black/[0.07] flex flex-col gap-3.5" aria-busy="true">
          <div className="h-14 flex items-center gap-[3px] px-1">
            {Array.from({ length: 44 }).map((_, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-full bg-white/[0.1] animate-pulse"
                style={{
                  height: `${24 + ((idx * 17) % 58)}%`,
                  animationDelay: `${(idx % 8) * 90}ms`,
                }}
              />
            ))}
          </div>
          <p className="text-xs text-[#6e6e73]">
            Generating natural speech with Leda on <span className="font-mono text-[#424245]">{selectedModel}</span>...
          </p>
        </div>
      ) : !take ? (
        <div className="py-8 border-t border-black/[0.07] text-center flex flex-col items-center gap-2">
          <p className="text-sm font-medium text-[#424245]">No speech generated yet</p>
          <p className="text-xs text-[#86868b] max-w-xs">
            Enter your script and click Generate Speech to hear Leda with a live audio waveform and WAV export.
          </p>
        </div>
      ) : (
        <div className="pt-4 border-t border-black/[0.07] flex flex-col gap-5">
          {playbackError && (
            <div
              role="alert"
              className="px-3 py-2 text-xs text-red-200 bg-red-500/10 border border-red-500/30 rounded-lg"
            >
              {playbackError}
            </div>
          )}

          {/* Transport + Real Audio Waveform Scrubber */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPlaying ? "Pause speech" : "Play speech"}
              className="w-11 h-11 rounded-full bg-[#1d1d1f] hover:bg-[#424245] text-black flex items-center justify-center transition-transform active:scale-95 shrink-0 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-black" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4 fill-black translate-x-0.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              aria-label="Replay from start"
              title="Replay from start"
              className="w-10 h-10 rounded-full border border-black/[0.12] hover:bg-white/[0.045] text-[#424245] hover:text-[#0071e3] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="flex-1 flex flex-col gap-2 min-w-0">
              {/* Interactive Waveform Progress */}
              <div
                ref={waveformRef}
                role="presentation"
                onPointerDown={(e) => {
                  setIsDraggingWave(true);
                  e.currentTarget.setPointerCapture(e.pointerId);
                  handleWaveformPointer(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (isDraggingWave) {
                    handleWaveformPointer(e.clientX);
                  }
                }}
                onPointerUp={() => setIsDraggingWave(false)}
                onPointerCancel={() => setIsDraggingWave(false)}
                className="relative h-12 flex items-center gap-[2.5px] cursor-pointer select-none touch-none"
              >
                {waveformBars.map((peak, index) => {
                  const barRatio = (index + 0.5) / waveformBars.length;
                  const isPlayed = barRatio <= progressRatio;
                  const isNearHead =
                    isPlaying && Math.abs(barRatio - progressRatio) < 0.05;
                  return (
                    <div
                      key={index}
                      className={`flex-1 rounded-full transition-colors duration-150 ${
                        isPlayed
                          ? "bg-gradient-to-t from-violet-500 to-blue-400"
                          : "bg-white/[0.18] hover:bg-white/[0.3]"
                      }`}
                      style={{
                        height: `${Math.round(peak * 100)}%`,
                        transform: isNearHead ? "scaleY(1.12)" : "scaleY(1)",
                      }}
                    />
                  );
                })}
              </div>

              {/* Accessible keyboard scrubber synced with waveform */}
              <input
                type="range"
                min={0}
                max={effectiveDuration > 0 ? effectiveDuration : 1}
                step={0.01}
                value={Math.min(currentTime, effectiveDuration > 0 ? effectiveDuration : 1)}
                onChange={handleSeekInput}
                aria-label="Audio playback progress"
                className="studio-range w-full"
                style={{
                  background: `linear-gradient(to right, #0071e3 ${progressRatio * 100}%, rgba(0,0,0,0.10) ${progressRatio * 100}%)`,
                  borderRadius: "9999px",
                  height: "4px",
                }}
              />

              <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#6e6e73]">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(effectiveDuration)}</span>
              </div>
            </div>
          </div>

          {/* Volume Slider + Playback Speed */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-3.5 border-t border-black/[0.07]">
            <div className="flex items-center gap-2.5 flex-1 min-w-[175px] max-w-[235px]">
              <button
                type="button"
                onClick={() => setIsMuted((prev) => !prev)}
                aria-label={isMuted || volume === 0 ? "Unmute audio" : "Mute audio"}
                className="w-9 h-9 rounded-lg hover:bg-white/[0.045] text-[#6e6e73] hover:text-[#0071e3] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={effectiveVolume}
                onChange={handleVolumeChange}
                aria-label="Audio volume"
                className="studio-range flex-1"
                style={{
                  background: `linear-gradient(to right, #ffffff ${volumePercent}%, rgba(0,0,0,0.10) ${volumePercent}%)`,
                  borderRadius: "9999px",
                  height: "4px",
                }}
              />

              <span className="text-xs font-mono tabular-nums text-[#6e6e73] w-9 text-right shrink-0">
                {volumePercent}%
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 bg-white border border-black/[0.08] rounded-lg shrink-0">
              {PLAYBACK_RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setPlaybackRate(rate)}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    playbackRate === rate
                      ? "bg-white text-black font-semibold"
                      : "text-[#6e6e73] hover:text-[#0071e3]"
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

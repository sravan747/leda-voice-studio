import { motion } from "motion/react";
import { ArrowDown } from "lucide-react";

interface LandingHeroProps {
  onStartCreating: () => void;
}

const PREVIEW_BARS = [
  0.22, 0.36, 0.58, 0.44, 0.72, 0.88, 0.61, 0.38, 0.52, 0.81, 0.94, 0.68,
  0.42, 0.29, 0.64, 0.86, 0.74, 0.48, 0.35, 0.59, 0.91, 0.78, 0.51, 0.33,
  0.66, 0.84, 0.57, 0.41, 0.28, 0.54, 0.76, 0.49, 0.31, 0.44, 0.69, 0.37,
];

const CAPABILITIES = [
  {
    index: "01.",
    title: "Conversational Realism",
    description:
      "Natural rhythm, organic breathing pauses, and subtle pitch inflection replace flat robotic reading across short notes and long narration.",
  },
  {
    index: "02.",
    title: "Leda Voice Consistency",
    description:
      "Permanently locked to Gemini's Leda voice across 3.8 Flash, 3.8 Flash-Lite, and 2.5 Flash Preview with seamless multi-paragraph WAV assembly.",
  },
  {
    index: "03.",
    title: "Bring Your Own Key",
    description:
      "Connect your own Google AI Studio key in session memory only. Requests execute directly with your quota and zero database or browser storage.",
  },
] as const;

export function LandingHero({ onStartCreating }: LandingHeroProps) {
  return (
    <>
      <section
        id="overview"
        className="relative overflow-hidden border-b border-black/[0.08]"
      >
        {/* Subtle Animated Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
        >
          <div
            className="ambient-glow w-[760px] h-[420px] rounded-full blur-[120px] -translate-y-12"
            style={{
              background:
                "radial-gradient(circle at 35% 40%, rgba(139, 92, 246, 0.24), rgba(59, 130, 246, 0.14) 55%, rgba(0, 0, 0, 0) 78%)",
            }}
          />
        </div>

        <div className="relative max-w-[1200px] mx-auto px-6 pt-16 pb-20 sm:pt-24 sm:pb-24">
          <div className="max-w-3xl mx-auto text-center flex flex-col items-center gap-6">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="text-xs font-medium tracking-wide text-[#6e6e73]"
            >
              Leda Voice Studio · Gemini TTS · 24 kHz WAV
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="text-4xl sm:text-6xl lg:text-[68px] font-bold tracking-[-0.035em] leading-[1.05] text-[#1d1d1f] text-balance"
            >
              Give your words
              <br />
              a human voice.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="text-base sm:text-lg text-[#6e6e73] leading-relaxed max-w-xl"
            >
              Turn your words into expressive, natural-sounding speech with the power of Gemini AI.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pt-2"
            >
              <button
                type="button"
                onClick={onStartCreating}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-white bg-[#1d1d1f] hover:bg-[#424245] rounded-full transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Start Creating
                <ArrowDown className="w-4 h-4" aria-hidden="true" />
              </button>
            </motion.div>
          </div>

          {/* Minimalist Audio Studio Preview */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="mt-14 sm:mt-16 max-w-4xl mx-auto rounded-lg border border-black/[0.10] bg-[#f5f5f7] p-5 sm:p-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-black/[0.07] text-xs text-[#6e6e73]">
              <span>Studio Preview · Voice: Leda (Locked)</span>
              <span className="font-mono text-[#86868b]">
                gemini-3.8-flash-tts · Natural conversation
              </span>
            </div>

            <div className="py-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-7 text-left">
                <p className="text-sm sm:text-base text-[#424245] leading-relaxed">
                  &ldquo;When a real person speaks, their cadence shifts naturally—pausing
                  just long enough for an idea to land before carrying the thought forward.&rdquo;
                </p>
              </div>

              <div className="md:col-span-5 flex flex-col gap-2.5">
                <div className="h-14 flex items-center gap-[3px]" aria-hidden="true">
                  {PREVIEW_BARS.map((height, idx) => (
                    <div
                      key={idx}
                      className={`flex-1 rounded-full ${
                        idx < 22
                          ? "bg-gradient-to-t from-violet-500 to-blue-400"
                          : "bg-white/[0.16]"
                      }`}
                      style={{ height: `${Math.round(height * 100)}%` }}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#86868b]">
                  <span>00:05</span>
                  <span>00:09 · 24 kHz WAV</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Capabilities Section */}
      <section
        id="capabilities"
        aria-label="Core studio capabilities"
        className="border-b border-black/[0.08] bg-[#f5f5f7]"
      >
        <div className="max-w-[1200px] mx-auto px-6 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {CAPABILITIES.map((item, idx) => (
              <motion.div
                key={item.index}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{
                  duration: 0.45,
                  delay: idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="flex flex-col gap-2.5"
              >
                <h2 className="text-base font-semibold tracking-tight text-[#1d1d1f]">
                  <span className="font-mono text-[#86868b] mr-2">{item.index}</span>
                  {item.title}
                </h2>
                <p className="text-sm text-[#6e6e73] leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

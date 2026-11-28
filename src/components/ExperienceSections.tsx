import { motion } from "motion/react";
import { AudioLines, Gauge, KeyRound, LockKeyhole, ShieldCheck, WandSparkles } from "lucide-react";

const features = [
  { icon: AudioLines, title: "A focused voice", text: "Leda stays selected as the studio's locked voice, keeping the experience consistent." },
  { icon: WandSparkles, title: "Expressive delivery", text: "Choose a delivery direction, from warm conversation to measured narration." },
  { icon: Gauge, title: "Three model choices", text: "Compare the supported Gemini TTS model options using your own API key and quota." },
  { icon: KeyRound, title: "Bring your own key", text: "Your key is supplied for your requests. Leda Studio does not provide a shared developer key." },
];

const faqs = [
  ["Do you provide a Gemini API key?", "No. You must provide your own key. Leda Studio does not use a developer key as a fallback."],
  ["Where is my API key stored?", "The app keeps the key in React memory for the active tab. It is not intentionally written to localStorage, sessionStorage, cookies, or URLs. The backend receives it for each request, so the service operator and hosting infrastructure are part of the trust boundary."],
  ["Do my requests use a shared quota?", "No. Each request uses the key supplied with that request. If two people use different keys, their Google projects and quotas remain separate. If they use the same key, they share that key's quota."],
  ["Are generated recordings saved on your servers?", "The current studio keeps generated takes in the active browser session using temporary object URLs. It does not provide a permanent cloud library."],
  ["Does an age check guarantee Google terms compliance?", "No. The age confirmation is an access-control step, not a legal determination or permission from Google. You are responsible for complying with the terms that apply to your Gemini API account and use case."],
];

const reveal = { hidden: { opacity: 0, y: 22 }, visible: { opacity: 1, y: 0 } };

export function ExperienceSections() {
  return (
    <>
      <section id="capabilities" className="border-y border-black/[0.06] bg-[#f5f5f7] py-20 sm:py-28">
        <div className="mx-auto max-w-[1200px] px-6">
          <motion.div variants={reveal} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.65 }} className="max-w-2xl">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0071e3]">Made for thoughtful listening</p>
            <h2 className="text-3xl font-semibold tracking-[-0.04em] text-[#1d1d1f] sm:text-5xl">Words, with a little more life.</h2>
            <p className="mt-5 text-sm leading-7 text-[#6e6e73] sm:text-base">A focused workspace for turning a written script into expressive speech, with clear controls and transparent key handling.</p>
          </motion.div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, text }, index) => (
              <motion.article key={title} variants={reveal} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.18 }} transition={{ duration: 0.55, delay: index * 0.07 }} whileHover={{ y: -5 }} className="rounded-2xl border border-black/[0.07] bg-white p-6 shadow-[0_8px_30px_rgba(0,0,0,0.025)]">
                <div className="mb-8 flex h-10 w-10 items-center justify-center rounded-xl bg-[#0071e3]/[0.08] text-[#0071e3]"><Icon size={19} aria-hidden="true" /></div>
                <h3 className="text-sm font-semibold text-[#1d1d1f]">{title}</h3>
                <p className="mt-2 text-xs leading-6 text-[#6e6e73]">{text}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-20 sm:py-28">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-6 md:grid-cols-2 md:items-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }} variants={reveal} transition={{ duration: 0.65 }}>
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0071e3]">A simple workflow</p>
            <h2 className="text-3xl font-semibold tracking-[-0.04em] text-[#1d1d1f] sm:text-5xl">From first line to final listen.</h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-[#6e6e73]">No account library or shared key is required. Bring your own Gemini API key, write or paste your script, select a model and delivery style, then generate your WAV.</p>
          </motion.div>
          <div className="space-y-3">
            {[ ["01", "Add your API key", "Use a key from your own Google AI Studio project."], ["02", "Shape your script", "Write, paste, or start with one of the sample scripts."], ["03", "Generate and listen", "Choose a supported model and listen to your generated take."], ["04", "Keep your WAV", "Download the audio or clear the take from your current session." ] ].map(([number, title, text], i) => (
              <motion.div key={number} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }} variants={reveal} transition={{ duration: 0.5, delay: i * 0.06 }} className="flex gap-4 rounded-xl border border-black/[0.07] p-5">
                <span className="font-mono text-xs text-[#0071e3]">{number}</span>
                <div><h3 className="text-sm font-semibold text-[#1d1d1f]">{title}</h3><p className="mt-1 text-xs leading-5 text-[#6e6e73]">{text}</p></div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="border-y border-black/[0.06] bg-[#f5f5f7] py-20 sm:py-24">
        <div className="mx-auto max-w-[900px] px-6">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={reveal} transition={{ duration: 0.55 }}>
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0071e3]">Good to know</p>
            <h2 className="text-3xl font-semibold tracking-[-0.04em] text-[#1d1d1f] sm:text-4xl">A few clear answers.</h2>
          </motion.div>
          <div className="mt-8 divide-y divide-black/[0.09] border-y border-black/[0.09]">
            {faqs.map(([question, answer], i) => (
              <motion.details key={question} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.15 }} variants={reveal} transition={{ duration: 0.45, delay: i * 0.04 }} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-[#1d1d1f]">{question}<span className="text-lg font-light text-[#0071e3] transition-transform group-open:rotate-45">+</span></summary>
                <p className="max-w-3xl pt-3 pr-8 text-xs leading-6 text-[#6e6e73]">{answer}</p>
              </motion.details>
            ))}
          </div>
        </div>
      </section>

      <section id="legal" className="py-20 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr]">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={reveal} transition={{ duration: 0.55 }}>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#0071e3]/[0.08] text-[#0071e3]"><LockKeyhole size={19} /></div>
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0071e3]">Transparency & agreement</p>
              <h2 className="text-3xl font-semibold tracking-[-0.04em] text-[#1d1d1f] sm:text-4xl">Know what happens to your key and content.</h2>
              <p className="mt-4 text-xs leading-6 text-[#6e6e73]">These are plain-language product disclosures, not legal advice. Have the final terms reviewed for your jurisdiction and obtain Google's clarification about whether your intended API-client use is permitted.</p>
            </motion.div>
            <div className="space-y-4 text-xs leading-6 text-[#6e6e73]">
              <article className="rounded-xl border border-black/[0.08] p-5"><h3 className="mb-2 text-sm font-semibold text-[#1d1d1f]">Terms of Use</h3><p>Use this tool only if you are at least 18 and have authority to use the Gemini API key you provide. You are responsible for your Google account, API usage, quota, billing, and compliance with Google's applicable terms and policies. Do not use the service for unlawful, infringing, deceptive, abusive, or otherwise prohibited content. Do not attempt to bypass limits, attack the service, or interfere with other users. The service is provided as-is, may change or become unavailable, and generated speech may be inaccurate or unsuitable. You retain responsibility for reviewing and lawfully using your inputs and outputs. These terms do not grant permission to use any third-party API in a way its provider prohibits.</p></article>
              <article className="rounded-xl border border-black/[0.08] p-5"><h3 className="mb-2 text-sm font-semibold text-[#1d1d1f]">Privacy Notice</h3><p>Your text and style instructions are sent to the Gemini API through this application's backend to generate audio. Your API key is held in browser memory and included in a request header; the backend processes it to authenticate with Google. The operator and hosting provider are therefore part of the trust boundary. The app is designed not to persist API keys or scripts in its own database or browser storage. Generated audio takes are held temporarily in your browser session. Hosting providers may process request metadata and operational logs under their own terms. Do not submit confidential or sensitive information unless you have assessed the relevant Google service's data-use terms.</p></article>
              <article className="rounded-xl border border-black/[0.08] p-5"><h3 className="mb-2 text-sm font-semibold text-[#1d1d1f]">Cookie Notice</h3><p>The current app uses local browser storage only to remember your cookie preference. It does not currently load analytics or advertising cookies. If optional analytics or advertising tools are added, they must be disclosed and kept disabled until the required consent is obtained. You can clear the preference using your browser's site-data controls.</p></article>
              <article className="rounded-xl border border-amber-500/30 bg-amber-50 p-5"><h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#1d1d1f]"><ShieldCheck size={16} className="text-amber-700" /> Third-party service notice</h3><p className="text-amber-900/80">Leda Voice Studio is an independent interface and is not an official Google product. Age confirmation and user agreement do not override Gemini API terms. Google's current Gemini API Additional Terms describe use for professional or business purposes and state that the API is not for consumer use. Confirm that your specific deployment and audience are permitted before making the service available to others.</p><p className="mt-2"><a className="font-medium text-[#0071e3] underline underline-offset-2" href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">Read Google's Gemini API Additional Terms</a>.</p></article>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

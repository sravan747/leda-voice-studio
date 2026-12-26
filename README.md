# Voicee Studio

A minimalist, Apple-inspired AI Voice Studio powered by Google Gemini Text-to-Speech, featuring **30 selectable Gemini voices** (defaulting to **Leda**), expressive natural-language speaking styles, real-time audio waveform playback, 24 kHz WAV export, Cloudflare Turnstile verification, and a strict **Bring Your Own Key (BYOK)** architecture.

## Features

- **30 Gemini Voices (Leda Default)**: Choose from 30 supported Gemini prebuilt voices (defaulting to `Leda`) validated strictly on the server across all supported models.
- **Explicit Model Switching**: Switch manually between `gemini-3.8-flash-tts`, `gemini-3.8-flash-lite-tts`, and `gemini-2.5-flash-preview-tts` with zero silent model fallback and zero automatic retries on exhausted quotas.
- **Natural Human-Like Prosody**: Applies rich conversational delivery instructions out-of-band (`speechMetadata.style` on 3.8 models, structured delivery guidance on 2.5 preview) so speaking instructions are never read aloud.
- **Long-Text Handling**: Preserves exact user wording and punctuation while splitting long passages along paragraph and sentence boundaries and assembling a single click-free 24 kHz 16-bit mono WAV file.
- **Audio-Reactive Waveform Player**: Displays an interactive waveform computed directly from generated PCM samples, with click/drag scrubbing, volume control, playback speed (`0.75x`–`1.5x`), regenerate, and lossless WAV download.
- **Age & Cookie Gate**: Requires an 18+ confirmation before access and records a separate cookie preference. The Gemini API key is never stored with that preference. No optional analytics/advertising cookies are currently loaded by this app.
- **Scroll-led product experience**: Adds responsive feature, workflow, FAQ, and policy sections with lightweight in-view motion and reduced-motion support.
- **Terms acknowledgement**: Requires a user agreement acknowledgement before opening the studio and explains the BYOK trust boundary and third-party API responsibilities.
- **Strict BYOK Security**: Users provide their own Gemini API key from Google AI Studio. Keys live in browser memory only during the active tab session, are transmitted only via HTTPS request headers (`x-gemini-api-key`), and exist in request-scoped server memory solely for the duration of each request.

## Bring Your Own Key (BYOK) & Trust Boundary

- **User Responsibility**: Every user supplies their own Gemini API key via [Google AI Studio](https://aistudio.google.com/apikey) and is solely responsible for their own Gemini API usage, quota limits, and billing.
- **No Shared Developer Key**: The backend never falls back to a developer-owned `GEMINI_API_KEY`. If a user has not entered a key, the studio presents the API key setup screen.
- **No Persistent Key Storage**: Keys are never written to `localStorage`, `sessionStorage`, cookies, URLs, query parameters, logs, or databases. The only browser storage added is the non-secret cookie-preference value.
- **Backend Trust Boundary**: Because requests proxy through `/api/validate-key` and `/api/tts` on the server to protect browser-side key hygiene and enforce consistent TTS processing, the server operator technically processes the key in transit in request-scoped memory before immediately discarding it after the request completes.

## Security notes and deployment limitations

- HTTPS is required in production using the hosting proxy's `x-forwarded-proto` signal; local HTTP is permitted only on localhost during development.
- Browser-origin requests are restricted to the same host. Requests without an `Origin` header are still allowed for non-browser clients and must present their own key.
- Basic per-IP limits are applied to key validation (8 per 15 minutes) and speech generation (6 per minute). These in-memory limits are per warm server instance and are **not a substitute for a distributed rate limiter or Vercel WAF/Firewall**. Configure hosting-level abuse protection before a public launch.
- Security headers include no-sniff, no-referrer, frame denial, restricted browser permissions, HSTS in production, a restrictive Content Security Policy, and cross-origin isolation headers.
- The backend necessarily receives the user's key in the request header and processes it in memory. The hosting provider remains part of the trust boundary.
- The 18+ confirmation and user agreement are access-control/disclosure steps, not legal determinations or proof that the service satisfies Google's Gemini API terms. The current Gemini API Additional Terms describe developer use for professional or business purposes and state that the API is not for consumer use. Obtain written clarification for this exact app/use case before making it available to others. An age checkbox or custom terms cannot override Google's terms.
- The in-memory rate limiter remains a best-effort per-instance fallback. Before a public deployment, configure Vercel Firewall/WAF rate limiting for `/api/tts` and `/api/validate-key`, plus bot/abuse rules. Vercel dashboard configuration is not automatically created by this repository.

## Project Structure

```text
├── api/
│   ├── health.ts            # Vercel serverless health & model capability endpoint
│   ├── tts.ts               # Vercel serverless TTS generation endpoint
│   └── validate-key.ts      # Vercel serverless BYOK verification endpoint
├── lib/
│   └── tts-engine.ts        # Shared Gemini TTS engine, chunking, WAV builder, and BYOK guards
├── src/
│   ├── components/
│   │   ├── ApiKeyModal.tsx  # BYOK setup panel & settings modal (masked input, show/hide, clear)
│   │   ├── AudioPlayer.tsx  # Custom waveform audio player, scrubbing, volume, WAV download
│   │   └── LandingHero.tsx  # Minimalist black-and-white hero & capabilities showcase
│   ├── utils/
│   │   └── audio.ts         # Client-side WAV decoding and RMS waveform extraction
│   ├── App.tsx              # Main Voice Studio application
│   ├── index.css            # Tailwind CSS v4 tokens and dark studio styles
│   ├── main.tsx             # React entry point
│   └── types.ts             # Shared TypeScript interfaces
├── server.ts                # Local Express + Vite dev/prod server delegating to lib/tts-engine.ts
├── vercel.json              # Vercel build, routing, security headers, and function timeouts
├── .env.example             # Environment variable template (no secrets)
└── .gitignore               # Ignores .env files, node_modules, dist, and .vercel
```

## Environment Variables

Because this application enforces strict BYOK, **no `GEMINI_API_KEY` environment variable is required** for deployment.

| Variable | Required | Description |
|---|---|---|
| `APP_URL` | Optional | Public URL of the deployed app (set automatically by Vercel / hosting platform). |
| `VITE_TURNSTILE_SITE_KEY` | Yes | Public Cloudflare Turnstile site key exposed to the browser widget. |
| `TURNSTILE_SECRET_KEY` | Yes | Server-side Cloudflare Turnstile secret key used to verify single-use tokens. Never commit this value. |

Never commit `.env` or `.env.*` files (except `.env.example`) to version control.

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Start the development server** (Express API + Vite on port 3000):
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000`, click **Set API Key** (or **Start Creating**), and paste a Gemini API key from Google AI Studio.

## Production Build Verification

```bash
npm run lint
npm run build
```

## GitHub Setup & Push Instructions

1. Verify no `.env` files or secrets are tracked:
   ```bash
   git status
   ```
2. Initialize (if needed) and push to your GitHub repository:
   ```bash
   git add .
   git commit -m "Release Leda Voice Studio with BYOK and Vercel serverless support"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

## Vercel Deployment Instructions

1. Import your GitHub repository in the [Vercel Dashboard](https://vercel.com/new) (or run `npx vercel` via CLI).
2. Confirm the project settings (automatically configured via `vercel.json`):
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. **Environment Variables**: No shared `GEMINI_API_KEY` is needed—end users enter their own keys in the UI. Optionally set `APP_URL` if desired.
4. **Deploy**: Click **Deploy**. Vercel will serve the static Vite frontend from `dist/` and deploy `/api/tts`, `/api/validate-key`, and `/api/health` as serverless functions (with `maxDuration: 60` on `/api/tts` in `vercel.json`).
5. **Post-Deploy Verification**:
   - Visit `https://<your-deployment>.vercel.app/api/health` and confirm `{ "ok": true, "byok": true }` along with the supported models and voices.
   - Open the app over HTTPS, review and accept the user agreement, enter your Gemini API key in Settings, verify key validation succeeds, generate speech, and download the resulting `.wav` file.
   - In Vercel Dashboard → Project → Firewall, configure rate limits for `/api/tts` and `/api/validate-key`; test the rules before public sharing. See [Vercel Firewall](https://vercel.com/docs/vercel-firewall) and [WAF rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting).

## Visual theme

The interface includes a light/dark appearance toggle in the top navigation. The selected appearance is saved as a visual preference (`leda-theme`) in local browser storage; API keys remain memory-only and are never stored there. The visual refresh uses a smaller Inter/system font stack, translucent panels, a subtle page-wide ambient glow, and reduced-motion-aware transitions. The existing hero remains the opening visual; an extra carousel was intentionally not added because the page already has a clear scroll-based story.


## Final deployment security review (read before publishing)

### Controls present in this source

- BYOK only: the backend reads `x-gemini-api-key`; there is no server-side Gemini key fallback.
- The browser holds the key in React memory. The theme and cookie-preference values are separate non-secret UI preferences in local storage.
- The backend creates a request-scoped Gemini client for each request and does not intentionally persist the key.
- Production requests require HTTPS and browser requests with an Origin header must match the request host.
- Input lengths, accepted model IDs, request body size, method, and WAV format consistency are checked.
- API responses use `no-store`; production headers include CSP, HSTS, frame restrictions, MIME sniffing protection, referrer restrictions, permissions restrictions, and cross-origin isolation/resource policies.
- The API returns sanitized key-validation/generation errors with the submitted key redacted.

### Important limitation: application rate limits are not enough on Vercel

The small in-memory limits in `lib/tts-engine.ts` are per warm runtime instance. Serverless instances can scale independently and restart, so those counters are not a durable global limit. Before public deployment, configure Vercel Firewall/WAF rate-limit rules for `POST /api/tts` and `POST /api/validate-key`. Start with conservative limits, observe legitimate use, then tune. Vercel's dashboard supports path-based custom rules; see https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting. Keep the in-process limits as a secondary guard, not as the only production control.

### Before deploying

1. Configure the Vercel Firewall rate-limit rules for both API paths and publish them.
2. Enable preview deployment protection so unfinished previews are not unintentionally public.
3. Confirm the production domain uses HTTPS and test that plain-HTTP API requests are rejected.
4. Inspect browser DevTools and Vercel logs to ensure no API key is written to logs, URLs, analytics, or error reports. Do not enable request-header/body logging for the API routes.
5. Test invalid keys, oversized text, unsupported models, wrong HTTP methods, cross-origin requests, and repeated requests that should receive 429 responses.
6. Verify the Content-Security-Policy in the deployed browser console. If a legitimate resource is blocked, add only the exact required origin/directive rather than weakening the policy broadly.
7. Keep dependencies updated and run `npm run lint` and `npm run build` before every production release.
8. Do not put a Gemini key in Vercel environment variables. Users provide their own key in the app.

### Third-party terms are a separate launch gate

The Gemini API Additional Terms effective March 23, 2026 state that users must be 18+, API clients must not be directed to or likely accessed by under-18s, and Gemini API/AI Studio use is for developers building for professional or business purposes, not consumer use. The terms also distinguish unpaid and paid services for data handling. Review the current terms and obtain Google's clarification that this specific hosted BYOK client and intended audience are permitted before making it public: https://ai.google.dev/gemini-api/terms.

An age checkbox, user agreement, BYOK design, security headers, or Vercel hosting do not override Google's terms. For unpaid quota, Google says submitted content and generated responses may be used to improve services and may be reviewed by people; users should not submit sensitive or confidential content to unpaid services. Paid Services have different data-use terms, but still involve limited safety/security logging. See the linked terms for the current wording.

### Security status

This source has useful baseline controls, but it is not certified, penetration-tested, or guaranteed hack-proof. A public release should remain on hold until the Vercel Firewall rules are configured and the Gemini API terms question is resolved for the intended use case. Review privacy disclosures and terms with a qualified professional for the jurisdictions where the service will be offered.

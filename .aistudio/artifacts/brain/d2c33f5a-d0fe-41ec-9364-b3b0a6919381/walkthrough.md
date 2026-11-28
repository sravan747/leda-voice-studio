# Security Summary

**Reviewed Files**: 12
**Issues Resolved**: 0

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Strict BYOK Key Isolation | `lib/tts-engine.ts` | Reads the user's Gemini API key exclusively from the `x-gemini-api-key` request header, never falls back to `process.env.GEMINI_API_KEY`, instantiates `GoogleGenAI` strictly per-request in function scope, and never logs or persists keys. |
| Browser Memory Hygiene | `src/App.tsx`, `src/components/ApiKeyModal.tsx` | Holds the user's API key only in React in-memory `useState` for the active tab; never writes to `localStorage`, `sessionStorage`, cookies, or URLs, and masks inputs by default with `autoComplete="off"`. |
| Transport & Cache Controls | `lib/tts-engine.ts`, `vercel.json` | Rejects plain HTTP `x-forwarded-proto` requests on non-local hosts, disables HTTP caching on `/api/*` (`Cache-Control: no-store`), and enforces `X-Content-Type-Options: nosniff`. |
| Input, Model & Voice Validation | `lib/tts-engine.ts` | Validates `text` and `style` lengths, enforces a strict 3-model allowlist (`gemini-3.8-flash-tts`, `gemini-3.8-flash-lite-tts`, `gemini-2.5-flash-preview-tts`), disables SDK auto-retries (`attempts: 1`), and permanently locks `voiceName: "Leda"`. |
| Safe Rendering & Dependencies | `src/App.tsx`, `package.json` | Uses React's standard text bindings without raw HTML injection; `bun audit` verified 261 packages with 0 vulnerabilities. |

import React from 'react';
export const C = {bg: '#FAFAF7', ink: '#121212', grey: '#8A8A85', line: '#E2E2DD', soft: '#F0EFEA', acc: '#2F5BFF', accSoft: '#E6ECFF', cream: '#FAFAF7', terra: '#2F5BFF', gold: '#2F5BFF', beige: '#E2E2DD'};
export const SERIF = "'Playfair Display', Georgia, 'Times New Roman', serif";
export const SANS = "Inter, 'Segoe UI', Helvetica, Arial, sans-serif";
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const pr = (s: number, a: number, d: number) => ease((s - a) / d);

/** One slightly asymmetric face, used everywhere. nose = nose scale. */
export const FaceA: React.FC<{nose?: number; stretch?: number; blink?: number}> = ({nose = 1, stretch = 1, blink = 0}) => (
  <svg viewBox="0 0 600 600" width="100%" height="100%">
    <defs><linearGradient id="fk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#E3B592" /><stop offset="1" stopColor="#CF9B77" /></linearGradient></defs>
    <path d="M70 600 C80 505 170 475 240 460 L360 460 C430 475 520 505 530 600Z" fill="#3A3F45" />
    <rect x="262" y="400" width="76" height="70" rx="22" fill="#C48C69" />
    <ellipse cx="196" cy="284" rx="20" ry="34" fill="#C98F6B" /><ellipse cx="404" cy="278" rx="20" ry="34" fill="#C98F6B" />
    <g transform={`translate(300 300) scale(${1 / stretch} ${1}) translate(-300 -300)`}>
    <path d="M205 230 C205 130 250 98 300 98 C350 98 395 130 395 230 L395 310 C395 385 350 430 300 430 C250 430 205 385 205 310Z" fill="url(#fk)" />
    <path d="M198 255 C185 140 225 80 285 82 C355 80 418 130 402 255 C398 200 360 150 318 148 C262 148 214 190 198 255Z" fill="#2A1E17" />
    <path d="M236 224 Q258 206 288 218" stroke="#2A1E17" strokeWidth="9" strokeLinecap="round" fill="none" />
    <path d="M314 232 Q338 226 364 236" stroke="#2A1E17" strokeWidth="8" strokeLinecap="round" fill="none" />
    <ellipse cx="262" cy="264" rx="20" ry={12 * (1 - blink) + 1} fill="#F6F0E6" /><circle cx="262" cy="264" r="8.5" fill="#3B271B" opacity={1 - blink} />
    <ellipse cx="340" cy="262" rx="18" ry={10 * (1 - blink) + 1} fill="#F6F0E6" /><circle cx="340" cy="262" r="8" fill="#3B271B" opacity={1 - blink} />
    <g transform={`translate(303 330) scale(${nose}) translate(-303 -330)`}><path d="M302 268 C296 308 290 322 282 334 C294 344 310 344 322 334" stroke="#A8714F" strokeWidth="4" fill="none" strokeLinecap="round" /><ellipse cx="289" cy="337" rx="8" ry="4" fill="#B07A58" opacity=".5" /><ellipse cx="316" cy="337" rx="8" ry="4" fill="#B07A58" opacity=".5" /></g>
    <path d="M268 386 Q300 388 334 376" stroke="#8C4F3F" strokeWidth="7" strokeLinecap="round" fill="none" />
    </g>
  </svg>);

/** Face card. flip mirrors it. */
export const Card: React.FC<{w: number; h: number; flip?: boolean; nose?: number; stretch?: number; label?: string; sub?: string; tone?: 'ink' | 'acc'; dim?: boolean; children?: React.ReactNode}> = ({w, h, flip, nose = 1, stretch = 1, label, sub, tone = 'ink', dim, children}) => (
  <div style={{textAlign: 'center', opacity: dim ? 0.35 : 1}}>
    <div style={{position: 'relative', width: w, height: h, borderRadius: 28, overflow: 'hidden', background: C.soft, border: `3px solid ${tone === 'acc' ? C.acc : C.ink}`}}>
      <div style={{position: 'absolute', inset: '18px 8px 0', transform: flip ? 'scaleX(-1)' : undefined}}><FaceA nose={nose} stretch={stretch} /></div>
      {children}
    </div>
    {label ? <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: 5, color: tone === 'acc' ? C.acc : C.ink, marginTop: 20}}>{label}</div> : null}
    {sub ? <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 28, color: C.grey, marginTop: 4}}>{sub}</div> : null}
  </div>);

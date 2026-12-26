import React from 'react';
import {C, SERIF, SANS, pr, clamp, FaceA, Card} from './art';
export type SD = {k: string; [key: string]: any};
type P = {d: SD; s: number; frame: number; fps: number; dur: number};
const Center: React.FC<{children: React.ReactNode; top?: number; h?: number}> = ({children, top = 0, h = 880}) => <div style={{position: 'absolute', left: 0, right: 0, top, height: h, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{children}</div>;
const Tag: React.FC<{children: React.ReactNode; s: number; a?: number}> = ({children, s, a = 0.2}) => <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 26, letterSpacing: 7, color: C.acc, textTransform: 'uppercase', opacity: pr(s, a, 0.4), transform: `translateY(${(1 - pr(s, a, 0.4)) * 14}px)`}}>{children}</div>;
const zoom = (s: number, dur: number, a = 1, b = 1.05) => a + (b - a) * clamp(s / Math.max(1, dur));

const FaceS: React.FC<P> = ({d, s, dur}) => {
  const blink = (s % 4) > 3.85 ? 1 : 0; const q = d.q ? pr(s, 0.5, 0.5) : 0;
  return <Center><div style={{position: 'relative', transform: `scale(${zoom(s, dur, 1, 1.06)})`}}>
    <Card w={560} h={640} flip={d.flip} label={d.label} sub={d.sub} tone={d.tone}><div style={{position: 'absolute', inset: 0}} /></Card>
    {d.q ? <div style={{position: 'absolute', right: -170, top: 30, fontFamily: SERIF, fontWeight: 900, fontSize: 300, color: C.acc, opacity: q, transform: `scale(${0.6 + 0.4 * q})`}}>?</div> : null}
    <div style={{display: 'none'}}>{blink}</div>
  </div></Center>;
};

const DuoS: React.FC<P> = ({d, s}) => {
  const st = d.step; const a = pr(s, 0.1, 0.5); const b = st >= 1 ? pr(s, 0.2, 0.6) : 0;
  const ring = (x: number, y: number, r: number, t: number) => <div style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `4px solid ${C.acc}`, opacity: pr(s, t, 0.4), transform: `scale(${0.7 + 0.3 * pr(s, t, 0.5)})`}} />;
  return <Center><div style={{display: 'flex', gap: 120, alignItems: 'flex-start'}}>
    <div style={{opacity: a, transform: `translateY(${(1 - a) * 40}px)`}}><Card w={520} h={600} label="MIRROR" sub="what you see" tone="ink">{st >= 2 ? <>{ring(150, 260, 40, 0.6)}{ring(210, 392, 36, 1.0)}</> : null}</Card></div>
    {st >= 1 ? <div style={{opacity: b, transform: `translateY(${(1 - b) * 40}px)`}}><Card w={520} h={600} flip label="PHOTO" sub="what everyone else sees" tone="acc">{st >= 2 ? <>{ring(520 - 150, 260, 40, 0.6)}{ring(520 - 210, 392, 36, 1.0)}</> : null}</Card></div> : null}
  </div></Center>;
};

const AsymS: React.FC<P> = ({d, s}) => {
  const st = d.step; const half = (side: 'L' | 'R', t: number) => {
    const a = pr(s, t, 0.6); return <div style={{opacity: a, transform: `translateY(${(1 - a) * 40}px)`}}>
      <div style={{position: 'relative', width: 460, height: 520, borderRadius: 28, overflow: 'hidden', background: C.soft, border: `3px solid ${C.ink}`}}>
        {[0, 1].map((i) => { const flipped = side === 'L' ? i === 1 : i === 0; return <div key={i} style={{position: 'absolute', top: 0, left: i * 230, width: 230, height: 520, overflow: 'hidden'}}><div style={{position: 'absolute', top: 18, left: -i * 230, width: 460, height: 502, transform: flipped ? 'scaleX(-1)' : undefined}}><FaceA /></div></div>; })}
      </div>
      <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 30, letterSpacing: 5, color: C.ink, marginTop: 18, textAlign: 'center'}}>{side === 'L' ? 'LEFT + LEFT' : 'RIGHT + RIGHT'}</div></div>;
  };
  return <Center>{st === 0 ? <div style={{position: 'relative', transform: `scale(${zoom(s, 8, 1, 1.05)})`}}><Card w={600} h={680} /><div style={{position: 'absolute', left: 300 - 1.5, top: 0, width: 3, height: 680, background: C.acc, transformOrigin: 'top', transform: `scaleY(${pr(s, 0.4, 0.8)})`}} /><div style={{position: 'absolute', left: 0, right: 0, top: -64, textAlign: 'center'}}><Tag s={s}>Not perfectly symmetrical</Tag></div></div>
    : <div style={{display: 'flex', gap: 90}}>{half('L', 0.1)}{half('R', 0.7)}</div>}</Center>;
};

const StatS: React.FC<P> = ({d, s}) => {
  const a = pr(s, 0.1, 1.0); const v = d.n * a; const txt = d.dec ? v.toFixed(0) : Math.round(v).toString();
  return <Center><div style={{textAlign: 'center'}}>
    {d.tag ? <Tag s={s}>{d.tag}</Tag> : null}
    <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 380, lineHeight: 1, color: d.tone === 'ink' ? C.ink : C.acc, marginTop: 6}}>{txt}<span style={{fontSize: 190}}>{d.unit}</span></div>
    <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 48, color: C.ink, marginTop: 10, opacity: pr(s, 0.5, 0.5)}}>{d.label}</div>
    {d.sub ? <div style={{fontFamily: SANS, fontWeight: 500, fontSize: 32, color: C.grey, marginTop: 10, opacity: pr(s, 1.1, 0.5)}}>{d.sub}</div> : null}
  </div></Center>;
};

const SelS: React.FC<P> = ({d, s}) => {
  const st = d.step; const a = pr(s, 0.1, 0.5); const b = pr(s, 0.9, 0.5);
  return <Center><div style={{display: 'flex', gap: 110, alignItems: 'flex-start'}}>
    <div style={{opacity: a, transform: `translateY(${(1 - a) * 40}px)`}}><Card w={520} h={600} nose={st >= 1 ? 1.32 : 1} stretch={st >= 1 ? 1.05 : 1} label="12 INCHES" sub={st >= 2 ? 'nose looks ~30% bigger (model)' : 'selfie distance'} tone="acc">{st >= 2 ? <div style={{position: 'absolute', left: 228, top: 250, width: 110, height: 110, borderRadius: '50%', border: `4px solid ${C.acc}`}} /> : null}</Card></div>
    <div style={{opacity: b, transform: `translateY(${(1 - b) * 40}px)`}}><Card w={520} h={600} label="5 FEET" sub={st >= 2 ? 'essentially no difference' : 'a few steps away'} tone="ink" /></div>
  </div></Center>;
};

const ThreeS: React.FC<P> = ({d, s}) => {
  const n = d.n; const items = [{l: 'MIRROR', sub: 'familiar', flip: false, nose: 1}, {l: 'CLOSE SELFIE', sub: 'distorted', flip: true, nose: 1.3}, {l: 'FROM A FEW STEPS', sub: 'closest to real life', flip: true, nose: 1}];
  return <Center><div style={{display: 'flex', gap: 60}}>{items.map((it, i) => { const a = n > i ? pr(s, 0.1, 0.5) : 0; return <div key={i} style={{opacity: a * (n === i + 1 || n === 4 ? 1 : 0.35), transform: `translateY(${(1 - a) * 40}px)`}}><Card w={440} h={520} flip={it.flip} nose={it.nose} label={it.l} sub={it.sub} tone={i === 2 ? 'acc' : 'ink'} /></div>; })}</div></Center>;
};

const TxtS: React.FC<P> = ({d, s}) => (
  <Center><div style={{textAlign: 'center', maxWidth: 1500}}>
    {d.tag ? <Tag s={s}>{d.tag}</Tag> : null}
    <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: d.size ?? 130, lineHeight: 1.1, color: C.ink, marginTop: 20, opacity: pr(s, 0.15, 0.6), transform: `translateY(${(1 - pr(s, 0.15, 0.7)) * 36}px)`, letterSpacing: -2}}>{d.t}{d.acc ? <span style={{color: C.acc}}> {d.acc}</span> : null}</div>
    <div style={{height: 6, width: 420 * pr(s, 0.6, 0.9), background: C.acc, margin: '34px auto 0', borderRadius: 3}} />
    {d.sub ? <div style={{fontFamily: SANS, fontSize: 36, fontWeight: 500, color: C.grey, marginTop: 28, opacity: pr(s, 1.0, 0.5)}}>{d.sub}</div> : null}
  </div></Center>);

const CamS: React.FC<P> = ({d, s}) => (
  <Center><div style={{textAlign: 'center'}}>
    <svg width="560" height="360" viewBox="0 0 560 360"><rect x="20" y="120" width="170" height="120" rx="22" fill={C.ink} /><rect x="70" y="100" width="70" height="30" rx="8" fill={C.ink} /><circle cx="105" cy="180" r="38" fill={C.bg} /><circle cx="105" cy="180" r="22" fill={C.acc} />
      <line x1="215" y1="180" x2={215 + 280 * pr(s, 0.2, 1)} y2="180" stroke={C.acc} strokeWidth="6" strokeDasharray="4 16" strokeLinecap="round" />
      <g transform="translate(470 180)" opacity={pr(s, 0.9, 0.5)}><circle r="60" fill={C.soft} stroke={C.ink} strokeWidth="4" /></g></svg>
    <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 120, color: C.ink}}>Your phone camera</div>
    <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 120, color: C.acc, fontStyle: 'italic', opacity: pr(s, 0.9, 0.6)}}>can bend your face.</div>
  </div></Center>);

export const SceneView: React.FC<P> = (p) => {
  switch (p.d.k) {
    case 'face': return <FaceS {...p} />; case 'duo': return <DuoS {...p} />; case 'asym': return <AsymS {...p} />; case 'stat': return <StatS {...p} />;
    case 'sel': return <SelS {...p} />; case 'three': return <ThreeS {...p} />; case 'txt': return <TxtS {...p} />; case 'cam': return <CamS {...p} />;
  }
  return null;
};

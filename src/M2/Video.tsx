import React from 'react';
import {AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import script from './script.json';
import timing from './timing.json';
import {SCENES, SUBS} from './data';
import {SceneView} from './scenes';
import {C, SANS} from './art';

export const FPS = 30;
const CAPTIONS = true; // false = hide captions
const AU = 'm2/audio/';
const OV = 10;
const GAP = 0.45;
const MEASURED = (timing as {measured: boolean}).measured;
type TFiles = {mode?: string; files: {file: string; start: number}[]; beats: {id: string; start: number; sents: {start: number; end: number; cl?: number[][]}[]}[]; total: number};
const TF = timing as unknown as TFiles & {dur: Record<string, number>};
const DUR = TF.dur;

type Sent = {text: string; start: number; end: number; cl?: number[][]};
type Beat = {id: string; text: string; start: number; end: number; sents: Sent[]};
const sentences = (p: string) => p.split(/(?<=[.!?])\s+/).filter(Boolean);
const buildFiles = () => {
  const out: Beat[] = [];
  TF.beats.forEach((b, i) => {
    const text = script.find((s) => s.id === b.id)!.text; const ss = sentences(text);
    out.push({id: b.id, text, start: b.start, end: i + 1 < TF.beats.length ? TF.beats[i + 1].start : TF.total, sents: ss.map((x, k) => ({text: x, start: b.sents[k].start, end: b.sents[k].end, cl: b.sents[k].cl}))});
  });
  return out;
};
const build = () => {
  let t = 0.6; const out: Beat[] = [];
  for (const s of script) {
    const d = DUR[s.id]; const ss = sentences(s.text); const tw = ss.reduce((a, x) => a + x.split(' ').length, 0);
    let c = t; const sents = ss.map((x) => { const w = x.split(' ').length; const e = c + ((d - 0.15) * w) / tw; const r = {text: x, start: c, end: e}; c = e; return r; });
    out.push({id: s.id, text: s.text, start: t, end: t + d + GAP, sents}); t += d + GAP;
  }
  return out;
};
const FILES_MODE = TF.mode === 'files';
const BEATS = FILES_MODE ? buildFiles() : build();
const TOTAL_SEC = FILES_MODE ? TF.total : BEATS[BEATS.length - 1].end + 1.2;
export const TOTAL_FRAMES = Math.ceil(TOTAL_SEC * FPS);
const subsOf = (b: Beat) => { const L = SUBS[b.id]; if (!L) return [{d: SCENES[b.id], start: b.start, end: b.end}]; let cl = b.sents.flatMap((s) => s.cl ?? []);
  if (!cl.length) { const parts: string[] = []; sentences(b.text).forEach((s) => s.split(/(?<=[,;:])\s+/).filter(Boolean).forEach((c) => parts.push(c))); const tot = parts.reduce((a, c) => a + c.length + 8, 0); let acc = 0; const span = b.end - b.start - GAP;
    cl = parts.map((c) => { const a = b.start + (acc / tot) * span; acc += c.length + 8; return [a, a, 0]; }); }
  const arr = L.map(([ci, d], i) => ({d, start: i === 0 ? b.start : Math.max(b.start + 0.5, (cl[ci] ? cl[ci][0] : b.start) - 0.1), end: 0}));
  return arr.map((x, i) => ({...x, end: i + 1 < arr.length ? arr[i + 1].start : b.end})); };

const ramp = () => 0;
type Chunk = {s: number; e: number; words: string[]; ts: number[]};
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  BEATS.forEach((b) => b.sents.forEach((sn) => {
    const all = sn.text.split(' '); let groups: {a: number; b: number; ws: string[]}[]; let at = 0;
    if (sn.cl && sn.cl.reduce((x, c) => x + c[2], 0) === all.length) groups = sn.cl.map((c) => { const g = {a: c[0], b: c[1], ws: all.slice(at, at + c[2])}; at += c[2]; return g; });
    else groups = [{a: sn.start, b: sn.end, ws: all}];
    groups.forEach((g) => {
      const n = Math.max(1, Math.ceil(g.ws.length / 7)); const size = Math.ceil(g.ws.length / n); const tot = g.ws.reduce((x, w) => x + w.length + 2, 0); let c = g.a; const span = Math.max(0.2, g.b - g.a);
      const times = g.ws.map((w) => { const d = (span * (w.length + 2)) / tot; const r = [c, c + d]; c += d; return r; });
      for (let i = 0; i < g.ws.length; i += size) { const ws = g.ws.slice(i, i + size); const tt = times.slice(i, i + size); out.push({s: tt[0][0], e: tt[tt.length - 1][1], words: ws, ts: tt.map((x) => x[0])}); }
    });
  }));
  return out;
})();
const chunkAt = (t: number) => { let lo = 0, hi = CHUNKS.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (CHUNKS[m].s - 0.04 <= t) { r = m; lo = m + 1; } else hi = m - 1; } if (r < 0) return null; const c = CHUNKS[r]; const nx = CHUNKS[r + 1]; const end = Math.min(c.e + 0.45, nx ? nx.s : 1e9); return t < end ? c : null; };

const Bg: React.FC = () => <AbsoluteFill style={{background: C.bg}} />;

const Caption: React.FC<{t: number}> = ({t}) => {
  const c = chunkAt(t); if (!c) return null;
  let cur = 0; c.ts.forEach((x, i) => { if (t >= x) cur = i; });
  const fs = c.words.join(' ').length > 46 ? 54 : 60;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 905, display: 'flex', justifyContent: 'center', opacity: Math.min(1, (t - c.s + 0.04) / 0.1), zIndex: 9}}>
      <div style={{maxWidth: 1640, textAlign: 'center', background: '#FFFFFF', border: '2px solid #121212', borderRadius: 28, padding: '14px 44px 18px', boxShadow: '0 18px 50px rgba(0,0,0,0.16)', fontFamily: SANS, fontWeight: 800, fontSize: fs, lineHeight: 1.18, letterSpacing: -0.5}}>
        {c.words.map((w, i) => <span key={i} style={{color: i === cur ? C.terra : i < cur ? C.ink : '#B5B5B0'}}>{w}{' '}</span>)}
      </div>
    </div>
  );
};

const BeatView: React.FC<{beat: Beat}> = ({beat}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = frame / fps;
  const e = interpolate(frame, [0, OV], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const T = beat.start + s; const list = subsOf(beat); let k = 0; list.forEach((x, i) => { if (T >= x.start) k = i; });
  const sub = list[k]; const ss = T - sub.start; const sf = Math.round(ss * fps); const dur = sub.end - sub.start;
  const e2 = k === 0 ? e : interpolate(sf, [0, OV], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{opacity: e2}}><SceneView key={k} d={sub.d} s={ss} frame={sf} fps={fps} dur={dur} /></AbsoluteFill>
    </AbsoluteFill>
  );
};

const Badge: React.FC<{t: number; total: number}> = ({t, total}) => (
  <div style={{position: 'absolute', left: 0, top: 0, height: 7, width: '100%', background: 'rgba(43,26,18,0.12)', zIndex: 8}}><div style={{height: 7, width: `${Math.min(100, (t / total) * 100)}%`, background: C.terra}} /></div>
);

type Cue = {f: string; at: number; dur: number; v: number};
const cues = () => {
  const c: Cue[] = [];
  BEATS.forEach((b) => subsOf(b).forEach(({d, start}) => {
    c.push({f: 'whoosh', at: start - 0.12, dur: 1, v: 0.1});
    if (d.k === 'stat') c.push({f: 'click', at: start + 0.2, dur: 1, v: 0.3});
    else if (d.k === 'txt' && d.size >= 140) c.push({f: 'hit', at: start + 0.15, dur: 2, v: 0.25});
    else if (d.k === 'face' && d.q) c.push({f: 'heart', at: start, dur: 6, v: 0.12});
  }));
  return c.filter((x) => x.at >= 0 && x.at < TOTAL_SEC - 0.3);
};
const CUES = cues();

export const M2Video: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Bg />
      {BEATS.map((b, i) => (
        <Sequence key={b.id} from={Math.round(b.start * FPS)} durationInFrames={Math.round((b.end - b.start) * FPS) + (i < BEATS.length - 1 ? OV : 0)}>
          <BeatView beat={b} />
        </Sequence>
      ))}
      <Badge t={frame / FPS} total={TOTAL_SEC} />
      {CAPTIONS ? <Caption t={frame / FPS} /> : null}
      <Audio src={staticFile(AU + 'drone.mp3')} loop volume={(f) => 0.12 * interpolate(f, [0, 60], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) * interpolate(f, [TOTAL_FRAMES - 90, TOTAL_FRAMES], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} />
      {TF.files ? TF.files.map((f) => <Sequence key={f.file} from={Math.round(f.start * FPS)}><Audio src={staticFile(f.file)} volume={1} /></Sequence>) : null}
      {CUES.map((c, i) => <Sequence key={i} from={Math.max(0, Math.round(c.at * FPS))} durationInFrames={Math.max(5, Math.round(c.dur * FPS))}><Audio src={staticFile(`${AU}${c.f}.mp3`)} loop={c.f === 'proj'} volume={(f) => c.v * interpolate(f, [0, 8, Math.round(c.dur * FPS) - 12, Math.round(c.dur * FPS)], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} /></Sequence>)}
    </AbsoluteFill>
  );
};

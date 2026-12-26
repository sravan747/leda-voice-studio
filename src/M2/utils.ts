import {Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

export const ease = {
  out: Easing.out(Easing.cubic),
  inOut: Easing.inOut(Easing.cubic),
  expo: Easing.out(Easing.exp),
  back: Easing.out(Easing.back(1.7)),
};

/** 0 → 1 progress between `start` and `start + dur` (seconds) */
export const prog = (
  s: number,
  start: number,
  dur: number,
  easing: (t: number) => number = ease.out,
): number =>
  interpolate(s, [start, start + dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });

/** Spring that starts at `startSec`. Returns 0 before it starts. */
export const pop = (frame: number, fps: number, startSec: number, damping = 15, stiffness = 150): number =>
  spring({
    frame: Math.max(0, frame - Math.round(startSec * fps)),
    fps,
    config: {damping, stiffness, mass: 0.7},
  });

/**
 * Time inside a scene. `overlap` = number of frames the scene is drawn *before* its nominal start
 * (the transition-in window), so `frame` is negative while the transition plays.
 */
export const useSceneTime = (overlap: number): {frame: number; s: number; fps: number} => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const frame = f - overlap;
  return {frame, s: frame / fps, fps};
};

export const rand = (seed: string | number): number => random(seed);

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** point on a quadratic bezier */
export const quad = (
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  t: number,
): [number, number] => {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
  ];
};

/** deterministic short random string (for the password-cracking animation) */
export const randomString = (seed: number, len: number): string => {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*?';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars.charAt(Math.floor(random(seed * 31 + i) * chars.length));
  }
  return out;
};

export const pad2 = (n: number): string => (n < 10 ? '0' + n : '' + n);

export const withCommas = (n: number): string => {
  const s = String(Math.floor(n));
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 === 0) out += ',';
    out += s.charAt(i);
  }
  return out;
};

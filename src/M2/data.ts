export type SD = {k: string; [key: string]: any};
const F = (o: Partial<SD> = {}): SD => ({k: 'face', ...o});
const TX = (t: string, o: Partial<SD> = {}): SD => ({k: 'txt', t, ...o});
const ST = (n: number, o: Partial<SD> = {}): SD => ({k: 'stat', n, ...o});
const DU = (step: number): SD => ({k: 'duo', step});
const AS = (step: number): SD => ({k: 'asym', step});
const SE = (step: number): SD => ({k: 'sel', step});
const TH = (n: number): SD => ({k: 'three', n});
export const SUBS: Record<string, [number, SD][]> = {
  p1: [[0, F({label: 'YOU', sub: 'in a photo', q: false})], [1, F({q: true})]],
  p2: [[0, TX('Most people say', {acc: 'no.', size: 150})]],
  p3: [[0, TX('There is a real reason.', {tag: 'Why?'})], [1, TX('You have never seen', {acc: 'your real face.', size: 120})]],
  p4: [[0, F({label: 'THIS IS YOUR FACE', sub: 'or is it?'})]],
  p5: [[0, F({label: 'MIRROR', tone: 'ink'})], [1, F({label: 'MIRROR', tone: 'ink'})], [2, DU(1)]],
  p6: [[0, AS(0)], [1, AS(0)], [2, AS(1)]],
  p7: [[0, DU(1)], [2, DU(2)], [3, DU(2)]],
  p8: [[0, F({flip: true, label: 'PHOTO', sub: 'what your friends see', tone: 'acc'})], [2, F({flip: true, label: 'PHOTO', sub: 'feels slightly wrong', tone: 'acc', q: true})]],
  p9: [[0, TX('Researchers studied this', {tag: 'Frontiers in Psychology · 2010', size: 110})], [3, ST(110, {unit: '', label: 'people tested', sub: 'children and adults · small study', tone: 'ink'})], [5, ST(71, {unit: '%', label: 'of adults preferred their own mirror image', tone: 'acc'})], [7, DU(1)]],
  p10: [[0, TX('A small study, but it fits', {size: 100, tag: 'Limits'})], [2, TX('The mere exposure effect', {acc: '', tag: 'A well known idea', sub: 'We tend to like what we have seen many times', size: 100})]],
  p11: [[0, TX('Reason one', {tag: '1 of 2', size: 150})], [1, TX('Reason two', {tag: '2 of 2', size: 150})]],
  p12: [[0, {k: 'cam'}]],
  p13: [[0, TX('JAMA Facial Plastic Surgery', {tag: '2018 · a mathematical model', size: 96})], [3, SE(0)], [5, SE(1)], [6, SE(2)]],
  p14: [[0, TX('A model, not real photos', {tag: 'Limits', size: 110})], [3, SE(2)]],
  p15: [[0, SE(1)], [1, TX('Your face,', {acc: 'stretched by distance.', size: 120})]],
  p16: [[0, TX('So what is your real face?', {size: 120})], [3, TH(1)], [4, TH(2)], [5, TH(3)]],
  p17: [[0, TH(4)], [3, F({label: 'REAL YOU', sub: 'moving · smiling · talking', tone: 'acc'})]],
  p18: [[0, TX('A photo is not wrong.', {size: 120})], [3, TX('It is just', {acc: 'unfamiliar.', size: 140})]],
  p19: [[0, TX('You are not ugly.', {size: 130})], [1, TX('You are just not used to', {acc: 'your own face.', size: 110})]],
};
export const SCENES: Record<string, SD> = Object.fromEntries(Object.entries(SUBS).map(([k, v]) => [k, v[0][1]]));

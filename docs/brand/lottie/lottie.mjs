/** Small Lottie writer: SVG-like paths, gradients and baked keyframes. No images, fonts or expressions. */
export const FPS = 30;
export const r2 = n => Math.round(n * 100) / 100;
const r1 = n => Math.round(n * 10) / 10;
export const TAU = Math.PI * 2;
const rgb = h => [1, 3, 5].map(i => r2(parseInt(h.slice(i, i + 2), 16) / 255));

/** "M x y C ... L ... Z" (absolute M, L, C, Z only) to [{ closed, pts: [{ v, i, o }] }], handles absolute. */
export function parse(d) {
  const tokens = d.match(/[MLCZ]|-?\d*\.?\d+/g);
  const subs = [];
  let p = 0, cmd, cur;
  const point = () => [parseFloat(tokens[p++]), parseFloat(tokens[p++])];
  while (p < tokens.length) {
    if (/[MLCZ]/.test(tokens[p])) cmd = tokens[p++];
    if (cmd === 'Z') {
      const first = cur.pts[0], last = cur.pts.at(-1);
      if (Math.hypot(first.v[0] - last.v[0], first.v[1] - last.v[1]) < 1e-6) { first.i = last.i; cur.pts.pop(); }
      cur.closed = true;
      continue;
    }
    if (cmd === 'C') {
      const [a, b, v] = [point(), point(), point()];
      cur.pts.at(-1).o = a;
      cur.pts.push({ v, i: b, o: v });
      continue;
    }
    const v = point();
    if (cmd === 'M') { cur = { closed: false, pts: [] }; subs.push(cur); cmd = 'L'; }
    cur.pts.push({ v, i: v, o: v });
  }
  return subs;
}

const bezier = (sub, map, round = r1) => {
  const out = { c: sub.closed, v: [], i: [], o: [] };
  for (const q of sub.pts) {
    const [v, i, o] = [map(q.v), map(q.i), map(q.o)];
    out.v.push(v.map(round));
    out.i.push([round(i[0] - v[0]), round(i[1] - v[1])]);
    out.o.push([round(o[0] - v[0]), round(o[1] - v[1])]);
  }
  return out;
};

const flat = v => (Array.isArray(v) ? v.flat(3) : typeof v === 'object' ? [v.v, v.i, v.o].flat(3) : [v]);
/** Samples fn(frame) and keeps only the keys a straight line between neighbours would miss by more than `tol`. */
export function bake(fn, from, to, step, tol = 0.15, wrap = v => v) {
  const frames = [];
  for (let f = from; f < to; f += step) frames.push(f);
  frames.push(to);
  const tidy = v => (typeof v === 'number' ? r2(v) : Array.isArray(v) ? v.map(r2) : v);
  const values = frames.map(f => tidy(fn(f))), nums = values.map(flat), keep = [0];
  for (let a = 0; a < frames.length - 1; ) {
    let b = a + 1;
    const fits = end => nums.slice(a + 1, end).every((n, k) => {
      const t = (frames[a + 1 + k] - frames[a]) / (frames[end] - frames[a]);
      return n.every((x, j) => Math.abs(x - (nums[a][j] + (nums[end][j] - nums[a][j]) * t)) <= tol);
    });
    while (b + 1 < frames.length && fits(b + 1)) b++;
    keep.push(b);
    a = b;
  }
  if (keep.length === 2 && nums[0].every((x, j) => Math.abs(x - nums[keep[1]][j]) <= tol)) return { a: 0, k: values[0] };
  return { a: 1, k: keep.map((i, n) => (n === keep.length - 1 ? { t: frames[i], s: wrap(values[i]) } : { t: frames[i], s: wrap(values[i]), i: { x: [1], y: [1] }, o: { x: [0], y: [0] } })) };
}
const still = k => ({ a: 0, k });
const list = v => (Array.isArray(v) ? v : [v]);

/** Values through time: [[frame, value, ease?]...]; `ease` shapes the way to the next key. */
export const ease = {
  linear: t => t,
  inOut: t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  sine: t => 0.5 - Math.cos(Math.PI * t) / 2,
  out: t => 1 - (1 - t) ** 3,
  in: t => t ** 2.2,
  back: t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
};
export const track = keys => f => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let k = 0; k < keys.length - 1; k++) {
    const [a, from, how = 'sine'] = keys[k], [b, to] = keys[k + 1];
    if (f <= b) return from + (to - from) * ease[how]((f - a) / (b - a));
  }
  return keys.at(-1)[1];
};

/** fill: '#hex' or { from: [x, y], to: [x, y], stops: [[offset, '#hex', alpha?]...], radial? } */
function paint(fill, opacity = 100, rule = 1) {
  if (typeof fill === 'string') return { ty: 'fl', c: still([...rgb(fill), 1]), o: still(opacity), r: rule };
  const colors = fill.stops.flatMap(([at, hex]) => [at, ...rgb(hex)]);
  const alphas = fill.stops.some(s => s[2] !== undefined) ? fill.stops.flatMap(([at, , a = 1]) => [at, a]) : [];
  return { ty: 'gf', t: fill.radial ? 2 : 1, s: still(fill.from), e: still(fill.to), g: { p: fill.stops.length, k: still([...colors, ...alphas]) }, o: still(opacity), r: rule };
}

export class Scene {
  constructor(name, w, h, frames) { Object.assign(this, { name, w, h, frames, layers: [], assets: [], n: 0 }); }

  transform({ anchor = [0, 0], at = [0, 0], rotate = 0, scale = [100, 100], opacity = 100, step = 2 }, ip, op) {
    const prop = (v, tol, wrap = list) => (typeof v === 'function' ? bake(v, ip, op, step, tol, wrap) : still(v));
    return { a: still(anchor), p: prop(at, 0.2), r: prop(rotate, 0.25), s: prop(scale, 0.4), o: prop(opacity, 1) };
  }

  add(layer, { name, parent, ip = 0, op = this.frames, ...rest }) {
    const ind = ++this.n;
    // First in the file is on top, so later calls draw over earlier ones.
    this.layers.unshift({ ddd: 0, ind, nm: name, ...(parent ? { parent } : {}), sr: 1, ks: this.transform(rest, ip, op), ao: 0, ip, op, st: 0, bm: 0, ...layer });
    return ind;
  }

  /** Another scene inside this one, cut to its own edges. */
  comp(scene, o) {
    this.assets.push({ id: scene.name, nm: scene.name, layers: scene.layers });
    return this.add({ ty: 0, refId: scene.name, w: scene.w, h: scene.h }, { anchor: [scene.w / 2, scene.h / 2], ...o });
  }

  /** An invisible handle other layers hang from. */
  handle(o) { return this.add({ ty: 3 }, o); }

  /**
   * One path layer. `bend(frame)` returns a point map and redraws the path over time.
   * `hole`: a path inside another cuts through it. `lines` are strokes laid over the fill, bending with it.
   */
  shape({ d, fill, stroke, width, lines, lineColor, lineWidth = 3, bend, bendStep = 3, bendTol = 0.6, hole, trim, ...o }) {
    const ip = o.ip ?? 0, op = o.op ?? this.frames;
    const paths = src => parse(src).map(sub => ({ ty: 'sh', ks: bend ? bake(f => bezier(sub, bend(f)), ip, op, bendStep, bendTol, v => [v]) : still(bezier(sub, p => p, r2)) }));
    const line = (color, w) => ({ ty: 'st', c: still([...rgb(color), 1]), o: still(100), w: still(w), lc: 2, lj: 2 });
    const group = (nm, it) => ({ ty: 'gr', nm, it: [...it, { ty: 'tr', a: still([0, 0]), p: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100) }] });
    const tm = trim ? [{ ty: 'tm', s: bake(trim[0], ip, op, 2, 1, list), e: bake(trim[1], ip, op, 2, 1, list), o: still(0), m: 1 }] : [];
    const shapes = [
      ...(lines ? [group('Lines', [...paths(lines), line(lineColor, lineWidth)])] : []),
      group('Shape', [...paths(d), ...tm, ...(stroke ? [line(stroke, width)] : []), ...(fill ? [paint(fill, 100, hole ? 2 : 1)] : [])]),
    ];
    return this.add({ ty: 4, shapes }, o);
  }

  json() {
    return { v: '5.7.0', fr: FPS, ip: 0, op: this.frames, w: this.w, h: this.h, nm: this.name, ddd: 0, assets: this.assets, layers: this.layers };
  }
}

export { circlePath as circle } from '../../../ISDA/src/theme/species.ts';

export const roundRect = (x, y, w, h, q) => {
  const k = q * 0.4477, [X, Y] = [x + w, y + h];
  return `M${x + q} ${y}L${X - q} ${y}C${X - k} ${y} ${X} ${y + k} ${X} ${y + q}L${X} ${Y - q}C${X} ${Y - k} ${X - k} ${Y} ${X - q} ${Y}L${x + q} ${Y}C${x + k} ${Y} ${x} ${Y - k} ${x} ${Y - q}L${x} ${y + q}C${x} ${y + k} ${x + k} ${y} ${x + q} ${y}Z`;
};

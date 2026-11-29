/** Bounding volume hierarchy for the photo renderer (binned SAH), runs in a module worker.
 * in:  {positions (9/tri), normals (9/tri), uvs (6/tri), materials (1/tri)}
 * out: {nodes (16 floats: left box, right box; w = child reference, leaves as -(first * 16 + count)), tris (12: v0+material, e1, e2), attrs (12: oct normal + uv per corner)} */
const oct = (x, y, z, out, o) => {
 const s = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z) || 1); let u = x * s, v = y * s;
 if (z < 0) { const t = u; u = (1 - Math.abs(v)) * (t >= 0 ? 1 : -1); v = (1 - Math.abs(t)) * (v >= 0 ? 1 : -1); }
 out[o] = u; out[o + 1] = v;
};
export function buildBVH({positions: p, normals: n, uvs, materials, gems}) {
 const count = materials.length, box = new Float32Array(count * 6), centre = new Float32Array(count * 3), order = new Uint32Array(count);
 for (let i = 0; i < count; i++) {
  order[i] = i;
  for (let a = 0; a < 3; a++) {
   const x = p[i * 9 + a], y = p[i * 9 + 3 + a], z = p[i * 9 + 6 + a], lo = Math.min(x, y, z), hi = Math.max(x, y, z);
   box[i * 6 + a] = lo; box[i * 6 + 3 + a] = hi; centre[i * 3 + a] = (lo + hi) / 2;
  }
 }
 const BINS = 16, LEAF = 3, nodes = []; let maxDepth = 0;
 const binBox = new Float32Array(BINS * 6), binCount = new Uint32Array(BINS), rightArea = new Float32Array(BINS), rightCount = new Uint32Array(BINS);
 const area = b => { const x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2]; return x < 0 ? 0 : x * y + y * z + z * x; };
 const empty = () => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
 function build(start, end, depth) {
  maxDepth = Math.max(maxDepth, depth);
  const id = nodes.length; nodes.push(null);
  const b = empty(), c = empty();
  for (let k = start; k < end; k++) {
   const i = order[k], o = i * 6;
   for (let a = 0; a < 3; a++) { if (box[o + a] < b[a]) b[a] = box[o + a]; if (box[o + 3 + a] > b[a + 3]) b[a + 3] = box[o + 3 + a]; const v = centre[i * 3 + a]; if (v < c[a]) c[a] = v; if (v > c[a + 3]) c[a + 3] = v; }
  }
  const n = end - start; let best = Infinity, axis = -1, split = 0;
  if (n > LEAF && depth < 32) for (let a = 0; a < 3; a++) {
   const lo = c[a], span = c[a + 3] - lo; if (span < 1e-9) continue;
   binCount.fill(0); for (let k = 0; k < BINS; k++) { binBox.fill(Infinity, k * 6, k * 6 + 3); binBox.fill(-Infinity, k * 6 + 3, k * 6 + 6); }
   const scale = BINS / span, step = n > 60000 ? 7 : n > 8000 ? 3 : 1;
   for (let k = start; k < end; k += step) {
    const i = order[k], bin = Math.min(BINS - 1, ((centre[i * 3 + a] - lo) * scale) | 0), o = bin * 6; binCount[bin]++;
    for (let d = 0; d < 3; d++) { if (box[i * 6 + d] < binBox[o + d]) binBox[o + d] = box[i * 6 + d]; if (box[i * 6 + 3 + d] > binBox[o + 3 + d]) binBox[o + 3 + d] = box[i * 6 + 3 + d]; }
   }
   const acc = empty(); let total = 0;
   const merge = k => { for (let d = 0; d < 3; d++) { acc[d] = Math.min(acc[d], binBox[k * 6 + d]); acc[d + 3] = Math.max(acc[d + 3], binBox[k * 6 + 3 + d]); } total += binCount[k]; };
   for (let k = BINS - 1; k > 0; k--) { merge(k); rightArea[k] = area(acc); rightCount[k] = total; }
   for (let d = 0; d < 3; d++) { acc[d] = Infinity; acc[d + 3] = -Infinity; } total = 0;
   for (let k = 0; k < BINS - 1; k++) { merge(k); if (!total || !rightCount[k + 1]) continue; const cost = area(acc) * total + rightArea[k + 1] * rightCount[k + 1]; if (cost < best) { best = cost; axis = a; split = k + 1; } }
  }
  if (n <= 15 && (axis < 0 || (n <= 8 && best >= area(b) * n))) { nodes[id] = [b, start, -n]; return id; }
  if (axis < 0) { const mid = (start + end) >> 1, l = build(start, mid, depth + 1), r = build(mid, end, depth + 1); nodes[id] = [b, l, r]; return id; }
  const lo = c[axis], scale = BINS / (c[axis + 3] - lo); let i = start, j = end - 1;
  while (i <= j) { const v = Math.min(BINS - 1, ((centre[order[i] * 3 + axis] - lo) * scale) | 0); if (v < split) i++; else { const t = order[i]; order[i] = order[j]; order[j--] = t; } }
  if (i === start || i === end) i = (start + end) >> 1;
  const left = build(start, i, depth + 1), right = build(i, end, depth + 1);
  nodes[id] = [b, left, right]; return id;
 }
 if (count) build(0, count, 0); else nodes.push([[0, 0, 0, 0, 0, 0], 0, 0]);
 const W = 2048, pad = texels => Math.max(1, Math.ceil(texels / W)) * W * 4;
 const inner = []; nodes.forEach((node, i) => { if (node[2] > 0) inner.push(i); }); const slot = new Int32Array(nodes.length); inner.forEach((i, k) => { slot[i] = k; });
 const nodeData = new Float32Array(pad(Math.max(1, inner.length) * 4)), tris = new Float32Array(pad(count * 3)), attrs = new Float32Array(pad(count * 3));
 const ref = i => nodes[i][2] > 0 ? slot[i] : -(nodes[i][1] * 16 - nodes[i][2]);
 inner.forEach((i, k) => { const [, l, r] = nodes[i], a = nodes[l][0], b = nodes[r][0]; nodeData.set([a[0], a[1], a[2], ref(l), a[3], a[4], a[5], ref(r), b[0], b[1], b[2], 0, b[3], b[4], b[5], 0], k * 16); });
 if (!inner.length && count) { const b = nodes[0][0]; nodeData.set([b[0], b[1], b[2], ref(0), b[3], b[4], b[5], -0.5, 1e30, 1e30, 1e30, 0, 1e30, 1e30, 1e30, 0], 0); }
 for (let k = 0; k < count; k++) {
  const i = order[k], s = i * 9, o = k * 12;
  for (let a = 0; a < 3; a++) { tris[o + a] = p[s + a]; tris[o + 4 + a] = p[s + 3 + a] - p[s + a]; tris[o + 8 + a] = p[s + 6 + a] - p[s + a]; }
  tris[o + 3] = materials[i]; tris[o + 7] = gems?.[materials[i]] || 0;
  for (let v = 0; v < 3; v++) { oct(n[s + v * 3], n[s + v * 3 + 1], n[s + v * 3 + 2], attrs, o + v * 4); attrs[o + v * 4 + 2] = uvs[i * 6 + v * 2]; attrs[o + v * 4 + 3] = uvs[i * 6 + v * 2 + 1]; }
 }
 return {nodes: nodeData, tris, attrs, count, depth: maxDepth};
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = e => {
 const t = performance.now(), out = buildBVH(e.data); out.id = e.data.id; out.time = performance.now() - t;
 self.postMessage(out, [out.nodes.buffer, out.tris.buffer, out.attrs.buffer]);
};

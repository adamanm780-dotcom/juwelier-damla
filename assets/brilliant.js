/** Round brilliant from its cutting proportions: 57 facets plus a faceted girdle, as the intersection of half-spaces.
 * Radius 1, girdle at y = 0, table up. Proportions of an excellent cut (table 57 %, crown 34.5 deg, pavilion 40.75 deg,
 * stars 50 %, lower halves 77 %): light entering the crown returns through it, which is what makes a diamond look bright. */
import * as THREE from 'three';

export function brilliantGeometry({table = .57, crown = 34.5, pavilion = 40.75, star = .5, lower = .77, girdle = .018, stretch = 1} = {}) {
 const rad = Math.PI / 180, tc = Math.tan(crown * rad), tp = Math.tan(pavilion * rad), half = Math.PI / 8, c = Math.cos(half), depth = girdle + tp, height = girdle + (1 - table) * tc;
 const at = (az, r, y) => new THREE.Vector3(Math.cos(az) * r, y, Math.sin(az) * r), planes = [];
 const add = (a, b, d) => { const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(); if (n.dot(a) < 0) n.negate(); planes.push([n, n.dot(a)]); };
 planes.push([new THREE.Vector3(0, 1, 0), height]);
 const rs = table * c + star * (1 - table * c), ys = girdle + (1 - rs * c) * tc, rl = 1 - lower, yl = -depth + rl * c * tp;
 for (let i = 0; i < 8; i++) {
  const az = i * Math.PI / 4, mid = az + half;
  planes.push([at(az, Math.sin(crown * rad), Math.cos(crown * rad)), girdle * Math.cos(crown * rad) + Math.sin(crown * rad)]);
  planes.push([at(az, Math.sin(pavilion * rad), -Math.cos(pavilion * rad)), girdle * Math.cos(pavilion * rad) + Math.sin(pavilion * rad)]);
  add(at(az, table, height), at(az + 2 * half, table, height), at(mid, rs, ys));
  for (const side of [-1, 1]) {
   add(at(mid, rs, ys), at(mid, 1, girdle), at(mid + side * half, 1, girdle));
   add(at(mid, rl, yl), at(mid, 1, -girdle), at(mid + side * half, 1, -girdle));
  }
 }
 for (let i = 0; i < 32; i++) planes.push([at((i + .5) * Math.PI / 16, 1, 0), Math.cos(Math.PI / 32)]);
 // Vertices: every plane triple whose intersection lies inside all half-spaces.
 const corners = planes.map(() => []), m = new THREE.Matrix3(), v = new THREE.Vector3();
 for (let i = 0; i < planes.length; i++) for (let j = i + 1; j < planes.length; j++) for (let k = j + 1; k < planes.length; k++) {
  const [a, b, d] = [planes[i][0], planes[j][0], planes[k][0]]; m.set(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z); if (Math.abs(m.determinant()) < 1e-7) continue;
  v.set(planes[i][1], planes[j][1], planes[k][1]).applyMatrix3(m.invert()); let inside = true;
  for (const [n, w] of planes) if (n.dot(v) > w + 2e-5) { inside = false; break; }
  if (inside) for (const f of [i, j, k]) if (!corners[f].some(q => q.distanceToSquared(v) < 1e-7)) corners[f].push(v.clone());
 }
 const position = [];
 planes.forEach(([n], f) => {
  const list = corners[f]; if (list.length < 3) return;
  const centre = list.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / list.length), u = list[0].clone().sub(centre).normalize(), w = n.clone().cross(u);
  list.sort((a, b) => Math.atan2(a.clone().sub(centre).dot(w), a.clone().sub(centre).dot(u)) - Math.atan2(b.clone().sub(centre).dot(w), b.clone().sub(centre).dot(u)));
  for (let i = 1; i + 1 < list.length; i++) for (const q of [list[0], list[i], list[i + 1]]) position.push(q.x, q.y, q.z * stretch);
 });
 const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.computeVertexNormals(); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
 return geometry;
}

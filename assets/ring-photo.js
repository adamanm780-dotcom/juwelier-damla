/** Photo mode for the Damla ring viewers: a progressive path tracer.
 * As soon as the view is at rest, the rings are rendered the way light actually travels: metal reflects the other
 * ring, its own bore and the floor; diamonds refract, disperse and show their setting; soft shadows and the golden
 * light the metal throws onto the floor come out of the same simulation. The result fades in over the live view.
 * Same studio light, alloys, finishes and camera curve as the live view. Geometry: ring-bvh.js (worker). */
import * as THREE from 'three';
import {ALLOY_GRADE} from './ring-optics.js?v=20261130-look1';

const W = 2048, MAX_MATERIALS = 64;
const vertexShader = `precision highp float; in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const traceShader = `precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube; precision highp sampler2DArray;
layout(location = 0) out vec4 outObject; layout(location = 1) out vec4 outFloor; layout(location = 2) out vec4 outTint;
uniform sampler2D nodes, tris, attrs, prevObject, prevFloor, prevTint; uniform samplerCube envMetal, envGem; uniform sampler2DArray finishMaps, reliefMaps;
uniform vec4 mA[${MAX_MATERIALS}], mB[${MAX_MATERIALS}], mC[${MAX_MATERIALS}], mD[${MAX_MATERIALS}];
uniform mat4 camWorld; uniform vec2 tanFov, size; uniform float focus, aperture, floorY, floorAlbedo, floorGloss, polish; uniform vec3 irradiance, floorCentre; uniform mat3 gemRotation;
uniform int frame, hasScene;
const float PI = 3.14159265;
uint seed;
uint pcg(){ seed = seed * 747796405u + 2891336453u; uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u; return (w >> 22u) ^ w; }
// Owen-scrambled (0,2) Sobol pairs for the first dimensions (clean convergence), plain random numbers after that.
uint pixelSeed, dim, sampleIndex;
uint rev(uint x){ x = (x << 16u) | (x >> 16u); x = ((x & 0x00ff00ffu) << 8u) | ((x & 0xff00ff00u) >> 8u); x = ((x & 0x0f0f0f0fu) << 4u) | ((x & 0xf0f0f0f0u) >> 4u); x = ((x & 0x33333333u) << 2u) | ((x & 0xccccccccu) >> 2u); return ((x & 0x55555555u) << 1u) | ((x & 0xaaaaaaaau) >> 1u); }
uint lk(uint x, uint s){ x += s; x ^= x * 0x6c50b47cu; x ^= x * 0xb82f1e52u; x ^= x * 0xc7afe638u; x ^= x * 0x8d22f6e6u; return x; }
uint mixSeed(uint a, uint b){ uint h = a ^ (b * 0x9e3779b9u); h ^= h >> 16u; h *= 0x7feb352du; h ^= h >> 15u; h *= 0x846ca68bu; return h ^ (h >> 16u); }
vec2 rnd2(){
 if(dim > 20u) { float a = float(pcg()) * 2.3283064e-10; return vec2(a, float(pcg()) * 2.3283064e-10); }
 uint s = mixSeed(pixelSeed, dim++), i = rev(lk(rev(sampleIndex), s)), y = 0u, v = 0x80000000u;
 for(int k = 0; k < 32; k++){ uint bit = (i >> uint(k)) & 1u; if(bit == 1u) y ^= v; v ^= v >> 1u; }
 uint x = rev(lk(i, mixSeed(s, 1u))); y = rev(lk(rev(y), mixSeed(s, 2u)));
 return vec2(float(x), float(y)) * 2.3283064e-10;
}
float rnd(){ return rnd2().x; }
ivec2 at(int i){ return ivec2(i & ${W - 1}, i >> 11); }
float boxHit(vec3 lo, vec3 hi, vec3 o, vec3 inv, float best){
 vec3 a = (lo - o) * inv, b = (hi - o) * inv, mn = min(a, b), mx = max(a, b);
 float n = max(max(mn.x, mn.y), mn.z), f = min(min(mx.x, mx.y), mx.z) * 1.00001 + 1e-6;
 return f >= max(n, 0.0) && n < best ? n : 1e30;
}
bool triHit(int id, vec3 o, vec3 d, bool gemOnly, inout float t, inout vec2 bary){
 vec4 E = texelFetch(tris, at(id * 3 + 1), 0);  vec3 v0 = texelFetch(tris, at(id * 3), 0).xyz, e1 = E.xyz, e2 = texelFetch(tris, at(id * 3 + 2), 0).xyz;
 vec3 p = cross(d, e2); float det = dot(e1, p); if(abs(det) < 1e-12) return false;
 float inv = 1.0 / det; vec3 s = o - v0; float u = dot(s, p) * inv; if(u < 0.0 || u > 1.0) return false;
 vec3 q = cross(s, e1); float v = dot(d, q) * inv; if(v < 0.0 || u + v > 1.0) return false;
 float tt = dot(e2, q) * inv; if(tt <= 1e-5 || tt >= t || (gemOnly && E.w < .5)) return false;
 t = tt; bary = vec2(u, v); return true;
}
int intersect(vec3 o, vec3 d, bool gemOnly, out float t, out vec2 bary){
 t = 1e30; bary = vec2(0.0); int hit = -1; if(hasScene == 0) return hit;
 vec3 inv = 1.0 / (d + vec3(equal(d, vec3(0.0))) * 1e-9);
 int stack[36]; int sp = 0, node = 0;
 for(int i = 0; i < 700; i++){
  if(node < 0){
   int first = (-node) >> 4, n = (-node) & 15;
   for(int k = 0; k < n; k++) if(triHit(first + k, o, d, gemOnly, t, bary)) hit = first + k;
   if(sp == 0) break;
   node = stack[--sp]; continue;
  }
  vec4 a = texelFetch(nodes, at(node * 4), 0), b = texelFetch(nodes, at(node * 4 + 1), 0);
  float tl = boxHit(a.xyz, b.xyz, o, inv, t), tr = boxHit(texelFetch(nodes, at(node * 4 + 2), 0).xyz, texelFetch(nodes, at(node * 4 + 3), 0).xyz, o, inv, t);
  int L = int(a.w), R = int(b.w); bool leftFirst = tl <= tr; float nearT = min(tl, tr), farT = max(tl, tr);
  if(nearT > 1e29){ if(sp == 0) break; node = stack[--sp]; continue; }
  node = leftFirst ? L : R; if(farT < 1e29 && sp < 36) stack[sp++] = leftFirst ? R : L;
 }
 return hit;
}
vec3 unoct(vec2 e){ vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if(n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0); return normalize(n); }
void basis(vec3 n, out vec3 t, out vec3 b){ float s = n.z >= 0.0 ? 1.0 : -1.0, a = -1.0 / (s + n.z), c = n.x * n.y * a; t = vec3(1.0 + s * n.x * n.x * a, s * c, -s * n.x); b = vec3(c, s + n.y * n.y * a, -n.y); }
vec3 cosineDir(vec3 n){ vec2 u = rnd2(); float r = sqrt(u.x), p = 2.0 * PI * u.y; vec3 t, b; basis(n, t, b); return normalize(t * r * cos(p) + b * r * sin(p) + n * sqrt(max(0.0, 1.0 - u.x))); }
// Visible GGX normals (Heitz 2018), local frame with z along the normal.
vec3 ggxVndf(vec3 v, vec2 a, vec2 u){
 vec3 vh = normalize(vec3(a * v.xy, v.z)); float l = dot(vh.xy, vh.xy);
 vec3 t1 = l > 1e-12 ? vec3(-vh.y, vh.x, 0.0) / sqrt(l) : vec3(1.0, 0.0, 0.0), t2 = cross(vh, t1);
 float r = sqrt(u.x), phi = 2.0 * PI * u.y, p1 = r * cos(phi), p2 = r * sin(phi), s = .5 * (1.0 + vh.z);
 p2 = (1.0 - s) * sqrt(max(0.0, 1.0 - p1 * p1)) + s * p2;
 vec3 nh = p1 * t1 + p2 * t2 + sqrt(max(0.0, 1.0 - p1 * p1 - p2 * p2)) * vh;
 return normalize(vec3(a * nh.xy, max(1e-6, nh.z)));
}
float lambda(vec3 w, vec2 a){ vec2 k = a * w.xy; return .5 * (sqrt(1.0 + dot(k, k) / max(w.z * w.z, 1e-9)) - 1.0); }
float dielectric(float ci, float eta, out float ct){
 float s2 = eta * eta * (1.0 - ci * ci); if(s2 >= 1.0){ ct = 0.0; return 1.0; } ct = sqrt(1.0 - s2);
 float rs = (eta * ci - ct) / (eta * ci + ct), rp = (eta * ct - ci) / (eta * ct + ci); return .5 * (rs * rs + rp * rp);
}
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 floorSky(vec3 d){ return textureLod(envMetal, d, 5.0).rgb * .75 + 2.6 * exp(9.0 * (dot(d, normalize(vec3(-.08, .86, -.5))) - 1.0)); }
vec3 gemSky(vec3 d){ return texture(envGem, normalize(gemRotation * d)).rgb; }

float cell(vec2 p, float period){ p.x = mod(p.x, period); vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z) * 2.0 - 1.0; }
float wave(vec2 p, float period){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cell(i, period), cell(i + vec2(1.0, 0.0), period), f.x), mix(cell(i + vec2(0.0, 1.0), period), cell(i + vec2(1.0, 1.0), period), f.x), f.y); }
void main(){
 ivec2 px = ivec2(gl_FragCoord.xy);
 seed = uint(px.x) + uint(px.y) * 4096u; pcg(); pixelSeed = mixSeed(seed, 77u); dim = 0u; sampleIndex = uint(frame); seed ^= uint(frame) * 2654435761u; pcg(); pcg();
 vec4 previous = texelFetch(prevObject, px, 0), previousFloor = texelFetch(prevFloor, px, 0);
 // Open floor is smooth and empty background is blank: after the first passes they need far fewer paths.
 int count = frame;
 if(frame >= 24 && previous.a == 0.0){ int every = previousFloor.a > 0.0 ? 2 : 16; if((frame - 24) % every != 0){ outObject = previous; outFloor = previousFloor; outTint = texelFetch(prevTint, px, 0); return; } count = 24 + (frame - 24) / every; sampleIndex = uint(count); }
 // Pixel filter: Gaussian (sigma .46 px), then a thin lens focused on the rings.
 vec2 g = rnd2(); vec2 jitter = min(1.6, .46 * sqrt(-2.0 * log(max(1e-6, g.x)))) * vec2(cos(2.0 * PI * g.y), sin(2.0 * PI * g.y));
 vec2 ndc = (gl_FragCoord.xy + jitter) / size * 2.0 - 1.0;
 vec2 lens = rnd2(); lens = aperture * sqrt(lens.x) * vec2(cos(2.0 * PI * lens.y), sin(2.0 * PI * lens.y));
 vec3 o = (camWorld * vec4(lens, 0.0, 1.0)).xyz, d = normalize(mat3(camWorld) * (vec3(ndc * tanFov, -1.0) * focus - vec3(lens, 0.0)));

 vec3 light = vec3(0.0), through = vec3(1.0); vec3 tint = vec3(1.0); bool floorShade = false, covered = false, floorPath = false, glossy = false, viaGem = false, leaving = false, direct = false;
 float blur = 0.0; int metalBounces = 0, gemBounces = 0, floorBounces = 0; 
 bool inGem = false; vec3 gemAxis = vec3(0.0), gemAbsorb = vec3(0.0), gemIor = vec3(1.0), chosenO = vec3(0.0), chosenD = vec3(0.0), chosenW = vec3(0.0); float total = 0.0; int bounce = -1, facets = 0;
 for(int step_ = 0; step_ < 72; step_++){
  float t; vec2 bary; int id = intersect(o, d, inGem, t, bary);
  if(inGem){
   bool leave = id < 0;
   if(!leave){
    vec3 m = normalize(cross(texelFetch(tris, at(id * 3 + 1), 0).xyz, texelFetch(tris, at(id * 3 + 2), 0).xyz)); if(dot(m, d) < 0.0) m = -m;
    o += d * t; through *= exp(-gemAbsorb * t);
    float co = min(1.0, dot(d, m)), cx, R = dielectric(co, gemIor.g, cx);
    if(R < 1.0){
     vec3 exitG = normalize(d * gemIor.g + m * (cx - gemIor.g * co)), w = through * (1.0 - R);
     if(dot(m, gemAxis) > -.05 || luma(w) < .02){
      float cl, ch; dielectric(co, gemIor.r, cl); dielectric(co, gemIor.b, ch);
      vec3 exitR = normalize(d * gemIor.r + m * (cl - gemIor.r * co)), exitB = ch > 0.0 ? normalize(d * gemIor.b + m * (ch - gemIor.b * co)) : exitG;
      light += w * vec3(gemSky(exitR).r, gemSky(exitG).g, gemSky(exitB).b);
     } else { float lw = luma(w); total += lw; if(rnd() * total < lw){ chosenO = o + m * 2e-4; chosenD = exitG; chosenW = w / lw; } }
    }
    through *= R; d = reflect(d, m); o -= m * 2e-4; leave = ++facets > 13 || max(through.r, max(through.g, through.b)) < .01;
   }
   if(!leave) continue;
   light += through * gemSky(d) * .25; inGem = false; if(total <= 0.0) break;
   through = chosenW * total; o = chosenO; d = chosenD; leaving = true; continue;
  }
  bounce++;
  // Floor: a matte sweep. Seen directly it only catches shadow and bounced light; in reflections it fades into the studio.
  float tf = d.y < -1e-5 ? (floorY - o.y) / d.y : -1.0;
  if(!viaGem && tf > 1e-4 && (id < 0 || tf < t)){
   vec3 hit = o + d * tf; float far = smoothstep(26.0, 80.0, length(hit.xz - floorCentre.xz));
   if(bounce == 0){
    floorPath = true; floorBounces++;
    if(rnd() < far){ light = irradiance; break; }
    float f = .04 + .96 * pow(1.0 - clamp(-d.y, 0.0, 1.0), 5.0);
    if(rnd() < floorGloss * (f + .1)){ glossy = true; vec2 s = (rnd2() + rnd2() - 1.0) * .07; d = reflect(d, normalize(vec3(s.x, 1.0, s.y))); if(d.y <= 0.0){ light = irradiance; break; } }
    else { d = cosineDir(vec3(0.0, 1.0, 0.0)); blur = 5.0; }
    o = hit + vec3(0.0, 1e-3, 0.0); continue;
   }
   vec3 seen = textureLod(envMetal, d, blur).rgb;
   if(floorBounces > 0 || far > .98){ light += through * seen; break; }
   floorBounces++; through *= seen; floorShade = true; d = cosineDir(vec3(0.0, 1.0, 0.0)); o = hit + vec3(0.0, 1e-3, 0.0); continue;
  }
  if(id < 0){
   if(bounce == 0) break;
   // A glossy floor reflection of the empty studio belongs to the floor's base tone; only the rings show in it.
   if(floorShade) light += through;
   else if(floorPath && metalBounces + gemBounces == 0) light = glossy ? irradiance : floorSky(d);
   else light = light + through * (viaGem ? gemSky(d) : textureLod(envMetal, d, blur).rgb);
   break;
  }
  if(floorShade){ light += through * .28; break; }
  if(bounce == 0) covered = true;
  
  vec4 T0 = texelFetch(tris, at(id * 3), 0); vec3 e1 = texelFetch(tris, at(id * 3 + 1), 0).xyz, e2 = texelFetch(tris, at(id * 3 + 2), 0).xyz;
  int mat = int(T0.w + .5); vec4 A = mA[mat], B = mB[mat], C = mC[mat], D = mD[mat];
  vec3 p = o + d * t, ng = normalize(cross(e1, e2));
  if(bounce == 0) direct = A.w > 1.5;
  if(A.w > 1.5 && A.w < 2.5){
   // Gem: flat facets, exact refraction. A = absorption per mm, B.x = ior, B.y = dispersion. One unbranched path bounces
   // through the stone; every exit adds its share (colours split there), so facets stay crisp and free of noise.
   // Of the exits through the pavilion one is followed into the scene: the setting and the band show through the stone.
   if(++gemBounces > 3){ light += through * gemSky(d) * .5; break; }
   gemAxis = unoct(texelFetch(attrs, at(id * 3), 0).zw); gemAbsorb = A.rgb; gemIor = vec3(B.x - B.y * .8, B.x, B.x + B.y * 1.2);
   vec3 n = dot(ng, d) < 0.0 ? ng : -ng; float ci = min(1.0, dot(-d, n)), ct, F = dielectric(ci, 1.0 / B.x, ct);
   light += through * F * gemSky(reflect(d, n)); viaGem = true; inGem = true; facets = 0; total = 0.0;
   through *= 1.0 - F; d = normalize(d / B.x + n * (ci / B.x - ct)); o = p - n * 2e-4; continue;
  }
  vec4 a0 = texelFetch(attrs, at(id * 3), 0), a1 = texelFetch(attrs, at(id * 3 + 1), 0), a2 = texelFetch(attrs, at(id * 3 + 2), 0);
  float w0 = 1.0 - bary.x - bary.y; vec3 n = normalize(unoct(a0.xy) * w0 + unoct(a1.xy) * bary.x + unoct(a2.xy) * bary.y); vec2 uv = a0.zw * w0 + a1.zw * bary.x + a2.zw * bary.y;
    vec2 du = a1.zw - a0.zw, dv = a2.zw - a0.zw; float duv = du.x * dv.y - du.y * dv.x, side = dot(ng, n) < 0.0 ? -1.0 : 1.0;
  vec3 T = abs(duv) > 1e-12 ? (e1 * dv.y - e2 * du.y) / duv : vec3(0.0), Bt;
  if(dot(T, T) > 1e-12){ T = normalize(T - n * dot(n, T)); Bt = cross(n, T) * sign(duv) * side; } else basis(n, T, Bt);
  ng *= side; bool away = dot(ng, d) > 0.0; if(away){ ng = -ng; n = -n; }
  float rough = B.x, occl = 1.0; vec3 f0 = A.rgb;
  // Light leaving a stone into its seat: the metal there touches or overlaps the pavilion, so it is seen as a dim tinted glow.
  if(leaving && (away || t < .3)){ light += through * f0 * (.12 + .35 * gemSky(reflect(d, n))); break; }
  leaving = false;
  if(B.z >= 0.0){
   bool relief = B.z > 99.5; vec4 m = relief ? texture(reliefMaps, vec3(uv, B.z - 100.0)) : texture(finishMaps, vec3(uv * C.xy, B.z));
   if(relief && (away || rnd() > m.a)){ o = p + d * 1e-3; continue; }
   if(relief) occl = mix(1.0, .5, m.a);
   // A second, finer layer of hairlines at an unrelated scale hides the repeat of the tile.
   if(!relief && B.y > 0.0) m.rgb = mix(m.rgb, texture(finishMaps, vec3(uv * floor(C.xy * 1.62 + .5) + .37, B.z)).rgb, .5);
   rough *= m.b; vec2 s = (m.rg * 2.0 - 1.0) * B.w; n = normalize(T * s.x + Bt * s.y + n * sqrt(max(.05, 1.0 - dot(m.rg * 2.0 - 1.0, m.rg * 2.0 - 1.0)))); T = normalize(T - n * dot(n, T)); Bt = cross(n, T);
  }
  else if(dot(T, T) > 0.0 && abs(duv) > 1e-12){
   // Hand polish: reflections wander by a fraction of a degree, with hairlines along the polishing direction.
   vec2 m = uv * vec2(60.0, 14.0), a = m * vec2(.4, .7), b = m * 1.7, off = vec2(0.0, 31.7);
   vec2 w = (vec2(wave(a, 24.0), wave(a + off, 24.0)) * .007 + vec2(wave(b, 102.0), wave(b + off, 102.0)) * .0028 + vec2(0.0, wave(m * vec2(.5, 62.0), 30.0)) * .006) * polish;
   n = normalize(n + T * w.x + Bt * w.y);
  }
  if(A.w > 2.5){
   // Opaque black stone: polished dielectric over a dark body.
   d = reflect(d, ng); through *= mix(vec3(.01), vec3(1.0), .17 + .83 * pow(1.0 - clamp(dot(d, ng), 0.0, 1.0), 5.0)); o = p + ng * 1e-3; viaGem = true; if(++metalBounces > 6) break;
   continue;
  }
  // Deep inside a bore light would creep along the wall for dozens of reflections; from the fifth on it reads the soft studio.
  if(++metalBounces > 4){ light += through * textureLod(envMetal, d, 4.5).rgb; break; }
  if(metalBounces == 1 && gemBounces == 0 && !floorPath && C.z > 0.0) tint = A.rgb / max(A.r, max(A.g, A.b));
  // Light that has already bounced off the metal keeps less of its colour: a deep bore stays the colour of the alloy.
  if(metalBounces > 1) f0 = mix(f0, vec3(max(f0.r, max(f0.g, f0.b))), .6);
  // Anisotropic finishes scatter across the tool marks.
  float cr = cos(C.w), sr = sin(C.w); vec3 X = T * cr + Bt * sr, Y = cross(n, X);
  vec2 alpha = vec2(max(.0004, rough * rough)); if(B.y > 0.0) alpha.x = max(alpha.x, B.y * B.y * .24);
  vec3 v = vec3(dot(-d, X), dot(-d, Y), dot(-d, n)); if(v.z < .02){ v.z = .02; v = normalize(v); }
  vec3 h = ggxVndf(v, alpha, rnd2()), l = reflect(-v, h); if(l.z <= 0.0) l.z = .002 - l.z;
  float lv = lambda(v, alpha), G = (1.0 + lv) / (1.0 + lv + lambda(l, alpha)), mu = clamp(dot(v, h), 0.0, 1.0);
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - mu, 5.0) * mix(vec3(1.0), f0, .12);
  F -= (f0 + (1.0 - f0) * .462664) * (1.0 - D.xyz) * 17.6479 * mu * pow(1.0 - mu, 6.0);
  // Wide lobes read a prefiltered studio: the same light with a fraction of the noise.
  blur = max(blur - 2.0, clamp(log2(min(alpha.x, alpha.y) * 180.0), 0.0, 4.5));
  through *= max(F, 0.0) * mix(1.0, G, .7) * occl * (metalBounces == 1 ? D.w : 1.0);
  d = normalize(X * l.x + Y * l.y + n * l.z); float below = dot(d, ng); if(below <= .004) d = normalize(d + ng * (.008 - below));
  o = p + ng * 1e-3;
  if(bounce > 6){ float keep = clamp(max(through.r, max(through.g, through.b)), .05, 1.0); if(rnd() > keep) break; through /= keep; }
 }
 float peak = max(light.r, max(light.g, light.b)), cap = viaGem ? (metalBounces > 0 && !direct ? 4.0 : 16.0) : 12.0; if(peak > cap) light *= cap / peak;
 if(any(isnan(light)) || any(isinf(light))) light = vec3(0.0);
 vec4 object = covered ? vec4(light, 1.0) : vec4(0.0), ground = !covered && floorPath ? vec4(min(light / irradiance, vec3(4.0)), 1.0) : vec4(0.0);
 float k = 1.0 / float(count + 1);
 vec4 tintSample = covered ? vec4(tint, 1.0) : vec4(0.0);
 outObject = mix(previous, object, k); outFloor = mix(previousFloor, ground, k); outTint = mix(texelFetch(prevTint, px, 0), tintSample, k);
 if(frame == 0){ outObject = object; outFloor = ground; outTint = tintSample; }
}`;

const irradianceShader = `precision highp float; precision highp samplerCube; layout(location = 0) out vec4 color; uniform samplerCube env;
void main(){ vec3 sum = vec3(0.0); const int N = 4096; for(int i = 0; i < N; i++){ float u = (float(i) + .5) / float(N), p = float(i) * 2.39996323, r = sqrt(u); vec3 d = vec3(r * cos(p), sqrt(1.0 - u), r * sin(p)); sum += textureLod(env, d, 0.0).rgb * .75 + 2.6 * exp(9.0 * (dot(d, normalize(vec3(-.08, .86, -.5))) - 1.0)); } color = vec4(sum / float(N), 1.0); }`;

const bloomShader = `precision highp float; layout(location = 0) out vec4 color; uniform sampler2D map; uniform vec2 texel; uniform int mode; uniform float threshold;
void main(){ vec3 s = vec3(0.0);
 if(mode == 0){ for(int y = 0; y < 4; y++) for(int x = 0; x < 4; x++){ vec3 c = texelFetch(map, ivec2(gl_FragCoord.xy) * 4 + ivec2(x, y), 0).rgb; float p = max(c.r, max(c.g, c.b)); s += min(c * max(0.0, p - threshold) / max(p, 1e-4), vec3(6.0)); } s /= 16.0; }
 else { vec2 d = mode == 1 ? vec2(texel.x, 0.0) : vec2(0.0, texel.y); float w = 0.0; for(int i = -12; i <= 12; i++){ float k = exp(-float(i * i) / 50.0); s += texture(map, gl_FragCoord.xy * texel + d * float(i)).rgb * k; w += k; } s /= w; }
 color = vec4(s, 1.0); }`;
// Display: camera curve on the rings, halation around hot highlights, floor as premultiplied shadow/light over the page background.
const displayShader = `precision highp float; layout(location = 0) out vec4 color; uniform sampler2D objectMap, floorMap, bloomMap, tintMap; uniform vec2 scale, photoSize; uniform int reach; uniform float opacity, bloom, grain, toneMappingExposure; uniform vec3 background;
#define saturate(a) clamp(a, 0.0, 1.0)
CAMERA_CURVE
vec3 encode(vec3 c){ return mix(pow(max(c, 0.0), vec3(.41666)) * 1.055 - .055, c * 12.92, vec3(lessThanEqual(c, vec3(.0031308)))); }
${ALLOY_GRADE}
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 tap(sampler2D map, vec2 p){ p -= .5; ivec2 i = ivec2(floor(p)), m = ivec2(photoSize) - 1; vec2 f = p - floor(p); return mix(mix(texelFetch(map, clamp(i, ivec2(0), m), 0), texelFetch(map, clamp(i + ivec2(1, 0), ivec2(0), m), 0), f.x), mix(texelFetch(map, clamp(i + ivec2(0, 1), ivec2(0), m), 0), texelFetch(map, clamp(i + 1, ivec2(0), m), 0), f.x), f.y); }
void main(){
 vec2 uv = gl_FragCoord.xy * scale, at = uv * photoSize; vec4 object = tap(objectMap, at), ground = tap(floorMap, at);
 // The floor is smooth: average it over a small window that respects brightness steps (contact line).
 if(ground.a > 1e-3){ vec3 c = vec3(0.0), f; float l = 0.0, w = 0.0; ivec2 q = ivec2(at);
  for(int y = -2; y <= 2; y++) for(int x = -2; x <= 2; x++){ vec4 s = texelFetch(floorMap, q + ivec2(x, y), 0); l += dot(s.rgb, vec3(.333)); w += s.a; } l /= max(w, 1e-4); w = 0.0;
  for(int y = -4; y <= 4; y++) for(int x = -4; x <= 4; x++){ vec4 s = texelFetch(floorMap, q + ivec2(x, y) * reach, 0); if(s.a < .02) continue; float e = (dot(s.rgb, vec3(.333)) / s.a - l) * 9.0; float k = s.a * exp(-float(x * x + y * y) / 10.0 - e * e); c += s.rgb / s.a * k; w += k; }
  if(w > 0.0) ground.rgb = c / w * ground.a; } vec3 glow = texture(bloomMap, uv).rgb * bloom;
 vec3 rgb = vec3(0.0);
 if(object.a > 1e-4){ vec3 c = CustomToneMapping(object.rgb / object.a + glow); vec4 t = tap(tintMap, at); c *= alloyGrade(t.rgb / max(t.a, 1e-4), max(c.r, max(c.g, c.b))); rgb = encode(saturate(c)); }
 rgb = saturate(rgb + (hash(gl_FragCoord.xy) - .5) * grain) * object.a; float a = object.a;
 // Floor light relative to the open floor: below 1 it darkens the page background, above 1 it glows.
 if(ground.a > 1e-4){ vec3 r = max(ground.rgb / ground.a, 0.0); float gl = dot(r, vec3(.2126, .7152, .0722)); r *= pow(clamp(gl, .02, 1.0), 1.35); r = mix(r, vec3(1.0), smoothstep(.8, 1.0, gl) * (1.0 - smoothstep(1.0, 1.12, gl))); r = pow(r, vec3(.4545)); float gr = dot(r, vec3(.2126, .7152, .0722)); r = mix(vec3(gr), r, .3); r = min(r, vec3(1.0)) * mix(vec3(1.0), vec3(.93, .95, 1.14), 1.0 - min(gr, 1.0)); float lo = min(1.0, min(r.r, min(r.g, r.b))); a += ground.a * (1.0 - lo); rgb += ground.a * (r - lo) * background; }
 rgb += encode(glow) * .07 * (1.0 - object.a);
 color = vec4(min(rgb, vec3(1.0)), min(a, 1.0)) * opacity;
}`;

const sessionStorageGet = key => { try { return sessionStorage.getItem(key); } catch { return null; } };
const oct = n => { const s = 1 / (Math.abs(n.x) + Math.abs(n.y) + Math.abs(n.z)); let u = n.x * s, v = n.y * s; if (n.z < 0) { const t = u; u = (1 - Math.abs(v)) * (t >= 0 ? 1 : -1); v = (1 - Math.abs(t)) * (v >= 0 ? 1 : -1); } return [u, v]; };
const floatTexture = data => { const t = new THREE.DataTexture(data, W, data.length / 4 / W, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
const passMaterial = (fragmentShader, uniforms, extra = {}) => new THREE.RawShaderMaterial({glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, {value}])), depthTest: false, depthWrite: false, toneMapped: false, ...extra});

export class RingPhoto {
 /** background: sRGB colour of the page behind the canvas; aperture in mm. */
 constructor(renderer, studio, {background = 0xf7f6f3, maxSamples = 640, aperture = .02, bloom = .02} = {}) {
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  const full = !!gl.getExtension('EXT_color_buffer_float'), small = matchMedia('(pointer: coarse)').matches; this.type = full ? THREE.FloatType : THREE.HalfFloatType;
  this.supported = renderer.capabilities.isWebGL2 !== false && (full || !!gl.getExtension('EXT_color_buffer_half_float')) && !sessionStorageGet('damla-photo-off') && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096 && !/swiftshader|llvmpipe|basic render/i.test(name);
  Object.assign(this, {renderer, maxSamples: !full ? 140 : small ? 260 : maxSamples, maxPixels: small ? 9e5 : 2.6e6, aperture, samples: 0, generation: 0, sceneReady: false, tiles: small ? 14 : 4, tile: 0, ready: false});
  if (!this.supported) return;
  this.scene = new THREE.Scene(); this.camera = new THREE.Camera(); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
  const vectors = () => Array.from({length: MAX_MATERIALS}, () => new THREE.Vector4());
  this.trace = passMaterial(traceShader, {nodes: null, tris: null, attrs: null, prevObject: null, prevFloor: null, prevTint: null, envMetal: null, envGem: null, finishMaps: null, reliefMaps: null,
   mA: vectors(), mB: vectors(), mC: vectors(), mD: vectors(), camWorld: new THREE.Matrix4(), tanFov: new THREE.Vector2(), size: new THREE.Vector2(), focus: 80, aperture, floorY: 0, floorAlbedo: .68, floorGloss: .35, polish: .4,
   irradiance: new THREE.Vector3(1, 1, 1), gemRotation: new THREE.Matrix3(), frame: 0, hasScene: 0, floorCentre: new THREE.Vector3()});
  const curve = THREE.ShaderChunk.tonemapping_pars_fragment.match(/vec3 CustomToneMapping\( vec3 color \) \{[\s\S]*?\n\}/)?.[0] || 'vec3 CustomToneMapping(vec3 c){ return c; }';
  // Crossfade: the live view underneath is scaled by (1 - opacity), independent of the photo's own alpha.
  this.display = passMaterial(displayShader.replace('CAMERA_CURVE', () => curve), {objectMap: null, floorMap: null, bloomMap: null, tintMap: null, scale: new THREE.Vector2(), photoSize: new THREE.Vector2(1, 1), reach: 1, opacity: 1, bloom, grain: .012, background: new THREE.Vector3(), toneMappingExposure: renderer.toneMappingExposure},
   {transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendAlpha: 0});
  this.display.uniforms.background.value.set((background >> 16 & 255) / 255, (background >> 8 & 255) / 255, (background & 255) / 255);
  this.bright = passMaterial(bloomShader, {map: null, texel: new THREE.Vector2(), mode: 0, threshold: 1.3});
  this.setStudio(studio);
  try { this.startWorker(); } catch { this.supported = false; return; }
  this.quad.material = this.trace;
  renderer.compileAsync(this.scene, this.camera).then(() => { this.ready = true; }, error => { console.warn('Fotomodus:', error); this.supported = false; });
 }
 startWorker() {
  this.worker?.terminate(); this.building = false;
  this.worker = new Worker(new URL('./ring-bvh.js?v=20261130-look1', import.meta.url), {type: 'module'});
  this.worker.onmessage = e => { this.building = false; this.receive(e.data); }; this.worker.onerror = e => { console.warn('Fotomodus:', e.message); this.supported = false; };
 }
 setStudio(studio) {
  const u = this.trace.uniforms; u.envMetal.value = studio.sharp; u.envGem.value = studio.diamond;
  const target = new THREE.WebGLRenderTarget(1, 1, {type: this.type, depthBuffer: false}), material = passMaterial(irradianceShader, {env: studio.sharp}), half = this.type === THREE.HalfFloatType, raw = half ? new Uint16Array(4) : new Float32Array(4);
  this.pass(material, target); this.renderer.readRenderTargetPixels(target, 0, 0, 1, 1, raw); const out = half ? Array.from(raw, THREE.DataUtils.fromHalfFloat) : raw; target.dispose(); material.dispose(); u.irradiance.value.set(out[0], out[1], out[2]);
 }
 pass(material, target, scissor = null) {
  const r = this.renderer, before = r.getRenderTarget(), auto = r.autoClear; r.autoClear = false; this.quad.material = material;
  if (target) { target.scissorTest = !!scissor; if (scissor) target.scissor.set(...scissor); }
  r.setRenderTarget(target); r.render(this.scene, this.camera); r.setRenderTarget(before); r.autoClear = auto;
 }
 /** Forget the scene (geometry or pose changed). */
 invalidate() { this.generation++; this.sceneReady = false; this.requested = false; this.samples = 0; this.tile = 0; }
 /** Same scene, new camera. */
 restart() { this.samples = 0; this.tile = 0; }
 /** Collect every visible mesh below `root` in world space and build the hierarchy in the worker. */
 request(root, floorY = 0) {
  if (!this.supported || this.requested) return; this.requested = true;
  root.updateMatrixWorld(true);
  const meshes = []; let total = 0;
  root.traverseVisible(o => { if (!o.isMesh || o.userData.contactShadow) return; meshes.push(o); total += Math.floor((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); });
  const positions = new Float32Array(total * 9), normals = new Float32Array(total * 9), uvs = new Float32Array(total * 6), materials = new Uint16Array(total);
  const table = [], keys = new Map(), finishes = new Map(), reliefs = new Map();
  const layer = (map, normal, rough, alpha) => { if (!map.has(normal.image)) map.set(normal.image, {index: map.size, normal: normal.image, rough: rough?.image, alpha: alpha?.image}); return map.get(normal.image).index; };
  const register = (m, mesh) => {
   const scale = mesh.getWorldScale(new THREE.Vector3()), gemScale = Math.max(1e-4, Math.min(scale.x, scale.y, scale.z)), optics = m.userData.ringOptics;
   let row;
   if (m.isShaderMaterial) { const u = m.uniforms, a = u.absorption.value; row = {A: [a.x / gemScale, a.y / gemScale, a.z / gemScale, 2], B: [u.ior.value, u.dispersion.value * 1.35, -1, 0], C: [1, 1, 0, 0], D: [1, 1, 1, 0]}; }
   else if (m.metalness < .5) row = {A: [0, 0, 0, 3], B: [m.roughness, 0, -1, 0], C: [1, 1, 0, 0], D: [1, 1, 1, 0]};
   else {
    const f82 = optics?.uF82.value || m.userData.f82 || new THREE.Vector3(1, 1, 1), texture = m.alphaMap ? 100 + layer(reliefs, m.normalMap, m.roughnessMap, m.alphaMap) : m.normalMap ? layer(finishes, m.normalMap, m.roughnessMap) : -1;
    row = {A: [m.color.r, m.color.g, m.color.b, 1], B: [m.roughness, m.anisotropy || 0, texture, m.normalScale.x * (m.anisotropy ? 1.5 : 1)], C: [m.normalMap?.repeat.x || 1, m.normalMap?.repeat.y || 1, optics?.uChroma.value || 0, m.anisotropyRotation || 0], D: [f82.x, f82.y, f82.z, m.envMapIntensity ?? 1]}; if (m.userData.photo) { row.B[0] = m.userData.photo.roughness; row.B[3] = m.userData.photo.normal * (m.anisotropy ? 1.5 : 1); }
   }
   // Equal looks share one slot: a halo has dozens of stones and beads, but only a few materials.
   const key = JSON.stringify(row, (_, x) => typeof x === 'number' ? Number(x.toPrecision(3)) : x); if (keys.has(key)) return keys.get(key);
   const id = Math.min(table.length, MAX_MATERIALS - 1); if (table.length < MAX_MATERIALS) table.push(row); keys.set(key, id); return id;
  };
  const v = new THREE.Vector3(), matrix = new THREE.Matrix4(), instance = new THREE.Matrix4(), normalMatrix = new THREE.Matrix3(); let tri = 0;
  for (const mesh of meshes) {
   const geo = mesh.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, idx = geo.index, count = Math.floor((idx ? idx.count : pos.count) / 3) * 3;
   const list = Array.isArray(mesh.material) ? mesh.material : null, single = list ? 0 : register(mesh.material, mesh), perTriangle = list ? new Uint16Array(count / 3) : null;
   if (list) for (const g of geo.groups) perTriangle.fill(register(list[g.materialIndex], mesh), g.start / 3, (g.start + g.count) / 3);
   for (let k = 0; k < (mesh.isInstancedMesh ? mesh.count : 1); k++) {
    if (mesh.isInstancedMesh) { mesh.getMatrixAt(k, instance); matrix.multiplyMatrices(mesh.matrixWorld, instance); } else matrix.copy(mesh.matrixWorld);
    normalMatrix.getNormalMatrix(matrix);
    const axis = !list && mesh.material.isShaderMaterial ? oct(v.set(0, 1, 0).applyMatrix3(normalMatrix).normalize()) : null;
    for (let i = 0; i < count; i += 3, tri++) {
     for (let c = 0; c < 3; c++) {
      const j = idx ? idx.getX(i + c) : i + c, o = tri * 9 + c * 3; v.fromBufferAttribute(pos, j).applyMatrix4(matrix); positions[o] = v.x; positions[o + 1] = v.y; positions[o + 2] = v.z;
      if (nor) { v.fromBufferAttribute(nor, j).applyMatrix3(normalMatrix).normalize(); normals[o] = v.x; normals[o + 1] = v.y; normals[o + 2] = v.z; }
      if (axis) { uvs[tri * 6 + c * 2] = axis[0]; uvs[tri * 6 + c * 2 + 1] = axis[1]; }
      else if (uv) { uvs[tri * 6 + c * 2] = uv.getX(j); uvs[tri * 6 + c * 2 + 1] = uv.getY(j); }
     }
     materials[tri] = list ? perTriangle[i / 3] : single;
    }
   }
  }
  this.pending = {table, finishes, reliefs, floorY, centre: new THREE.Box3().setFromObject(root).getCenter(new THREE.Vector3())};
  // A build that is still running belongs to an outdated design: drop it instead of queueing behind it.
  if (this.building) this.startWorker(); this.building = true;
  this.worker.postMessage({id: this.generation, positions, normals, uvs, materials, gems: Uint8Array.from(table, m => m.A[3] === 2 ? 1 : 0)}, [positions.buffer, normals.buffer, uvs.buffer, materials.buffer]);
 }
 // Pack normal (rg), roughness (b) and alpha (a) of the finish or engraving canvases into one array texture.
 pack(map, w, h) {
  const layers = Math.max(1, map.size), data = new Uint8Array(w * h * 4 * layers);
  for (const {index, normal, rough, alpha} of map.values()) {
   const read = c => c.getContext('2d').getImageData(0, 0, w, h).data, n = read(normal), r = rough ? read(rough) : null, a = alpha ? read(alpha) : null;
   for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = (y * w + x) * 4, o = ((index * h + (h - 1 - y)) * w + x) * 4; data[o] = n[s]; data[o + 1] = n[s + 1]; data[o + 2] = r ? r[s + 1] : 255; data[o + 3] = a ? a[s] : 255; }
  }
  const t = new THREE.DataArrayTexture(data, w, h, layers); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
 }
 receive(result) {
  if (result.id !== this.generation || !this.pending) return;
  const u = this.trace.uniforms, {table, finishes, reliefs, floorY, centre} = this.pending; this.pending = null; this.info = {buildTime: result.time, triangles: result.count, depth: result.depth, materials: table.length};
  for (const name of ['nodes', 'tris', 'attrs']) { u[name].value?.dispose(); u[name].value = floatTexture(result[name]); }
  u.finishMaps.value?.dispose(); u.reliefMaps.value?.dispose(); u.finishMaps.value = this.pack(finishes, 512, 512); u.reliefMaps.value = this.pack(reliefs, 2048, 256);
  table.forEach((m, i) => { for (const k of 'ABCD') u['m' + k].value[i].set(...m[k]); });
  u.hasScene.value = result.count ? 1 : 0; u.floorY.value = floorY; u.floorCentre.value.copy(centre); this.sceneReady = true; this.restart();
 }
 allocate(w, h) {
  if (this.w === w && this.h === h && this.targets) return; this.free(); this.w = w; this.h = h;
  const make = () => new THREE.WebGLRenderTarget(w, h, {count: 3, type: this.type, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false});
  const small = () => new THREE.WebGLRenderTarget(Math.ceil(w / 4), Math.ceil(h / 4), {type: THREE.HalfFloatType, depthBuffer: false});
  this.targets = [make(), make()]; this.bloomA = small(); this.bloomB = small(); this.restart();
 }
 free() { for (const t of [...(this.targets || []), this.bloomA, this.bloomB]) t?.dispose(); this.targets = null; }
 get active() { return this.supported && this.ready && this.sceneReady; }
 get done() { return this.samples >= this.maxSamples; }
 /** Add light paths for about one display frame; `focus` = distance in focus. */
 sample(camera, focus) {
  // Never queue work behind unfinished work: wait for the GPU fence of the last submission and size the next one by
  // the time it took. Piled-up passes would make the page stutter or cost the graphics context on weak chips.
  const gl = this.renderer.getContext(), now = performance.now();
  if (this.fence) {
   const status = gl.clientWaitSync(this.fence, 0, 0); if (status === gl.TIMEOUT_EXPIRED) return;
   gl.deleteSync(this.fence); this.fence = null; const spent = now - this.submitted;
   if (spent > 45) this.tiles = Math.min(48, this.tiles * Math.min(4, spent / 30)); else if (spent < 24) this.tiles = Math.max(.125, this.tiles / 1.15);
  }
  const buffer = this.renderer.getDrawingBufferSize(new THREE.Vector2()), k = Math.min(1, Math.sqrt(this.maxPixels / (buffer.x * buffer.y))); this.allocate(Math.round(buffer.x * k), Math.round(buffer.y * k));
  const u = this.trace.uniforms; camera.updateMatrixWorld();
  const ty = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / camera.zoom;
  u.camWorld.value.copy(camera.matrixWorld); u.tanFov.value.set(ty * camera.aspect, ty); u.size.value.set(this.w, this.h); u.focus.value = focus; u.aperture.value = this.aperture * (this.zoom ?? 1) ** 2; u.gemRotation.value.setFromMatrix4(camera.matrixWorldInverse);
  for (let n = 0, passes = this.tiles < 1 ? Math.min(8, Math.round(1 / this.tiles)) : 1; n < passes && !this.done; n++) {
   const [from, to] = this.samples % 2 ? [this.targets[1], this.targets[0]] : this.targets;
   u.prevObject.value = from.textures[0]; u.prevFloor.value = from.textures[1]; u.prevTint.value = from.textures[2]; u.frame.value = this.samples;
   if (!this.tile) this.strips = Math.max(1, Math.round(this.tiles));
   const y0 = Math.floor(this.h * this.tile / this.strips), y1 = Math.floor(this.h * (this.tile + 1) / this.strips);
   this.pass(this.trace, to, this.strips > 1 ? [0, y0, this.w, y1 - y0] : null);
   if (++this.tile >= this.strips) { this.tile = 0; this.samples++; }
  }
  this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); this.submitted = now;
 }
 /** Draw the accumulated photo over the live view with the given opacity (into the current canvas). */
 show(opacity) {
  const source = this.targets[this.samples % 2], u = this.bright.uniforms; u.texel.value.set(1 / this.bloomA.width, 1 / this.bloomA.height);
  for (const [map, mode, to] of [[source.textures[0], 0, this.bloomA], [this.bloomA.texture, 1, this.bloomB], [this.bloomB.texture, 2, this.bloomA]]) { u.map.value = map; u.mode.value = mode; this.pass(this.bright, to); }
  const d = this.display.uniforms; d.objectMap.value = source.textures[0]; d.floorMap.value = source.textures[1]; d.bloomMap.value = this.bloomA.texture; d.tintMap.value = source.textures[2]; const full = this.renderer.getDrawingBufferSize(new THREE.Vector2()); d.scale.value.set(1 / full.x, 1 / full.y); d.photoSize.value.set(this.w, this.h); d.opacity.value = opacity; d.reach.value = this.samples < 160 ? 3 : this.samples < 640 ? 2 : 1; d.toneMappingExposure.value = this.renderer.toneMappingExposure;
  this.display.blendAlpha = opacity; this.pass(this.display, null);
 }
 /** After a lost context the photo mode stays off for this visit: the graphics chip may be too weak for it. */
 contextLost() { if (this.samples || this.requested) try { sessionStorage.setItem('damla-photo-off', '1'); } catch {} this.supported = false; this.worker?.terminate(); }
 dispose() { this.worker?.terminate(); this.free(); for (const m of [this.trace, this.display, this.bright]) m?.dispose(); }
}

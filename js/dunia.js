/* Pulau 3D: bangunan, watak, peti perkataan, pergerakan dan pelan. Peraturan permainan berada dalam game.js. */
import * as T from '../vendor/three.module.min.js';

export const KAWASAN = [ // nama diambil daripada bahasa.js mengikut kunci
  { k: 'dataran', x: 0, z: 0, r: 15 },
  ...['perpustakaan', 'pasar', 'pelabuhan', 'taman', 'runtuhan'].map((k, i) => { const a = (-90 + i * 72) * Math.PI / 180; return { k, x: Math.cos(a) * 41, z: Math.sin(a) * 41, r: 18 }; })
];
const JEJARI = 64, LAUT = 160; // LAUT = lebar pelan dalam unit dunia
const TAU = Math.PI * 2, { sin, cos, abs, min, max, hypot, atan2, round, random } = Math;
let benih = 11; const rnd = () => (benih = benih * 16807 % 2147483647) / 2147483647;

/* ---------- Bentuk statik: semuanya dicantum menjadi satu mesh ---------- */
const W = { putih: 0xfff6e6, krim: 0xf6ddb0, pasir: 0xe9bf82, batu: 0xcfc3b2, batuG: 0xa99b8b, kayu: 0xa8683c, kayuG: 0x74432a, merah: 0xf0503f, biru: 0x1f8fc4, firus: 0x18a8a0, kuning: 0xffc535, ungu: 0x8b55c4, jingga: 0xf58a2c, hijau: 0x3fa34d, hijauG: 0x23803f, hijauM: 0x7cc24a, merahJ: 0xf0679a, emas: 0xf5b524, nyala: 0xffc637, gelap: 0x43302a, air: 0x54cfe0 };
// Lapisan tekstur PBR bagi setiap warna (lihat js/hd.js): 0 plaster, 1 batu, 2 kayu, 3 kain, 4 daun, 8 kaca berglasir, 9 air, 10 logam, 11 bercahaya
const LAPIS = {}; Object.entries({ putih: 0, krim: 0, batu: 1, batuG: 1, kayu: 2, kayuG: 2, gelap: 2, hijau: 4, hijauG: 4, hijauM: 4, firus: 8, air: 9, emas: 10, nyala: 11 }).forEach(([k, v]) => LAPIS[W[k]] = v); [0xb8784a, 0x9a5a30, 0xb06a38].forEach(w => LAPIS[w] = 2);
let HD = null; // modul hd.js apabila mutu Sedang atau Tinggi digunakan
function pengumpul() {
  const P = [], N = [], C = [], I = [], O = new T.Object3D(), M = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3(), c = new T.Color();
  let asas = new T.Matrix4();
  return {
    asas(m) { asas = m; },
    add(g, warna, x = 0, y = 0, z = 0, { ry = 0, rx = 0, rz = 0, s = 1, sx = 1, sy = 1, sz = 1 } = {}) {
      O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); O.scale.set(s * sx, s * sy, s * sz); O.updateMatrix();
      M.multiplyMatrices(asas, O.matrix); n3.getNormalMatrix(M);
      const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal, lp = LAPIS[warna?.isColor ? warna.getHex() : warna] ?? 3; c.set(warna);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(M); P.push(v.x, v.y, v.z); const t = HD ? 1 : .8 + .2 * min(1, max(0, v.y / 2.5)); // kaki objek sedikit gelap
        v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); C.push(c.r * t, c.g * t, c.b * t); if (HD) I.push(lp);
      }
    },
    geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); if (HD) { g.setAttribute('lapis', new T.Float32BufferAttribute(I, 1)); g.setAttribute('aoV', new T.BufferAttribute(new Uint8Array(I.length).fill(255), 1, true)); } return g; }
  };
}
const simpanan = {}, G = (k, f) => simpanan[k] ||= f();
const kotak = () => G('k', () => new T.BoxGeometry(1, 1, 1).translate(0, .5, 0));
const sil = (a = 1, n = 12) => G('s' + a + n, () => new T.CylinderGeometry(a, 1, 1, n).translate(0, .5, 0));
const bola = (n = 14) => G('b' + n, () => new T.SphereGeometry(1, n, n * .7 | 0));
const kubah = () => G('d', () => new T.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2));
const kon = (n = 12) => G('c' + n, () => new T.ConeGeometry(1, 1, n).translate(0, .5, 0));
const batuan = () => G('i', () => new T.IcosahedronGeometry(1, 0));
const gelung = (t = .1) => G('t' + t, () => new T.TorusGeometry(1, t, 6, 18));
const gerbang = () => G('g', () => { // dinding dengan bukaan melengkung, lebar 1, tinggi 1.4
  const s = new T.Shape().moveTo(-.5, 0).lineTo(-.5, 1.4).lineTo(.5, 1.4).lineTo(.5, 0).lineTo(.34, 0).lineTo(.34, .7).quadraticCurveTo(.34, 1.02, 0, 1.2).quadraticCurveTo(-.34, 1.02, -.34, .7).lineTo(-.34, 0).lineTo(-.5, 0);
  return new T.ExtrudeGeometry(s, { depth: .2, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -.1);
});
const lengkung = () => G('l', () => { // bentuk pintu atau tingkap melengkung
  const s = new T.Shape().moveTo(-.5, 0).lineTo(-.5, 1).quadraticCurveTo(-.5, 1.5, 0, 1.8).quadraticCurveTo(.5, 1.5, .5, 1).lineTo(.5, 0).lineTo(-.5, 0);
  return new T.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false, curveSegments: 8 });
});

export function binaPulau(modul) {
  HD = modul || null; benih = 11;
  const letak = [], b = pengumpul(), halang = [], tajuk = [], tempat = [], add = b.add; let Z = { x: 0, z: 0, a: 0 };
  const dunia = (x, z) => [Z.x + x * cos(Z.a) + z * sin(Z.a), Z.z - x * sin(Z.a) + z * cos(Z.a)];
  const zon = i => { const k = KAWASAN[i]; Z = { x: k.x, z: k.z, a: i ? atan2(-k.x, -k.z) : 0 }; b.asas(new T.Matrix4().makeRotationY(Z.a).setPosition(k.x, 0, k.z)); };
  const bulat = (x, z, r, h = 2) => { const [X, Y] = dunia(x, z); halang.push({ x: X, z: Y, r, h }); };
  const segi = (x, z, w, d, h = 2, ry = 0) => { const [X, Y] = dunia(x, z), a = Z.a + ry; halang.push({ x: X, z: Y, w: w / 2, d: d / 2, c: cos(a), s: sin(a), h }); };
  const spot = (...a) => a.forEach(([x, z]) => { const [X, Y] = dunia(x, z); tempat.push({ x: X, z: Y, a: atan2(-X, -Y) }); });
  const kelapa = (x, z, t = 1) => {
    const c = rnd() * TAU, L = .35 * t; let px = x, pz = z;
    if (HD) { const [X, Y] = dunia(x, z); letak.push({ j: 'kelapa', x: X, z: Y, y: tinggiTanah(X, Y) - .1, s: t * 1.03, r: Z.a - c }); px += cos(c) * L * 2.4; pz += sin(c) * L * 2.4; }
    else for (let i = 0; i < 6; i++) { add(sil(.82, 8), i % 2 ? 0xa97848 : 0x93643a, px, i * 1.05 * t, pz, { sx: .34 * t, sz: .34 * t, sy: 1.1 * t }); px += cos(c) * L * i * .16; pz += sin(c) * L * i * .16; }
    const y = 6.3 * t;
    if (!HD) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + c, w = i % 2 ? W.hijau : W.hijauG; for (let j = 0; j < 4; j++) { const d = (.6 + j * .85) * t; add(kon(4), w, px + sin(a) * d, y + (.35 - (j - .6) ** 2 * .22) * t, pz + cos(a) * d, { ry: a, rx: 1.35 + j * .3, sx: (.52 - j * .09) * t, sz: .12 * t, sy: 1.25 * t }); } }
    for (let i = 0; i < 3; i++) add(bola(8), W.kayuG, px + cos(i * 2.1) * .35, y - .25, pz + sin(i * 2.1) * .35, { s: .26 * t });
    bulat(x, z, .5 * t, 1); { const [X, Y] = dunia(px, pz); tajuk.push({ x: X, z: Y, y: 5.8 * t, r: 3.5 * t }); }
  };
  const pokok = (x, z, t = 1, w = W.hijau, buah) => {
    if (HD) { const [X, Y] = dunia(x, z), n = letak.length; letak.push({ j: 'pokok', v: n % 3, x: X, z: Y, s: t, r: n * 2.1, w: w === W.hijau ? 0x6cab3e : 0x9ccb48 }); }
    else add(sil(.7, 8), W.kayuG, x, 0, z, { sx: .3 * t, sz: .3 * t, sy: 2 * t });
    if (!HD) [[0, 2.9, 0, 1.5], [.9, 2.5, .3, 1], [-.8, 2.6, .5, 1.05], [.1, 2.5, -.9, 1.05]].forEach(([a, h, c, s], i) => add(G('p', () => new T.IcosahedronGeometry(1, 1)), i % 2 ? w : new T.Color(w).multiplyScalar(1.13), x + a * t, h * t, z + c * t, { s: s * t }));
    if (buah) for (let i = 0; i < 9; i++) { const a = i * 2.4; add(bola(6), buah, x + cos(a) * 1.55 * t, (2.1 + i % 3 * .6) * t, z + sin(a) * 1.55 * t, { s: .2 * t }); }
    bulat(x, z, .55 * t, 1); { const [X, Y] = dunia(x, z); tajuk.push({ x: X, z: Y, y: 2.9 * t, r: 2.4 * t }); }
  };
  const batuA = (x, y, z, s, sy, r, w) => { if (!HD) return add(batuan(), w, x, y, z, { s, sy, ry: r }); const [X, Y] = dunia(x, z); letak.push({ j: 'batu', v: letak.length % 3, x: X, z: Y, y: y + tinggiTanah(X, Y), s, sy, r, w }); };
  const lampu = (x, z) => { add(sil(.6, 8), W.gelap, x, 0, z, { sx: .14, sz: .14, sy: 3 }); add(sil(1, 6), W.nyala, x, 3, z, { sx: .28, sz: .28, sy: .55 }); add(kon(6), W.gelap, x, 3.55, z, { sx: .42, sz: .42, sy: .4 }); bulat(x, z, .3, 1); { const [X, Y] = dunia(x, z); tajuk.push({ x: X, z: Y, y: 3.3, r: .8 }); } };
  const tong = (x, z, w = W.kayu) => { add(bola(10), w, x, .62, z, { sx: .56, sz: .56, sy: .72 }); add(gelung(), W.gelap, x, .45, z, { rx: Math.PI / 2, s: .55 }); add(gelung(), W.gelap, x, .85, z, { rx: Math.PI / 2, s: .54 }); bulat(x, z, .6, 1); };
  const peti = (x, z, s = 1.1, ry = .2, y = 0) => { add(kotak(), W.kayu, x, y, z, { s, ry }); add(kotak(), W.kayuG, x, y + s * .42, z, { sx: s * 1.05, sz: s * 1.05, sy: s * .14, ry }); if (!y) bulat(x, z, s * .68, 1); };
  const tempayan = (x, z, w, s = 1) => { add(bola(12), w, x, .55 * s, z, { sx: .5 * s, sz: .5 * s, sy: .6 * s }); add(sil(1.5, 10), w, x, 1.05 * s, z, { sx: .2 * s, sz: .2 * s, sy: .28 * s }); bulat(x, z, .5 * s, 1); };

  // --- Dataran: air pancut berbentuk bintang ---
  zon(0);
  for (let i = 0; i < 2; i++) add(kotak(), W.putih, 0, 0, 0, { sx: 6, sz: 6, sy: .7, ry: i * Math.PI / 4 });
  add(sil(1, 24), W.air, 0, .72, 0, { sx: 2.75, sz: 2.75, sy: .03 }); add(sil(.7), W.krim, 0, .7, 0, { sx: .55, sz: .55, sy: 1.7 });
  add(sil(1.9, 20), W.firus, 0, 2.1, 0, { sx: .9, sz: .9, sy: .5 }); add(sil(1, 20), W.air, 0, 2.6, 0, { sx: 1.55, sz: 1.55, sy: .04 }); add(sil(.7), W.krim, 0, 2.6, 0, { sx: .3, sz: .3, sy: 1 }); add(bola(), W.emas, 0, 3.8, 0, { s: .4 });
  bulat(0, 0, 4.1, 2);
  for (let i = 0; i < 5; i++) { const a = (-90 + 36 + i * 72) * Math.PI / 180; if (i !== 1) kelapa(cos(a) * 13.5, sin(a) * 13.5, 1.05); lampu(cos(a + .3) * 10, sin(a + .3) * 10); lampu(cos(a - .3) * 10, sin(a - .3) * 10); add(kotak(), W.kayu, cos(a) * 10, .35, sin(a) * 10, { sx: 2.4, sz: .7, sy: .18, ry: Math.PI / 2 - a }); add(kotak(), W.batu, cos(a) * 10, 0, sin(a) * 10, { sx: 1.6, sz: .5, sy: .36, ry: Math.PI / 2 - a }); bulat(cos(a) * 10, sin(a) * 10, 1.1, 1); }
  spot([-7, 0], [7, 0], [0, 7.5], [0, -7.5], [5.5, -5.5], [-5.5, 5.5], [-5.5, -5.5]);

  // --- Perpustakaan: kubah firus, gerbang dan rak buku di halaman ---
  zon(1);
  add(kotak(), W.batu, 0, 0, -11, { sx: 25, sz: 9, sy: .5 });
  add(kotak(), W.putih, 0, .5, -12, { sx: 18, sz: 6.5, sy: 6.5 }); add(kotak(), W.firus, 0, 6.6, -12, { sx: 18.6, sz: 7.1, sy: .55 }); add(kotak(), W.krim, 0, 7, -12, { sx: 9, sz: 6, sy: 1.4 });
  add(sil(1, 20), W.putih, 0, 8.2, -12, { sx: 3.2, sz: 3.2, sy: 1.2 }); add(kubah(), W.firus, 0, 9.3, -12, { sx: 3.5, sz: 3.5, sy: 3.7 }); add(kon(8), W.emas, 0, 12.9, -12, { sx: .22, sz: .22, sy: 1.6 }); add(bola(8), W.emas, 0, 13.4, -12, { s: .33 });
  for (const x of [-10.6, 10.6]) { add(sil(.94, 16), W.krim, x, 0, -11, { sx: 1.7, sz: 1.7, sy: 9.5 }); add(sil(1, 16), W.firus, x, 6.8, -11, { sx: 1.95, sz: 1.95, sy: .5 }); add(kubah(), W.firus, x, 9.5, -11, { sx: 1.8, sz: 1.8, sy: 2.3 }); add(kon(6), W.emas, x, 11.6, -11, { sx: .16, sz: .16, sy: 1.1 }); add(lengkung(), W.gelap, x, 7.6, -9.42, { s: .8 }); }
  for (let i = -2; i < 3; i++) { add(lengkung(), i ? W.biru : W.kayuG, i * 3.4, .5, -8.8, { sx: i ? 1.5 : 2.4, sy: i ? 2.2 : 2.7 }); add(gerbang(), W.krim, i * 3.4, .5, -7.6, { sx: 3.4, sy: 3.7, sz: 2.2 }); }
  add(kotak(), W.firus, 0, 5.6, -7.75, { sx: 17.4, sz: 1.9, sy: .3 }); segi(0, -11.4, 25, 8.6, 9);
  const buku = [W.merah, W.biru, W.kuning, W.firus, W.ungu, W.jingga, W.hijau];
  for (const [x, z, a] of [[-8, 0, 0], [8, 0, 0], [-8, 5.5, 0], [8, 5.5, 0], [0, -2.2, 0]]) {
    add(kotak(), W.kayuG, x, 0, z, { sx: 5, sz: .3, sy: 2.7, ry: a });
    for (const y of [0, .9, 1.8, 2.65]) add(kotak(), W.kayu, x, y, z, { sx: 5.1, sz: 1.2, sy: .12, ry: a });
    for (const s of [-2.5, 2.5]) add(kotak(), W.kayu, x + s, 0, z, { sx: .16, sz: 1.2, sy: 2.75 });
    for (const m of [.32, -.32]) for (let y = 0; y < 3; y++) for (let q = -2.25; q < 2.2;) { const t = .22 + rnd() * .2; if (rnd() > .1) add(kotak(), buku[rnd() * 7 | 0], x + q + t / 2, .12 + y * .9, z + m, { sx: t * .92, sz: .5, sy: .5 + rnd() * .24 }); q += t; }
    segi(x, z, 5.2, 1.3, 2.7);
  }
  for (const [x, z] of [[-2.6, 9], [3, 8.4]]) { for (let i = 0; i < 4; i++) add(kotak(), buku[(i * 3 + round(abs(x))) % 7], x, i * .34, z, { sx: 1.7, sz: 1.25, sy: .32, ry: i * .35 }); bulat(x, z, 1.05, 1); }
  kelapa(-13.5, 3); kelapa(13.5, 3); lampu(-4, 2.6); lampu(4, 2.6);
  spot([-8, -3.2], [8, -3.2], [0, 1.6], [-8, 2.8], [8, 2.8], [-10, 8.6], [9.5, 8.6]);

  // --- Pasar: gerai berkanopi belang ---
  zon(2);
  const gerai = (x, z, w1, w2, a, isi) => {
    const c = cos(a), s = sin(a), L = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    for (const [u, v] of [[-2, -1.3], [2, -1.3], [-2, 1.3], [2, 1.3]]) add(sil(1, 6), W.kayuG, ...((q) => [q[0], 0, q[1]])(L(u, v)), { sx: .1, sz: .1, sy: v > 0 ? 2.9 : 3.6 });
    for (let i = 0; i < 6; i++) { const w = i % 2 ? w1 : w2, [p, q] = L(-2 + i * .8, 0), [p2, q2] = L(-2 + i * .8, 1.62); add(kotak(), w, p, 3.22, q, { sx: .8, sz: 3.4, sy: .1, ry: a, rx: .27 }); add(kotak(), w, p2, 2.4, q2, { sx: .8, sz: .07, sy: .42, ry: a }); }
    const [m, n] = L(0, .5); add(kotak(), W.kayu, m, 0, n, { sx: 4, sz: 1.3, sy: 1.05, ry: a }); add(kotak(), W.krim, m, 1.05, n, { sx: 4.15, sz: 1.45, sy: .1, ry: a });
    for (let i = 0; i < 14; i++) { const [p, q] = L(-1.65 + (i % 7) * .55, .2 + (i / 7 | 0) * .55); add(bola(8), isi[(i % 7) / 2.4 | 0], p, 1.32, q, { s: .23 }); }
    segi(x, z + 0, 4.3, 3, 3.4, a);
  };
  gerai(-9, -9.5, W.merah, W.putih, .25, [W.jingga, W.merah, W.hijauM]); gerai(-2.7, -11.5, W.biru, W.putih, 0, [W.kuning, W.ungu, W.merahJ]); gerai(4, -11.5, W.kuning, W.merahJ, 0, [W.hijau, W.kuning, W.merah]); gerai(10.3, -9, W.firus, W.putih, -.3, [W.ungu, W.jingga, W.kuning]);
  gerai(-9.5, 2.4, W.ungu, W.kuning, 1.35, [W.merah, W.kuning, W.hijau]); gerai(9.5, 2.4, W.jingga, W.putih, -1.35, [W.hijauM, W.merahJ, W.biru]);
  [[-5.4, 7.5, W.jingga], [-6.6, 8.2, W.biru], [6, 8, W.firus], [7.1, 7.4, W.merah], [0, -7.6, W.ungu], [1.2, -7.9, W.jingga]].forEach(([x, z, w], i) => tempayan(x, z, w, 1 + i % 2 * .3));
  peti(-13.3, -3.8); peti(13.6, -3.6, 1.3); peti(13.6, -3.6, .8, .7, 1.3); tong(-12.6, 6.6);
  for (const [z, y] of [[-4.6, 5.4], [5.2, 5.2]]) { for (const x of [-7.2, 7.2]) { add(sil(1, 6), W.kayuG, x, 0, z, { sx: .12, sz: .12, sy: y + .3 }); bulat(x, z, .25, 1); } for (let i = 0; i <= 10; i++) { const t = i / 10, h = y - sin(t * Math.PI) * 1.1, x = -7.2 + t * 14.4; add(kotak(), W.gelap, x, h, z, { sx: 1.44, sy: .04, sz: .04, rz: -cos(t * Math.PI) * -.23 }); if (i % 10) add(kon(3), buku[i % 7], x, h, z, { rx: Math.PI, sx: .42, sz: .08, sy: .8 }); } }
  kelapa(-15, -10, .95); kelapa(15.5, 9, 1.05);
  spot([-5.6, -5.8], [4.2, -6.4], [-3, 1], [3.6, 2.6], [-13.6, 0], [14, .8], [0, 9.5]);

  // --- Pelabuhan: jeti, bot layar dan rumah api ---
  zon(3);
  for (let i = 0; i < 24; i++) add(kotak(), i % 2 ? W.kayu : 0xb8784a, 0, .02, -18.6 - i * .8, { sx: 5, sz: .76, sy: .16 });
  for (let i = 0; i < 6; i++) for (const x of [-2.6, 2.6]) add(sil(1, 8), W.kayuG, x, -1.6, -19.5 - i * 3.5, { sx: .24, sz: .24, sy: 2.8 });
  const bot = (x, z, a, w, layar) => {
    add(bola(16), w, x, -.05, z, { sx: 1.35, sz: 3.6, sy: 1, ry: a }); add(bola(16), W.kayuG, x, .42, z, { sx: 1.12, sz: 3.1, sy: .6, ry: a }); add(sil(1, 6), W.kayu, x, .4, z, { sx: .11, sz: .11, sy: 6.6 });
    add(G('ly', () => { const g = new T.ExtrudeGeometry(new T.Shape().moveTo(0, 0).lineTo(0, 5.2).quadraticCurveTo(1.9, 2.6, 2.7, 0), { depth: .07, bevelEnabled: false }); return g.rotateY(-Math.PI / 2); }), layar, x, 1.5, z, { ry: a });
  };
  bot(-5.4, -29, .1, W.merah, W.putih); bot(5.6, -33, -.12, W.biru, W.kuning);
  add(sil(.9, 20), W.batu, 11, 0, -13, { sx: 3, sz: 3, sy: 1 });
  for (let i = 0; i < 5; i++) { const r = 2 - i * .17; add(sil((r - .17) / r, 20), i % 2 ? W.putih : W.merah, 11, 1 + i * 2, -13, { sx: r, sz: r, sy: 2 }); }
  add(sil(1, 20), W.gelap, 11, 11, -13, { sx: 1.75, sz: 1.75, sy: .3 }); add(sil(1, 12), W.nyala, 11, 11.3, -13, { sx: .95, sz: .95, sy: 1.4 }); add(kon(16), W.merah, 11, 12.7, -13, { sx: 1.4, sz: 1.4, sy: 1.3 }); add(lengkung(), W.kayuG, 11, 1, -11.05, { sx: 1.1, sy: 1.1 }); bulat(11, -13, 3.1, 11);
  add(kotak(), W.krim, -11, 0, -8, { sx: 6, sz: 5, sy: 3.4 }); add(G('atap', () => new T.CylinderGeometry(1, 1, 1, 3).rotateX(Math.PI / 2).rotateZ(Math.PI)), W.jingga, -11, 4.1, -8, { sx: 4, sy: 1.6, sz: 5.8 }); add(lengkung(), W.kayuG, -11, 0, -5.55, { sx: 1.4, sy: 1.25 }); segi(-11, -8, 6.2, 5.2, 4.5);
  peti(-5, -14, 1.4); peti(-6.6, -13.4, 1.1, .6); peti(-5.2, -13.9, 1, .5, 1.4); peti(5, -9, 1.3, .4); tong(6.4, -9.3); tong(5.6, -7.9, W.merah); tong(-4.6, 2.2); peti(9.6, 1.6, 1.3); tong(10.8, .6, W.biru); peti(-9.2, 5.6, 1.2, .5);
  for (const x of [-3.2, 3.2]) lampu(x, -16.6); kelapa(-14.5, 1.5); kelapa(14, 6, 1.05); lampu(0, 5);
  spot([0, -34.5], [0, -25], [-7.6, -10.5], [6.2, -14.2], [8.2, -4.6], [-7, 1], [4.4, 7.4]);

  // --- Taman: lorong pagar hijau, bunga dan pokok buah ---
  zon(4);
  const pagar = (x, z, w, d) => { add(kotak(), W.hijauG, x, 0, z, { sx: w, sz: d, sy: 1.45 }); add(kotak(), W.hijau, x, 1.4, z, { sx: w + .16, sz: d + .16, sy: .26 }); segi(x, z, w, d, 1.6); };
  pagar(0, -11, 21, 1.1); pagar(-10.5, -4.2, 1.1, 12.5); pagar(10.5, -5.2, 1.1, 10.5); pagar(-4.2, -4.4, 1.1, 7.6); pagar(4.6, -7.6, 1.1, 5.8); pagar(1.2, -.6, 6.4, 1.1); pagar(7.6, 2.6, 6.6, 1.1); pagar(-7.6, 5, 4.6, 1.1); pagar(-.6, 5.2, 4.6, 1.1);
  const bunga = [W.merahJ, W.kuning, W.merah, W.putih, W.ungu];
  for (const [x, z, r] of [[-13.8, -9, 1.5], [13.8, -3, 1.6], [-13.4, 8, 1.7], [12, 7.6, 1.6], [4.6, 9.8, 1.4]]) { add(sil(.94, 18), W.krim, x, 0, z, { sx: r, sz: r, sy: .45 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26) * r * .84, X = x + cos(a) * d, V = z + sin(a) * d; add(sil(1, 5), W.hijauG, X, .4, V, { sx: .05, sz: .05, sy: .5 }); add(bola(6), bunga[(i + round(r * 10)) % 5], X, .95, V, { sx: .24, sz: .24, sy: .17 }); } bulat(x, z, r, 1); }
  pokok(-7.4, -7.4, 1, W.hijau, W.jingga); pokok(8, -1.4, 1, W.hijauM, W.merah); pokok(-13.6, 0, 1.15, W.hijau, W.kuning); pokok(14.4, -9.4, 1.2, W.hijauM); pokok(-4, 10.4, 1, W.hijau, W.merah); pokok(9.6, 11.6, .9, W.hijauM, W.jingga);
  spot([0, -8.4], [-7.4, -3.6], [7.6, -8.4], [0, -3.6], [6.6, .4], [-7.4, 2.2], [1.4, 8]);

  // --- Runtuhan: tiang purba dan gerbang besar ---
  zon(5);
  const tiang = (x, z, t, kepala = true) => { add(kotak(), W.batuG, x, 0, z, { sx: 1.8, sz: 1.8, sy: .4 }); add(sil(.86, 10), W.krim, x, .4, z, { sx: .68, sz: .68, sy: t }); for (let y = 1.2; y < t; y += 1.3) add(gelung(.06), W.batuG, x, y, z, { rx: Math.PI / 2, s: .67 }); if (kepala) add(kotak(), W.batu, x, t + .4, z, { sx: 1.7, sz: 1.7, sy: .5 }); bulat(x, z, .95, 1); };
  add(kotak(), W.batu, 0, 0, -12.5, { sx: 15, sz: 5, sy: .7 }); add(gerbang(), W.krim, 0, .7, -12.5, { sx: 8, sy: 5.6, sz: 8 }); add(kotak(), W.batuG, 0, 8.5, -12.5, { sx: 8.8, sz: 2.2, sy: .6 }); segi(0, -12.5, 15, 5, 8.5);
  for (const x of [-6, 6]) { add(sil(.86, 10), W.krim, x, .7, -12.5, { sx: .75, sz: .75, sy: x < 0 ? 5.4 : 3 }); }
  tiang(-9, -6, 5); tiang(-9, -.5, 5); add(kotak(), W.batu, -9, 5.9, -3.2, { sx: 1.7, sz: 7.4, sy: .6 }); tiang(-9, 5, 2.4, false); tiang(9, -6, 3.4, false); tiang(9, -.5, 5); tiang(9, 5, 5); add(kotak(), W.batu, 9, 5.9, 2.2, { sx: 1.7, sz: 7.4, sy: .6 });
  add(sil(.86, 10), W.krim, 3.6, .62, 1.6, { rz: Math.PI / 2, ry: .5, sx: .66, sz: .66, sy: 5 }); segi(1.45, 2.8, 5, 1.4, 1, .5);
  for (const [x, z, s] of [[-5, -7, 1], [-3.8, -7.6, .6], [5.4, -4, 1.2], [-4.4, 3, .9], [13, -9, 1.7], [-13.6, 8, 1.5], [5.2, 9.6, .8], [-13.6, -9, 1.3]]) { { const q = rnd() > .5 ? W.batu : W.batuG; batuA(x, s * .45, z, s, 1, rnd() * 6, q); } bulat(x, z, s * .95, 1); }
  add(kotak(), W.batuG, 0, 0, -3.6, { sx: 2.4, sz: 2.4, sy: .6 }); add(sil(.62, 4), W.krim, 0, .6, -3.6, { sx: .95, sz: .95, sy: 5, ry: Math.PI / 4 }); add(kon(4), W.emas, 0, 5.6, -3.6, { sx: .62, sz: .62, sy: .9, ry: Math.PI / 4 }); segi(0, -3.6, 2.4, 2.4, 2);
  kelapa(-15, 2, .95); kelapa(14.6, 1, 1.1);
  spot([-6, -8.6], [5.6, -8.2], [-12.2, -3.2], [12, -3.6], [-5.8, .4], [5.6, 5], [-3.4, 8.4]);

  // --- Pinggir pulau ---
  b.asas(new T.Matrix4()); Z = { x: 0, z: 0, a: 0 };
  for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + rnd() * .1, d = 58.5 + rnd() * 3, x = cos(a) * d, z = sin(a) * d; if (abs(atan2(sin(a - .942), cos(a - .942))) < .16) continue; const q = rnd(); q < .42 ? kelapa(x, z, .85 + rnd() * .4) : q < .62 ? (batuA(x, .5, z, 1.3, .8, q * 9, W.batuG), bulat(x, z, 1.2, 1)) : 0; }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const a = (-90 + 36 + i * 72) * Math.PI / 180 + s * .13, d = 28 + (s + 1) * 3.5; pokok(cos(a) * d, sin(a) * d, 1 + rnd() * .3, rnd() > .5 ? W.hijau : W.hijauM); }
  for (let i = 0; i < 90; i++) { const a = rnd() * TAU, d = 17 + rnd() * 38, x = cos(a) * d, z = sin(a) * d; if (KAWASAN.some(k => hypot(x - k.x, z - k.z) < k.r - 1)) continue; add(kon(4), W.hijauG, x, 0, z, { sx: .16, sz: .16, sy: .7, rz: .25 }); add(kon(4), W.hijau, x + .2, 0, z, { sx: .14, sz: .14, sy: .55, rz: -.3 }); if (i % 3 === 0) add(bola(6), bunga[i % 5], x, .62, z, { s: .17 }); }
  // Pulau jauh dan awan
  for (const [a, d, s] of [[.4, 320, 40], [1.9, 350, 55], [3.3, 310, 38], [4.4, 340, 60], [5.4, 330, 44]]) { add(bola(12), 0x8fcfc4, cos(a) * d, -4, sin(a) * d, { sx: s, sz: s * .7, sy: s * .42 }); add(bola(12), 0x9dd6c6, cos(a + .14) * d, -4, sin(a + .14) * d, { sx: s * .6, sz: s * .5, sy: s * .3 }); }
  return { geo: b.geo(), halang, tajuk, tempat, letak };
}

/* ---------- Beting pasir: ketinggian yang sama digunakan oleh peta anjakan (displacement) dan kaki watak ---------- */
const lembut = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function tinggiTanah(x, z) {
  if (!HD) return 0; const r = hypot(x, z), m = lembut(52, 57, r) * (1 - lembut(64.5, 68.6, r)); if (!m) return 0; const j = KAWASAN[3], a = atan2(j.z, j.x), d = atan2(z, x) - a; let k = lembut(.07, .16, abs(atan2(sin(d), cos(d))));
  for (const q of KAWASAN) k *= lembut(17.8, 21, hypot(x - q.x, z - q.z)); return m * k * (.26 + .16 * sin(x * .42 + sin(z * .23) * 1.6) + .1 * sin(z * .61 - x * .2));
}
function lukisTopeng(px) { // R rumput, G pasir dan jalan, B jubin marmar berkilat, hitam batu
  const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), s = px / LAUT; x.setTransform(s, 0, 0, s, px / 2, px / 2); x.fillStyle = '#0f0'; x.fillRect(-80, -80, 160, 160); x.filter = `blur(${px / 700}px)`;
  x.fillStyle = '#f00'; x.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, d = 57 + sin(a * 5) + sin(a * 3 + 1); x.lineTo(cos(a) * d, sin(a) * d); } x.fill();
  const luar = KAWASAN.slice(1); x.strokeStyle = '#0f0'; x.lineWidth = 8; x.lineCap = 'round'; luar.forEach((k, i) => { x.beginPath(); x.moveTo(0, 0); x.lineTo(k.x, k.z); x.stroke(); const n = luar[(i + 1) % 5]; x.beginPath(); x.moveTo(k.x, k.z); x.quadraticCurveTo((k.x + n.x) * .47 * 1.12, (k.z + n.z) * .47 * 1.12, n.x, n.z); x.stroke(); });
  luar.forEach(k => { x.fillStyle = { perpustakaan: '#00f', taman: '#f00' }[k.k] || '#000'; x.beginPath(); x.arc(k.x, k.z, 17.4, 0, TAU); x.fill(); }); x.fillStyle = '#00f'; x.beginPath(); x.arc(0, 0, 15.4, 0, TAU); x.fill(); return c;
}

/* ---------- Pelan: digunakan sebagai tekstur tanah dan sebagai peta kecil ---------- */
function lukisPelan(px) {
  const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), s = px / LAUT; x.setTransform(s, 0, 0, s, px / 2, px / 2);
  const bulat = (a, b, r, w) => { x.fillStyle = w; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
  const tompok = (r, w, g, n = 5) => { x.fillStyle = w; x.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, d = r + sin(a * n) * g + sin(a * 3 + 1) * g; x.lineTo(cos(a) * d, sin(a) * d); } x.fill(); };
  x.fillStyle = '#ffe9b8'; x.fillRect(-80, -80, 160, 160); tompok(57, '#8fce57', 1); tompok(54, '#7cc24a', 1.2, 7);
  benih = 5; for (let i = 0; i < 500; i++) { const a = rnd() * TAU, d = rnd() * 52; bulat(cos(a) * d, sin(a) * d, .3 + rnd() * 1.4, i % 2 ? '#86cb52' : '#73ba44'); }
  const luar = KAWASAN.slice(1);
  for (const [w, t] of [['#d8a765', 8.4], ['#f6dca2', 7]]) { x.strokeStyle = w; x.lineWidth = t; x.lineCap = 'round'; luar.forEach((k, i) => { x.beginPath(); x.moveTo(0, 0); x.lineTo(k.x, k.z); x.stroke(); const n = luar[(i + 1) % 5], mx = (k.x + n.x) * .47, mz = (k.z + n.z) * .47; x.beginPath(); x.moveTo(k.x, k.z); x.quadraticCurveTo(mx * 1.12, mz * 1.12, n.x, n.z); x.stroke(); }); }
  const lantai = { perpustakaan: ['#cfeae4', '#ffffff', '#9fd3cb'], pasar: ['#f4b183', '#f9c69f', '#dd8f5e'], pelabuhan: ['#e8cfa0', '#f3e0b9', '#c9a468'], taman: ['#a5dc6c', '#b4e57d', '#7cc24a'], runtuhan: ['#ddd0ba', '#e9dfcd', '#b9a88e'] };
  luar.forEach(k => {
    const [a, b2, t] = lantai[k.k]; x.save(); x.translate(k.x, k.z); x.rotate(-atan2(-k.x, -k.z)); bulat(0, 0, 17.6, t); bulat(0, 0, 17, a); x.beginPath(); x.arc(0, 0, 17, 0, TAU); x.clip(); x.fillStyle = b2;
    for (let i = -9; i < 9; i++) for (let j = -9; j < 9; j++) if (k.k === 'runtuhan' ? rnd() > .5 : (i + j) & 1) x.fillRect(i * 2, j * 2, 2, 2);
    if (k.k === 'pasar') [['#c0392f', 0, -2, 5, 9], ['#1f7fae', 0, 5.5, 6, 3.4]].forEach(([w, u, v, p, q]) => { x.fillStyle = w; x.fillRect(u - p / 2, v - q / 2, p, q); x.strokeStyle = '#ffe2a0'; x.lineWidth = .25; x.strokeRect(u - p / 2 + .4, v - q / 2 + .4, p - .8, q - .8); x.fillStyle = '#ffc535'; for (let i = 0; i < 3; i++) { x.save(); x.translate(u, v + (i - 1) * q / 4); x.rotate(Math.PI / 4); x.fillRect(-.6, -.6, 1.2, 1.2); x.restore(); } });
    x.restore();
  });
  bulat(0, 0, 15.6, '#c58f55'); bulat(0, 0, 15, '#fff1d2');
  for (let r = 0; r < 3; r++) { x.fillStyle = ['#18a8a0', '#fff6e6', '#f0503f'][r]; for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 8); const d = 9.6 - r * 1.5; x.fillRect(-d, -d, d * 2, d * 2); x.restore(); } }
  return c;
}

/* ---------- Watak ---------- */
export const WATAK = [[0, 0x1f8fc4, 0xffc535], [1, 0xe0457f, 0xffb0cb], [0, 0x2f9e58, 0xf58a2c], [1, 0x0f8f8a, 0xf7b32b], [0, 0xf0503f, 0x43302a], [1, 0x7a3fb8, 0xd59af2], [0, 0x5a4fcf, 0x7fe0d4], [1, 0xf58a2c, 0x2b5f8f]];
const IRIS = ['#2b7fc4', '#c2477f', '#2f8f58', '#138c86', '#b5532c', '#7a48b8', '#4a45b8', '#c46a1c'], wajah = {};
// Muka dilukis pada kanvas, kemudian dilekapkan pada permukaan kepala. Dua versi: mata terbuka dan mata berkelip.
function teksturMuka(i, g, tutup) {
  return wajah[i + (tutup ? 't' : 'b')] ||= (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), E = (a, b, p, q, w, r = 0) => { x.fillStyle = w; x.beginPath(); x.ellipse(a, b, p, q, r, 0, TAU); x.fill(); };
    const garis = (w, t, f) => { x.strokeStyle = w; x.lineWidth = t; x.lineCap = 'round'; x.beginPath(); f(); x.stroke(); };
    for (const s of [-1, 1]) {
      const X = 0, Y = 0; x.setTransform(1.32, 0, 0, 1.32, 256 + s * 120, 240);
      E(X + s * 44, Y + 88, 34, 17, 'rgba(255,112,112,.5)');
      garis('#4a2a22', 10, () => { x.moveTo(X - s * 32, Y - 100); x.quadraticCurveTo(X + s * 8, Y - 122, X + s * 44, Y - 98); });
      if (tutup) { garis('#2a1a18', 14, () => { x.moveTo(X - 50, Y + 14); x.quadraticCurveTo(X, Y + 52, X + 50, Y + 14); }); continue; }
      E(X, Y, 57, 77, '#ffffff'); x.save(); x.beginPath(); x.ellipse(X, Y, 57, 77, 0, 0, TAU); x.clip();
      E(X - s * 5, Y + 6, 49, 69, '#2a1a18'); const l = x.createLinearGradient(0, Y - 50, 0, Y + 72); l.addColorStop(0, '#2a1a18'); l.addColorStop(.5, IRIS[i]); l.addColorStop(1, '#ffffff'); E(X - s * 5, Y + 8, 42, 61, l); E(X - s * 5, Y + 2, 21, 31, '#1d1212'); x.restore();
      E(X + 15, Y - 30, 19, 24, '#ffffff'); E(X - 20, Y + 34, 10, 13, '#ffffff');
      garis('#2a1a18', 15, () => { x.moveTo(X - s * 55, Y - 40); x.quadraticCurveTo(X, Y - 104, X + s * 60, Y - 34); if (g) x.lineTo(X + s * 76, Y - 48); });
    }
    x.setTransform(1, 0, 0, 1, 0, 14); x.fillStyle = '#b8453f'; x.beginPath(); x.moveTo(228, 332); x.quadraticCurveTo(256, 342, 284, 332); x.quadraticCurveTo(280, 374, 256, 374); x.quadraticCurveTo(232, 374, 228, 332); x.fill(); E(256, 364, 13, 8, '#ff9a92');
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
}
// Watak chibi: kepala hampir separuh daripada tinggi badan
function binaWatak(i, lutsinar, potretan) {
  const [g, baju, dua] = WATAK[i] || WATAK[0], kump = new T.Group(), kulit = 0xffd3ad, rambut = 0x3a231d, gelap = new T.Color(baju).multiplyScalar(.75), hd = HD && !potretan, mat = hd ? HD.bahanWatak(lutsinar) : new T.MeshLambertMaterial({ vertexColors: true, transparent: !!lutsinar, opacity: lutsinar || 1 });
  const bahagian = (f, x = 0, y = 0, induk = kump) => { const p = pengumpul(); f(p.add); const m = new T.Mesh(p.geo(), mat); m.position.set(x, y, 0); m.receiveShadow = !!hd && !lutsinar; induk.add(m); return m; };
  const badan = bahagian(a => {
    a(sil(.6, 20), baju, 0, .26, 0, { sx: g ? .54 : .47, sz: g ? .46 : .4, sy: .74 }); a(gelung(.08), dua, 0, .3, 0, { rx: Math.PI / 2, sx: g ? .53 : .46, sy: g ? .45 : .39, s: 1 });
    if (!g) { a(sil(.93, 20), dua, 0, .42, 0, { sx: .46, sz: .39, sy: .2 }); a(bola(8), W.emas, 0, .74, .315, { s: .045 }); }
    a(bola(12), W.kayu, 0, .66, -.42, { sx: .34, sz: .2, sy: .32 }); a(bola(12), W.kuning, 0, .8, -.48, { sx: .33, sz: .17, sy: .18 }); a(bola(8), W.merah, 0, .68, -.65, { s: .05 }); // beg
  });
  const kepala = bahagian(a => {
    a(bola(48), kulit, 0, 0, 0, { sx: .82, sz: .78, sy: .76 });
    if (g) {
      a(bola(48), dua, 0, .05, -.17, { sx: .93, sz: .86, sy: .87 }); a(kon(24), dua, 0, -1, -.03, { sx: .74, sz: .62, sy: .8 });
      a(bola(8), W.emas, .2, -.68, .5, { s: .07 }); for (let q = 0; q < 5; q++) a(bola(8), new T.Color(baju), .62 + cos(q / 5 * TAU) * .1, .48 + sin(q / 5 * TAU) * .1, .33, { s: .075 }); a(bola(8), W.kuning, .63, .48, .4, { s: .06 }); // bunga
    } else {
      a(bola(24), rambut, 0, .07, -.17, { sx: .87, sz: .8, sy: .8 }); for (const s of [-1, 1]) a(bola(12), kulit, s * .82, -.1, .02, { sx: .1, sz: .13, sy: .17 });
      for (const [u, v, r] of [[-.5, .37, .5], [-.25, .45, .3], [.02, .46, -.2], [.28, .44, -.35], [.52, .36, -.5]]) a(bola(10), rambut, u, v, .56 - abs(u) * .3, { sx: .19, sy: .17, sz: .13, rz: r });
      a(sil(.93, 28), 0x20242e, 0, .5, -.06, { sx: .72, sz: .66, sy: .42 }); a(sil(1, 28), dua, 0, .49, -.06, { sx: .735, sz: .675, sy: .11 });
    }
  }, 0, 1.6);
  const gm = G('muka', () => new T.SphereGeometry(1, 24, 20, Math.PI / 2 - .82, 1.64, .86, 1.5)), muka = [0, 1].map(t => { const m = new T.Mesh(gm, hd ? HD.bahanWatak(lutsinar, teksturMuka(i, g, t)) : new T.MeshBasicMaterial({ map: teksturMuka(i, g, t), transparent: true, opacity: lutsinar || 1, depthWrite: false })); m.scale.set(.83, .77, .79); m.visible = !t; kepala.add(m); return m; });
  const lengan = s => bahagian(a => { a(sil(1.4, 12), baju, 0, -.36, 0, { sx: .115, sz: .12, sy: .4 }); a(bola(10), baju, 0, .03, 0, { s: .15 }); a(bola(10), kulit, 0, -.4, 0, { s: .13 }); }, s * .34, .88);
  const kaki = s => bahagian(a => { a(sil(1, 12), gelap, 0, -.24, 0, { sx: .17, sz: .17, sy: .28 }); a(bola(12), 0x4a3030, 0, -.24, .06, { sx: .19, sz: .26, sy: .13 }); }, s * .2, .36);
  const l = [lengan(-1), lengan(1)], k = [kaki(-1), kaki(1)]; l[0].rotation.z = -.5; l[1].rotation.z = .5;
  const bayang = new T.Mesh(new T.CircleGeometry(.75, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x1c3a30, transparent: true, opacity: lutsinar ? .12 : .28, depthWrite: false })); bayang.position.y = .06; kump.add(bayang);
  let fasa = 0, kelip = 1 + random() * 3;
  return { kump, badan, bayang(ya) { kump.traverse(o => { if (o.isMesh && o !== bayang && !muka.includes(o)) o.castShadow = ya; }); bayang.material.opacity = (lutsinar ? .12 : .28) * (ya ? .45 : 1); }, langkah(dt, laju) {
    fasa += dt * laju * 1.3; const m = min(1, laju / 6), s = sin(fasa) * 1.05 * m, y = abs(cos(fasa)) * .13 * m; k[0].rotation.x = s; k[1].rotation.x = -s; l[0].rotation.x = -s; l[1].rotation.x = s; badan.position.y = y; badan.rotation.x = m * .1;
    kepala.position.y = 1.6 + y * 1.25 + (1 - m) * sin(performance.now() * .003) * .02; kepala.rotation.z = sin(fasa) * .06 * m; kelip -= dt; if (kelip < 0) kelip = 2 + random() * 3; muka[1].visible = kelip < .13; muka[0].visible = !muka[1].visible;
  }, buang() { kump.traverse(o => { if (o.geometry !== gm) o.geometry?.dispose(); o.material?.dispose(); }); } };
}

/* ---------- Label ---------- */
function label(teks, fon, { latar = '#ffffff', warna = '#07363f', tepi = '#ffc535', tinggi = 1 } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), H = 128; let z = 62; const f = () => x.font = `700 ${z}px ${fon}`; f();
  let w = x.measureText(teks).width; if (w > 720) { z *= 720 / w; f(); w = 720; }
  c.width = Math.ceil(max(w + 72, 150)); c.height = H; f(); x.fillStyle = tepi; x.beginPath(); x.roundRect(2, 8, c.width - 4, H - 16, 34); x.fill(); x.fillStyle = latar; x.beginPath(); x.roundRect(9, 15, c.width - 18, H - 30, 28); x.fill();
  x.fillStyle = warna; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(teks, c.width / 2, H / 2 + 3);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.renderOrder = 5; s.userData = { w: c.width / H * tinggi, h: tinggi }; s.scale.set(s.userData.w, tinggi, 1); return s;
}

/* ================================================================= */
// aras: 0 Ringan (sesuai untuk telefon lama), 1 Sedang, 2 Tinggi
export async function binaDunia(kanvas, aras = 0) {
  const R = new T.WebGLRenderer({ canvas: kanvas, antialias: !aras && devicePixelRatio < 2, powerPreference: 'high-performance' });
  let hd = null, aset = null; if (aras) try { hd = await import('./hd.js'); aset = await hd.muatAset(R, aras > 1); } catch (e) { console.warn(e); hd = null; aras = 0; }
  R.shadowMap.enabled = true; R.shadowMap.type = hd ? T.PCFShadowMap : T.PCFSoftShadowMap;
  let nyata = 1, nisbah = min(devicePixelRatio, aras > 1 ? 1.5 : aras ? 1.25 : 1.75), hadPx = aras > 1 ? 2.2e6 : aras ? 1.25e6 : 4e6, pasca = null, laut = null, zarahHD = null, tumbuh = null, bil = 0;
  const atas = new T.Scene(); // label dilukis selepas pasca-proses supaya tulisan kekal jelas
  const S = new T.Scene(), K = new T.PerspectiveCamera(58, 1, .3, 900); S.fog = new T.Fog(0xc9f0f0, 130, 480);
  const labelS = hd ? atas : S; if (hd) S.fog = new T.Fog(0xbfd9de, 90, 420); S.add(new T.HemisphereLight(hd ? 0xbfe0ff : 0xe2f6ff, hd ? 0x9a8a5a : 0xd8b98a, hd ? .55 : 1.75));
  const suria = new T.DirectionalLight(0xfff0cf, 2.5); suria.position.set(58, 78, 38); suria.castShadow = true; Object.assign(suria.shadow.camera, { left: -82, right: 82, top: 82, bottom: -82, near: 5, far: 220 }); suria.shadow.mapSize.set(2048, 2048); suria.shadow.bias = -.0012; suria.shadow.normalBias = .12; S.add(suria);
  if (hd) { suria.position.copy(hd.ARAH).multiplyScalar(105); suria.color.set(0xffdfb0); suria.intensity = 3.4; suria.shadow.mapSize.setScalar(aras > 1 ? 4096 : 2048); suria.shadow.radius = aras > 1 ? 2.2 : 1.5; suria.shadow.bias = -.0006; suria.shadow.normalBias = .07; }

  const pulau = binaPulau(hd), { halang, tajuk, tempat } = pulau;
  if (hd && aset.ao?.length === pulau.geo.attributes.position.count) pulau.geo.setAttribute('aoV', new T.BufferAttribute(aset.ao, 1, true));
  const matHD = hd && hd.bahanDunia(aset), bangunan = new T.Mesh(pulau.geo, matHD || new T.MeshLambertMaterial({ vertexColors: true })); bangunan.castShadow = bangunan.receiveShadow = true; S.add(bangunan);
  const tex = new T.CanvasTexture(lukisPelan(aras > 1 ? 4096 : 2048)); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = min(8, R.capabilities.getMaxAnisotropy());
  let gt = new T.CircleGeometry(69, 96).rotateX(-Math.PI / 2), matTanah;
  if (hd) {
    gt = new T.RingGeometry(0, 69, 160, 76).rotateX(-Math.PI / 2); const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = round(tinggiTanah(((i + .5) / n - .5) * LAUT, ((j + .5) / n - .5) * LAUT) * 255); d.data[o + 3] = 255; } x.putImageData(d, 0, 0);
    const p = gt.attributes.position, m = gt.attributes.normal, v = new T.Vector3(), f = tinggiTanah; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getZ(i), e = .4; v.set(f(X - e, Y) - f(X + e, Y), 2 * e, f(X, Y - e) - f(X, Y + e)).normalize(); m.setXYZ(i, v.x, v.y, v.z); }
    matTanah = hd.bahanTanah(aset, tex, new T.CanvasTexture(lukisTopeng(1024)), new T.CanvasTexture(c)); 
  }
  { const p = gt.attributes.position, u = gt.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / LAUT + .5, .5 - p.getZ(i) / LAUT); }
  const tanah = new T.Mesh(gt, matTanah || new T.MeshLambertMaterial({ map: tex })); tanah.receiveShadow = true; S.add(tanah);
  const cerun = new T.Mesh(new T.CylinderGeometry(69, 78, 3, 96, 1, true).translate(0, -1.5, 0), hd ? new T.MeshStandardMaterial({ color: 0xcfae78, roughness: .4 }) : new T.MeshLambertMaterial({ color: 0xffe9b8 })); S.add(cerun);
  const masaU = { value: 0 };
  const O = new T.Object3D();
  if (!hd) {
  const air = new T.Mesh(new T.CircleGeometry(700, 64).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { t: masaU }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform float t;void main(){float r=length(p.xz),a=atan(p.z,p.x);float g=sin(p.x*.32+t)*sin(p.z*.29-t*.8)+sin((p.x+p.z)*.16+t*.6);
      vec3 c=mix(vec3(.43,.90,.86),vec3(.06,.62,.74),smoothstep(70.,112.,r));c=mix(c,vec3(.04,.44,.66),smoothstep(105.,260.,r));c+=smoothstep(1.35,1.75,g)*.16*(1.-smoothstep(120.,300.,r));
      float w=70.6+sin(a*22.+t)*.35+sin(t*.9)*.7;c=mix(c,vec3(1.),smoothstep(.75,.0,abs(r-w-.6))*.9);float w2=75.5+sin(a*15.-t)*.6+sin(t*.9+1.)*1.;c=mix(c,vec3(1.),smoothstep(.45,.0,abs(r-w2))*.45);
      c=mix(c,vec3(.79,.94,.94),smoothstep(230.,560.,r));gl_FragColor=vec4(c,1.);}` })); air.position.y = -.55; S.add(air);
  S.add(new T.Mesh(new T.SphereGeometry(650, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;void main(){gl_FragColor=vec4(mix(vec3(.79,.94,.94),vec3(.16,.62,.88),pow(clamp(h,0.,1.),.55)),1.);}' })));
  const awan = new T.InstancedMesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), 40); benih = 9;
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + rnd() * .3, d = 300, y = 70 + rnd() * 60; for (let j = 0; j < 4; j++) { O.position.set(cos(a) * d + (j - 1.5) * 11 * -sin(a), y + (j % 3 ? 3 : 0), sin(a) * d + (j - 1.5) * 11 * cos(a)); O.scale.set(13 - abs(j - 1.5) * 3, 6 - abs(j - 1.5), 9); O.rotation.set(0, -a, 0); O.updateMatrix(); awan.setMatrixAt(i * 4 + j, O.matrix); } } S.add(awan);
  }

  /* ---------- Perlanggaran dan laluan ---------- */
  const jeti = KAWASAN[3], ja = atan2(-jeti.x, -jeti.z);
  const diJeti = (x, z, m) => { const dx = x - jeti.x, dz = z - jeti.z, u = dx * cos(ja) - dz * sin(ja), v = dx * sin(ja) + dz * cos(ja); return abs(u) < 2.5 - m && v < -10 && v > -37.4 + m; };
  const bolehJalan = (x, z, m = .5) => hypot(x, z) < JEJARI - m || diJeti(x, z, m);
  function tolak(p, r) {
    for (const h of halang) {
      const dx = p.x - h.x, dz = p.z - h.z;
      if (h.r) { const d = hypot(dx, dz), t = h.r + r; if (d < t && d > 1e-4) { p.x = h.x + dx / d * t; p.z = h.z + dz / d * t; } continue; }
      const u = dx * h.c - dz * h.s, v = dx * h.s + dz * h.c, a = h.w + r - abs(u), b = h.d + r - abs(v);
      if (a > 0 && b > 0) { let U = u, V = v; if (a < b) U = (u < 0 ? -1 : 1) * (h.w + r); else V = (v < 0 ? -1 : 1) * (h.d + r); p.x = h.x + U * h.c + V * h.s; p.z = h.z - U * h.s + V * h.c; }
    }
  }
  const SEL = 160, grid = new Uint8Array(SEL * SEL), sel = v => min(SEL - 1, max(0, Math.floor(v + 80)));
  for (let j = 0; j < SEL; j++) for (let i = 0; i < SEL; i++) { const x = i - 79.5, z = j - 79.5, p = { x, z }; if (bolehJalan(x, z, .4)) { tolak(p, .45); if (hypot(p.x - x, p.z - z) < .12) grid[j * SEL + i] = 1; } }
  const selDekat = (x, z) => { let a = -1, b = 1e9; const I = sel(x), J = sel(z); for (let j = J - 3; j <= J + 3; j++) for (let i = I - 3; i <= I + 3; i++) if (grid[j * SEL + i]) { const d = hypot(i - 79.5 - x, j - 79.5 - z); if (d < b) { b = d; a = j * SEL + i; } } return a; };
  function laluan(ax, az, bx, bz) { // carian melebar pada grid
    const m = selDekat(ax, az), t = selDekat(bx, bz), dari = new Int32Array(SEL * SEL).fill(-1), q = [m]; if (m < 0 || t < 0) return null; dari[m] = m;
    for (let h = 0; h < q.length && dari[t] < 0; h++) { const c = q[h], x = c % SEL; for (const d of [1, -1, SEL, -SEL, SEL + 1, SEL - 1, 1 - SEL, -SEL - 1]) { const n = c + d, nx = n % SEL; if (n < 0 || n >= grid.length || abs(nx - x) > 1 || !grid[n] || dari[n] >= 0) continue; if (abs(d) > SEL - 2 && abs(d) !== SEL && !(grid[c + nx - x] && grid[n - (nx - x)])) continue; dari[n] = c; q.push(n); } }
    if (dari[t] < 0) return null; const r = [[bx, bz]]; for (let c = t; c !== m; c = dari[c]) r.push([c % SEL - 79.5, (c / SEL | 0) - 79.5]); return r.reverse();
  }

  if (hd) {
    const jt = KAWASAN[3], q = hypot(jt.x, jt.z); S.environment = hd.binaLangit(R, S); S.environmentIntensity = .62; laut = hd.binaLaut(aset, S, { x: jt.x / q * 76, z: jt.z / q * 76 }); zarahHD = hd.binaZarah(S, aras > 1);
    const c = lukisTopeng(256).getContext('2d').getImageData(0, 0, 256, 256).data, rumputDi = (x, z) => { const i = ((z / LAUT + .5) * 256 | 0) * 256 + ((x / LAUT + .5) * 256 | 0); if (c[i * 4] < 235) return false; const p = { x, z }; tolak(p, .3); return p.x === x && p.z === z && !(hypot(x - KAWASAN[4].x, z - KAWASAN[4].z) < 17 && sin(x * 3.1) * cos(z * 2.7) < .45); };
    tumbuh = hd.tanam(aset, pulau.letak, S, aras > 1, tinggiTanah, rumputDi); pasca = hd.binaPasca(R, suria, aras); tanah.renderOrder = .5; if (aras < 2) hd.murahkan();
  }

  /* ---------- Peti perkataan ---------- */
  const HAD = tempat.length, gp = pengumpul(), gt2 = pengumpul();
  gp.add(kotak(), 0x9a5a30, 0, 0, 0, { sx: 1.5, sz: 1, sy: .7 }); for (const x of [-.6, 0, .6]) gp.add(kotak(), W.emas, x, -.005, 0, { sx: .16, sz: 1.06, sy: .73 }); gp.add(kotak(), W.emas, 0, .6, 0, { sx: 1.56, sz: 1.06, sy: .1 });
  const tudung = new T.CylinderGeometry(.5, .5, 1.5, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI); tudung.computeBoundingBox(); if (tudung.boundingBox.max.y < .1) tudung.rotateX(Math.PI);
  gt2.add(tudung, 0xb06a38, 0, 0, .5); for (const x of [-.6, 0, .6]) gt2.add(tudung, W.emas, x, 0, .5, { sx: .1, sy: 1.07, sz: 1.07 }); gt2.add(kotak(), W.emas, 0, -.1, 1.02, { sx: .3, sz: .12, sy: .32 });
  const matPeti = matHD || new T.MeshLambertMaterial({ vertexColors: true }), iB = new T.InstancedMesh(gp.geo(), matPeti, HAD), iT = new T.InstancedMesh(gt2.geo(), matPeti, HAD);
  const iP = new T.InstancedMesh(new T.OctahedronGeometry(.42), hd ? new T.MeshStandardMaterial({ roughness: .12, metalness: .1, emissive: 0xffa02a, emissiveIntensity: 1.1, envMapIntensity: 1.6 }) : new T.MeshLambertMaterial({ emissive: 0x553300 }), HAD), iC = new T.InstancedMesh(new T.RingGeometry(1.25, 1.5, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .85, depthWrite: false }), HAD);
  [iB, iT, iP, iC].forEach(m => { m.frustumCulled = false; S.add(m); }); if (hd) [iB, iT].forEach(m => m.castShadow = m.receiveShadow = true);
  const w = new T.Color(), setM = (m, i, x, y, z, ry, s, rx = 0) => { O.position.set(x, y, z); O.rotation.set(rx, ry, 0, 'YXZ'); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };

  /* ---------- Percikan ---------- */
  const NP = 160, zar = Array.from({ length: NP }, () => ({ h: 0 })), iZ = new T.InstancedMesh(new T.TetrahedronGeometry(.2), new T.MeshBasicMaterial(), NP); iZ.frustumCulled = false; S.add(iZ); let zi = 0;
  function percik(x, y, z, warna, n = 26, kuat = 7) { for (let i = 0; i < n; i++) { const q = zar[zi], a = random() * TAU, k = kuat * (.4 + random() * .6); Object.assign(q, { h: .7 + random() * .6, x, y, z, vx: cos(a) * k * .6, vz: sin(a) * k * .6, vy: k * (.7 + random() * .6) }); iZ.setColorAt(zi, w.set(warna[i % warna.length])); zi = (zi + 1) % NP; } iZ.instanceColor.needsUpdate = true; }

  /* ---------- Bonus: kasut laju dan peta ---------- */
  const bonusM = ['laju', 'laju', 'peta'].map(j => { const p = pengumpul(); if (j === 'laju') { p.add(G('kilat', () => new T.ExtrudeGeometry(new T.Shape().moveTo(.15, .9).lineTo(-.45, -.1).lineTo(-.02, -.1).lineTo(-.2, -.9).lineTo(.5, .2).lineTo(.05, .2).lineTo(.4, .9), { depth: .22, bevelEnabled: false }).translate(0, 0, -.11)), W.kuning); } else { p.add(sil(1, 12), W.krim, -.8, 0, 0, { sx: .22, sz: .22, sy: 1.6, rz: 0 }); p.add(kotak(), 0xffedc4, 0, .15, 0, { sx: 1.5, sz: .08, sy: 1.3 }); p.add(kotak(), W.merah, .2, .7, .05, { sx: .5, sz: .06, sy: .12, rz: .8 }); p.add(kotak(), W.merah, .2, .7, .05, { sx: .5, sz: .06, sy: .12, rz: -.8 }); p.add(sil(1, 12), W.krim, .8, 0, 0, { sx: .22, sz: .22, sy: 1.6 }); } const m = new T.Mesh(p.geo(), hd ? new T.MeshStandardMaterial({ vertexColors: true, roughness: .35, emissive: 0xffb030, emissiveIntensity: .9 }) : new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x332200 })); S.add(m); return { m, j, on: false }; });

  /* ---------- Keadaan pusingan ---------- */
  let D = null, jalan = false, lepas = 0, raf = 0, pergi = false;
  const kunci = new Set(), kayu = { x: 0, y: 0 }, kam = { a: 0, p: .5, seret: 0, d: 11, goncang: 0 };
  const KEK = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  addEventListener('keydown', e => { if (!D || kanvas.closest('[hidden]') || document.querySelector('dialog[open]')) return; if (KEK[e.code]) { kunci.add(KEK[e.code]); e.preventDefault(); } });
  addEventListener('keyup', e => kunci.delete(KEK[e.code])); addEventListener('blur', () => kunci.clear());
  const jari = new Map(), elKayu = document.querySelector('#kayu');
  kanvas.addEventListener('pointerdown', e => {
    if (!D) return; const kiri = e.pointerType !== 'mouse' && e.clientX < innerWidth * .5 && ![...jari.values()].some(j => j.kiri);
    jari.set(e.pointerId, { kiri, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY }); try { kanvas.setPointerCapture(e.pointerId); } catch { /* penunjuk sudah dilepaskan */ }
    if (kiri) { elKayu.hidden = false; elKayu.style.left = e.clientX + 'px'; elKayu.style.top = e.clientY + 'px'; elKayu.firstChild.style.transform = ''; }
  });
  kanvas.addEventListener('pointermove', e => {
    const j = jari.get(e.pointerId); if (!j) return;
    if (j.kiri) { let x = e.clientX - j.x, y = e.clientY - j.y; const d = hypot(x, y), m = min(1, 52 / (d || 1)); x *= m; y *= m; kayu.x = x / 52; kayu.y = y / 52; elKayu.firstChild.style.transform = `translate(${x}px,${y}px)`; }
    else { kam.a -= (e.clientX - j.px) * .006; kam.p = min(1.1, max(.2, kam.p + (e.clientY - j.py) * .004)); kam.seret = 1.4; }
    j.px = e.clientX; j.py = e.clientY;
  });
  const angkat = e => { const j = jari.get(e.pointerId); if (!j) return; jari.delete(e.pointerId); if (j.kiri) { kayu.x = kayu.y = 0; elKayu.hidden = true; } };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => kanvas.addEventListener(n, angkat));

  function saiz() { const c = kanvas.clientWidth, h = kanvas.clientHeight; if (!c || !h) return; const n = min(nisbah, Math.sqrt(hadPx / (c * h))); nyata = n; R.setPixelRatio(n); R.setSize(c, h, false); pasca?.saiz(c * n | 0, h * n | 0); if (zarahHD) zarahHD.material.uniforms.px.value = h * n; K.aspect = c / h; K.fov = c < h ? 70 : 58; K.updateProjectionMatrix(); }
  new ResizeObserver(saiz).observe(kanvas);
  const lepasLabel = s => { if (s) { labelS.remove(s); s.material.map.dispose(); s.material.dispose(); } };

  function bersih() { if (!D) return; D.peti.forEach(p => lepasLabel(p.l)); [D.saya, ...D.lawan].forEach(x => { S.remove(x.w.kump); x.w.buang(); lepasLabel(x.l); }); D.apung.forEach(a => lepasLabel(a.s)); D = null; }

  function sedia({ kata, saya, lawan, fon, panggil }) {
    bersih(); pergi = false; kunci.clear();
    const susun = tempat.map((_, i) => i); for (let i = HAD - 1; i > 0; i--) { const j = random() * (i + 1) | 0;[susun[i], susun[j]] = [susun[j], susun[i]]; }
    const peti = kata.map((k, n) => ({ id: k.id, t: k.t, ...tempat[susun[n]], n, tahap: 0, buka: 0, baca: false }));
    const bina = x => { const v = binaWatak(x.watak); S.add(v.kump); if (hd) v.bayang(aras > 1); return v; };
    D = { peti, fon, panggil, masa: 0, dekat: null, kaw: -1, laju: 0, pitam: 0, apung: [], titik: [], sejak: 0,
      saya: { x: 0, z: 5.4, a: 0, v: 0, w: bina(saya) }, lawan: lawan.map((l, i) => { const o = { ...l, x: 0, z: 0, a: 0, w: bina(l), m: -1, l: label(l.nama, fon, { latar: '#07363f', warna: '#ffffff', tepi: '#7fe0d4', tinggi: .85 }) }; labelS.add(o.l); return o; }) };
    const kosong = susun.slice(kata.length), b = kosong.length >= 3 ? kosong.map(i => tempat[i]) : KAWASAN.slice(1).map(k => ({ x: k.x * .55, z: k.z * .55 }));
    bonusM.forEach((o, i) => { Object.assign(o, { on: true, x: b[i].x, z: b[i].z }); o.m.visible = true; });
    iB.count = iT.count = iP.count = iC.count = peti.length;
    peti.forEach((p, i) => { setM(iB, i, p.x, 0, p.z, p.a, 1); iP.setColorAt(i, w.set(0xffc535)); }); iB.instanceMatrix.needsUpdate = iP.instanceColor.needsUpdate = true;
    kam.a = 0; kam.p = .5; kam.seret = 0; D.saya.a = Math.PI; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;
    saiz(); jalan = true; lepas = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(bingkai);
  }

  /* ---------- Gelung utama ---------- */
  let perlahan = 0;
  function bingkai(kini) {
    if (!jalan) return; raf = requestAnimationFrame(bingkai); const mentah = lepas ? (kini - lepas) / 1000 : .016, dt = min(.05, mentah); lepas = kini;
    perlahan = mentah > (hd ? .024 : .04) && mentah < .9 ? perlahan + min(mentah, .25) : max(0, perlahan - mentah); if (perlahan > 2) { perlahan = 0; ringankan(); }
    masaU.value += dt; D.masa += dt; gerak(dt); hidup(dt); kamera(dt); lukis();
  }
  function lukis() {
    if (!hd) return R.render(S, K);
    hd.uniform.t.value = masaU.value; K.updateMatrixWorld(); hd.uniform.suriaV.value.copy(hd.ARAH).transformDirection(K.matrixWorldInverse); bil++;
    if (aras > 1 && bil % 2) R.shadowMap.needsUpdate = true; // bayang dan pantulan laut bergilir-gilir setiap bingkai
    R.toneMapping = T.NoToneMapping; if (aras > 1 && bil % 4 === 0) pasca.cerminkan(S, K, laut, [tumbuh.rumput, zarahHD, iC, iZ]); pasca.lukis(S, K, aras > 1);
    R.setRenderTarget(null); R.autoClear = false; R.toneMapping = T.NoToneMapping; R.render(atas, K); R.autoClear = true;
  }
  // Jika peranti tidak mampu, kurangkan kesan satu demi satu tanpa menghentikan permainan
  function ringankan() {
    if (hd && aras > 1) { aras = 1; laut.material.uniforms.ada.value = 0; if (D) [D.saya, ...D.lawan].forEach(x => x.w.bayang(false)); R.shadowMap.needsUpdate = true; hd.murahkan(); hadPx = 1.25e6; nisbah = min(nisbah, 1.25); saiz(); panggilTurun?.(1); }
    else { const had = hd ? .55 : .75; nisbah = min(nisbah, nyata); if (nisbah <= had) return; nisbah = max(had, nisbah * .8); saiz(); if (hd && nisbah < .85) panggilTurun?.(0); } // pusingan seterusnya terus menggunakan mutu Ringan
  }
  let panggilTurun = null;
  function gerak(dt) {
    const s = D.saya; let ix = (kunci.has('r') - kunci.has('l')) + kayu.x, iy = (kunci.has('d') - kunci.has('u')) + kayu.y; const m = min(1, hypot(ix, iy)); D.pitam = max(0, D.pitam - dt); D.laju = max(0, D.laju - dt);
    const had = pergi && !D.pitam && m > .12 ? m * (D.laju ? 15.5 : 10.5) : 0; s.v += (had - s.v) * min(1, dt * 12);
    if (had) { const t = atan2(ix, iy) + kam.a, d = atan2(sin(t - s.a), cos(t - s.a)); s.a += d * min(1, dt * 13); if (!kam.seret) { const e = atan2(sin(s.a - kam.a - Math.PI), cos(s.a - kam.a - Math.PI)); kam.a += sin(e) * dt * 1.5; } }
    if (s.v > .05) { const n = { x: s.x + sin(s.a) * s.v * dt, z: s.z + cos(s.a) * s.v * dt }; tolak(n, .55); tolak(n, .55); if (!bolehJalan(n.x, n.z)) { if (bolehJalan(n.x, s.z)) n.z = s.z; else if (bolehJalan(s.x, n.z)) n.x = s.x; else { n.x = s.x; n.z = s.z; } } s.x = n.x; s.z = n.z; }
    s.w.kump.position.set(s.x, .02 + tinggiTanah(s.x, s.z), s.z); s.w.kump.rotation.y = s.a + (D.pitam ? sin(D.masa * 22) * .5 : 0); s.w.langkah(dt, s.v);
    if (D.laju && s.v > 4 && random() < .4) percik(s.x, .2, s.z, [0xffffff, 0xffe39a], 1, 2);
    // Jejak direkod dua kali sesaat, dalam sepersepuluh unit
    if (pergi) { D.sejak += dt; const ms = D.panggil.masa(); while (D.titik.length / 2 <= ms / 500) D.titik.push(round(s.x * 10), round(s.z * 10)); }
    let baik = null, bd = 3.3; for (const p of D.peti) if (!p.tahap) { const d = hypot(p.x - s.x, p.z - s.z); if (d < bd) { bd = d; baik = p; } }
    if (baik !== D.dekat) { D.dekat = baik; D.panggil.dekat(baik?.id ?? null); }
    const kw = KAWASAN.findIndex(k => hypot(k.x - s.x, k.z - s.z) < k.r + (k.k === 'pelabuhan' && diJeti(s.x, s.z, 0) ? 40 : 0)); if (kw >= 0 && kw !== D.kaw) { D.kaw = kw; D.panggil.kawasan(KAWASAN[kw].k); }
    if (pergi) bonusM.forEach(o => { if (o.on && hypot(o.x - s.x, o.z - s.z) < 1.7) { o.on = o.m.visible = false; percik(o.x, 1.2, o.z, [0xffc535, 0xffffff], 20, 5); if (o.j === 'laju') D.laju = 8; else D.peti.forEach(p => p.baca = true); D.panggil.bonus(o.j); } });
  }
  function hidup(dt) {
    const s = D.saya, t = D.masa, ms = pergi ? D.panggil.masa() : 0; let warna = false;
    D.peti.forEach((p, i) => {
      const d = hypot(p.x - s.x, p.z - s.z); if (p.tahap) p.buka = min(1, p.buka + dt * 2.6);
      const salah = p.tahap === 2, y = salah ? -p.buka * .75 : 0; if (salah) setM(iB, i, p.x, y, p.z, p.a, 1);
      const bk = p.a; setM(iT, i, p.x - sin(bk) * .5, .7 + y, p.z - cos(bk) * .5, bk, 1, p.tahap === 1 ? -p.buka * 1.9 : 0);
      const pl = p.tahap ? max(0, 1 - p.buka) : 1; setM(iP, i, p.x, 2.05 + sin(t * 2.4 + i) * .16 + (p.tahap === 1 ? p.buka * 4 : 0), p.z, t * 1.6 + i, max(.001, pl)); setM(iC, i, p.x, .07, p.z, 0, p.tahap ? .001 : p === D.dekat ? 1.25 + sin(t * 7) * .1 : 1); iC.setColorAt(i, w.set(p === D.dekat ? 0xff5a4e : p.baca ? 0xffffff : 0xffc535));
      if (d < 15 && !p.tahap) { if (!p.l) { p.l = label(p.t, D.fon, { tinggi: 1.35 }); labelS.add(p.l); } if (!p.nampak) { p.nampak = p.baca = true; iP.setColorAt(i, w.set(0xffffff)); warna = true; } }
      if (p.l) { const h = d < 16 && !p.tahap; p.k = (p.k || 0) + ((h ? 1 : 0) - (p.k || 0)) * min(1, dt * 10); p.l.visible = p.k > .03 && hypot(K.position.x - p.x, K.position.z - p.z) > 5; const z = p.k * (p === D.dekat ? 1.25 : 1); p.l.scale.set(p.l.userData.w * z, p.l.userData.h * z, 1); p.l.position.set(p.x, 3.15, p.z); p.l.renderOrder = 30 - d; }
    });
    if (warna) iP.instanceColor.needsUpdate = true; iB.instanceMatrix.needsUpdate = iT.instanceMatrix.needsUpdate = iP.instanceMatrix.needsUpdate = iC.instanceMatrix.needsUpdate = iC.instanceColor.needsUpdate = true;
    for (const l of D.lawan) {
      const n = l.jejak.length / 2 - 1, f = min(n, ms / 500), a = f | 0, b = min(n, a + 1), u = f - a, x = (l.jejak[a * 2] + (l.jejak[b * 2] - l.jejak[a * 2]) * u) / 10, z = (l.jejak[a * 2 + 1] + (l.jejak[b * 2 + 1] - l.jejak[a * 2 + 1]) * u) / 10, dx = x - l.x, dz = z - l.z, v = hypot(dx, dz) / dt;
      if (v > 1) { const h = atan2(dx, dz); l.a += atan2(sin(h - l.a), cos(h - l.a)) * min(1, dt * 10); } l.x = x; l.z = z; l.w.kump.position.set(x, .02 + tinggiTanah(x, z), z); l.w.kump.rotation.y = l.a; l.w.langkah(dt, min(v, 14));
      // Pesaing kini pejal: ia mengecil apabila bertindih dengan pemain atau terlalu dekat dengan kamera supaya tidak menghalang
      { const j = min(hypot(x - D.saya.x, z - D.saya.z) - .9, (hypot(x - K.position.x, z - K.position.z) - 1.6) * .7), q = min(1, max(0, j / .7)); l.w.kump.visible = q > .02; l.w.kump.scale.setScalar(max(.02, q)); } l.l.position.set(x, 3.2, z);
      const j = hypot(x - s.x, z - s.z); l.l.visible = j > 1.5 && j < 60; l.w.kump.visible = j > 1.4 || !pergi;
      const m = l.garis.filter(g => g[0] <= ms).length - 1; if (m > l.m && m >= 0) { const beza = l.garis[m][1] - (l.garis[m - 1]?.[1] || 0); if (pergi && j < 45) terapung(x, z, (beza > 0 ? '+' : '') + beza, beza > 0); } l.m = m;
    }
    D.apung = D.apung.filter(a => { a.u += dt; a.s.position.y = 3.6 + a.u * 2.2; a.s.material.opacity = 1 - max(0, a.u - .7) / .6; if (a.u < 1.3) return true; lepasLabel(a.s); return false; });
    zar.forEach((q, i) => { if (q.h > 0) { q.h -= dt; q.vy -= 14 * dt; q.x += q.vx * dt; q.y = max(.1, q.y + q.vy * dt); q.z += q.vz * dt; setM(iZ, i, q.x, q.y, q.z, t * 8 + i, max(.001, min(1, q.h * 2)), t * 6); } else setM(iZ, i, 0, -9, 0, 0, .001); }); iZ.instanceMatrix.needsUpdate = true;
    bonusM.forEach(o => { if (o.on) { o.m.position.set(o.x, 1 + sin(t * 3 + o.x) * .2, o.z); o.m.rotation.y = t * 2; } });
  }
  function terapung(x, z, teks, ok) { const q = label(teks, D.fon, ok ? { latar: '#ffffff', warna: '#0b7a46', tepi: '#3fa34d', tinggi: .95 } : { latar: '#ffffff', warna: '#c02617', tepi: '#f0503f', tinggi: .95 }); q.position.set(x, 3.6, z); labelS.add(q); D.apung.push({ s: q, u: 0 }); }
  const fokus = new T.Vector3(0, 2, 5), arah = new T.Vector3();
  function kamera(dt) {
    const s = D.saya; kam.seret = max(0, kam.seret - dt); kam.goncang = max(0, kam.goncang - dt); const pusat = arah.set(s.x, 2, s.z); fokus.lerp(pusat, min(1, dt * 9));
    const h = cos(kam.p), ux = sin(kam.a) * h, uz = cos(kam.a) * h; let d = innerWidth < innerHeight ? 13 : 11.5; // pendekkan kamera jika bangunan tinggi menghalang
    for (let q = 2.5; q < d; q += .5) { const x = fokus.x + ux * q, z = fokus.z + uz * q, y = 2 + sin(kam.p) * q; if (tajuk.some(o => hypot(x - o.x, z - o.z, y - o.y) < o.r + .3) || halang.some(o => { if (o.h <= y || o.h < 3) return false; const a = x - o.x, b = z - o.z; return o.r ? hypot(a, b) < o.r + .4 : abs(a * o.c - b * o.s) < o.w + .4 && abs(a * o.s + b * o.c) < o.d + .4; })) { d = max(2.5, q - .5); break; } }
    kam.d += (d - kam.d) * min(1, dt * (d < kam.d ? 14 : 3)); K.position.set(fokus.x + ux * kam.d + (random() - .5) * kam.goncang, 2 + sin(kam.p) * kam.d, fokus.z + uz * kam.d + (random() - .5) * kam.goncang); K.lookAt(fokus.x, 2.4, fokus.z);
  }

  return {
    HAD, kanvasPelan: tex.image, tempat, laluan, sedia,
    lari() { pergi = true; },
    buka(id, ok, teks) { const p = D.peti.find(q => q.id === id); if (!p) return; p.tahap = ok ? 1 : 2; terapung(p.x, p.z, teks, ok); if (ok) percik(p.x, 1.2, p.z, [0xffc535, 0xffffff, 0x18a8a0, 0xf0679a]); else { percik(p.x, .8, p.z, [0x6b6470, 0x9a93a0], 22, 5); D.pitam = 1.5; kam.goncang = .45; } },
    tamat() { pergi = false; kunci.clear(); for (let i = 0; i < 6; i++) setTimeout(() => D && percik(D.saya.x + (random() - .5) * 8, 3 + random() * 3, D.saya.z + (random() - .5) * 8, [0xffc535, 0xf0503f, 0x18a8a0, 0xffffff, 0xf0679a], 26, 9), i * 260); },
    jejak: () => D.titik, keadaan: () => D && ({ saya: D.saya, peti: D.peti, lawan: D.lawan, arah: kam.a, bonus: bonusM }),
    henti() { jalan = false; pergi = false; cancelAnimationFrame(raf); bersih(); elKayu.hidden = true; },
    // Digunakan oleh alat/gambar.js untuk menghasilkan imej halaman utama dan potret watak
    foto(cx, cy, cz, tx, ty, tz, fov = 50) { jalan = false; cancelAnimationFrame(raf); saiz(); K.fov = fov; K.updateProjectionMatrix(); K.position.set(cx, cy, cz); K.lookAt(tx, ty, tz); R.shadowMap.needsUpdate = true; bil = 2; lukis(); lukis(); return kanvas.toDataURL('image/png'); },
    get aras() { return hd ? aras : 0; }, saatTurun(f) { panggilTurun = f; }, buang() { jalan = false; cancelAnimationFrame(raf); bersih(); pasca?.buang(); R.dispose(); R.forceContextLoss(); }
  };
}
export function potret(i, px = 320) {
  const R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(px, px); const S = new T.Scene(), K = new T.PerspectiveCamera(24, 1, .1, 50), v = binaWatak(i, 0, true); v.kump.children.at(-1).visible = false; v.kump.rotation.y = .22; S.add(v.kump, new T.HemisphereLight(0xffffff, 0xe0c090, 2)); const l = new T.DirectionalLight(0xfff0d0, 2.4); l.position.set(3, 5, 5); S.add(l); K.position.set(0, 1.6, 7.4); K.lookAt(0, 1.3, 0); R.render(S, K); return R.domElement.toDataURL('image/png');
}

/* Grafik Sedang dan Tinggi: bahan PBR daripada Blender, laut, langit, tumbuhan, zarah dan pasca-proses.
   Fail ini hanya dimuat apabila mutu Sedang atau Tinggi dipilih. */
import * as T from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/gltf.min.js';

const U = { t: { value: 0 }, suria: { value: new T.Vector3() }, suriaV: { value: new T.Vector3() }, warnaSuria: { value: new T.Color(1, .82, .58) }, langit: { value: new T.Color(.45, .72, 1) } };
export const uniform = U, ARAH = new T.Vector3(62, 54, 40).normalize();
U.suria.value.copy(ARAH);

/* ---------- Hingar prosedur (GLSL) ---------- */
// Hingar dikira sekali ke dalam tekstur bersambung (R: fbm 4 oktaf, G: satu oktaf), kemudian hanya disampel. Jauh lebih ringan daripada mengiranya bagi setiap piksel.
function teksturHingar() {
  const n = 512, d = new Uint8Array(n * n * 4), acak = new Float32Array(65536); let b = 1234567; for (let i = 0; i < 65536; i++) acak[i] = (b = b * 16807 % 2147483647) / 2147483647;
  const nilai = (x, y, p, o) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (a, c) => acak[((a % p) + (c % p) * 257 + o * 7919) & 65535]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let f = 0, a = .5; for (let o = 0; o < 4; o++) { const p = 32 << o; f += a * nilai(x / n * p, y / n * p, p, o); a *= .5; } const k = (y * n + x) * 4; d[k] = f * 255; d[k + 1] = nilai(x / n * 32, y / n * 32, 32, 9) * 255; d[k + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
U.hgr = { value: teksturHingar() };
const HINGAR = `
uniform sampler2D hgr;
float hs(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ns(vec2 p){return textureLod(hgr,p/32.,0.).g;}
float fbm(vec2 p){return texture2D(hgr,p/32.).r;}`;
// Langit atmosfera: serakan Rayleigh dan Mie yang dipermudah, cakera suria dan awan fbm
const LANGIT = HINGAR + `
uniform vec3 suria;uniform float t;
vec3 langitAsas(vec3 d){float h=max(d.y,0.),m=max(dot(d,suria),0.);float opt=1./(h+.12);
  vec3 ray=vec3(.10,.27,.62)*(1.-exp(-opt*vec3(.35,.62,1.25)))*1.35;vec3 c=mix(ray,vec3(.46,.74,.92),exp(-h*6.));
  c+=vec3(1.,.78,.5)*(pow(m,6.)*.16+pow(m,48.)*.35);return c;}
vec3 langitPenuh(vec3 d){vec3 c=langitAsas(d);if(d.y>.015){vec2 p=d.xz/(d.y+.16)*1.15+t*.006;float n=fbm(p*1.3+fbm(p*2.1)*.6),a=smoothstep(.47,.74,n)*smoothstep(.015,.16,d.y);
  float s=fbm((p+suria.xz*.14)*1.3+fbm(p*2.1)*.6);vec3 aw=mix(vec3(.66,.76,.88),vec3(1.25,1.18,1.06),clamp(.62+(n-s)*2.6,0.,1.));c=mix(c,aw,a*.92);}
  c+=vec3(14.,11.,7.)*smoothstep(.9994,.9998,dot(d,suria));return c;}`;

/* ---------- Muat aset Blender ---------- */
const gambar = u => new Promise((ok, x) => { const g = new Image(); g.onload = () => ok(g); g.onerror = () => x(Error('Gagal memuat ' + u)); g.src = u; });
const url = f => new URL('../model/' + f, import.meta.url).href;
function tatasusunan(g, R, px) { // jalur 8 lapisan menjadi satu DataArrayTexture
  const c = document.createElement('canvas'); c.width = px; c.height = px * 8; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(g, 0, 0, px, px * 8);
  const t = new T.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, px, px * 8).data.buffer), px, px, 8); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = px > 256 ? Math.min(4, R.capabilities.getMaxAnisotropy()) : 1; t.needsUpdate = true; return t;
}
export async function muatAset(R, tinggi) {
  bolehMurah.length = 0;
  const px = tinggi ? 512 : 256, gltf = new GLTFLoader().loadAsync(url('alam.glb')), tek = async (f, srgb, balik) => { const t = new T.Texture(await gambar(url(f))); if (srgb) t.colorSpace = T.SRGBColorSpace; t.flipY = balik; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const [n, w, a, daun, pelepah, rumput, naungan, ao] = await Promise.all([gambar(url('pbr-normal.webp')), gambar(url('pbr-warna.webp')), gltf, tek('daun.webp', true, false), tek('pelepah.webp', true, true), tek('rumput.webp', true, true), tek('ao-tanah.webp', false, true), fetch(url('ao.bin')).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]);
  const m = {}; a.scene.traverse(o => { if (o.isMesh) m[o.name] = o.geometry; });
  return { nor: { value: tatasusunan(n, R, px) }, rona: { value: tatasusunan(w, R, px) }, m, daun, pelepah, rumput, naungan: { value: naungan }, ao: ao && new Uint8Array(ao) };
}

/* ---------- Bahan ---------- */
// Tembus cahaya (subsurface) dan pinggir Fresnel, ditambah selepas pencahayaan PBR
const TEMBUS = (s, r) => `{vec3 V=normalize(vViewPosition);float bk=pow(clamp(dot(V,-normalize(suriaV+normal*.35)),0.,1.),3.),wr=clamp((dot(normal,suriaV)+.55)/1.55,0.,1.)-clamp(dot(normal,suriaV),0.,1.);
  outgoingLight+=diffuseColor.rgb*warnaSuria*(bk*1.6+wr*.55)*${s.toFixed(2)};float fr=pow(1.-clamp(dot(normal,V),0.,1.),3.5);outgoingLight+=mix(langit,warnaSuria,.45)*fr*${r.toFixed(2)};}`;
// Versi ringan: bayang 4 sampel berputar (asal 17) dan cahaya langit daripada kecerunan (asal beberapa sampel peta sekeliling)
const BAYANG = T.ShaderChunk.shadowmap_pars_fragment.replace('#if defined( SHADOWMAP_TYPE_PCF )', `
  #ifdef MURAH
  {float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;vec2 o=vec2(cos(g),sin(g))*1.35/shadowMapSize,q=vec2(-o.y,o.x)*.55;
  float z=texture2DCompare(shadowMap,shadowCoord.xy+o,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy-o,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+q,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy-q,shadowCoord.z);return mix(1.,z*.25,shadowIntensity);}
  #endif
  #if defined( SHADOWMAP_TYPE_PCF )`), SEKELILING = `
#ifdef MURAH
vec4 langitMurah(vec3 d,float r){float h=mix(d.y,d.y*.6+.1,r);return vec4(mix(mix(vec3(.34,.38,.2),vec3(.62,.82,.95),smoothstep(-.25,.12,h)),vec3(.3,.52,.86),smoothstep(.1,.9,h)),1.);}
#define textureCubeUV(e,d,r) langitMurah(d,r)
#endif
`;
const bolehMurah = []; // bahan yang boleh ditukar kepada versi ringan ketika permainan berjalan
export function murahkan() { bolehMurah.forEach(m => { m.defines.MURAH = ''; m.needsUpdate = true; }); }
function suntik(mat, { vp = '', v = '', fp = '', tukar = {}, un = {}, kunci }) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, un); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;' + vp).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + v);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float t;uniform vec3 suriaV,warnaSuria,langit;' + HINGAR + fp); for (const [k, x] of Object.entries(tukar)) f = f.replace(`#include <${k}>`, x.replace("@", `\n#include <${k}>\n`)); s.fragmentShader = f.replace('#include <shadowmap_pars_fragment>', BAYANG).replace('#include <envmap_physical_pars_fragment>', SEKELILING + '#include <envmap_physical_pars_fragment>');
  }; mat.customProgramCacheKey = () => kunci; bolehMurah.push(mat); return mat;
}
const TRI = `uniform highp sampler2DArray nor,rona;varying vec3 vP,vO;varying float vL,vAo;
#ifdef MURAH
vec4 tri(highp sampler2DArray s,vec3 p,vec3 w,float l){vec3 a=dFdx(p),b=dFdy(p);return w.y>.5?textureGrad(s,vec3(p.xz,l),a.xz,b.xz):w.x>w.z?textureGrad(s,vec3(p.zy,l),a.zy,b.zy):textureGrad(s,vec3(p.xy,l),a.xy,b.xy);}
#else
vec4 tri(highp sampler2DArray s,vec3 p,vec3 w,float l){return texture(s,vec3(p.zy,l))*w.x+texture(s,vec3(p.xz,l))*w.y+texture(s,vec3(p.xy,l))*w.z;}
#endif
float kasar_,logam_,ao_,cermin_;vec3 dn_;`;
// Bahan PBR utama. Atribut "lapis" memilih tekstur; unjuran triplanar kerana bangunan tiada UV.
export function bahanDunia(A) {
  return suntik(new T.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: .8, envMapIntensity: .75 }), { kunci: 'dunia', un: { nor: A.nor, rona: A.rona },
    vp: 'attribute float lapis,aoV;varying vec3 vP,vO;varying float vL,vAo;', v: 'vP=position;vO=normal;vL=lapis;vAo=aoV;', fp: TRI,
    tukar: {
      color_fragment: `@
        float l=floor(vL+.5),tl=l<7.5?l:(l<9.5?7.:3.),sk=l<.5?.22:l<1.5?.3:l<2.5?.55:l<3.5?.45:l<4.5?.6:.35;vec3 w=pow(abs(vO),vec3(6.));w/=w.x+w.y+w.z;
        vec4 q=tri(rona,vP*sk,w,tl),n4=tri(nor,vP*sk,w,tl);float kotor=fbm(vP.xz*.35+vP.y*.5);
        diffuseColor.rgb*=q.r*mix(.86,1.1,kotor);if(l<1.5)diffuseColor.rgb*=mix(vec3(.78,.72,.62),vec3(1.),smoothstep(-.1,1.6,vP.y+kotor*.9));
        kasar_=n4.b;logam_=0.;ao_=q.g*vAo;cermin_=0.;vec2 e=(n4.rg*2.-1.)*(l>6.5&&l<9.5?.25:1.);
        dn_=vec3(0.,e.y,-e.x)*w.x*sign(vO.x)+vec3(e.x,0.,-e.y)*w.y+vec3(e.x,e.y,0.)*w.z;
        if(l>7.5&&l<8.5)kasar_=.18+n4.b*.3;
        if(l>8.5&&l<9.5){kasar_=.06;cermin_=.55;vec2 g=vP.xz*2.6;dn_=vec3(fbm(g+t*.7)-.5,0.,fbm(g.yx-t*.6)-.5)*.9;diffuseColor.rgb*=.8;}
        if(l>9.5&&l<10.5){kasar_=.28;logam_=.85;diffuseColor.rgb*=1.15;}`,
      roughnessmap_fragment: 'float roughnessFactor=clamp(kasar_,.05,1.);', metalnessmap_fragment: 'float metalnessFactor=logam_;',
      normal_fragment_maps: 'normal=normalize(normal+(viewMatrix*vec4(dn_,0.)).xyz*.85);',
      emissivemap_fragment: 'if(vL>10.5)totalEmissiveRadiance+=vec3(1.,.66,.26)*3.6;',
      aomap_fragment: 'reflectedLight.indirectDiffuse*=ao_;reflectedLight.indirectSpecular*=ao_;reflectedLight.directDiffuse*=mix(.72,1.,ao_);',
      opaque_fragment: (`if(vL>3.5&&vL<4.5)${TEMBUS(.5, .12)}` + '@\ngl_FragColor.a=1.-cermin_;')
    } });
}
export function bahanTanah(A, pelan, topeng, anjakan) {
  const m = new T.MeshStandardMaterial({ map: pelan, displacementMap: anjakan, displacementScale: 1, roughness: .9, envMapIntensity: .7 });
  return suntik(m, { kunci: 'tanah', un: { nor: A.nor, rona: A.rona, naungan: A.naungan, topeng: { value: topeng } }, vp: 'varying vec3 vP;', v: 'vP=position;', fp: 'uniform highp sampler2DArray nor,rona;uniform sampler2D naungan,topeng;varying vec3 vP;float kasar_,ao_,cermin_;vec3 dn_;',
    tukar: {
      map_fragment: `@
        vec3 k=texture2D(topeng,vMapUv).rgb;float btu=clamp(1.-k.r-k.g-k.b,0.,1.);vec2 p=vP.xz,g=p+(vec2(fbm(p*.5),fbm(p*.5+9.))-.5)*1.2;
        // Hanya lapisan yang benar-benar kelihatan disampel
        vec2 gx=dFdx(p),gy=dFdy(p);vec4 a=vec4(0.),b=vec4(0.);
        #define LAP(w,u,s,l) if(w>.02){a+=textureGrad(rona,vec3(u*s,l),gx*s,gy*s)*w;b+=textureGrad(nor,vec3(u*s,l),gx*s,gy*s)*w;}
        LAP(k.r,g,.42,5.)LAP(k.g,g,.2,6.)LAP(k.b,p,.25,7.)LAP(btu,p,.24,1.)
        float mk=fbm(p*.11+3.),hl=fbm(p*1.7);diffuseColor.rgb*=a.r*mix(1.,mix(.7,1.22,mk),k.r+k.g*.35)*mix(.92,1.08,hl);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,1.,.68),k.r*smoothstep(.5,.75,mk)*.8);
        float rb=length(p),basah=smoothstep(66.4,69.,rb+hl);diffuseColor.rgb*=1.-basah*.38;
        // Bump mapping daripada kecerunan hingar, untuk alun kecil yang tidak berulang
        float e=.12,h0=fbm(p*3.1);vec2 bp=vec2(fbm((p+vec2(e,0.))*3.1)-h0,fbm((p+vec2(0.,e))*3.1)-h0)/e*(k.r*.22+k.g*.16+btu*.1);
        dn_=vec3((b.r*2.-1.)-bp.x,0.,-(b.g*2.-1.)-bp.y);kasar_=mix(b.b,.22,basah);ao_=texture2D(naungan,vMapUv).r;cermin_=k.b*.42+basah*.3;ao_*=mix(1.,a.g,.7);`,
      roughnessmap_fragment: 'float roughnessFactor=clamp(kasar_,.06,1.);', normal_fragment_maps: 'normal=normalize(normal+(viewMatrix*vec4(dn_,0.)).xyz*.8);',
      aomap_fragment: 'reflectedLight.indirectDiffuse*=ao_;reflectedLight.indirectSpecular*=ao_;reflectedLight.directDiffuse*=mix(.6,1.,ao_);', opaque_fragment: '@\ngl_FragColor.a=1.-cermin_;'
    } });
}
function bahanDaun(map, warna, s, ayun, kunci) { // topeng alfa, dua sisi, bergoyang ditiup angin
  return suntik(new T.MeshStandardMaterial({ map, color: warna, alphaTest: .42, alphaToCoverage: true, side: T.DoubleSide, roughness: .62, envMapIntensity: .5, vertexColors: true }), { kunci,
    v: `{vec4 o=vec4(0.,0.,0.,1.);\n#ifdef USE_INSTANCING\no=instanceMatrix*o;\n#endif\nfloat g=${ayun};transformed.x+=sin(t*1.7+o.x*.4+position.y*.8)*g;transformed.z+=cos(t*1.3+o.z*.4+position.x)*g*.7;}`,
    tukar: { normal_fragment_maps: 'normal=normalize(vNormal);', opaque_fragment: TEMBUS(s, .06) + '@' } });
}
export const bahanWatak = (lut, peta) => suntik(new T.MeshStandardMaterial({ ...(peta ? { map: peta, depthWrite: false } : { vertexColors: true }), transparent: !!lut || !!peta, opacity: lut || 1, roughness: peta ? .3 : .62, envMapIntensity: .8 }), { kunci: peta ? 'muka' : 'watak', tukar: peta ? {} : { opaque_fragment: TEMBUS(.14, .1) + '@' } });

/* ---------- Tumbuhan dan batu ---------- */
export function tanam(A, letak, S, tinggi, tinggiTanah, bolehRumput) {
  const O = new T.Object3D(), putih = g => { if (!g.attributes.color) g.setAttribute('color', new T.BufferAttribute(new Uint8Array(g.attributes.position.count * 3).fill(255), 3, true)); return g; };
  const kulit = suntik(new T.MeshStandardMaterial({ color: 0x8a5f3f, vertexColors: true, roughness: .9 }), { kunci: 'kulit', un: { nor: A.nor, rona: A.rona }, vp: 'varying vec2 vK;', v: 'vK=uv*vec2(2.,1.);', fp: 'uniform highp sampler2DArray nor,rona;varying vec2 vK;', tukar: { color_fragment: '@\ndiffuseColor.rgb*=texture(rona,vec3(vK,2.)).r*texture(rona,vec3(vK,2.)).g*1.15;', roughnessmap_fragment: 'float roughnessFactor=.6+.4*texture(nor,vec3(vK,2.)).b;', normal_fragment_maps: 'normal=normalize(normal+vec3((texture(nor,vec3(vK,2.)).rg*2.-1.)*.9,0.));' } });
  const batu = bahanDunia(A), daun = bahanDaun(A.daun, 0xffffff, .9, '.05', 'daun'), pelepah = bahanDaun(A.pelepah, 0x7fb64a, .8, '.012*dot(position.xz,position.xz)*.16', 'pelepah'), w = new T.Color();
  const instan = (g, m, L, sk, warna, bayang = true) => {
    if (!L.length || !g) return; const i = new T.InstancedMesh(g, m, L.length); L.forEach((l, n) => { const s = l.s * sk; O.position.set(l.x, l.y || 0, l.z); O.rotation.set(0, l.r, 0); O.scale.set(s, s * (l.sy || 1), s); O.updateMatrix(); i.setMatrixAt(n, O.matrix); if (warna) i.setColorAt(n, w.set(warna(l, n))); }); i.castShadow = i.receiveShadow = bayang; i.computeBoundingSphere(); S.add(i); return i;
  };
  for (let v = 0; v < 3; v++) { const L = letak.filter(l => l.j === 'pokok' && l.v === v); instan(putih(A.m[`pokok${v}_batang`]), kulit, L, .92); instan(A.m[`pokok${v}_daun`], daun, L, .92, l => l.w); }
  { const L = letak.filter(l => l.j === 'kelapa'); instan(putih(A.m.kelapa_batang), kulit, L, 1, () => 0xf0d8b8); instan(A.m.kelapa_daun, pelepah, L, 1); }
  for (let v = 0; v < 3; v++) { const g = A.m['batu' + v]; if (!g) continue; const n = g.attributes.position.count; g.setAttribute('lapis', new T.BufferAttribute(new Float32Array(n).fill(1), 1)); g.setAttribute('aoV', new T.BufferAttribute(new Float32Array(n).fill(1), 1)); instan(putih(g), batu, letak.filter(l => l.j === 'batu' && l.v === v), 1, l => l.w); }
  // Rumput: kad bersilang bertopeng alfa
  const g = new T.BufferGeometry(), P = [], N = [], K = [], C = []; for (let q = 0; q < 2; q++) { const a = q * Math.PI / 2 + .4, x = Math.cos(a) * .5, z = Math.sin(a) * .5; [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach(([u, v]) => { P.push(x * u, v * .8, z * u); N.push(0, 1, 0); K.push(u * .5 + .5, v); const c = v ? 1 : .5; C.push(c, c, c); }); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(K, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  const L = [], n = tinggi ? 7000 : 2600; let b = 77; const r = () => (b = b * 16807 % 2147483647) / 2147483647; for (let c = 0; L.length < n && c < n * 6; c++) { const x = (r() * 2 - 1) * 57, z = (r() * 2 - 1) * 57; if (bolehRumput(x, z)) L.push({ x, z, y: tinggiTanah(x, z) - .03, s: .45 + r() * .65, r: r() * 6.3, h: r() }); }
  const rm = instan(g, bahanDaun(A.rumput, 0xffffff, .7, 'uv.y*uv.y*.13', 'rumput'), L, 1, l => l.h > .8 ? 0xe6f07a : l.h > .4 ? 0xc2ea78 : 0xa6d964, false); rm.receiveShadow = true; return { rumput: rm };
}

/* ---------- Langit, laut dan zarah ---------- */
export function binaLangit(R, S) {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { suria: U.suria, t: U.t, hgr: U.hgr }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;' + LANGIT + 'void main(){gl_FragColor=vec4(langitPenuh(normalize(d)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const l = new T.Mesh(new T.SphereGeometry(640, 32, 20), m), s2 = new T.Scene(), p = new T.PMREMGenerator(R); s2.add(l); const dasar = new T.Mesh(new T.CircleGeometry(600, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x9aa86a })); dasar.position.y = -12; s2.add(dasar); const e = p.fromScene(s2, 0, 1, 1000).texture; p.dispose(); l.renderOrder = 2; S.add(l); return e; // cahaya sekeliling diambil daripada langit yang sama
}
export function petaAlir(jeti) { // arah arus: mengelilingi pulau, menolak ke pantai, dan berpusar di jeti
  const n = 128, d = new Uint8Array(n * n * 4), lebar = 260; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - .5) * lebar, z = (j / (n - 1) - .5) * lebar, r = Math.hypot(x, z) || 1, k = Math.max(0, 1 - Math.max(0, r - 70) / 50); let u = -z / r * .5 - x / r * k * .75, v = x / r * .5 - z / r * k * .75; const jx = x - jeti.x, jz = z - jeti.z, q = Math.hypot(jx, jz), s = Math.exp(-q * q / 160); u += -jz / (q + 1) * s; v += jx / (q + 1) * s; u += Math.sin(z * .07) * .2; v += Math.sin(x * .06) * .2;
    const o = (j * n + i) * 4; d[o] = Math.max(0, Math.min(255, u * 127 + 128)); d[o + 1] = Math.max(0, Math.min(255, v * 127 + 128)); d[o + 3] = 255;
  } const t = new T.DataTexture(d, n, n); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
export function binaLaut(A, S, jeti) {
  const g = new T.RingGeometry(0, 1, 160, 70).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), u = Math.hypot(x, z), k = u > 1e-4 ? (64 + 636 * u ** 3) / u : 0; p.setXYZ(i, x * k, 0, z * k); }
  const m = new T.ShaderMaterial({ uniforms: { suria: U.suria, t: U.t, hgr: U.hgr, nor: A.nor, alir: { value: petaAlir(jeti) }, cermin: { value: null }, mC: { value: new T.Matrix4() }, ada: { value: 0 } },
    vertexShader: `uniform float t;uniform mat4 mC;varying vec3 p;varying vec4 q;varying float tg;void main(){p=position;float r=length(p.xz),k=smoothstep(72.,92.,r);
      tg=(sin(p.x*.21+t*1.1)+sin(p.z*.17-t*.9)+sin((p.x+p.z)*.11+t*.7)*1.3)*.11*k+sin(t*.9-r*.35)*.09*(1.-k);p.y+=tg;q=mC*vec4(position,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: 'varying vec3 p;varying vec4 q;varying float tg;uniform highp sampler2DArray nor;uniform sampler2D alir,cermin;uniform float ada;' + LANGIT + `
      vec2 om(vec2 u){return texture(nor,vec3(u,6.)).rg*2.-1.+(texture(nor,vec3(u.yx*1.7,1.)).rg*2.-1.)*.35;}
      void main(){float r=length(p.xz),j=length(cameraPosition-vec3(p.x,p.y-.55,p.z));vec3 V=normalize(cameraPosition-vec3(p.x,p.y-.55,p.z));
        // Peta aliran: dua fasa bertindih supaya riak bergerak mengikut arus tanpa lompatan
        vec2 f=(texture2D(alir,p.xz/260.+.5).rg*2.-1.)*step(r,129.)+vec2(.35,.2)*step(129.,r);float a=fract(t*.16),b=fract(t*.16+.5),w=abs(a*2.-1.);vec2 u=p.xz*.055;
        vec2 e=mix(om(u-f*a*.6),om(u+.37-f*b*.6),w)+om(p.xz*.017+t*.004)*.8;e*=mix(.32,.05,smoothstep(40.,320.,j));vec3 N=normalize(vec3(e.x,1.,e.y));
        vec3 dalam=mix(vec3(.14,.80,.72),vec3(.01,.42,.56),smoothstep(70.,98.,r));dalam=mix(dalam,vec3(.006,.19,.38),smoothstep(95.,230.,r));dalam+=vec3(.02,.16,.13)*max(tg*4.,0.);
        // Kaustik di air cetek
        float kc=pow(1.-abs(ns(p.xz*.9+e*3.+t*.5)*2.-1.),7.);dalam+=vec3(.5,.6,.45)*kc*(1.-smoothstep(70.,84.,r))*.55;
        float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 D=reflect(-V,N);D.y=abs(D.y);vec3 rf=langitAsas(D);if(ada>.5&&q.w>0.){vec2 z=q.xy/q.w+e*.16,ed=smoothstep(vec2(0.),vec2(.05),z)*smoothstep(vec2(0.),vec2(.05),1.-z);vec4 c=texture2D(cermin,z);rf=mix(rf,c.rgb,step(.001,dot(c.rgb,vec3(1.)))*ed.x*ed.y);}
        vec3 c=mix(dalam*1.05,rf,clamp(F*1.15,0.,.92));float s=pow(max(dot(normalize(suria+V),normalize(vec3(e.x*1.6,1.,e.y*1.6))),0.),420.);c+=vec3(1.,.85,.6)*s*9.*smoothstep(0.,.2,suria.y);
        float bh=fbm(p.xz*.8-f*t*.25),g=70.7+sin(t*.9)*.75+(bh-.5)*2.4,b1=smoothstep(1.5,.0,abs(r-g-.7))*smoothstep(.3,.62,bh+.18),b2=smoothstep(.6,.0,abs(r-75.6-sin(t*.9+1.)*1.1-(bh-.5)*4.))*smoothstep(.5,.72,bh+.1);
        c=mix(c,vec3(1.05),clamp(b1+b2*.55,0.,1.)*.92);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const l = new T.Mesh(g, m); l.position.y = -.55; l.renderOrder = 1; l.frustumCulled = false; S.add(l); return l;
}
export function binaZarah(S, tinggi) { // semburan air pancut, debunga terapung dan kelopak bunga; digerakkan sepenuhnya dalam GPU
  const nS = 260, nD = tinggi ? 420 : 160, nK = tinggi ? 120 : 50, n = nS + nD + nK, a = new Float32Array(n * 4), j = new Float32Array(n); for (let i = 0; i < n; i++) { for (let q = 0; q < 4; q++) a[i * 4 + q] = Math.random(); j[i] = i < nS ? 0 : i < nS + nD ? 1 : 2; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('a', new T.BufferAttribute(a, 4)); g.setAttribute('j', new T.BufferAttribute(j, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.t, px: { value: 800 }, suria: U.suria }, vertexShader: `attribute vec4 a;attribute float j;uniform float t,px;varying vec4 c;varying float jj;varying float pu;void main(){vec3 p;float s,f;jj=j;pu=t*(1.+a.w)+a.z*6.;
      if(j<.5){float arus=step(.4,a.w);f=fract(t*.62+a.x);float g=a.y*6.283,v=mix(.75,1.25,arus);p=vec3(cos(g)*v*f*(1.+a.z*.35),mix(3.9,2.55,arus)+f*(1.9-arus*1.2)-f*f*3.4,sin(g)*v*f*(1.+a.z*.35));p.xz+=vec2(cos(g),sin(g))*arus*.9;s=.11;c=vec4(.86,.96,1.05,.75*(1.-f*f));}
      else{vec3 b=vec3(26.,j<1.5?7.:9.,26.),o=a.xyz*b*2.;o.x+=t*(j<1.5?.25:.8)+sin(t*.7+a.w*9.)*.8;o.y+=j<1.5?sin(t*.5+a.w*20.)*.6:-t*.55;o.z+=cos(t*.6+a.x*9.)*.8+t*.2;vec3 k=vec3(cameraPosition.x,0.,cameraPosition.z);p=mod(o-k,b*2.)-b;p.y=mod(o.y,b.y);p.xz+=k.xz;
        s=j<1.5?.055:.17;c=j<1.5?vec4(1.9,1.6,.95,.55+.35*sin(t*2.+a.w*30.)):vec4(mix(vec3(1.,.55,.68),vec3(1.,.9,.85),a.w),.95);c.a*=smoothstep(1.,4.,distance(p,cameraPosition));}
      vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(s*px/-mv.z,1.,40.);}`,
    fragmentShader: `varying vec4 c;varying float jj,pu;void main(){vec2 u=gl_PointCoord*2.-1.;if(jj>1.5){float s=sin(pu),k=cos(pu);u=mat2(k,s,-s,k)*u;u.x/=max(.25,abs(sin(pu*.7)));if(length(u-vec2(0.,.2)*u.x*u.x)>.8)discard;gl_FragColor=c;}else gl_FragColor=vec4(c.rgb,c.a*smoothstep(1.,.1,length(u)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const z = new T.Points(g, m); z.frustumCulled = false; z.renderOrder = 3; S.add(z); return z;
}

/* ---------- Pasca-proses ---------- */
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const DALAM = `uniform sampler2D dep;uniform mat4 pI,vI,pM,vM;uniform vec3 suria,kam;uniform float t;varying vec2 u;
vec3 lihat(vec2 q){float d=texture2D(dep,q).r;vec4 v=pI*vec4(vec3(q,d)*2.-1.,1.);return v.xyz/v.w;}
float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
export function binaPasca(R, suriaL, aras) {
  const kam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), s = new T.Scene(), segi = new T.Mesh(new T.PlaneGeometry(2, 2)); segi.frustumCulled = false; s.add(segi);
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o }), H = rt({ samples: aras > 1 ? 4 : 0, depthBuffer: true, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) }), E = rt(), P = rt(), B = Array.from({ length: 5 }, () => rt()), C = Array.from({ length: 4 }, () => rt()), cermin = rt({ depthBuffer: true, samples: 0 });
  const D = { dep: { value: H.depthTexture }, pI: { value: new T.Matrix4() }, vI: { value: new T.Matrix4() }, pM: { value: new T.Matrix4() }, vM: { value: new T.Matrix4() }, suria: U.suria, hgr: U.hgr, kam: { value: new T.Vector3() }, t: U.t }, bahan = (f, un) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
  // r: SSAO, g: bayang sentuhan, b: cahaya volumetrik
  const mE = bahan(DALAM + HINGAR + `uniform sampler2D bay;uniform mat4 mB;uniform float skala;
    #include <packing>
    void main(){float d0=texture2D(dep,u).r;vec3 p=lihat(u);float j=ig(gl_FragCoord.xy),ao=0.,sc=1.;
      if(d0<.9999){vec3 dx=dFdx(p),dy=dFdy(p),n=normalize(cross(dx,dy));float r=.75*skala/max(-p.z,1.);
        if(-p.z<70.){for(int i=0;i<10;i++){float a=(float(i)+j)*2.39996,k=sqrt((float(i)+.5)/10.);vec3 q=lihat(u+vec2(cos(a),sin(a)*pM[1][1]/pM[0][0])*k*r)-p;float l=length(q);ao+=max(0.,dot(q,n)-.02-.004*-p.z)/(l*l+.12)*step(l,1.6);}ao=clamp(ao*.2,0.,1.);
          vec3 S=(vM*vec4(suria,0.)).xyz,q=p+n*.03;for(int i=1;i<9;i++){vec3 z=q+S*.42*(float(i)-.5+j)/8.;vec4 c=pM*vec4(z,1.);vec2 v=c.xy/c.w*.5+.5;float e=lihat(v).z-z.z;if(e>.025&&e<.35){sc=0.;break;}}sc=mix(sc,1.,smoothstep(25.,45.,-p.z));}}
      vec3 w=(vI*vec4(p,1.)).xyz,arah=w-kam;float pj=min(length(arah),75.);arah=normalize(arah);float vl=0.;for(int i=0;i<16;i++){vec3 q=kam+arah*pj*(float(i)+j)/16.;vec4 c=mB*vec4(q,1.);c.xyz/=c.w;float lit=1.;if(all(greaterThan(c.xyz,vec3(0.)))&&all(lessThan(c.xyz,vec3(1.))))lit=step(c.z-.002,unpackRGBAToDepth(texture2D(bay,c.xy)));
        vl+=lit*exp(-max(q.y,0.)*.16)*(.45+1.1*ns(q.xz*.13+t*.12+q.y*.2));}
      float m=max(dot(arah,suria),0.);vl*=pj/16./75.*(.35+1.7*pow(m,5.));gl_FragColor=vec4(1.-ao,sc,vl,1.);}`, { ...D, bay: { value: null }, mB: { value: new T.Matrix4() }, skala: { value: 1 } });
  // Pantulan ruang skrin pada lantai marmar, air pancut dan pasir basah. Alfa imej utama menyimpan kekuatan pantulan.
  const mP = bahan(DALAM + HINGAR + `uniform sampler2D imej;void main(){float k=1.-texture2D(imej,u).a,d0=texture2D(dep,u).r;gl_FragColor=vec4(0.);if(k<.03||d0>.9999)return;vec3 p=lihat(u);if(-p.z>60.)return;vec3 w=(vI*vec4(p,1.)).xyz,gn=(vI*vec4(normalize(cross(dFdx(p),dFdy(p))),0.)).xyz;if(gn.y<.8||w.y>(length(w.xz)<5.?3.6:.7))return;
      vec3 N=normalize(vec3((ns(w.xz*4.)-.5)*.02,1.,(ns(w.zx*4.+5.)-.5)*.02)),V=normalize(p),r=reflect(V,normalize((vM*vec4(N,0.)).xyz));float l=.12+.1*ig(gl_FragCoord.xy);vec3 q=p;float kena=0.;vec2 v;
      for(int i=0;i<26;i++){q+=r*l;l*=1.17;vec4 c=pM*vec4(q,1.);v=c.xy/c.w*.5+.5;if(v.x<0.||v.x>1.||v.y<0.||v.y>1.||q.z>-.3)break;float e=lihat(v).z-q.z;if(e>0.&&e<l*1.6+.12){vec3 a=q-r*l/1.17,b=q;for(int z=0;z<5;z++){vec3 m=(a+b)*.5;c=pM*vec4(m,1.);v=c.xy/c.w*.5+.5;if(lihat(v).z>m.z)b=m;else a=m;}kena=1.;break;}}
      float F=.25+.75*pow(1.-max(dot(-V,normalize((vM*vec4(N,0.)).xyz)),0.),3.);vec2 ed=smoothstep(vec2(0.),vec2(.1),v)*smoothstep(vec2(0.),vec2(.1),1.-v);
      if(kena>.5)gl_FragColor=vec4(min(texture2D(imej,v).rgb,vec3(1.6)),k*F*ed.x*ed.y*smoothstep(60.,35.,-p.z));}`, { ...D, imej: { value: H.texture } });
  const mT = bahan('uniform sampler2D a;uniform vec2 px;uniform float awal;varying vec2 u;vec3 s(vec2 o){vec3 c=min(texture2D(a,u+o*px).rgb,vec3(12.));if(awal>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.95,2.1,l);}return c;}void main(){gl_FragColor=vec4(s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625,1.);}', { a: { value: null }, px: { value: new T.Vector2() }, awal: { value: 0 } });
  const mN = bahan('uniform sampler2D a,b;uniform vec2 px;varying vec2 u;void main(){vec3 c=texture2D(b,u).rgb*.25;for(int i=0;i<8;i++){float g=float(i)*.7854;c+=texture2D(b,u+vec2(cos(g),sin(g))*px*1.6).rgb*.09375;}gl_FragColor=vec4(texture2D(a,u).rgb+c*.85,1.);}', { a: { value: null }, b: { value: null }, px: { value: new T.Vector2() } });
  const mA = bahan(DALAM + HINGAR + `uniform sampler2D imej,kes,pan,blm;uniform float penuh,nisbah;uniform vec3 sS;uniform vec2 pk;
    vec3 aces(vec3 v){v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
    #ifdef LICIN
    // Pelicin tepi (gaya FXAA): kabur sepanjang arah tepi sahaja, menggantikan MSAA pada mutu Sedang
    float lm(vec3 c){float l=dot(c,vec3(.3,.59,.11));return l/(1.+l);}
    vec3 ambil(vec2 q){vec2 e=pk*.5;vec3 c=texture2D(imej,q).rgb;float m=lm(c),a=lm(texture2D(imej,q+vec2(-e.x,e.y)).rgb),b=lm(texture2D(imej,q+e).rgb),g=lm(texture2D(imej,q-e).rgb),h=lm(texture2D(imej,q+vec2(e.x,-e.y)).rgb),mn=min(m,min(min(a,b),min(g,h))),mx=max(m,max(max(a,b),max(g,h)));
      if(mx-mn<max(.03,mx*.12))return c;vec2 r=vec2(-((a+b)-(g+h)),(a+g)-(b+h));r=clamp(r/(min(abs(r.x),abs(r.y))+max((a+b+g+h)*.03,.008)),-6.,6.)*e;vec3 x=.5*(texture2D(imej,q-r*.167).rgb+texture2D(imej,q+r*.167).rgb),y=x*.5+.25*(texture2D(imej,q-r*.5).rgb+texture2D(imej,q+r*.5).rgb);float l=lm(y);return l<mn||l>mx?x:y;}
    #else
    #define ambil(q) texture2D(imej,q).rgb
    #endif
    void main(){vec3 c=ambil(u);float d=texture2D(dep,u).r;vec3 p=lihat(u),w=(vI*vec4(p,1.)).xyz,V=normalize(w-kam);float j=length(w-kam),m=max(dot(V,suria),0.);
      vec3 e=vec3(1.,1.,0.);if(penuh>.5){float s=0.;e=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 q=u+vec2(x,y)*pk*1.4;float z=lihat(q).z,k=exp(-abs(z-p.z)*3./(1.+-p.z*.06));e+=texture2D(kes,q).rgb*k;s+=k;}e/=s;vec4 r=vec4(0.);float rs=0.;for(int y=-3;y<=3;y++)for(int x=-1;x<=1;x++){float k=exp(-float(y*y)*.18-float(x*x)*.5);vec4 q=texture2D(pan,u+vec2(x,y)*pk*1.6);r+=vec4(q.rgb*q.a,q.a)*k;rs+=k;}r/=rs;c=mix(c,r.rgb/max(r.a,.001),clamp(r.a,0.,.8)*step(.02,1.-texture2D(imej,u).a));}
      c*=mix(vec3(.30,.27,.34),vec3(1.),pow(e.r,1.35));c*=mix(.62,1.,e.g);
      vec3 kb=mix(vec3(.47,.73,.89),vec3(1.05,.84,.62),pow(m,5.)*.75);if(d<.9999){float f=1.-exp(-pow(j*.0017,1.8));c=mix(c,kb,f*.92);
        // Kabus rendah di atas air dan pantai
        float r=length(w.xz),kr=exp(-max(w.y+.5,0.)*.42)*smoothstep(14.,120.,j)*(.35+.9*fbm(w.xz*.028+t*.02))*(.35+.65*smoothstep(50.,85.,r));c=mix(c,kb*1.03,clamp(kr*.3,0.,.4));}
      c+=vec3(1.,.80,.52)*e.b*.36;
      vec3 b=texture2D(blm,u).rgb;c+=b*.16;if(sS.z>0.){vec2 a=(sS.xy-u)/float(JLR);vec3 g=vec3(0.);float k=1.;vec2 q=u+a*ig(gl_FragCoord.xy);for(int i=0;i<JLR;i++){float dd=texture2D(dep,q).r;g+=min(texture2D(blm,q).rgb,vec3(3.))*step(.9999,dd)*k;k*=KJL;q+=a;}c+=g/float(JLR)*vec3(1.,.82,.55)*.38*sS.z;}
      c=aces(c*1.62);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.2);c=mix(c,c*c*(3.-2.*c),.28);c+=mix(vec3(-.012,.004,.026),vec3(.024,.008,-.022),smoothstep(.2,.8,l));vec2 v=(u-.5)*vec2(nisbah,1.);c*=1.-dot(v,v)*.16;c+=(hs(gl_FragCoord.xy+fract(t))-.5)/255.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,
    { ...D, imej: { value: H.texture }, kes: { value: E.texture }, pan: { value: P.texture }, blm: { value: C[0].texture }, penuh: { value: 0 }, nisbah: { value: 1 }, sS: { value: new T.Vector3() }, pk: { value: new T.Vector2() } });
  mA.defines = aras > 1 ? { JLR: 18, KJL: '.94' } : { JLR: 8, KJL: '.87', LICIN: '' };
  const lukis = (m, t) => { segi.material = m; R.setRenderTarget(t); R.render(s, kam); }, v3 = new T.Vector3(), kc = new T.PerspectiveCamera(), a3 = new T.Vector3(), satah = [new T.Plane(new T.Vector3(0, 1, 0), .5)], biasM = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  return {
    saiz(w, h) { H.setSize(w, h); const a = w >> 1, b = h >> 1; E.setSize(a, b); P.setSize(a, b); B.forEach((r, i) => r.setSize(Math.max(1, a >> i), Math.max(1, b >> i))); C.forEach((r, i) => r.setSize(Math.max(1, a >> i), Math.max(1, b >> i))); cermin.setSize(Math.max(64, w * .4 | 0), Math.max(64, h * .4 | 0)); mA.uniforms.nisbah.value = w / h; mA.uniforms.pk.value.set(1 / a, 1 / b); },
    // Pantulan satah: dunia dilukis semula daripada kamera yang dicerminkan pada permukaan laut
    cerminkan(S, K, laut, sorok) {
      const h = -.55, u = laut.material.uniforms; K.getWorldDirection(a3); kc.position.set(K.position.x, 2 * h - K.position.y, K.position.z); v3.copy(K.position).add(a3); kc.up.set(0, 1, 0).applyQuaternion(K.quaternion).reflect(new T.Vector3(0, 1, 0)); kc.lookAt(v3.x, 2 * h - v3.y, v3.z); kc.near = K.near; kc.far = K.far; kc.projectionMatrix.copy(K.projectionMatrix); kc.projectionMatrixInverse.copy(K.projectionMatrixInverse); kc.updateMatrixWorld();
      u.mC.value.copy(biasM).multiply(kc.projectionMatrix).multiply(kc.matrixWorldInverse).multiply(laut.matrixWorld); const lama = [laut, ...sorok].map(o => [o, o.visible]); lama.forEach(([o]) => o.visible = false); R.clippingPlanes = satah; R.setRenderTarget(cermin); R.clear(); R.render(S, kc); R.setRenderTarget(null); R.clippingPlanes = []; lama.forEach(([o, v]) => o.visible = v); u.cermin.value = cermin.texture; u.ada.value = 1;
    },
    lukis(S, K, penuh) {
      R.setRenderTarget(H); R.clear(); R.render(S, K); D.pI.value.copy(K.projectionMatrixInverse); D.vI.value.copy(K.matrixWorld); D.pM.value.copy(K.projectionMatrix); D.vM.value.copy(K.matrixWorldInverse); D.kam.value.copy(K.position);
      const pn = penuh && suriaL.shadow.map; mA.uniforms.penuh.value = pn ? 1 : 0; if (pn) { mE.uniforms.bay.value = suriaL.shadow.map.texture; mE.uniforms.mB.value.copy(suriaL.shadow.matrix); mE.uniforms.skala.value = K.projectionMatrix.elements[5] * .5; lukis(mE, E); lukis(mP, P); }
      let src = H; B.forEach((b, i) => { mT.uniforms.a.value = src.texture; mT.uniforms.px.value.set(1 / src.width, 1 / src.height); mT.uniforms.awal.value = i ? 0 : 1; lukis(mT, b); src = b; });
      let bwh = B[4]; for (let i = 3; i >= 0; i--) { mN.uniforms.a.value = B[i].texture; mN.uniforms.b.value = bwh.texture; mN.uniforms.px.value.set(1 / bwh.width, 1 / bwh.height); lukis(mN, C[i]); bwh = C[i]; }
      v3.copy(K.position).addScaledVector(ARAH, 400).project(K); const d = K.getWorldDirection(a3).dot(ARAH); mA.uniforms.sS.value.set(v3.x * .5 + .5, v3.y * .5 + .5, Math.max(0, d) ** 1.5); lukis(mA, null);
    },
    buang() { [H, E, P, cermin, ...B, ...C].forEach(r => r.dispose()); }
  };
}

(() => {
  const { api, sedia, baca, simpan, giliran, hantar, MARKAH, markahAmbil, agihan, h, $, uid, masa, kocok } = PK;
  const gambar = i => h('img', { src: `gambar/w${Math.min(7, Math.max(0, +i || 0))}.webp`, alt: '', draggable: false });
  const kemasNama = t => t.trim().replace(/\s+/g, ' ');
  const kunci = o => (o.nama + '|' + (o.kelas || '')).toLowerCase();

  /* ---------- Bunyi ---------- */
  let ctx = null, senyap = baca('senyap', false);
  function nada(senarai, jenis = 'triangle', kuat = .2) {
    if (senyap) return;
    try {
      ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
      senarai.forEach(([f, mula, lama]) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + mula; o.type = jenis; o.frequency.value = f; o.connect(g).connect(ctx.destination); g.gain.setValueAtTime(kuat, t); g.gain.exponentialRampToValueAtTime(.001, t + lama); o.start(t); o.stop(t + lama); });
    } catch { /* peranti tanpa audio */ }
  }
  const bunyi = {
    betul: n => { const f = 523 * 2 ** ([0, 2, 4, 7, 9, 12][Math.min(n, 5)] / 12); nada([[f, 0, .16], [f * 1.25, .07, .16], [f * 1.5, .14, .26]]); }, // naik satu anak tangga bagi setiap jawapan berturut-turut
    salah: () => nada([[190, 0, .18], [140, .14, .3]], 'sawtooth', .12), kira: a => nada([[a ? 880 : 440, 0, a ? .5 : .18]], 'square', .08), dekat: () => nada([[740, 0, .07]], 'sine', .08),
    potong: () => nada([[659, 0, .1], [784, .09, .1], [1047, .18, .25]]), bonus: () => nada([[523, 0, .1], [784, .06, .1], [1175, .12, .1], [1568, .18, .3]]), menang: () => nada([523, 659, 784, 1047, 784, 1047, 1319].map((f, i) => [f, i * .13, .3]))
  };
  const papar = () => { $('#bunyi').textContent = senyap ? '🔇' : '🔊'; $('#bunyi').setAttribute('aria-pressed', !senyap); };
  $('#bunyi').onclick = () => { simpan('senyap', senyap = !senyap); papar(); }; papar();

  /* ---------- Data ---------- */
  // Dunia 3D dimuat hanya apabila perlu. Jika peranti tidak menyokong WebGL, permainan menggunakan kad 2D.
  let dunia = null, modul = null, muat3D = null, paparan = baca('paparan', '3');
// Mutu grafik: 'auto' atau 0 Ringan, 1 Sedang, 2 Tinggi. Mod auto mengingati aras yang mampu dijalankan oleh peranti.
  let grafik = String(baca('grafik', 'auto')), arasSedia = -1;
  const pilihAras = () => {
    if (grafik !== 'auto') return +grafik; const lepas = baca('aras-auto2', null); if (lepas !== null) return +lepas;
    const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return 0; const x = gl.getExtension('WEBGL_debug_renderer_info'), kad = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (/swiftshader|llvmpipe|basic render|software/i.test(kad) || (navigator.deviceMemory || 4) <= 2 || (navigator.hardwareConcurrency || 4) <= 2) return 0; return /nvidia|geforce|rtx|radeon (rx|pro)|apple m\d|arc\W+(\(tm\) )?[ab]\d/i.test(kad) ? 2 : 1; // Tinggi hanya untuk kad grafik khas
  };
  function lupuskan() { if (!dunia) return; dunia.buang(); PK.dunia = dunia = null; const l = $('#dunia'); l.replaceWith(l.cloneNode()); }
  const sedia3D = () => {
    if (paparan !== '3') return Promise.resolve(); const a = pilihAras(); if (dunia && a !== arasSedia) { lupuskan(); muat3D = null; } arasSedia = a;
    return muat3D ||= import('./dunia.js').then(async m => { modul = m; PK.dunia = dunia = await m.binaDunia($('#dunia'), a); dunia.saatTurun(b => { if (grafik === 'auto') simpan('aras-auto2', b); }); }).catch(e => { console.warn(e); dunia = null; paparan = '2'; });
  };
  let topik = [], kelas = [], pilih = null, dipilih = false, tab = 'pelajar';
  const papan = {}, rakaman = {}, tertunda = new Set();
  function papanPeranti(id) { // tanpa database, papan juara dibina daripada rekod peranti ini
    const r = baca('peranti', {})[id] || [], k = {}; r.forEach(x => { if (x.kelas) (k[x.kelas] ||= []).push(x.markah); });
    return { pelajar: r, bilangan: r.length, kelas: Object.entries(k).map(([a, m]) => ({ kelas: a, n: m.length, purata: Math.round(m.reduce((x, y) => x + y) / m.length) })).sort((a, b) => b.purata - a.purata) };
  }
  const susun = a => a.sort((x, y) => y.markah - x.markah || x.tempoh - y.tempoh);
  function gabung(senarai, r) { const lama = senarai.find(x => kunci(x) === kunci(r)); return lama && lama.markah >= r.markah ? senarai : susun([...senarai.filter(x => x !== lama), r]); }
  async function ambilPapan(id) {
    if (!sedia) { papan[id] = papanPeranti(id); return; }
    if (tertunda.has(id)) return; tertunda.add(id);
    try { papan[id] = await api('papan', { topikId: id }); } catch { papan[id] ||= papanPeranti(id); }
    tertunda.delete(id); if (pilih?.id === id && !$('#utama').hidden) { lukisPapan($('#papan-utama'), id); ambilRakaman(id); }
  }
  // Lawan ialah rakaman sebenar: juara, pelajar tepat di atas rekod terbaik anda, dan seorang di tengah papan
  function pilihLawan(id) {
    const p = papan[id], saya = kunci({ nama: kemasNama($('#nama').value), kelas: kemasNama($('#kelas').value) }), lain = p?.pelajar || [], aku = lain.findIndex(x => kunci(x) === saya);
    const calon = aku >= 0 ? [0, aku - 1, aku, aku - 2, aku + 1] : [0, Math.floor(lain.length / 2), lain.length - 1, 1, 2];
    return [...new Set(calon)].filter(i => lain[i]).slice(0, 3).map(i => ({ ...lain[i], rekodSaya: i === aku }));
  }
  async function ambilRakaman(id) {
    const perlu = pilihLawan(id).map(x => x.id).filter(x => x && !rakaman[x]); if (!sedia || !perlu.length) return;
    try { (await api('lawan', { id: perlu })).forEach(r => rakaman[r.id] = r); } catch { /* robot akan menggantikan lawan */ }
  }

  /* ---------- Halaman utama ---------- */
  function medanKelas() {
    const lama = $('#kelas')?.value ?? baca('pemain', {}).kelas ?? ''; $('#kelas')?.remove();
    $('#medan-kelas').append(kelas.length ? h('select', { id: 'kelas', required: true }, h('option', { value: '', textContent: BH.t.pilih }), kelas.map(k => h('option', { value: k, textContent: k, selected: k === lama }))) : h('input', { id: 'kelas', maxLength: 20, value: lama }));
  }
  function senaraiTopik() {
    $('#topik').replaceChildren(...topik.map(t => { const a = agihan(t); return h('label', { className: 'pilih' }, h('input', { type: 'radio', name: 'topik', checked: t === pilih, onchange: () => { dipilih = true; pilihTopik(t); } }), h('b', { textContent: t.tajuk }), h('small', { textContent: BH.t.ringkas(a.betul, a.jumlah, +(t.masa / 60).toFixed(1)) })); }));
    if (!topik.length) $('#topik').append(h('p', { className: 'nota', textContent: BH.t.tiadaTopik })); $('#mula').disabled = !topik.length;
  }
  function pilihTopik(t) { pilih = t; if (!t) return; lukisPapan($('#papan-utama'), t.id); ambilPapan(t.id).then(() => lukisPapan($('#papan-utama'), t.id)); }
  function lukisPapan(tempat, id, had = 10) {
    const p = papan[id], saya = kunci({ nama: kemasNama($('#nama').value), kelas: kemasNama($('#kelas')?.value || '') });
    const butang = (k, t) => h('button', { type: 'button', textContent: t, 'aria-pressed': String(tab === k), onclick: () => { tab = k; lukisPapan(tempat, id, had); } });
    const isi = [h('h2', { textContent: BH.t.papan }), h('div', { className: 'tab' }, butang('pelajar', BH.t.pelajar), butang('kelas', BH.t.sekelas))];
    if (!p) isi.push(h('p', { className: 'nota', textContent: BH.t.muat }));
    else if (!p[tab].length) isi.push(h('p', { className: 'nota', textContent: tab === 'kelas' ? BH.t.tiadaKelas : BH.t.tiadaPelajar }));
    else {
      const org = tab === 'pelajar', nama = x => org ? x.nama : x.kelas, nilai = x => org ? x.markah : x.purata, kecil = x => org ? x.kelas : BH.t.orangN(x.n);
      if (p[tab].length > 2) isi.push(h('div', { className: 'podium' }, [1, 0, 2].map(i => { const x = p[tab][i]; return h('div', { className: `p${i + 1}` + (org && kunci(x) === saya ? ' saya' : '') }, org && gambar(x.watak), h('bdi', { textContent: nama(x) }), h('small', { textContent: kecil(x) }), h('strong', {}, h('i', { textContent: i + 1 }), h('span', { textContent: nilai(x) }))); })));
      const mula = p[tab].length > 2 ? 3 : 0, aku = org ? p[tab].findIndex(x => kunci(x) === saya) : -1;
      const baris = (x, i) => h('li', { className: i === aku ? 'saya' : '' }, h('span', { className: 'no', textContent: i + 1 }), org ? gambar(x.watak) : h('span'), h('span', { className: 'nm' }, h('bdi', { textContent: nama(x) }), h('small', { textContent: kecil(x) })), h('span', { className: 'mk', textContent: nilai(x) }));
      const semua = p[tab].map(baris); isi.push(h('ol', { className: 'senarai' }, semua.slice(mula, had), aku >= had && semua[aku]));
      if (!org) isi.push(h('p', { className: 'nota', textContent: BH.t.purata }));
    }
    tempat.replaceChildren(...isi);
  }
  function terima(d) {
    topik = d.topik; kelas = d.kelas || []; const pautan = new URLSearchParams(location.search).get('t'), mahu = [dipilih && pilih?.id, pautan, baca('topik', '')].find(id => topik.some(t => t.id === id));
    medanKelas(); pilih = topik.find(t => t.id === mahu) || topik[0] || null; senaraiTopik(); pilihTopik(pilih);
  }
  function tunjuk(id) { for (const s of ['utama', 'main', 'tamat']) $('#' + s).hidden = s !== id; document.body.className = 'di-' + id; if (id !== 'main') dunia?.henti(); scrollTo(0, 0); }
  function segarBahasa() {
    $('#bahasa').replaceChildren(...Object.entries(BAHASA).map(([k, b]) => h('button', { type: 'button', textContent: b.pendek, lang: k, 'aria-label': b.nama, 'aria-pressed': String(k === BH.kini), onclick: () => { BH.tukar(k); segarBahasa(); } })));
    $('#paparan').replaceChildren(...[['3', BH.t.tiga], ['2', BH.t.dua]].map(([k, t]) => h('button', { type: 'button', textContent: t, 'aria-pressed': String(k === paparan), onclick: () => { simpan('paparan', paparan = k); if (k === '3' && !dunia) muat3D = null; segarBahasa(); } })));
    $('#medan-grafik').hidden = paparan !== '3'; $('#grafik').replaceChildren(...['auto', '0', '1', '2'].map(k => h('button', { type: 'button', textContent: k === 'auto' ? BH.t.auto : BH.t.aras[k], 'aria-pressed': String(k === grafik), onclick: () => { simpan('grafik', grafik = k); if (k === 'auto') simpan('aras-auto2', null); segarBahasa(); } })));
    if (topik.length) { medanKelas(); senaraiTopik(); lukisPapan($('#papan-utama'), pilih.id); }
  }
  const pemain = baca('pemain', {}); $('#nama').value = pemain.nama || '';
  $('#watak').append(...Array.from({ length: 8 }, (_, i) => h('label', {}, h('input', { type: 'radio', name: 'watak', value: i, checked: (pemain.watak ?? 0) === i, 'aria-label': i + 1 }), gambar(i))));
  terima(baca('mula', { topik: [TOPIK_ASAS] })); segarBahasa();
  if (sedia) api('mula').then(d => { simpan('mula', d); if (!$('#utama').hidden) terima(d); }).catch(() => { });
  $('#borang').onsubmit = e => {
    e.preventDefault(); const p = { nama: kemasNama($('#nama').value), kelas: kemasNama($('#kelas').value), watak: +new FormData(e.target).get('watak') };
    if (!p.nama) { $('#nama').value = ''; $('#nama').reportValidity(); return; }
    simpan('pemain', p); simpan('topik', pilih.id); dipilih = true; mulaPusingan(pilih, p);
  };

  /* ---------- Pusingan ---------- */
  let G = null;
  // Robot mengisi tempat kosong. Robot dilabel dengan jelas dan tidak pernah masuk ke papan juara.
  function robot(n, t, a, watak) {
    const kelajuan = [7.2, 6][n], titik = [0, 54], garis = [], had = t.masa * 2; let x = 0, z = 5.4, m = 0, urut = 0;
    for (const p of kocok(dunia.tempat).slice(0, a.betul + 3)) {
      const l = dunia.laluan(x, z, p.x, p.z); if (!l) continue; let i = 1, baki = 0;
      while (i < l.length && titik.length / 2 < had) { baki += kelajuan / 2; while (i < l.length) { const d = Math.hypot(l[i][0] - x, l[i][1] - z); if (d > baki) { x += (l[i][0] - x) / d * baki; z += (l[i][1] - z) / d * baki; baki = 0; break; } baki -= d;[x, z] = l[i++]; } titik.push(Math.round(x * 10), Math.round(z * 10)); }
      for (let q = 0; q < 3; q++) titik.push(Math.round(x * 10), Math.round(z * 10));
      const ok = Math.random() < [.84, .68][n]; urut = ok ? urut + 1 : 0; m = Math.max(0, m + markahAmbil(ok, urut)); garis.push([(titik.length / 2 - 2) * 500, m]); if (titik.length / 2 >= had) break;
    }
    return { nama: BH.t.robot(n + 1), watak, jejak: titik, garis, robot: true };
  }
  async function mulaPusingan(t, p) {
    bunyi.kira(); $('#mula').disabled = true; if (sedia) await Promise.race([ambilRakaman(t.id), new Promise(r => setTimeout(r, 4000))]); if (paparan === '3') $('#mula').textContent = BH.t.sediaPulau; await sedia3D(); $('#mula').textContent = BH.t.mula; $('#mula').disabled = false;
    const tiga = paparan === '3' && !!dunia, a = agihan(t), kata = kocok([...kocok(t.item.filter(x => x.b)).slice(0, a.betul), ...kocok(t.item.filter(x => !x.b)).slice(0, a.jumlah - a.betul)]);
    const lawan = pilihLawan(t.id).map(x => ({ ...x, ...(rakaman[x.id] || {}), nama: x.rekodSaya ? BH.t.rekodAnda : x.nama })).filter(x => x.garis?.length && x.jejak?.length > 3);
    if (tiga) for (let n = 0; n < 2 && lawan.length < 2; n++) lawan.push(robot(n, t, a, (p.watak + 3 + n * 2) % 8));
    G = { t, p, tiga, kata, sasaran: a.betul, betul: 0, salah: 0, markah: 0, turutan: 0, log: [], garis: [], lawan, mula: 0, sibuk: true, tempat: lawan.length + 1, dekat: null };
    const g = G; $('#arahan').textContent = t.arahan || t.tajuk; $('#turutan').textContent = ''; $('#ambil').hidden = true; $('#kawasan').textContent = BH.t.kawasan.dataran;
    $('#petua').textContent = tiga ? BH.t.kawal[matchMedia('(pointer:coarse)').matches ? 1 : 0] : ''; $('#main').className = tiga ? 'tiga' : 'dua';
    $('#saingan').replaceChildren(...[...lawan, { ...p, nama: BH.t.saya, aku: true }].map(x => { const el = h('li', { className: x.aku ? 'saya' : '' }, h('span', { className: 'no' }), gambar(x.watak), h('bdi', { textContent: x.nama }), h('b')); (x.aku ? g : x).el = el; return el; }));
    $('#kad2d').replaceChildren(...(tiga ? [] : kata.map(k => h('button', { type: 'button', dir: 'auto', textContent: k.t, onclick: e => ambil(k.id, e.currentTarget) }))));
    tunjuk('main'); tulis('#markah', 0); kemas(0);
    if (tiga) {
      const fon = '"Marhey","Readex Pro",Tahoma,sans-serif'; await Promise.race([document.fonts.load('700 40px "Marhey"', 'ابجA'), new Promise(r => setTimeout(r, 1500))]).catch(() => { });
      if (G !== g) return;
      dunia.sedia({ kata, saya: p, lawan, fon, panggil: { masa: () => performance.now() - g.mula, dekat, kawasan: k => { $('#kawasan').textContent = BH.t.kawasan[k]; }, bonus: j => { bunyi.bonus(); seru(BH.t[j]); } } }); kemas(0);
    }
    const k = $('#kira'); k.hidden = false;
    for (const n of ['3', '2', '1']) { k.replaceChildren(h('span', { textContent: n }), h('p', { dir: 'auto', textContent: t.arahan || t.tajuk }), h('small', { textContent: BH.t.peraturan })); bunyi.kira(); await new Promise(r => setTimeout(r, 850)); if (G !== g) return; }
    bunyi.kira(true); k.hidden = true; g.mula = performance.now(); g.sibuk = false; if (tiga) dunia.lari(); if (tiga) setTimeout(() => { if (G === g && !g.dekat) $('#petua').textContent = BH.t.dekati; }, 7000);
    // Masa disemak melalui jam peranti, jadi pusingan tetap tamat walaupun tab disembunyikan
    const semak = setInterval(() => { if (G !== g || g.habis) return clearInterval(semak); if (performance.now() - g.mula >= t.masa * 1000) habis(g, 'masa'); }, 250);
    let lukis = 0; requestAnimationFrame(function gelung(kini) { if (G !== g || g.habis) return; if (kini - lukis > 90) { lukis = kini; kemas(performance.now() - g.mula); } requestAnimationFrame(gelung); });
  }
  const tulis = (s, v) => { const e = $(s); if (e.textContent !== String(v)) e.textContent = v; };
  const main = (el, k) => { el.classList.remove(k); void el.offsetWidth; el.classList.add(k); };
  let jamSeru; function seru(t) { $('#seru').replaceChildren(h('span', { textContent: t })); clearTimeout(jamSeru); jamSeru = setTimeout(() => $('#seru').replaceChildren(), 1900); }
  function kemas(ms) {
    const g = G, baki = Math.max(0, g.t.masa - ms / 1000), nilai = l => { let m = 0; for (const [t, s] of l.garis) { if (t > ms) break; m = s; } return m; };
    const semua = [...g.lawan.map(l => ({ el: l.el, m: nilai(l) })), { el: g.el, m: g.markah, aku: true }].sort((a, b) => b.m - a.m || !!b.aku - !!a.aku);
    semua.forEach((x, i) => { x.el.style.order = i; const [no, , , b] = x.el.children; if (no.textContent !== String(i + 1)) no.textContent = i + 1; if (b.textContent !== String(x.m)) b.textContent = x.m; });
    const tempat = semua.findIndex(x => x.aku) + 1; if (g.baru && g.lawan.length && tempat < g.tempat) { seru(tempat === 1 ? BH.t.mendahului : BH.t.naik(tempat)); bunyi.potong(); } if (ms) g.tempat = tempat; g.baru = false;
    if (baki < 60 && g.t.masa > 90 && ms && !g.amaran) { g.amaran = true; seru(BH.t.minit); }
    tulis('#jam', masa(Math.ceil(baki)).replace(/^0/, '')); $('#jam').parentNode.classList.toggle('cemas', baki < 30 && ms > 0); tulis('#markah', g.markah); tulis('#jumpa', `${g.betul}/${g.sasaran}`); if (g.tiga) lukisPelan($('#pelan canvas'), false);
  }
  function lukisPelan(c, besar) {
    const k = dunia?.keadaan(); if (!k) return; const x = c.getContext('2d'), n = c.width, s = n / 160, P = v => v * s + n / 2, titik = (X, Z, r, w, t = '#07363f') => { x.beginPath(); x.arc(P(X), P(Z), r * n / 300, 0, 7); x.fillStyle = w; x.fill(); x.lineWidth = 2 * n / 300; x.strokeStyle = t; x.stroke(); };
    x.fillStyle = '#25a9b8'; x.fillRect(0, 0, n, n); x.save(); x.beginPath(); x.arc(n / 2, n / 2, 69 * s, 0, 7); x.clip(); x.drawImage(dunia.kanvasPelan, 0, 0, n, n); x.restore();
    { const j = modul.KAWASAN[3], a = Math.atan2(j.z, j.x); x.save(); x.translate(n / 2, n / 2); x.rotate(a); x.fillStyle = '#a8683c'; x.fillRect(59 * s, -2.5 * s, 19 * s, 5 * s); x.restore(); }
    k.peti.forEach(p => { if (p.tahap || p.baca) titik(p.x, p.z, besar ? 4 : 6, p.tahap === 1 ? '#2fb35a' : p.tahap === 2 ? '#f0503f' : '#ffffff'); });
    k.lawan.forEach(l => titik(l.x, l.z, besar ? 4 : 6, '#8b55c4', '#fff'));
    x.save(); x.translate(P(k.saya.x), P(k.saya.z)); x.rotate(-k.saya.a); const u = n / 300 * (besar ? .8 : 1.15); x.beginPath(); x.moveTo(0, 15 * u); x.lineTo(-11 * u, -10 * u); x.lineTo(0, -4 * u); x.lineTo(11 * u, -10 * u); x.closePath(); x.fillStyle = '#ff5a4e'; x.strokeStyle = '#fff'; x.lineWidth = 4 * u; x.stroke(); x.fill(); x.restore();
    if (besar) { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${n * .032}px "Marhey",sans-serif`; x.lineWidth = n * .009; x.lineJoin = 'round'; x.strokeStyle = '#07363f'; x.fillStyle = '#fff'; modul.KAWASAN.forEach(z => { const t = BH.t.kawasan[z.k], y = P(z.z) + (z.k === 'dataran' ? 0 : -11 * s); x.strokeText(t, P(z.x), y); x.fillText(t, P(z.x), y); }); }
  }
  $('#pelan').onclick = () => {
    if (!G?.tiga) return; const c = h('canvas', { width: 900, height: 900, className: 'pelan-besar' }), d = $('#dialog'), T = BH.t; let id; const lukis = () => { if (!d.open || !dunia.keadaan()) return clearInterval(id); lukisPelan(c, true); };
    d.replaceChildren(h('h2', { textContent: T.pelan }), c, h('ul', { className: 'petunjuk' }, [['#fff', T.petiBaca], ['#2fb35a', T.petiBetul], ['#f0503f', T.petiSalah], ['#ff5a4e', T.saya]].map(([w, t], i) => h('li', {}, h('i', { style: `background:${w}`, className: i === 3 ? 'aku' : '' }), t))), h('button', { type: 'button', className: 'butang', textContent: T.tutup, onclick: () => d.close() }));
    d.showModal(); lukis(); id = setInterval(lukis, 120);
  };

  function dekat(id) {
    const g = G; if (!g) return; const k = g.dekat = g.kata.find(x => x.id === id) || null, b = $('#ambil'); b.hidden = !k || g.sibuk; if (k) { b.firstChild.textContent = k.t; bunyi.dekat(); $('#petua').textContent = ''; }
  }
  function ambil(id, el) {
    const g = G; if (!g || g.sibuk || g.habis || g.log.some(l => l[0] === id)) return; const ms = Math.round(performance.now() - g.mula); if (ms >= g.t.masa * 1000) return;
    const x = g.kata.find(k => k.id === id), ok = !!x.b; if (ok) { g.betul++; g.turutan++; } else { g.salah++; g.turutan = 0; }
    const dapat = markahAmbil(ok, g.turutan); g.markah = Math.max(0, g.markah + dapat); g.baru = true; g.log.push([id, ms]); g.garis.push([ms, g.markah]);
    const teks = (dapat > 0 ? '+' : '−') + Math.abs(dapat);
    if (g.tiga) { dunia.buka(id, ok, teks); g.dekat = null; $('#ambil').hidden = true; } else { el.disabled = true; el.classList.add(ok ? 'ya' : 'tidak'); el.dataset.m = teks; }
    ok ? bunyi.betul(g.turutan) : (bunyi.salah(), navigator.vibrate?.(120), main($('#main'), 'gegar'));
    main($('#markah'), 'naik'); $('#turutan').textContent = g.turutan > 1 ? '🔥 ' + BH.t.turutan(g.turutan) : ''; if (g.turutan > 1) main($('#turutan'), 'naik');
    const baki = g.sasaran - g.betul; if (ok && baki && baki <= 3) seru(BH.t.tinggal(baki)); if (!baki) habis(g, 'penuh');
  }
  $('#ambil').onclick = () => G?.dekat && ambil(G.dekat.id);
  addEventListener('keydown', e => { if (!G?.tiga || $('#main').hidden || $('#dialog').open || e.repeat) return; if (e.code === 'KeyM') $('#pelan').click(); if (['Space', 'Enter', 'KeyE'].includes(e.code) && !(e.target.closest?.('button') && e.code !== 'KeyE' && e.target.id !== 'ambil')) { e.preventDefault(); if (G.dekat) ambil(G.dekat.id); } });
  $('#keluar').onclick = () => {
    const g = G, d = $('#dialog'); const pergi = () => { d.close(); G = null; $('#kira').hidden = true; tunjuk('utama'); }; if (!g || g.sibuk) return pergi(); if (g.habis) return;
    d.replaceChildren(h('h2', { textContent: BH.t.berhenti }), h('p', { textContent: BH.t.masaJalan }), h('div', { className: 'susun' }, h('button', { type: 'button', className: 'butang', textContent: BH.t.sambung, onclick: () => d.close() }), g.log.length > 0 && h('button', { type: 'button', className: 'butang putih', textContent: BH.t.hantar, onclick: () => { d.close(); if (!g.habis) habis(g, 'awal'); } }), h('button', { type: 'button', className: 'pautan', textContent: BH.t.tinggalkan, onclick: pergi }))); d.showModal();
  };

  /* ---------- Tamat ---------- */
  function habis(g, sebab) {
    if (g.habis) return; const ms = Math.min(g.t.masa * 1000, Math.round(performance.now() - g.mula)); $('#dialog').close();
    g.habis = true; g.sebab = sebab; g.tempohMs = ms; g.bonus = sebab === 'penuh' ? Math.floor((g.t.masa * 1000 - ms) / 1000) * MARKAH.saat : 0; g.markah += g.bonus; if (g.bonus) g.garis.push([ms, g.markah]);
    kemas(ms); $('#ambil').hidden = true; if (g.tiga) dunia.tamat(); $('#main').classList.add('habis'); seru(sebab === 'penuh' ? BH.t.selesai : sebab === 'masa' ? BH.t.habisMasa : BH.t.tamatAwal); bunyi.menang(); const jejak = g.tiga ? [...dunia.jejak()] : [];
    setTimeout(() => G === g && tamat(g, jejak), g.tiga ? 2200 : 900);
  }
  function tamat(g, jejak) {
    const id = g.t.id, r = { ...g.p, markah: g.markah, tempoh: Math.round(g.tempohMs / 1000) }, lama = papan[id] || papanPeranti(id), terbaik = lama.pelajar.find(x => kunci(x) === kunci(r)), juara = lama.pelajar[0], rekod = !terbaik || r.markah > terbaik.markah, T = BH.t;
    const rek = { id: uid(), topikId: id, ...g.p, set: g.kata.map(x => x.id), log: g.log, tempohMs: g.tempohMs, jejak }; simpan('giliran', [...giliran(), rek].slice(-60));
    // Simpanan peranti menyimpan jejak supaya rekod sendiri boleh dilawan tanpa database
    const semua = baca('peranti', {}); semua[id] = gabung(semua[id] || [], { ...r, garis: g.garis, jejak }).slice(0, 12); simpan('peranti', semua);
    const p = gabung(lama.pelajar, r); papan[id] = sedia ? { ...lama, pelajar: p, bilangan: Math.max(p.length, lama.bilangan) } : papanPeranti(id);
    const depan = lama.pelajar.filter(x => kunci(x) !== kunci(r) && x.markah >= r.markah), tempat = depan.length + 1, hadapan = depan.at(-1), juaraBaharu = tempat === 1 && rekod && r.markah > 0;
    const kepala = juaraBaharu ? (juara ? T.juaraBaharu : T.juaraPertama) : rekod && terbaik ? T.rekodBaharu : g.sebab === 'penuh' ? T.selesai : g.sebab === 'masa' ? T.habisMasa : T.tamatAwal;
    const cabaran = hadapan ? T.kurang(hadapan.markah - r.markah + 1, '\u2068' + hadapan.nama + '\u2069') : juaraBaharu ? T.teratas : terbaik ? T.terbaik(terbaik.markah) : '';
    const dipilihId = new Set(g.log.map(l => l[0])), silap = g.kata.filter(x => !x.b && dipilihId.has(x.id)), lepas = g.kata.filter(x => x.b && !dipilihId.has(x.id));
    const senarai = (t, a, k) => a.length > 0 && h('div', { className: 'ulang ' + k }, h('h3', { textContent: t }), h('ul', {}, a.map(x => h('li', {}, h('b', { dir: 'auto', textContent: x.t }), x.n && h('p', { dir: 'auto', textContent: x.n })))));
    const kadPapan = h('section', { className: 'kad papan' });
    $('#tamat').replaceChildren(h('div', { className: 'lebar' },
      h('div', { className: 'lajur' }, h('section', { className: 'hasil' }, gambar(g.p.watak), h('div', {}, h('h1', { textContent: kepala }), h('p', { className: 'besar-no', textContent: g.markah }), g.bonus > 0 && h('p', { textContent: T.bonusMasa(g.bonus) }), h('p', { className: 'tmp', textContent: T.kedudukan(tempat, Math.max(papan[id].bilangan, tempat)) }), h('p', { textContent: cabaran })),
        h('div', { className: 'fakta' }, h('div', {}, h('b', { textContent: `${g.betul}/${g.sasaran}` }), T.dijumpai), h('div', {}, h('b', { textContent: g.salah }), T.silap), h('div', {}, h('b', { textContent: masa(r.tempoh) }), T.masa))),
        h('div', { className: 'tindak' }, h('button', { className: 'butang', textContent: T.lagi, onclick: () => mulaPusingan(g.t, g.p) }), h('button', { className: 'butang putih', textContent: T.utama, onclick: () => { G = null; tunjuk('utama'); terima(baca('mula', { topik: [TOPIK_ASAS] })); } })),
        h('p', { id: 'status', role: 'status', textContent: sedia ? T.menyimpan : T.peranti }), (silap.length || lepas.length) > 0 && h('section', { className: 'kad' }, h('h2', { textContent: T.ulang }), senarai(T.bukan, silap, 'tidak'), senarai(T.terlepas, lepas, 'ya'))), kadPapan));
    tab = 'pelajar'; lukisPapan(kadPapan, id); tunjuk('tamat'); if (tempat <= 3 || rekod) konfeti(); semasa = { id: rek.id, kad: kadPapan }; hantar(terimaRekod);
  }
  // Database mungkin menjawab kemudian jika talian lambat, jadi semak sama ada halaman tamat ini masih dibuka
  let semasa = null;
  function terimaRekod(r, hasil) {
    if (hasil?.papan) papan[r.topikId] = hasil.papan; if (semasa?.id !== r.id || !$('#status')) return;
    $('#status').textContent = hasil ? BH.t.disimpan : BH.t.berubah; lukisPapan(semasa.kad, r.topikId); ambilRakaman(r.topikId);
  }
  function konfeti() { const w = ['#ffc535', '#18a8a0', '#ff5a4e', '#ffffff', '#f0679a']; for (let i = 0; i < 70; i++) { const k = h('div', { className: 'konfeti', style: `left:${Math.random() * 100}%;background:${w[i % 5]};animation-delay:${Math.random() * .7}s` }); document.body.append(k); setTimeout(() => k.remove(), 3500); } }
  hantar(terimaRekod); addEventListener('online', () => hantar(terimaRekod));
})();

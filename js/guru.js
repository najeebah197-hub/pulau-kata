(() => {
  const { api, sedia, h, $, masa } = PK;
  const isi = $('#isi'), dialog = $('#dialog');
  let topik = [], kelas = [], rekod = [], halaman = 'keputusan', tapis = { topik: '', kelas: '', cari: '' };

  let jam;
  const maklum = t => { const m = $('#makluman'); m.textContent = t; m.classList.add('on'); clearTimeout(jam); jam = setTimeout(() => m.classList.remove('on'), 3500); };
  const b = (t, f, k = '') => h('button', { type: 'button', className: 'b ' + k, textContent: t, onclick: f });
  const bdi = t => h('bdi', { textContent: t });
  const tarikh = s => new Date(s).toLocaleString('ms-MY', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const peratus = (a, n) => n ? Math.round(a / n * 100) : 0;

  // Semua panggilan melalui fungsi ini: butang dikunci semasa menunggu, dan log masuk tamat dikendalikan di satu tempat
  async function buat(butang, kerja) {
    if (butang) butang.disabled = true;
    try { return await kerja(); }
    catch (e) { if (e.code === 'MASUK') { sessionStorage.removeItem('pk-token'); dialog.close(); masuk(e.message); } else maklum(e.message); }
    finally { if (butang) butang.disabled = false; }
  }

  function masuk(mesej = '') {
    $('#keluar').hidden = true;
    const kata = h('input', { type: 'password', autocomplete: 'current-password', required: true }), ralat = h('p', { className: 'ralat', textContent: sedia ? mesej : 'Database belum disambung. Ikut PANDUAN.md, kemudian isi URL dalam js/config.js.' });
    const btn = h('button', { className: 'b utama', textContent: 'Log masuk', disabled: !sedia });
    isi.replaceChildren(h('form', { className: 'kad masuk', onsubmit: async e => {
      e.preventDefault(); btn.disabled = true; btn.textContent = 'Menyemak...';
      try { sessionStorage.setItem('pk-token', (await api('guru.masuk', { kata: kata.value })).token); await muat(); }
      catch (x) { ralat.textContent = x.message; btn.disabled = false; btn.textContent = 'Log masuk'; }
    } }, h('h2', { textContent: 'Log masuk guru' }), h('label', {}, 'Kata laluan', kata), btn, ralat));
  }
  async function muat() {
    isi.replaceChildren(h('p', { textContent: 'Memuatkan data...' }));
    const [t, r] = await Promise.all([api('topik.semua'), api('keputusan.senarai')]);
    topik = t.topik; kelas = t.kelas; rekod = r; $('#keluar').hidden = false; lukis();
  }
  $('#keluar').onclick = () => { sessionStorage.removeItem('pk-token'); masuk(); };

  const HAL = { keputusan: ['Keputusan pelajar', halKeputusan], analisis: ['Analisis perkataan', halAnalisis], topik: ['Topik', halTopik], tetapan: ['Tetapan', halTetapan] };
  function lukis() {
    isi.replaceChildren(h('nav', { className: 'menu' }, Object.entries(HAL).map(([k, [t]]) => h('button', { type: 'button', textContent: t, 'aria-current': k === halaman && 'page', onclick: () => { halaman = k; lukis(); } }))),
      h('div', {}, HAL[halaman][1]()));
  }

  /* ---------- Keputusan ---------- */
  function penapis(segar, cari) {
    const kls = [...new Set(rekod.map(r => r.kelas).filter(Boolean))].sort(), tpk = [...new Map([...topik.map(t => [t.id, t.tajuk]), ...rekod.filter(r => !topik.some(t => t.id === r.topikId)).map(r => [r.topikId, r.topik + ' (dipadam)'])])];
    const s = (label, k, pilihan) => h('label', {}, label, h('select', { onchange: e => { tapis[k] = e.target.value; segar(); } }, h('option', { value: '', textContent: 'Semua' }), pilihan.map(([v, t]) => h('option', { value: v, textContent: t, selected: tapis[k] === v }))));
    return [s('Topik', 'topik', tpk), s('Kelas', 'kelas', kls.map(k => [k, k])), cari && h('label', {}, 'Cari nama', h('input', { type: 'search', value: tapis.cari, oninput: e => { tapis.cari = e.target.value; segar(); } }))];
  }
  const ditapis = cari => rekod.filter(r => (!tapis.topik || r.topikId === tapis.topik) && (!tapis.kelas || r.kelas === tapis.kelas) && (!cari || r.nama.toLowerCase().includes(tapis.cari.trim().toLowerCase())));
  const kosong = t => h('p', { textContent: t });

  function halKeputusan() {
    const tempat = h('div');
    const segar = () => {
      const r = ditapis(true);
      if (!r.length) return tempat.replaceChildren(kosong(rekod.length ? 'Tiada rekod sepadan dengan tapisan ini.' : 'Belum ada pelajar yang bermain. Kongsi pautan permainan untuk bermula.'));
      const jb = r.reduce((a, x) => a + x.betul, 0), jj = r.reduce((a, x) => a + x.jumlah, 0);
      tempat.replaceChildren(
        h('div', { className: 'ringkas' }, h('div', {}, h('b', { textContent: r.length }), 'permainan'), h('div', {}, h('b', { textContent: new Set(r.map(x => (x.nama + '|' + x.kelas).toLowerCase())).size }), 'pelajar'), h('div', {}, h('b', { textContent: peratus(jb, jj) + '%' }), 'jawapan dijumpai')),
        h('div', { className: 'bekas' }, h('table', {}, h('thead', {}, h('tr', {}, ['Nama', 'Kelas', 'Topik'].map(t => h('th', { textContent: t })), ['Dijumpai', 'Tersalah', 'Masa', 'Markah', 'Dimainkan'].map(t => h('th', { className: 'n', textContent: t })))),
          h('tbody', {}, r.slice(0, 300).map(x => h('tr', { className: 'klik', onclick: () => butiran(x) }, h('td', {}, h('button', { type: 'button', className: 'nama' }, bdi(x.nama))), h('td', {}, bdi(x.kelas)), h('td', {}, bdi(x.topik)),
            [`${x.betul}/${x.jumlah}`, x.salah, masa(x.tempoh), x.markah, tarikh(x.masa)].map(v => h('td', { className: 'n', textContent: v }))))))),
        r.length > 300 ? kosong('300 rekod terkini dipaparkan. Muat turun CSV untuk melihat semua.') : '');
    };
    segar();
    return h('div', {}, h('div', { className: 'alat' }, penapis(segar, true), b('Muat semula', e => buat(e.target, async () => { rekod = await api('keputusan.senarai'); lukis(); })), b('Muat turun CSV', () => csv(ditapis(true)))), tempat);
  }
  const SEMAK = { betul: ['ya', '✓ Betul'], salah: ['tidak', '✗ Salah'], terlepas: ['lepas', 'Terlepas'] };
  function butiran(x) {
    dialog.replaceChildren(h('h2', {}, bdi(x.nama), x.kelas && ' ', x.kelas && bdi(`(${x.kelas})`)), h('p', {}, bdi(x.topik), `: ${x.markah} markah, ${x.betul} daripada ${x.jumlah} jawapan dijumpai, ${x.salah} tersalah`),
      h('div', { className: 'bekas' }, h('table', {}, h('thead', {}, h('tr', {}, ['Perkataan', 'Semakan'].map(t => h('th', { textContent: t })), h('th', { className: 'n', textContent: 'Diambil pada' }))),
        h('tbody', {}, x.butiran.map(([t, k, s]) => h('tr', {}, h('td', {}, bdi(t)), h('td', { className: SEMAK[k][0], textContent: SEMAK[k][1] }), h('td', { className: 'n', textContent: s === '' ? '-' : masa(s) })))))),
      h('div', { className: 'kaki' }, b('Padam rekod ini', e => { if (confirm(`Padam rekod ${x.nama}? Tindakan ini tidak boleh dibatalkan.`)) buat(e.target, async () => { await api('keputusan.padam', { id: x.id }); rekod = rekod.filter(r => r !== x); dialog.close(); lukis(); maklum('Rekod dipadam.'); }); }, 'bahaya'), b('Tutup', () => dialog.close(), 'utama')));
    dialog.showModal(); dialog.scrollTop = 0;
  }
  function csv(r) {
    // Tanda ' menghalang Excel daripada menjalankan teks pelajar sebagai formula
    const s = v => { v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const baris = [['Nama', 'Kelas', 'Topik', 'Markah', 'Dijumpai', 'Jumlah jawapan', 'Tersalah', 'Saat', 'Dimainkan', 'Tersalah ambil', 'Terlepas']];
    r.forEach(x => baris.push([x.nama, x.kelas, x.topik, x.markah, x.betul, x.jumlah, x.salah, x.tempoh, new Date(x.masa).toLocaleString('ms-MY'), ...['salah', 'terlepas'].map(k => x.butiran.filter(j => j[1] === k).map(j => j[0]).join('، '))]));
    const a = h('a', { href: URL.createObjectURL(new Blob(['\ufeff' + baris.map(x => x.map(s).join(',')).join('\r\n')], { type: 'text/csv' })), download: 'keputusan-pelajar.csv' });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  /* ---------- Analisis ---------- */
  function halAnalisis() {
    const tempat = h('div');
    const segar = () => {
      const p = new Map(), main = new Map();
      ditapis(false).forEach(r => {
        main.set(r.topikId, (main.get(r.topikId) || 0) + 1);
        r.butiran.forEach(([t, k]) => { const id = r.topikId + '|' + t, x = p.get(id) || { t, topikId: r.topikId, topik: r.topik, betul: 0, salah: 0, terlepas: 0 }; x[k]++; p.set(id, x); });
      });
      const semua = [...p.values()], jwp = semua.filter(x => x.betul + x.terlepas).map(x => ({ ...x, q: peratus(x.betul, x.betul + x.terlepas), n: x.betul + x.terlepas })).sort((a, c) => a.q - c.q), silap = semua.filter(x => x.salah).map(x => ({ ...x, q: peratus(x.salah, main.get(x.topikId)), n: main.get(x.topikId) })).sort((a, c) => c.salah - a.salah);
      const jadual = (tajuk, nota, senarai, k, tiada) => h('section', {}, h('h2', { textContent: tajuk }), h('p', { className: 'nota', textContent: nota }), !senarai.length ? kosong(tiada) : h('div', { className: 'bekas' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', { textContent: 'Perkataan' }), h('th', { textContent: 'Topik' }), h('th', { className: 'n', textContent: 'Permainan' }), h('th'))),
        h('tbody', {}, senarai.map(x => h('tr', {}, h('td', {}, h('b', {}, bdi(x.t))), h('td', {}, bdi(x.topik)), h('td', { className: 'n', textContent: `${x.q}% (${x[k]}/${x.n})` }), h('td', {}, h('div', { className: 'palang' + (k === 'salah' || x.q < 60 ? ' lemah' : '') }, h('i', { style: `width:${x.q}%` })))))))));
      tempat.replaceChildren(!semua.length ? kosong('Belum ada jawapan untuk dianalisis.') : h('div', { className: 'analisis' }, jadual('Jawapan yang sukar dijumpai', 'Peratus permainan yang berjaya menjumpai jawapan ini. Yang paling sukar di atas.', jwp, 'betul', ''), jadual('Perkataan yang mengelirukan', 'Bukan jawapan, tetapi tersalah diambil oleh pelajar.', silap, 'salah', 'Tiada pelajar tersalah ambil.')));
    };
    segar();
    return h('div', {}, h('div', { className: 'alat' }, penapis(segar, false)), tempat);
  }

  /* ---------- Topik ---------- */
  const muatTopik = async () => { topik = (await api('topik.semua')).topik; lukis(); };
  const salinTeks = async t => { try { await navigator.clipboard.writeText(t); maklum('Pautan disalin.'); } catch { prompt('Salin pautan ini:', t); } };
  function halTopik() {
    const kad = t => h('div', { className: 'topik-item' + (t.aktif ? '' : ' arkib') },
      h('div', {}, h('h3', {}, bdi(t.tajuk)), h('p', {}, `${t.item.filter(x => x.b).length} jawapan, ${t.item.filter(x => !x.b).length} bukan jawapan, ${+(t.masa / 60).toFixed(1)} minit`), h('p', { textContent: `Dimainkan ${rekod.filter(r => r.topikId === t.id).length} kali` + (t.aktif ? '' : ', disembunyikan daripada pelajar') })),
      h('div', { className: 'tindakan' },
        b('Sunting', () => borang(t)), b('Salin', () => borang({ ...t, id: '', tajuk: t.tajuk + ' (2)' })),
        t.aktif && b('Salin pautan', () => salinTeks(new URL('index.html?t=' + encodeURIComponent(t.id), location.href).href)),
        b(t.aktif ? 'Sembunyikan' : 'Guna semula', e => buat(e.target, async () => { await api('topik.aktif', { id: t.id, aktif: !t.aktif }); await muatTopik(); maklum(t.aktif ? 'Topik disembunyikan. Ia masih tersimpan.' : 'Topik dipaparkan semula kepada pelajar.'); })),
        b('Musim baharu', e => { if (confirm(`Mulakan musim baharu untuk "${t.tajuk}"? Papan juara bermula kosong. Rekod lama kekal dalam panel ini.`)) buat(e.target, async () => { await api('topik.musim', { id: t.id }); maklum('Papan juara topik ini bermula semula.'); }); }),
        !t.aktif && b('Padam', e => { if (confirm(`Padam topik "${t.tajuk}" selama-lamanya? Rekod jawapan pelajar tidak dipadam.`)) buat(e.target, async () => { await api('topik.padam', { id: t.id }); await muatTopik(); maklum('Topik dipadam.'); }); }, 'bahaya')));
    return h('div', {}, h('div', { className: 'alat' }, b('+ Tambah topik', () => borang({ id: '', tajuk: '', arahan: '', masa: 300, had: 0, item: [] }), 'utama')),
      h('div', { className: 'topik-senarai' }, [...topik].sort((a, c) => c.aktif - a.aktif).map(kad)));
  }

  // Satu perkataan setiap baris. Penjelasan pilihan ditulis selepas tanda |
  const keBaris = a => a.map(x => x.t + (x.n ? ' | ' + x.n : '')).join('\n');
  const dariBaris = (s, betul) => s.split('\n').map(x => { const [t, ...n] = x.split('|'), k = v => v.replace(/\s+/g, ' ').trim(); return { t: k(t), n: k(n.join('|')), b: betul }; }).filter(x => x.t);
  function borang(t) {
    const tajuk = h('input', { value: t.tajuk, dir: 'auto', maxLength: 120 }), arahan = h('input', { value: t.arahan, dir: 'auto', maxLength: 160, placeholder: 'Contoh: اختر الكلمات التي تمثل العرضي' });
    const minit = h('input', { type: 'number', min: 1, max: 15, step: .5, value: t.masa / 60 }), had = h('input', { type: 'number', min: 4, max: 42, value: t.had || '', placeholder: 'Semua (paling banyak 42)' });
    const kotak = [1, 0].map(k => h('textarea', { value: keBaris(t.item.filter(x => !!x.b === !!k)), dir: 'auto', oninput: () => kira() })), ralat = h('p', { className: 'ralat', role: 'alert' }), bil = [h('span'), h('span')];
    const kira = () => kotak.forEach((e, i) => bil[i].textContent = ` (${dariBaris(e.value).length})`);
    const sumber = h('select', {}, topik.flatMap(x => [1, 0].map(k => h('option', { value: x.id + '|' + k, textContent: `${x.tajuk}: ${k ? 'jawapan' : 'bukan jawapan'} (${x.item.filter(y => !!y.b === !!k).length})` }))));
    const sasar = h('select', {}, ['Jawapan yang betul', 'Bukan jawapan'].map((s, i) => h('option', { value: i, textContent: s })));
    const guna = () => {
      const [id, k] = sumber.value.split('|'), ada = new Set(kotak.flatMap(e => dariBaris(e.value).map(x => x.t))), baru = topik.find(x => x.id === id).item.filter(x => !!x.b === !!+k && !ada.has(x.t)), e = kotak[sasar.value];
      e.value = [e.value.trim(), keBaris(baru)].filter(Boolean).join('\n'); kira(); maklum(`${baru.length} perkataan dimasukkan. Perkataan yang sudah ada tidak diulang.`);
    };
    const simpan = async e => {
      ralat.textContent = ''; const item = kotak.flatMap((x, i) => dariBaris(x.value, i ? 0 : 1)).map(x => ({ ...x, id: t.id && t.item.find(y => y.t === x.t)?.id })), kali = item.map(x => x.t), dua = kali.find((x, i) => kali.indexOf(x) !== i);
      if (dua) { ralat.textContent = `"${dua}" ditulis lebih daripada sekali. Setiap perkataan perlu berada dalam satu kotak sahaja.`; return; }
      if (item.length > 150) { ralat.textContent = 'Had satu topik ialah 150 perkataan.'; return; }
      const btn = e.target; btn.disabled = true;
      try { await api('topik.simpan', { id: t.id, tajuk: tajuk.value, arahan: arahan.value, masa: Math.round(minit.value * 60), had: +had.value || 0, item }); dialog.close(); await buat(null, muatTopik); maklum('Topik disimpan.'); }
      catch (x) { if (x.code === 'MASUK') { dialog.close(); masuk(x.message); } else ralat.textContent = x.message; }
      btn.disabled = false;
    };
    kira();
    dialog.replaceChildren(h('h2', { textContent: t.id ? 'Sunting topik' : 'Topik baharu' }), h('div', { className: 'dua' }, h('label', {}, 'Tajuk', tajuk), h('label', {}, 'Arahan kepada pelajar', arahan)), h('div', { className: 'dua' }, h('label', {}, 'Masa (minit)', minit), h('label', {}, 'Bilangan peti setiap permainan', had)),
      h('div', { className: 'dua' }, h('label', { className: 'kotak-ya' }, 'Jawapan yang betul', bil[0], kotak[0]), h('label', { className: 'kotak-tidak' }, 'Bukan jawapan', bil[1], kotak[1])),
      h('p', { className: 'nota', textContent: 'Satu perkataan setiap baris. Untuk menambah penjelasan selepas permainan, tulis: perkataan | penjelasan' }),
      topik.length > 0 && h('div', { className: 'guna' }, h('label', {}, 'Guna semula perkataan daripada topik', sumber), h('label', {}, 'Masukkan ke dalam', sasar), b('Masukkan', guna)),
      ralat, h('div', { className: 'kaki' }, b('Batal', () => dialog.close()), b('Simpan topik', simpan, 'utama')));
    dialog.showModal(); dialog.scrollTop = 0;
  }

  /* ---------- Tetapan ---------- */
  function halTetapan() {
    const senarai = h('textarea', { value: kelas.join('\n'), dir: 'auto' }), lama = h('input', { type: 'password', autocomplete: 'current-password' }), baru = h('input', { type: 'password', autocomplete: 'new-password' });
    return h('div', { className: 'tetap' },
      h('section', { className: 'kad' }, h('h2', { textContent: 'Senarai kelas' }), h('p', { textContent: 'Pelajar memilih daripada senarai ini, jadi nama kelas sentiasa seragam. Jika kosong, pelajar menaip sendiri.' }), h('label', {}, 'Satu kelas setiap baris', senarai),
        b('Simpan kelas', e => buat(e.target, async () => { kelas = await api('tetapan.kelas', { kelas: senarai.value.split('\n') }); senarai.value = kelas.join('\n'); maklum('Senarai kelas disimpan.'); }), 'utama')),
      h('section', { className: 'kad' }, h('h2', { textContent: 'Kata laluan' }), h('label', {}, 'Kata laluan sekarang', lama), h('label', {}, 'Kata laluan baharu, sekurang-kurangnya 8 aksara', baru),
        b('Tukar kata laluan', e => buat(e.target, async () => { sessionStorage.setItem('pk-token', (await api('guru.tukar', { lama: lama.value, baru: baru.value })).token); lama.value = baru.value = ''; maklum('Kata laluan ditukar.'); }), 'utama')));
  }

  if (sedia && sessionStorage.getItem('pk-token')) muat().catch(e => masuk(e.message)); else masuk();
})();

/* Teks antara muka dalam tiga bahasa. Isi topik dipaparkan seperti yang ditulis oleh guru. */
window.BAHASA = {
  ms: { nama: 'Bahasa Melayu', pendek: 'BM', dir: 'ltr', teks: {
    judul: 'Pulau Kata', slogan: 'Jelajah pulau, cari jawapan yang betul dan pintas rakan anda', penjelajah: 'Penjelajah', nama: 'Nama', kelas: 'Kelas', pilih: 'Pilih', watak: 'Pilih watak anda', topik: 'Topik', mula: 'Mula mencari',
    ringkas: (b, n, m) => `${b} jawapan dalam ${n} peti, ${m} minit`, tiadaTopik: 'Tiada topik buat masa ini.', papan: 'Papan juara', pelajar: 'Pelajar', sekelas: 'Kelas', muat: 'Memuatkan...', tiadaKelas: 'Belum ada kelas.', tiadaPelajar: 'Belum ada penjelajah. Jadilah juara pertama!', orangN: n => n + ' penjelajah', purata: 'Disusun mengikut purata markah terbaik pelajar',
    markah: 'Markah', dijumpai: 'Dijumpai', masa: 'Masa', saya: 'Anda', rekodAnda: 'Rekod anda', robot: n => 'Robot ' + n, ambil: 'Ambil', dekati: 'Hampiri peti untuk membaca perkataannya',
    kawal: ['Gerak dengan anak panah atau WASD. Tarik tetikus untuk melihat sekeliling. Tekan Space untuk mengambil perkataan.', 'Ibu jari kiri untuk bergerak. Tarik di sebelah kanan untuk melihat sekeliling.'], peraturan: 'Betul +100 dan bonus berturut-turut. Salah −50.',
    mendahului: 'Anda mendahului!', naik: n => 'Anda naik ke tempat ' + n, turutan: n => n + ' berturut-turut', laju: 'Lari pantas!', peta: 'Semua perkataan muncul pada pelan!', tinggal: n => `Tinggal ${n} lagi!`, minit: 'Tinggal 1 minit!',
    juaraBaharu: 'Juara baharu!', juaraPertama: 'Juara pertama!', rekodBaharu: 'Rekod baharu anda!', syabas: 'Syabas!', selesai: 'Semua jawapan dijumpai!', habisMasa: 'Masa tamat!', tamatAwal: 'Pencarian tamat', kedudukan: (a, b) => `Tempat ${a} daripada ${b}`, kurang: (n, x) => `Perlu ${n} markah lagi untuk memintas ${x}`, teratas: 'Anda di tempat pertama. Siapa boleh kejar?', terbaik: n => `Rekod terbaik anda ${n}`,
    silap: 'Tersalah ambil', bonusMasa: n => `Termasuk ${n} bonus masa`, lagi: 'Cari lagi', utama: 'Halaman utama', menyimpan: 'Menyimpan keputusan...', disimpan: 'Keputusan disimpan', peranti: 'Keputusan disimpan dalam peranti ini', berubah: 'Topik diubah semasa anda bermain, jadi keputusan ini tidak disimpan', ulang: 'Ulang kaji', bukan: 'Bukan jawapan', terlepas: 'Jawapan yang terlepas',
    bunyi: 'Bunyi', keluar: 'Berhenti', bahasa: 'Bahasa', pelan: 'Pelan pulau', tutup: 'Tutup', berhenti: 'Berhenti mencari?', masaJalan: 'Masa masih berjalan.', sambung: 'Sambung mencari', hantar: 'Tamat dan simpan markah', tinggalkan: 'Keluar tanpa simpan', paparan: 'Paparan', tiga: 'Pulau 3D', dua: 'Kad 2D', notaDua: 'Pilih kad 2D jika peranti terasa perlahan.', penyedia: 'Disediakan oleh: أ. أفيزة @ نجيبة',
    petiBaru: 'Belum dibaca', petiBaca: 'Sudah dibaca', petiBetul: 'Betul', petiSalah: 'Salah',
    kawasan: { dataran: 'Dataran', perpustakaan: 'Perpustakaan', pasar: 'Pasar', pelabuhan: 'Pelabuhan', taman: 'Taman', runtuhan: 'Runtuhan' } } },
  en: { nama: 'English', pendek: 'EN', dir: 'ltr', teks: {
    judul: 'Word Island', slogan: 'Explore the island, find the right answers and overtake your friends', penjelajah: 'Explorer', nama: 'Name', kelas: 'Class', pilih: 'Choose', watak: 'Choose your character', topik: 'Topic', mula: 'Start searching',
    ringkas: (b, n, m) => `${b} answers in ${n} chests, ${m} min`, tiadaTopik: 'No topics right now.', papan: 'Leaderboard', pelajar: 'Students', sekelas: 'Classes', muat: 'Loading...', tiadaKelas: 'No classes yet.', tiadaPelajar: 'No explorers yet. Be the first champion!', orangN: n => n + (n === 1 ? ' explorer' : ' explorers'), purata: 'Ranked by the average of students’ best scores',
    markah: 'Score', dijumpai: 'Found', masa: 'Time', saya: 'You', rekodAnda: 'Your best', robot: n => 'Robot ' + n, ambil: 'Take', dekati: 'Walk up to a chest to read its word',
    kawal: ['Move with the arrow keys or WASD. Drag the mouse to look around. Press Space to take a word.', 'Left thumb to move. Drag on the right side to look around.'], peraturan: 'Right +100 plus streak bonus. Wrong −50.',
    mendahului: 'You are in the lead!', naik: n => 'You moved up to place ' + n, turutan: n => n + ' in a row', laju: 'Super speed!', peta: 'Every word now shows on the map!', tinggal: n => `Only ${n} left!`, minit: '1 minute left!',
    juaraBaharu: 'New champion!', juaraPertama: 'First champion!', rekodBaharu: 'New personal best!', syabas: 'Well done!', selesai: 'You found every answer!', habisMasa: 'Time is up!', tamatAwal: 'Search finished', kedudukan: (a, b) => `Place ${a} of ${b}`, kurang: (n, x) => `${n} more points to overtake ${x}`, teratas: 'You are in first place. Who can catch you?', terbaik: n => `Your best is ${n}`,
    silap: 'Wrong picks', bonusMasa: n => `Includes ${n} time bonus`, lagi: 'Search again', utama: 'Home', menyimpan: 'Saving your result...', disimpan: 'Result saved', peranti: 'Result saved on this device', berubah: 'The topic changed while you were playing, so this result was not saved', ulang: 'Review', bukan: 'Not an answer', terlepas: 'Answers you missed',
    bunyi: 'Sound', keluar: 'Stop', bahasa: 'Language', pelan: 'Island map', tutup: 'Close', berhenti: 'Stop searching?', masaJalan: 'The clock is still running.', sambung: 'Keep searching', hantar: 'Finish and save score', tinggalkan: 'Leave without saving', paparan: 'View', tiga: '3D island', dua: '2D cards', notaDua: 'Choose 2D cards if your device feels slow.', penyedia: 'Prepared by: أ. أفيزة @ نجيبة',
    petiBaru: 'Not read yet', petiBaca: 'Read', petiBetul: 'Right', petiSalah: 'Wrong',
    kawasan: { dataran: 'Plaza', perpustakaan: 'Library', pasar: 'Market', pelabuhan: 'Harbour', taman: 'Garden', runtuhan: 'Ruins' } } },
  ar: { nama: 'العربية', pendek: 'ع', dir: 'rtl', teks: {
    judul: 'جزيرة الكلمات', slogan: 'استكشف الجزيرة وابحث عن الإجابات الصحيحة وتفوّق على أصدقائك', penjelajah: 'المستكشف', nama: 'الاسم', kelas: 'الصف', pilih: 'اختر', watak: 'اختر شخصيتك', topik: 'الموضوع', mula: 'ابدأ البحث',
    ringkas: (b, n, m) => `الإجابات: ${b}، الصناديق: ${n}، الدقائق: ${m}`, tiadaTopik: 'لا يوجد موضوع متاح الآن.', papan: 'لوحة الأبطال', pelajar: 'الطلاب', sekelas: 'الصفوف', muat: 'جارٍ التحميل...', tiadaKelas: 'لا توجد صفوف بعد.', tiadaPelajar: 'لا يوجد مستكشفون بعد. كن أول بطل!', orangN: n => 'المستكشفون: ' + n, purata: 'الترتيب بمتوسط أفضل نتائج الطلاب',
    markah: 'النقاط', dijumpai: 'وُجد', masa: 'الوقت', saya: 'أنت', rekodAnda: 'أفضل نتيجة لك', robot: n => 'روبوت ' + n, ambil: 'خذها', dekati: 'اقترب من الصندوق لتقرأ كلمته',
    kawal: ['تحرّك بالأسهم أو WASD، واسحب الفأرة لتنظر حولك، واضغط Space لأخذ الكلمة.', 'الإبهام الأيسر للحركة، واسحب في الجهة اليمنى لتنظر حولك.'], peraturan: 'الصحيح +100 مع مكافأة التتابع، والخطأ −50.',
    mendahului: 'أنت في الصدارة!', naik: n => 'تقدمت إلى المركز ' + n, turutan: n => n + ' متتالية', laju: 'سرعة فائقة!', peta: 'ظهرت كل الكلمات على الخريطة!', tinggal: n => `بقي ${n} فقط!`, minit: 'بقيت دقيقة واحدة!',
    juaraBaharu: 'بطل جديد!', juaraPertama: 'أول بطل!', rekodBaharu: 'رقم قياسي جديد لك!', syabas: 'أحسنت!', selesai: 'وجدت كل الإجابات!', habisMasa: 'انتهى الوقت!', tamatAwal: 'انتهى البحث', kedudukan: (a, b) => `المركز ${a} من ${b}`, kurang: (n, x) => `النقاط اللازمة لتجاوز ${x}: ${n}`, teratas: 'أنت في المركز الأول. من يستطيع اللحاق بك؟', terbaik: n => `أفضل نتيجة لك ${n}`,
    silap: 'الأخطاء', bonusMasa: n => `منها مكافأة الوقت: ${n}`, lagi: 'ابحث مرة أخرى', utama: 'الرئيسية', menyimpan: 'جارٍ حفظ النتيجة...', disimpan: 'حُفظت النتيجة', peranti: 'حُفظت النتيجة في هذا الجهاز', berubah: 'تغيّر الموضوع أثناء اللعب، فلم تُحفظ النتيجة', ulang: 'راجع', bukan: 'ليست إجابة', terlepas: 'إجابات فاتتك',
    bunyi: 'الصوت', keluar: 'إيقاف', bahasa: 'اللغة', pelan: 'خريطة الجزيرة', tutup: 'إغلاق', berhenti: 'هل تريد إيقاف البحث؟', masaJalan: 'الوقت لا يزال يمضي.', sambung: 'واصل البحث', hantar: 'أنهِ واحفظ النقاط', tinggalkan: 'اخرج دون حفظ', paparan: 'العرض', tiga: 'جزيرة ثلاثية الأبعاد', dua: 'بطاقات', notaDua: 'اختر البطاقات إذا كان الجهاز بطيئًا.', penyedia: 'إعداد: أ. أفيزة @ نجيبة',
    petiBaru: 'لم تُقرأ', petiBaca: 'قُرئت', petiBetul: 'صحيحة', petiSalah: 'خاطئة',
    kawasan: { dataran: 'الساحة', perpustakaan: 'المكتبة', pasar: 'السوق', pelabuhan: 'الميناء', taman: 'البستان', runtuhan: 'الأطلال' } } }
};
(() => {
  const { baca, simpan } = PK, B = window.BAHASA; let kini = baca('bahasa', 'ar'); if (!B[kini]) kini = 'ar';
  function terap() {
    const r = document.documentElement, T = B[kini].teks; r.lang = kini; r.dir = B[kini].dir; document.title = T.judul;
    document.querySelectorAll('[data-t]').forEach(e => e.textContent = T[e.dataset.t]);
    document.querySelectorAll('[data-l]').forEach(e => { e.setAttribute('aria-label', T[e.dataset.l]); e.title = T[e.dataset.l]; });
  }
  window.BH = { get t() { return B[kini].teks; }, get kini() { return kini; }, get rtl() { return B[kini].dir === 'rtl'; }, terap, tukar(b) { kini = b; simpan('bahasa', b); terap(); } };
  terap();
})();

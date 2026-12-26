# جزيرة الكلمات (Pulau Kata)

Permainan mencari jawapan di sebuah pulau 3D. Pelajar menjelajah enam kawasan, membaca perkataan pada setiap peti dan mengambil jawapan yang betul, sambil berlumba dengan rakaman permainan rakan mereka. Laman statik (GitHub Pages) dengan database Google Sheets melalui Apps Script.

- `index.html`: permainan. `index.html?t=ID` membuka topik tertentu.
- `guru.html`: panel guru (keputusan, analisis, topik, tetapan)
- `js/config.js`: URL database
- `js/topik-asas.js`: topik asal, digunakan jika database belum disambung
- `js/bahasa.js`: teks Bahasa Melayu, Inggeris dan Arab
- `js/dunia.js`: pulau, watak dan pergerakan 3D. Jika peranti tidak menyokong WebGL, permainan menggunakan kad 2D.
- `vendor/`: three.js (lesen MIT). Fon Marhey dan Readex Pro: SIL Open Font License.

`Kode.gs` tidak disimpan di sini. Lihat [PANDUAN.md](PANDUAN.md).

Kandungan asal: أ. أفيزة @ نجيبة

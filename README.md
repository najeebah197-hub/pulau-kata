# جزيرة الكلمات (Pulau Kata)

Permainan mencari jawapan di sebuah pulau 3D. Pelajar menjelajah enam kawasan, membaca perkataan pada setiap peti dan mengambil jawapan yang betul, sambil berlumba dengan rakaman permainan rakan mereka. Laman statik (GitHub Pages) dengan database Google Sheets melalui Apps Script.

- `index.html`: permainan. `index.html?t=ID` membuka topik tertentu.
- `guru.html`: panel guru (keputusan, analisis, topik, tetapan)
- `js/config.js`: URL database
- `js/topik-asas.js`: topik asal, digunakan jika database belum disambung
- `js/bahasa.js`: teks Bahasa Melayu, Inggeris dan Arab
- `js/dunia.js`: pulau, watak dan pergerakan 3D. Jika peranti tidak menyokong WebGL, permainan menggunakan kad 2D.
- `js/hd.js`: mutu grafik Sedang dan Tinggi (bahan PBR, laut, langit, zarah, pasca-proses). Hanya dimuat apabila digunakan.
- `model/`: tekstur PBR, model dan AO yang dihasilkan dengan Blender. `alat/`: skrip sumbernya.
- `vendor/`: three.js (lesen MIT). Fon Marhey dan Readex Pro: SIL Open Font License.

`Kode.gs` tidak disimpan di sini. Lihat [PANDUAN.md](PANDUAN.md).

Kandungan asal: أ. أفيزة @ نجيبة

## Grafik

| Teknik | Ringan | Sedang | Tinggi |
|---|---|---|---|
| Bayang berarah lembut | ya | ya | ya, termasuk watak bergerak |
| Tekstur PBR (warna, normal, kekasaran, AO), bump dan hingar prosedur | | ya | ya |
| AO dibakar dalam Blender, pokok fraktal, daun dan rumput bertopeng alfa, beting pasir dan batu teranjak | | ya | ya |
| Tembus cahaya (subsurface) dan pinggir Fresnel pada daun dan watak | | ya | ya |
| Langit atmosfera, kabus jarak, kabus rendah, laut dengan peta aliran, zarah | asas | ya | ya |
| Bloom, jalur cahaya suria, ACES, gred warna | | ya | ya |
| SSAO, bayang sentuhan, pantulan satah pada laut, pantulan ruang skrin (SSR), cahaya volumetrik | | | ya |

Mutu Auto memilih Tinggi hanya untuk kad grafik khas, dan Sedang untuk peranti lain. Jika permainan perlahan, mutu dan resolusi diturunkan sendiri. Sedang menggunakan bayang 4 sampel, pelicin tepi gaya FXAA dan cahaya langit yang dipermudah.

### Membina semula aset

Perlu Python dengan `bpy` (Blender 5) dan Pillow, serta Node dengan Playwright.

```bash
python alat/blender_model.py model
```

Jika susun atur pulau dalam `js/dunia.js` diubah, bakar semula AO (laman perlu dilayan di localhost:8123):

```bash
node alat/geometri.js http://localhost:8123 /tmp/geo.json
```

```bash
python alat/blender_ao.py /tmp/geo.json model
```

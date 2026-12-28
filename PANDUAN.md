# Panduan pemasangan

## 1. Database (Google Apps Script)

1. Buka https://script.google.com dan tekan **New project**.
2. Padam kod yang ada, tampal seluruh isi `Kode.gs`, kemudian tekan **Save**.
3. Pilih fungsi **setupAppEnvironment**, tekan **Run** dan benarkan akses.
4. Dalam **Execution log**, salin **kata laluan panel guru**. Fail "Database Pulau Kata" kini ada dalam Google Drive anda.
5. Tekan **Deploy > New deployment > Web app**. Execute as: **Me**. Who has access: **Anyone**.
6. Tekan **Deploy** dan salin URL yang berakhir dengan `/exec`.

## 2. Sambungkan laman

Dalam `js/config.js`, tampal URL itu di antara tanda petikan `GAS_URL: ''`.

## 3. GitHub Pages

**Settings > Pages > Deploy from a branch**, pilih **main** dan **/ (root)**, kemudian **Save**. Laman siap dalam 1 hingga 2 minit.

## Mengurus topik (`guru.html`)

- **Tambah topik**: isi kotak "Jawapan yang betul" dan "Bukan jawapan", satu perkataan setiap baris. Penjelasan pilihan ditulis selepas tanda `|` dan muncul selepas permainan.
- **Guna semula perkataan**: masukkan perkataan daripada mana-mana topik lama ke dalam topik baharu.
- **Salin**: jadikan topik lama sebagai asas topik baharu.
- **Sembunyikan / Guna semula**: simpan topik dan keluarkan semula pada bila-bila masa.
- **Musim baharu**: kosongkan papan juara untuk kumpulan baharu. Rekod lama kekal.
- **Salin pautan**: pautan yang terus membuka topik itu.

## Menyemak jawapan pelajar

- **Keputusan pelajar**: tekan nama untuk melihat setiap perkataan yang diambil, tersalah atau terlepas. Boleh dimuat turun sebagai CSV.
- **Analisis perkataan**: jawapan yang sukar dijumpai dan perkataan yang mengelirukan.
- Helaian **Jawapan** dalam Google Sheets menyimpan satu baris bagi setiap jawapan.
- Markah dikira semula oleh database berdasarkan kunci jawapan, bukan diambil daripada peranti pelajar.

## Markah

Betul +100, bonus +20 bagi setiap jawapan betul berturut-turut (paling tinggi +100). Salah −50. Jika semua jawapan dijumpai, setiap saat yang berbaki memberi +2.

## Mutu grafik

Di halaman utama, pelajar boleh memilih Auto, Ringan, Sedang atau Tinggi. Auto sesuai untuk kebanyakan peranti. Untuk telefon lama atau talian perlahan, pilih Ringan atau kad 2D. Sedang dan Tinggi memuat turun kira-kira 2 MB pada kali pertama.

## Lain-lain

- Terlupa kata laluan: jalankan fungsi `resetKataLaluan` dan lihat log.
- Selepas mengubah `Kode.gs`: **Deploy > Manage deployments > Edit > New version**. URL kekal sama.
- Nama dan kelas pelajar kelihatan pada papan juara kepada sesiapa yang ada pautan. Gunakan nama panggilan jika perlu.
- Jangan kongsi fail Google Sheets atau projek Apps Script dengan pelajar.

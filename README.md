# FM App — Pengelolaan Form Unit

Aplikasi web untuk tiga form (Kelengkapan, Surat Jalan, Pemeriksaan & Serah Terima) dengan form publik tanpa login (wajib foto), data master unit, biaya sparepart, dashboard, dan cetak ke Word/Excel.

**Teknologi:** React (Vite) + Tailwind CSS · Node.js + Express · MongoDB Atlas (Mongoose) · ExcelJS · docxtemplater · SheetJS + multer.

| Menu | Judul di file Word | Nomor seri |
|---|---|---|
| Form Kelengkapan | Form Kelengkapan (Baterai, Charger, BPKB dan STNK) | `FM1/2026/12/0001` |
| Surat Jalan | Surat Jalan PT Blitz Electric Mobility – PT Charged Tech Indonesia | `FM2/2026/12/0001` |
| Pemeriksaan & Serah Terima | Formulir Terpadu Pemeriksaan, Pengiriman, dan Serah Terima Aset | `FM3/2026/12/0001` |

---

## 1. Prasyarat

- **Node.js 22.12 atau lebih baru** (cek dengan `node -v`).
- Akun **MongoDB Atlas** (paket gratis M0 cukup untuk mulai).

## 2. Siapkan MongoDB Atlas

1. Buat cluster di <https://cloud.mongodb.com>.
2. **Database Access** → *Add New Database User* (username + password, hak *Read and write*).
3. **Network Access** → *Add IP Address*: tambahkan IP komputer/server yang menjalankan aplikasi. Tanpa langkah ini koneksi akan gagal.
4. **Database** → *Connect* → *Drivers* → salin *connection string*.
   Bila password mengandung karakter seperti `@ : / ? #`, tulis dalam bentuk URL-encoded (`@` → `%40`).

Database `fm_app` dan seluruh koleksinya dibuat otomatis.

## 3. Instalasi dan menjalankan

```bash
npm install

# macOS / Linux
cp server/.env.example server/.env
# Windows (PowerShell / CMD)
copy server\.env.example server\.env
```

Isi `server/.env`:

| Variabel | Keterangan |
|---|---|
| `DATABASE_URI` | Connection string Atlas. |
| `JWT_SECRET` | String acak panjang. Buat dengan `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `PORT` | Port API, bawaan `4000`. (Port 5000 dipakai AirPlay di macOS.) |
| `CORS_ORIGIN` | Opsional. Alamat frontend yang diizinkan, bawaan `http://localhost:5173`. |
| `JWT_EXPIRES_IN` | Opsional. Lama sesi login, bawaan `12h`. |
| `TRUST_PROXY` | Opsional. Isi `1` bila di belakang reverse proxy (Nginx, Render, Railway, dll.). |

Lalu:

```bash
npm run seed         # user "fm" + 40 unit contoh + daftar harga sparepart
# atau
npm run seed:demo    # ditambah dokumen contoh untuk ketiga form

npm run dev          # server + client
```

Buka <http://localhost:5173> dan masuk dengan **username `fm`, password `fm`**.

Data contoh bersifat fiktif. Hapus dengan `npm run seed:clear` (user dan daftar harga tidak ikut terhapus). Penghitung nomor seri tidak diulang, jadi untuk database produksi yang harus mulai dari `0001`, pakai `npm run seed` atau database baru, bukan `seed:demo`.

### Memperbarui dari versi sebelumnya

1. Hentikan server (Ctrl+C).
2. Ekstrak ZIP baru **menimpa** folder `fm-app` yang lama. File `server/.env` Anda tidak ada di dalam ZIP, jadi tetap aman.
3. Jalankan:

   ```bash
   npm install
   npm run seed:sparepart   # mengisi daftar harga sparepart; data lain tidak disentuh
   npm run dev
   ```

## 4. Form publik (tanpa login)

Untuk pihak luar (rider, mekanik, penerima unit). Buka `/isi` (pilih form), atau langsung `/isi/form1`, `/isi/form2`, `/isi/form3`. Di aplikasi, tiap menu form menampilkan kartu **Link form publik** untuk disalin, dan halaman login punya tautan "Isi form tanpa login".

**Semua isian dan foto wajib.** Kiriman yang belum lengkap ditolak, baik di browser maupun di server.

| Form | Foto yang wajib |
|---|---|
| Kelengkapan | Satu foto untuk tiap item: Baterai 1, Baterai 2, Charger, BPKB, STNK. Item yang ditandai *Tidak ada / hilang* tidak perlu foto, tetapi Keterangan wajib diisi. |
| Surat Jalan | Foto tanda tangan & stempel Pengirim dan Penerima. |
| Pemeriksaan & Serah Terima | Foto lima sisi unit (depan, belakang, kanan, kiri, atas) beserta kode kondisinya; foto + catatan untuk komponen **Rusak** atau **Tidak Ada**; foto tanda tangan & stempel pemeriksa. |

- Foto dikecilkan di HP sebelum dikirim (maks. 1280 px, JPEG), maksimal 3 MB per foto, dan disimpan di MongoDB (koleksi `form_foto`). Paket Atlas gratis hanya 512 MB, kira-kira 1.500–2.500 foto; naikkan paket bila mendekati batas.
- Hasil kiriman masuk ke daftar form yang sama dengan label **Publik**. Admin bisa melihat, mengganti, menambah, atau menghapus fotonya, dan foto ikut tercetak di Word dan Excel.
- Siapa pun yang memegang link bisa mengirim. Pengiriman dibatasi 30 kali per 15 menit per jaringan.
- Tanpa login, yang bisa dibaca hanya brand, tipe, dan warna untuk Nomor Polisi yang diketik lengkap, serta daftar harga sparepart. Data rider (NIK, telepon), dokumen, dan riwayat biaya tidak pernah ditampilkan.

## 5. Sparepart Cost

- **Sparepart Cost → Input Biaya** (atau tombol di Dashboard): pilih Nomor Polisi, pilih sparepart (harga terisi otomatis dan bisa diubah), isi jumlah, simpan. Nomor seri `SPR/TAHUN/BULAN/URUTAN`.
- **Daftar Harga**: awalnya berisi 26 item dari `Sparepart_Cost.xlsx`. Bisa ditambah, diubah, dihapus, atau diunggah lagi dari Excel dengan kolom `KODE SPAREPART`, `KATEGORI`, `NAMA SPAREPART`, `HARGA SATUAN (Rp)` (kode yang sudah ada diperbarui).
- **Tersinkron dengan Form Pemeriksaan**: baris perbaikan di form memakai daftar harga yang sama dan otomatis masuk ke riwayat biaya unit.
- **Dashboard → Cek Unit**: ketik atau pilih Nomor Polisi untuk melihat data unit yang Anda unggah, total dan riwayat sparepart, serta dokumen form unit itu. Riwayat singkat juga muncul saat memilih Nomor Polisi di form admin.

File `Sparepart_Cost.xlsx` hanya berisi daftar harga (tanpa Nomor Polisi), jadi riwayat per unit mulai terisi dari input di aplikasi.

## 6. Produksi

```bash
npm run build        # membangun frontend ke client/dist
npm start            # satu server melayani API + tampilan di http://localhost:4000
```

- **Ganti password sebelum dibuka ke jaringan atau internet** (minimal 8 karakter):

  ```bash
  npm run set-password -- fm PasswordBaruYangKuat
  ```

  Perintah yang sama dengan username lain akan membuat user baru.
- Untuk akses lewat internet (pihak luar di jaringan lain), pasang HTTPS (reverse proxy atau hosting yang menyediakannya) dan set `TRUST_PROXY=1`.

### Membuka dari HP

`localhost` hanya berarti "komputer ini sendiri". Untuk HP di **Wi-Fi yang sama**:

1. Di komputer: `npm run build` lalu `npm start` (bukan `npm run dev`).
2. Cari alamat IP komputer: Windows `ipconfig` (baris *IPv4 Address*), macOS `ipconfig getifaddr en0`, Linux `hostname -I`.
3. Di HP buka `http://<IP-komputer>:4000/isi` untuk form publik, atau `http://<IP-komputer>:4000` untuk admin.
4. Bila tidak terbuka, izinkan Node.js di firewall komputer (Windows biasanya menanyakan saat pertama kali).

## 7. Struktur folder

```
fm-app/
├─ shared/src/index.js        konstanta & fungsi bersama (opsi, daftar komponen, kolom impor)
├─ server/
│  ├─ src/
│  │  ├─ index.js, app.js     Express, helmet, CORS, routing
│  │  ├─ env.js, db.js        konfigurasi .env, koneksi "fm_app"
│  │  ├─ models/              User, Unit, Counter, forms (Form1/2/3), Photo, Sparepart
│  │  ├─ routes/              auth, public (tanpa login), units, forms, dashboard, sparepart
│  │  ├─ services/            nomor seri, filter, aggregation, impor, foto, sparepart, export, cetak
│  │  └─ seed/                user, data contoh, daftar harga, ganti password
│  ├─ templates/              form1.docx, form2.docx, form3.docx, gambar
│  └─ test/                   uji fungsi normalisasi
└─ client/src/
   ├─ pages/                  Login, Dashboard, FormList, FormEditor, FormDetail, ImportUnits
   │  ├─ isi/                 form publik tanpa login
   │  └─ sparepart/           biaya per unit dan daftar harga
   ├─ forms/                  isian & tampilan detail tiap form
   ├─ components/             layout, tabel, filter, grafik, autocomplete NOPOL, galeri foto, Cek Unit
   └─ context/, hooks/, lib/  sesi login, notifikasi, pemanggilan API
```

## 8. Skema data (Mongoose)

| Koleksi | Isi | Index penting |
|---|---|---|
| `users` | username, passwordHash (bcrypt), name | username unik |
| `units` | semua kolom master + latitude, longitude, plat_key | `plat_no` unik, `plat_key` unik |
| `form_kelengkapan` | Form 1: items (baterai 1/2, charger, BPKB, STNK), kesimpulan | `serialNo` unik |
| `form_surat_jalan` | Form 2: pengirim, penerima, pengangkutan, units[] | `serialNo` unik |
| `form_pemeriksaan` | Form 3: fisik, kelistrikan, perbaikan[], pemeriksa, hasil, totalBiaya | `serialNo` unik |
| `form_foto` | foto form (biner) per dokumen dan tempat foto | `docId` + `slot` unik |
| `sparepart` | daftar harga: kode, kategori, nama, harga | `kode` unik |
| `sparepart_biaya` | input biaya per unit: items[], total, tanggal, mekanik | `serialNo` unik |
| `counters` | penghitung nomor seri per form per bulan | `_id` |

Dokumen form menyimpan **salinan** data unit (`units[]`). Mengubah data master tidak mengubah dokumen yang sudah dibuat.

## 9. API

Semua endpoint selain login dan `/api/public` memerlukan header `Authorization: Bearer <token>`.

| Method & path | Fungsi |
|---|---|
| `POST /api/auth/login` | Login (dibatasi 10 percobaan gagal per 15 menit) |
| `GET /api/auth/me` | User yang sedang login |
| `GET /api/public/unit?plat=` | Tanpa login: brand, tipe, warna untuk plat lengkap |
| `GET /api/public/sparepart` | Tanpa login: daftar harga |
| `POST /api/public/forms/:formKey` | Tanpa login: kirim form (multipart `data` JSON + file `foto:<tempat>`) |
| `GET /api/units/search?q=` | Autocomplete Nomor Polisi (maks. 20) |
| `GET /api/units/facets` | Pilihan filter area, status, brand, kategori |
| `GET /api/units`, `GET /api/units/:id` | Data master unit |
| `GET /api/units/info?plat=` | Data unit, dokumen form, dan riwayat sparepart satu plat |
| `GET /api/units/template` | Unduh template Excel |
| `POST /api/units/import/preview` | Pratinjau impor (field `file`) |
| `POST /api/units/import/commit` | Simpan impor (`file`, `overwriteEmpty`) |
| `GET/POST /api/forms/:formKey` | Daftar (cari, filter, sort, halaman) / tambah. `formKey` = `form1`, `form2`, `form3` |
| `GET /api/forms/:formKey/stats` | Statistik form |
| `GET /api/forms/:formKey/export.xlsx` | Export tabel (ikut filter, atau `?all=1`) |
| `GET/PUT/DELETE /api/forms/:formKey/:id` | Lihat / ubah / hapus |
| `GET /api/forms/:formKey/:id/print.docx` dan `print.xlsx` | Cetak per dokumen |
| `POST /api/forms/:formKey/:id/photos`, `GET/DELETE .../photos/:photoId` | Unggah / lihat / hapus foto dokumen |
| `GET/POST /api/sparepart`, `PUT/DELETE /api/sparepart/:id` | Daftar harga |
| `GET /api/sparepart/export.xlsx`, `POST /api/sparepart/import/preview` dan `commit` | Unduh / unggah daftar harga |
| `POST /api/sparepart/biaya`, `GET/PUT/DELETE /api/sparepart/biaya/:id` | Input biaya per unit |
| `GET /api/sparepart/transaksi`, `.../transaksi/export.xlsx`, `GET /api/sparepart/stats` | Riwayat biaya (input + perbaikan Form 3) |
| `GET /api/dashboard/summary` | Kartu ringkasan |
| `GET /api/dashboard/charts?source=unit\|dokumen` | Data grafik |
| `GET /api/dashboard/documents` | Tabel gabungan |
| `GET /api/dashboard/documents/export.xlsx` dan `export.docx` | Export tabel gabungan |

## 10. Impor data master unit

Menu **Dashboard → Unggah Data Unit**: unduh template, isi, pilih file, periksa pratinjau, simpan.

- **PLAT NO** adalah kunci: huruf besar dan spasi diseragamkan; yang sudah ada diperbarui, bukan diduplikasi. Baris tanpa PLAT NO dilewati dan dilaporkan.
- Sel kosong **tidak** menimpa data lama, kecuali kotak "Sel kosong menghapus nilai lama" dicentang.
- NIK, SIM, NO TELEPON, IMEI disimpan sebagai teks. Nilai yang sudah rusak di file sumber (mis. `3.58E+15`) diberi peringatan, dan nilai lama yang masih baik dipertahankan.
- Tanggal `07/03/24`, `12/9/2026`, `28-May-2026`, dan tanggal Excel diterima. Angka dibaca **hari/bulan/tahun**.
- `LAST LOCATION` berbentuk `lat, lng` dipecah menjadi latitude dan longitude.
- Disimpan per 1.000 baris (`bulkWrite`), maksimal 50.000 baris / 15 MB per file.

## 11. Nomor seri

- Format `FMx/TAHUN/BULAN/URUTAN` (template Word tidak menentukan format), mengikuti tanggal **pembuatan** dokumen (WIB). Urutan mulai lagi dari 1 tiap bulan.
- Dibuat dengan `findOneAndUpdate` + `$inc` (atomik) dan dijaga unique index; bila bentrok, dibuat ulang otomatis.
- Tidak bisa diubah dan tidak dipakai ulang walau dokumen dihapus.
- Input biaya sparepart memakai `SPR/TAHUN/BULAN/URUTAN` dengan cara yang sama.

## 12. Cetak dan template

**Word** memakai salinan file asli Anda di `server/templates/` yang diberi penanda seperti `{docNo}`, `{tanggal}`, `{namaPengirim}`. Logo, kop, atau teks tetap bisa diubah langsung di Word; jangan menghapus penanda dalam kurung kurawal. Daftar data untuk tiap penanda ada di `server/src/services/print/data.js`.

**Excel** disusun ulang oleh kode (`server/src/services/print/excel.js`) mengikuti tata letak Word. Perubahan pada file Word **tidak** otomatis berlaku pada Excel.

Penyesuaian terhadap template asli:

| Form | Penyesuaian |
|---|---|
| 1 | Template tidak punya nomor dokumen, tanggal, atau nopol, jadi ditambahkan baris info di bawah judul. Tidak ada blok tanda tangan (template aslinya tidak punya). Penomoran "5" yang muncul dua kali (STNK dan Kesimpulan) dibiarkan seperti asli. |
| 2 | Template tidak punya daftar unit. Bila unit diisi, ditambahkan halaman **Lampiran – Daftar Unit**; tanpa unit, hasil cetak seperti asli. "Status Pengiriman" hanya ada di aplikasi. |
| 3 | Tipe selain Maleo/Rimau dicetak sebagai "Lainnya: …". Bagian pemeriksaan FISIK dimulai di halaman 2. |

Foto tanda tangan & stempel dicetak di kolom tanda tangan; foto lain dicetak sebagai halaman **Lampiran Foto** (Word) / lembar **Lampiran Foto** (Excel). Dokumen tanpa foto tercetak seperti template.

## 13. Tes

```bash
npm test     # normalisasi plat, tanggal, koordinat, rupiah, zona waktu
```

## 14. Bila ada masalah

| Gejala | Penyebab & solusi |
|---|---|
| `[db] gagal terhubung` | Periksa `DATABASE_URI`, password (URL-encode), dan *Network Access* di Atlas. |
| `npm install` gagal saat mengambil `xlsx` dari `cdn.sheetjs.com` | SheetJS versi terbaru hanya dibagikan lewat CDN resminya. Bila jaringan memblokirnya, jalankan `npm install xlsx@0.18.5 -w server` (versi lama di npm, punya celah keamanan yang diketahui — sebaiknya sementara saja). |
| `Terlalu banyak percobaan login` | Tunggu 15 menit atau jalankan ulang server. |
| Port sudah dipakai | Ubah `PORT` di `server/.env` (proxy development mengikuti otomatis). |
| HP tidak bisa membuka aplikasi | Lihat bagian "Membuka dari HP": pakai `npm start`, alamat IP (bukan `localhost`), dan izinkan firewall. |
| Form publik: "Terlalu banyak kiriman" | Batas 30 kiriman per 15 menit per jaringan. Tunggu, lalu kirim ulang. |

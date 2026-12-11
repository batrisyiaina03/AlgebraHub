# Dokumentasi AlgebraHub
**Tarikh:** 17 Jun 2026
**Pembangun:** Darwisy Hakimi

---

## 1. Gambaran Keseluruhan Projek

AlgebraHub ialah laman web pembelajaran Algebra SPM yang dibina menggunakan HTML, CSS, dan JavaScript tulen (tanpa framework). Ia berfungsi sebagai Single Page Application (SPA) — bermaksud hanya satu fail HTML, dan kandungan ditukar oleh JavaScript tanpa memuatkan semula halaman.

---

## 2. Struktur Fail

```
AlgebraHub/
├── index.html          → Kerangka HTML utama (nav, audio, widget muzik)
├── app.js              → Logik SPA (render halaman, data, animasi)
├── styles.css          → Semua gaya CSS
├── image/
│   ├── owl.png         → Maskot Algi
│   ├── svg.png         → Logo AlgebraHub
│   ├── favicon.svg     → Ikon tab pelayar (SVG vektor)
│   └── new_bg.jpg      → Imej latar belakang
├── sound/
│   ├── music_bg.mp3    → Muzik latar belakang
│   └── welcome.wav     → Suara ucapan maskot Algi
├── video/              → Video lessons (satu fail .mp4 setiap topik)
│   ├── ungkapan algebra.mp4
│   ├── persamaan linear (1).mp4
│   ├── Pemfaktoran dan Pecahan Algebra.mp4
│   ├── rumus algebra.mp4
│   ├── garis lurus.mp4
│   ├── Ketaksamaan Linear dalam Dua Pemboleh Ubah.mp4
│   ├── indeks.mp4
│   ├── Fungsi & Persamaan Kuadratik dalam 1 Pemboleh Ubah.mp4
│   ├── ubahan.mp4
│   └── matriks.mp4
└── DOKUMENTASI.md      → Fail ini
```

---

## 3. Halaman-Halaman (Views)

| Halaman     | Penerangan                                              |
|-------------|----------------------------------------------------------|
| `home`      | Halaman utama — maskot Algi, butang navigasi            |
| `learning`  | Senarai topik Algebra (Linear, Kuadratik, Sistem)       |
| `lesson`    | Nota pelajaran terperinci untuk topik yang dipilih      |
| `practice`  | Soalan latihan bertulis                                 |
| `quiz`      | Kuiz aneka pilihan dengan skor                          |
| `game`      | Pilihan permainan interaktif                            |
| `dragdrop`  | Permainan susun atur (drag and drop)                    |
| `wordmatch` | Permainan padanan perkataan matematik                   |

---

## 4. Topik Algebra yang Diliputi

Berdasarkan buku nota SPM:

1. **Persamaan Linear** — cerun, titik potong paksi-y, memplot graf (`y = mx + b`)
2. **Fungsi Kuadratik** — parabola, puncak, punca, formula kuadratik (`ax² + bx + c`)
3. **Sistem Persamaan** — kaedah gantian, kaedah penghapusan, titik penyelesaian

---

## 5. Ciri-Ciri yang Dibina

### 5.1 Maskot Algi (Burung Hantu)
- Nama: **Algi** (singkatan Algebra)
- Gambar: `image/owl.png`
- **Animasi pernafasan** — skala naik-turun perlahan (3.8 saat setiap kitar) menggunakan CSS `@keyframes owlBreathe`
- **Gelembung ucapan (speech bubble)** — muncul di sebelah KANAN maskot
- Ekor gelembung menghala ke kiri (arah maskot)

### 5.2 Sistem Ucapan Interaktif
**Aliran kerja:**
1. Pengguna sampai ke halaman utama → gelembung muncul dengan teks **"Sapa saya! 👋 / Klik untuk dengar!"**
2. Gelembung melantun naik-turun (animasi `bubbleBob`) untuk menarik perhatian
3. Pengguna **klik** gelembung → teks taip keluar satu huruf demi satu huruf (typewriter effect)
4. Audio `welcome.wav` dimainkan serentak
5. Cincin ungu berdenyut di sekeliling maskot semasa audio bermain
6. Apabila audio selesai → cincin berhenti, gelembung pudar keluar
7. Jika pengguna pergi ke halaman lain → audio berhenti, gelembung hilang
8. Apabila pengguna kembali ke halaman utama → gelembung muncul semula

**Mengapa klik dan bukan auto-main:**
Pelayar moden (Chrome, Edge, Firefox) menyekat audio yang dimainkan secara automatik tanpa interaksi pengguna. Dengan memerlukan klik, audio dijamin boleh dimainkan.

### 5.3 Muzik Latar Belakang
- Fail: `sound/music_bg.mp3`
- Widget kawalan terapung di sudut bawah kanan (kedudukan tetap)
- Butang main/jeda + gelangsar kelantangan
- Cuba auto-main semasa halaman dimuatkan (jika pelayar benarkan)
- Jika disekat, butang main tersedia untuk diklik

### 5.4 Favicon (Ikon Tab)
- Fail: `image/favicon.svg`
- Format SVG (vektor) — tajam pada mana-mana saiz
- Reka bentuk: Segi empat tepat ungu bulat, huruf **A** emas (Algebra), lencana emas dengan huruf **h** (Hub)
- SVG lebih baik daripada PNG untuk favicon kerana tidak kabur apabila diskalakan

### 5.5 Susun Atur Tanpa Skrol (No-Scroll Layout)
- `html` dan `body` ditetapkan `overflow: hidden` — bar skrol tetingkap tidak muncul sama sekali
- `body` menggunakan `display: flex; flex-direction: column`
- Nav bar kekal di atas (`flex-shrink: 0`)
- Kawasan kandungan `#app` mengisi ruang yang tinggal dan skrol dalaman jika perlu
- Bar skrol dalam `#app` disembunyikan dengan `::-webkit-scrollbar { display: none }` dan `scrollbar-width: none`

### 5.6 Video Pelajaran (Tonton Video)
Setiap halaman pelajaran (`lesson`) memuatkan satu kad **"Tonton Video"** yang memaparkan player video.

**Cara berfungsi:**
1. `VIDEO_DATA` dalam `app.js` memetakan setiap *key* topik kepada nama fail `.mp4` dalam folder `video/`
2. `renderVideoSection(topicKey)` membaca `VIDEO_DATA[topicKey]` dan menghasilkan tag `<video>` dengan `controls`
3. Nama fail melalui `videoSrc()` → `encodeURIComponent()` supaya aksara khas seperti `&` dan ruang tidak rosak dalam atribut HTML
4. Jika `null` (belum ada video), kad memaparkan placeholder "Video akan ditambah tidak lama lagi"

**Memetakan topik → fail video:**

| Key topik         | Fail video                                          |
|-------------------|-----------------------------------------------------|
| `ungkapan`        | ungkapan algebra.mp4                                |
| `persamaan_linear`| persamaan linear (1).mp4                            |
| `pemfaktoran`     | Pemfaktoran dan Pecahan Algebra.mp4                 |
| `rumus`           | rumus algebra.mp4                                   |
| `linear`          | garis lurus.mp4                                    |
| `ketaksamaan`     | Ketaksamaan Linear dalam Dua Pemboleh Ubah.mp4      |
| `indeks`          | indeks.mp4                                          |
| `quadratic`       | Fungsi & Persamaan Kuadratik dalam 1 Pemboleh Ubah.mp4 |
| `fungsi`          | Fungsi & Persamaan Kuadratik dalam 1 Pemboleh Ubah.mp4 |
| `system`          | persamaan linear (1).mp4                            |
| `ubahan`          | ubahan.mp4                                          |
| `matriks`         | matriks.mp4                                         |

**Menambah video baharu:**
1. Letakkan fail `.mp4` dalam folder `video/`
2. Tambah baris baru dalam `VIDEO_DATA`: `key_topik: "nama fail.mp4"`
3. Guna nama fail ringkas (huruf kecil + underscore) untuk mengelakkan masalah aksara khas

**Nota:** Keseluruhan saiz folder `video/` ialah ~260 MB. Untuk deploying ke hosting dengan had saiz, pertimbangkan memampatkan video atau menggunakan CDN/YouTube.

---

### 5.7 Penambahbaikan Kebolehgunaan (10 Heuristik Nielsen)
Fail baharu `bantuan.js` (dimuatkan sebelum `app.js`) mengandungi data bantuan dan komponen yang dikongsi.

| Heuristik | Pelaksanaan |
|-----------|-------------|
| 1. Status sistem | Kad **Formula Penting SPM** (tebal) di halaman utama; halaman keputusan kuiz memaparkan skor, betul/salah, semakan setiap soalan dan kemajuan topik |
| 2. Dunia sebenar | Topik disusun mengikut Tingkatan 1–5; simbol LaTeX rosak (`\times`, `\leq`) ditukar kepada simbol sekolah (×, ≤, ≠) |
| 3. Kawalan pengguna | Bar alat `pageToolbar()`: **Kembali · Menu Topik · Cuba Semula · Bantuan** pada pelajaran, kuiz dan permainan (`App.back()` menggunakan sejarah halaman) |
| 4. Konsistensi | Label, ikon, warna dan kedudukan butang yang sama; satu gaya dialog (`Modal`) untuk semua pengesahan |
| 5. Pencegahan ralat | Peringatan "Sila ulang kaji topik ini…" (Mula / Ulang Kaji Dahulu) sebelum kuiz, ujian dan permainan; pengesahan sebelum hantar dengan bilangan soalan belum dijawab |
| 6. Pengecaman | Panel boleh lipat di sebelah soalan: formula, contoh berlangkah, petunjuk satu demi satu |
| 7. Fleksibiliti | Dua mod latihan: **Soalan Objektif** (10 soalan A–D) dan **Penyelesaian Masalah** (10 soalan cerita, jawapan ditaip — `latihan-pm.js`); tapis topik mengikut Tingkatan; navigasi nombor soalan |
| 8. Minimalis | Pelajaran memaparkan satu konsep pada satu masa; contoh berlangkah didedahkan langkah demi langkah; simbol hiasan disembunyikan semasa pelajaran/kuiz |
| 9. Pemulihan ralat | Jawapan salah → `diagnoseAnswer()` menandakan langkah yang perlu disemak, petunjuk, butang **Cuba Lagi** / **Tunjuk Jawapan** (markah hanya untuk cubaan pertama) |
| 10. Bantuan | Halaman **Bantuan** boleh dicari (panduan topik, helaian formula, contoh, soalan lazim); butang Bantuan pada setiap kad latihan dan soalan |

Kemajuan pelajar disimpan dalam `localStorage` (`algebrahub_progress`); topik dikira **dikuasai** pada markah terbaik ≥ 80%.
Ujian automatik: buka `_test_heuristik.html` melalui pelayan tempatan.

---

## 6. Konsep Teknikal Penting (Untuk Pembelajaran)

### Apa itu SPA (Single Page Application)?
SPA bermaksud hanya **satu fail HTML** yang dimuatkan. Apabila pengguna klik butang navigasi, JavaScript menukar kandungan dalam elemen `<main id="app">` tanpa memuatkan semula halaman. Ini menjadikan pengalaman lebih pantas dan lancar.

### Bagaimana `render()` berfungsi?
```
pengguna klik butang → App.go('learning') → state.view = 'learning' → render() → innerHTML dikemaskini
```

### Autoplay Policy Pelayar
Pelayar moden tidak membenarkan audio dimainkan secara automatik tanpa pengguna berinteraksi dahulu. Ini dikenali sebagai **Autoplay Policy**. `audio.play()` mengembalikan Promise — jika disekat, `.catch()` menangkap ralat tersebut.

### CSS Animation vs Transition
- **Transition** — perubahan dari satu nilai ke nilai lain apabila ada pencetus (hover, kelas ditambah)
- **Animation** — berjalan secara bebas menggunakan `@keyframes`, boleh berulang tanpa pencetus

### Transform Origin
`transform-origin: center bottom` pada maskot bermaksud animasi skala bermula dari bawah ke atas — seperti badan mengembang dari tapak kaki, bukan dari tengah.

---

## 7. Cara Menjalankan Projek

1. Buka fail `index.html` dalam pelayar (Chrome/Edge disyorkan)
2. Atau gunakan pelayan tempatan (Live Server dalam VS Code)

**Nota:** Audio tidak akan berfungsi jika dibuka terus dari fail (protokol `file://`) pada sesetengah pelayar. Gunakan Live Server untuk pengalaman terbaik.

---

## 8. Git & Versi Kawalan

Projek ini menggunakan Git untuk jejak perubahan:

```
git status          → lihat fail yang berubah
git add <fail>      → tandakan untuk commit
git commit -m "..."  → simpan perubahan
git push origin main → hantar ke GitHub
```

---

*Dokumentasi ini disediakan bagi tujuan rujukan dan pembelajaran.*

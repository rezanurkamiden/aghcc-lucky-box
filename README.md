# LUCKY BOX – The Great Gatsby New Year Party
**Aston Gorontalo Hotel & Convention Center**

Aplikasi undian doorprize interaktif bertema **The Great Gatsby (1920s Art Deco Luxury)** untuk digunakan secara langsung di atas panggung (LED screen / proyektor ballroom 1920x1080).

---

## Fitur Utama

- **Desain Art Deco 1920s**: Palet warna Luxury Black (`#0B0B0D`), Dark Navy (`#10131B`), Gold (`#D4AF37`), dan Champagne Gold (`#F5D76E`) dengan font lokal `Cinzel`, `Playfair Display`, dan `Montserrat` (berjalan 100% offline setelah dimuat).
- **Animasi Shuffle Halus**: Kotak berpindah posisi secara dinamis dengan akselerasi bertahap, melambat di akhir, efek glow, motion blur, dan spotlight otomatis ke kotak terpilih.
- **Animasi Open Lucky Box 3D**: Zoom kamera, kotak bergetar, cahaya emas dari dalam kotak, tutup kotak terbuka 3D, ledakan confetti & partikel emas, hingga layar **WINNER!**.
- **2 Mode Undian**:
  - **MODE 1 – Prize Draw**: Mengundi hadiah dari daftar Lucky Box yang tersedia.
  - **MODE 2 – Participant Draw**: Mengundi kotak hadiah sekaligus memilih pemenang dari daftar peserta (anti-duplikat).
- **Admin Control Panel** (`Ctrl+Shift+A` atau ikon Gear di kanan atas):
  - Kelola jumlah, urutan, nama hadiah, foto hadiah, dan status kotak (`Available` / `Won`).
  - Tambah peserta manual atau import massal dari **CSV / Excel (`.xlsx`, `.xls`)**.
  - Pengaturan acara, ganti logo hotel, durasi shuffle (5–15 detik), dan upload audio lokal kustom.
  - Riwayat undian lengkap dengan **Export ke CSV & Excel (`.xlsx`)**.
- **Audio Engine Bebas Hak Cipta**: Built-in Web Audio API synthesizer (1920s Jazz BGM, Shuffle suspense, Selected chime, Opening reveal, Winner fanfare, Confetti pop) yang dapat diganti dengan file audio lokal di Admin Panel.

---

## Keyboard Shortcuts (Operator Panggung)

| Tombol | Fungsi |
| :--- | :--- |
| `SPACE` | Mulai **SHUFFLE** |
| `ENTER` | Buka Kotak Terpilih (**OPEN BOX**) / Lanjut (**NEXT DRAW**) |
| `ESC` | Tutup Popup / Admin Panel |
| `F` | Toggle **Fullscreen** |
| `R` | **Reset** Undian (dengan konfirmasi) |
| `Ctrl + Shift + A` | Buka / Tutup **Admin Panel** |

---

## Instalasi & Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Untuk build produksi:

```bash
npm run build
```

Output build berada di folder `dist/`.

---

## Panduan Deployment ke Cloudflare Pages

Website ini dirancang agar dapat di-hosting **gratis** di Cloudflare Pages tanpa server berbayar.

### Cara 1: Menghubungkan Repository GitHub ke Cloudflare Pages
1. Push seluruh kode project ini ke repository GitHub Anda.
2. Masuk ke **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Pilih repository GitHub Anda.
4. Pada bagian **Build settings**:
   - **Framework preset**: `Vite` (atau `None`)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
5. Klik **Save and Deploy**. Dalam 1–2 menit website siap diakses melalui domain `*.pages.dev`.

### Cara 2: Deploy Langsung via Wrangler CLI
```bash
npm run build
npx wrangler pages deploy dist --project-name=aghcc-gatsby-lucky-box
```

---

## Arsitektur Sinkronisasi Multi-Perangkat (Opsional: Cloudflare Workers + D1)

Pada versi awal ini, seluruh konfigurasi, peserta, dan riwayat undian tersimpan di `LocalStorage` browser sehingga tidak membutuhkan database dan tetap aman jika internet ballroom terputus.

Jika di kemudian hari Anda membutuhkan **Admin dari laptop terpisah** yang tersinkronisasi secara real-time ke **layar LED panggung**, gunakan arsitektur berikut:
1. **Cloudflare D1 (SQLite)**: Menyimpan tabel `boxes`, `participants`, `history`, dan `settings`.
2. **Cloudflare Workers / Pages Functions (`functions/api/*`)**:
   - `GET /api/state` → Mengambil state undian terbaru.
   - `POST /api/draw` → Mencatat hasil undian secara atomik di D1.
   - `PUT /api/admin/*` → Memperbarui kotak, peserta, dan pengaturan dari perangkat Admin.
3. **Polling / WebSockets (Durable Objects)**: Layar LED panggung mendengarkan pembaruan dari Admin secara instan.

# TTS Master (Teka-Teki Silang)

Aplikasi Full-Stack Teka-Teki Silang (TTS) yang dilengkapi dengan algoritma cerdas pembuat grid otomatis, timer, leaderboard, dan panel khusus admin.

## Penjelasan Singkat Project
TTS Master adalah aplikasi berbasis web yang memiliki dua antarmuka utama. Antarmuka pertama adalah **Creator/Admin Panel** yang membutuhkan autentikasi untuk dapat memasukkan kumpulan kata beserta petunjuknya (clue). Sistem akan otomatis merangkai kata-kata tersebut membentuk grid TTS, menilainya berdasarkan tingkat kesulitan, dan memasukkannya ke database. Antarmuka kedua adalah **Player Panel**, di mana pengguna lain dapat mengakses URL unik, melihat papan teka-teki interaktif, mengisi jawaban, menggunakan sistem petunjuk (Hint), dan mencetak skor kecepatan (Timer) ke dalam papan peringkat (Leaderboard).

## Tech Stack
* **Backend:** Python 3, FastAPI, Uvicorn (Server)
* **Database:** SQLite (dilengkapi Object-Relational Mapping (ORM) menggunakan SQLAlchemy)
* **API Validation:** Pydantic
* **Frontend:** React 18, Babel (tanpa Node.js bundler untuk kemudahan deployment/eksekusi lokal, load lewat CDN)
* **Styling:** Vanilla CSS (Desain modern: dark mode, glassmorphism, accent colors, gradients)

## Cara Menjalankan di Lokal
Cukup jalankan script bash yang sudah disediakan untuk menghidupkan backend dan frontend secara bersamaan.
1. Beri izin eksekusi pada script runner: `chmod +x run.sh`
2. Jalankan perintah: `./run.sh`
3. Script otomatis menyalakan `uvicorn` (port 8000) dan modul `http.server` python (port 8080).
4. Buka Browser lalu pergi ke: `http://127.0.0.1:8080`

## Daftar Fitur
**1. Fitur Kreator / Admin (Authentikasi)**
- Membutuhkan Login/Registrasi khusus pembuat TTS.
- Form dinamis untuk menambah 5 - 15 kata beserta "clue".
- Algoritma merangkai kata ke bentuk Grid secara Live (Preview otomatis).
- Validasi gagal menyusun ("Unplaceable Words Warning") jika ada kata yang gagal dipasangkan.
> **Note:** Anda dapat mendaftar akun baru dengan mengklik "Register here" di halaman Login Creator, atau menggunakan akun testing berikut:
> * **Username:** `user123`
> * **Password:** `user123`

**2. Fitur Player & Penilaian**
- Papan grid yang responsif. Tombol *Arrow* dapat dipakai untuk navigasi kotak (Naik Turun Kiri Kanan).
- Warna sel berubah seketika ketika karakter yang diketikkan benar (Hijau) atau salah (Merah).
- **Timer & Hint**: Pemain dapat memindai waktu (berjalan) dan menebus 30 detik penalti untuk memunculkan 1 huruf bantuan.
- **Sistem Leaderboard**: Saat seluruh teka-teki terisi dan benar, waktu akan dicatat, dikirimkan ke backend `/{puzzle_id}/scores`, lalu menampilkan Top 5 pemain tercepat! 

**3. Berbagi URL (Sharable URL)**
- Fungsi *Share 🔗* menyalin URL unik ke clipboard (contoh: `/#play/10`) agar dapat dimainkan secara spesifik sesuai kreasi.

---

## Penjelasan Cara Kerja Algoritma (Di `app.jsx`)
Algoritma pembuatan Grid TTS memanfaatkan **Greedy Placement** di atas matrix logikal besar (100x100) sebelum grid tersebut "dipotong" (trimmed) menyesuaikan proporsi aslinya.
1. **Penyortiran (Sorting)**: Kumpulan kata yang akan dibuat akan di-urutkan secara *descending* berdasarkan panjang karakter huruf. Ini akan memastikan kata terpanjang berfungsi sebagai tulang-punggung utama persilangan.
2. **First Placement**: Kata terpanjang diletakan tepat ditengah-tengah bidang grid bayangan.
3. **Mencari Titik Potong (Intersection Matching)**: Algoritma kemudian melooping kata sisanya satu persatu. Setiap karakter dari kata baru dibandingkan ke setiap karakter semua kata yang *sudah ada di grid*. Jika ada huruf yang sama, sistem mensimulasikan persilangan (Misal kata X *Across*, menjadi *Down* memotong huruf tersebut).
4. **Validasi**: Jika titik silang ditemukan, algoritma menjalankan metode validasi pengecekan ke grid untuk memastikan huruf tidak menimpa huruf yang berbeda, dan sisi-sisi kata masih dikelilingi jarak luang (`hasAdjacent`) agar kata lain di pinggirnya tidak menyambung.
5. **Fallback & Trimming**: Jika sama sekali kata tak dapat disilangkan, kata tersebut akan dilempar ke sudut lain yang kosong. Sisanya, Grid besar 100x100 tadi akan di-*trimming* ukurannya berdasarkan box (min/max Row & Col) dan di-*offset* sumbunya ke nol agar HTML merendernya rapat secara sempurna.

## Masalah yang Ditemui dan Cara Mengatasinya
1. **Frontend Bundler Sulit Jalan (Konflik Versi vite/npm)**
   - *Penyelesaian:* Alih-alih merestrukturisasi environment node dan membenahi broken JSON dependencies, file diubah menjadi file murni .JSX yang berjalan di dalam Single `index.html` dan dirender langsung oleh *Babel Standalone CDN*. Pendekatan ini memastikan aplikasi selalu jalan di mana saja asalkan ada koneksi dan static local server.
2. **Backend Modul/Import Error (`ImportError` FastAPI, SQLAlchemy)**
   - *Penyelesaian:* Ditemukan kendala dengan relative import python karena eksekusi backend berada di root project yang salah. Ini dibenahi dengan cara men-struktural ulang file models, membenahi `sys.path.append()`, serta menjalankan Uvicorn sebagai package di module atas (`backend.main:app`).
3. **Teka-Teki Tidak Mau Silang Berdempetan**
   - *Penyelesaian:* Pada algoritma, penempatan posisi satu teka-teki menyebabkan tabrakan / terbentuknya kata typo baru. Hal ini diatasi dengan mengimplementasikan limitasi `hasAdjacent`. Fungsi validasi tambahan ini memindai matrix sel di sekeliling calon kata untuk memastikan tidak ada sel terhalang lain yang akan tersatukan dengan kata tebakan.

## Fitur Tambahan yang Dibuat 
Melampaui spesifikasi dasar, fitur berikut sukses diimplementasikan:
- **Leaderboard End-to-End**: Mulai dari backend CRUD, Table database, sampai Prompt visual di Frontend.
- **Creator Authorization JWT**: Admin wajib mendaftarkan akun untuk menyebarkan puzzle, memastikan teka-teki jelas kepemilikannya.
- **Difficulty Grading Component**: Sistem pendeteksi rasio kesusahan puzzle dengan menghitung jumlah kata yang ditaruh, menampilkan badge 'Easy', 'Medium', atau 'Hard'.
- **Live Penalties**: Fitur hint mengorbankan _time score_ leaderboard agar game lebih imbang.

## Screenshot app
<img width="1580" height="941" alt="Untitled" src="https://github.com/user-attachments/assets/3e05adc3-7cf6-496d-8ddc-c7384cc11450" />


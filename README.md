# Hagics.s — QRIS Static + Google Sheets

## Struktur project
- `index.html` — halaman toko dan checkout
- `css/style.css` — desain responsif
- `js/products.js` — katalog produk dan harga tampilan
- `js/config.js` — URL Google Apps Script dan lokasi gambar QRIS
- `js/app.js` — cart, checkout, upload bukti pembayaran
- `assets/qris-placeholder.svg` — placeholder, BUKAN QRIS yang bisa dibayar
- `google-apps-script/Code.gs` — backend Google Sheets + Google Drive

## A. Pasang QRIS milikmu
1. Siapkan gambar QRIS resmi milikmu (PNG/JPG).
2. Letakkan di folder `assets`, beri nama `qris.png`.
3. Buka `js/config.js`, ubah:
   `QRIS_IMAGE_PATH: "assets/qris-placeholder.svg"`
   menjadi:
   `QRIS_IMAGE_PATH: "assets/qris.png"`
4. Jangan pernah memakai placeholder sebagai QR untuk pembayaran sungguhan.

QRIS statis tidak mengunci nominal. Pelanggan harus mengetik nominal sesuai total yang ditampilkan. Pastikan QRIS milikmu masih aktif dan nama merchant sesuai.

## B. Siapkan Google Sheets dan Drive
1. Login ke akun Google yang akan menerima pesanan.
2. Buka https://script.google.com/ lalu pilih New project.
3. Buka file `google-apps-script/Code.gs` di project ZIP ini, salin seluruh kodenya ke editor Apps Script.
4. Simpan project.
5. Pilih fungsi `setupHagics` lalu klik Run.
6. Beri izin akses Google Sheets dan Google Drive saat diminta.
7. Setelah selesai, buka **Execution log** untuk melihat URL Google Sheets dan folder bukti pembayaran.
8. Pastikan sheet bernama `Orders` sudah dibuat dengan kolom status pembayaran.

## C. Deploy backend
1. Di Apps Script klik Deploy > New deployment.
2. Klik ikon gear / Select type > Web app.
3. Execute as: **Me**.
4. Who has access: **Anyone**.
5. Klik Deploy dan selesaikan otorisasi jika diminta.
6. Salin URL Web app yang berakhiran `/exec`.
7. Buka `js/config.js`, tempel URL itu ke `GOOGLE_SCRIPT_URL`.
8. Simpan file.

Jika mengubah kode Apps Script setelah deployment, buka Deploy > Manage deployments > Edit > pilih New version > Deploy.

## D. Uji coba
1. Jalankan website dengan VS Code Live Server.
2. Tambahkan produk ke keranjang.
3. Checkout dan isi data uji.
4. Unggah gambar bukti uji (jangan gunakan bukti transaksi palsu untuk mengklaim pembayaran).
5. Submit.
6. Cek Google Sheets tab `Orders` dan folder Drive `Hagics.s - Payment Proofs`.

## E. Proses verifikasi pembayaran
- Setiap order baru masuk dengan status `MENUNGGU VERIFIKASI`.
- Periksa transaksi masuk di aplikasi/dashboard merchant QRIS milikmu.
- Cocokkan nominal, waktu, dan detail transaksi.
- Hanya setelah dana benar-benar diterima, ubah status di Google Sheets menjadi `DIBAYAR`.
- Setelah itu ubah ke `DIPROSES` dan `SELESAI` sesuai alur kerjamu.
- Bukti gambar pelanggan hanya lampiran pendukung, bukan konfirmasi pembayaran.

## F. Edit harga
Harga tampilan ada di `js/products.js`.
Harga validasi backend juga ada di `CONFIG.PRODUCTS` dalam `google-apps-script/Code.gs`.
Pastikan dua tempat tersebut selalu sama. Deploy ulang Apps Script setelah mengubah harga.

## G. Hosting gratis
Frontend dapat di-host sebagai static site di GitHub Pages atau Netlify. Upload seluruh isi folder project, bukan file ZIP-nya.

## Keamanan dan batasan penting
- Ini adalah checkout QRIS statis dengan verifikasi manual, bukan pembayaran otomatis.
- URL Apps Script web app bersifat publik. Endpoint ini menerima order publik; tambahkan proteksi anti-spam/captcha/rate-limit sebelum dipakai luas.
- File bukti tersimpan di Google Drive akun pemilik Apps Script. Batasi akses folder Drive dan jangan membagikan folder publik.
- Jangan memasukkan password, PIN, OTP, atau data kartu pelanggan.
- Coba satu transaksi kecil yang benar-benar dibayar sebelum mengumumkan toko.
- Pastikan penggunaan Google Apps Script, Drive, dan Sheets sesuai kuota dan ketentuan Google.

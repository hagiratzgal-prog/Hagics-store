// KONFIGURASI TOKO HAGICS.S
// Setelah deploy Google Apps Script, tempel URL Web App di bawah.
const STORE_CONFIG = {
  // Contoh: https://script.google.com/macros/s/AKfycb.../exec
  GOOGLE_SCRIPT_URL: "PASTE_URL_WEB_APP_GOOGLE_APPS_SCRIPT_DI_SINI",

  // Ganti file ini dengan QRIS milikmu. Simpan sebagai assets/qris.png
  QRIS_IMAGE_PATH: "assets/qris-placeholder.svg",

  // Batas ukuran file bukti pembayaran (5 MB)
  MAX_PROOF_SIZE: 5 * 1024 * 1024
};

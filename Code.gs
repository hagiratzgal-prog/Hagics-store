/**
 * HAGICS.S — Google Apps Script backend
 * 1) Buat project di https://script.google.com/
 * 2) Tempel seluruh kode ini ke Code.gs
 * 3) Jalankan setupHagics() sekali dari editor dan beri izin.
 * 4) Deploy > New deployment > Web app
 *    Execute as: Me | Who has access: Anyone
 * 5) Salin URL /exec ke js/config.js
 */

const CONFIG = {
  STORE_NAME: "Hagics.s",
  SPREADSHEET_NAME: "Hagics.s - Orders",
  DRIVE_FOLDER_NAME: "Hagics.s - Payment Proofs",
  MAX_PROOF_BYTES: 5 * 1024 * 1024,
  // Harga server-side: ubah agar sama dengan js/products.js.
  PRODUCTS: {
    "gift-birthday": { name: "Birthday Website", price: 35000 },
    "gift-anniversary": { name: "Anniversary Website", price: 50000 },
    "design-social": { name: "Social Media Design", price: 25000 },
    "design-brand": { name: "Custom Design", price: 40000 }
  },
  HEADERS: [
    "Order ID", "Created At", "Customer Name", "Email", "WhatsApp",
    "Items", "Total (IDR)", "Customer Notes", "Payment Method",
    "Payment Status", "Proof File URL"
  ]
};

function setupHagics() {
  const props = PropertiesService.getScriptProperties();
  let spreadsheetId = props.getProperty("HAGICS_SHEET_ID");
  let folderId = props.getProperty("HAGICS_FOLDER_ID");

  if (!spreadsheetId) {
    const ss = SpreadsheetApp.create(CONFIG.SPREADSHEET_NAME);
    spreadsheetId = ss.getId();
    props.setProperty("HAGICS_SHEET_ID", spreadsheetId);
    const sheet = ss.getSheets()[0];
    sheet.setName("Orders");
    sheet.appendRow(CONFIG.HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, CONFIG.HEADERS.length).setFontWeight("bold").setBackground("#c4a6ff");
    sheet.setColumnWidths(1, CONFIG.HEADERS.length, 160);
    sheet.getRange("G:G").setNumberFormat('"Rp"#,##0');
    const statusRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(["MENUNGGU VERIFIKASI", "DIBAYAR", "DITOLAK", "DIPROSES", "SELESAI"], true)
      .setAllowInvalid(false).build();
    sheet.getRange("J2:J1000").setDataValidation(statusRule);
  }

  if (!folderId) {
    const folder = DriveApp.createFolder(CONFIG.DRIVE_FOLDER_NAME);
    folderId = folder.getId();
    props.setProperty("HAGICS_FOLDER_ID", folderId);
  }

  Logger.log("Spreadsheet: " + SpreadsheetApp.openById(spreadsheetId).getUrl());
  Logger.log("Proof folder: https://drive.google.com/drive/folders/" + folderId);
  return "Setup selesai. Cek Logs untuk link Google Sheets dan folder Drive.";
}

function doGet() {
  return jsonOutput({ success: true, store: CONFIG.STORE_NAME, message: "Hagics.s order endpoint is ready." });
}

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (payload.action !== "createOrder") throw new Error("Aksi tidak dikenal.");

    const customer = payload.customer || {};
    validateCustomer_(customer);
    const calculated = calculateOrder_(payload.items);
    const proof = payload.proof || {};
    const bytes = Utilities.base64Decode(proof.base64 || "");
    if (!bytes.length) throw new Error("Bukti pembayaran wajib diunggah.");
    if (bytes.length > CONFIG.MAX_PROOF_BYTES) throw new Error("Ukuran bukti pembayaran maksimal 5 MB.");

    const mime = String(proof.mimeType || "").toLowerCase();
    const extByMime = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
    if (!extByMime[mime]) throw new Error("Format bukti harus JPG, PNG, atau WEBP.");

    const props = PropertiesService.getScriptProperties();
    const spreadsheetId = props.getProperty("HAGICS_SHEET_ID");
    const folderId = props.getProperty("HAGICS_FOLDER_ID");
    if (!spreadsheetId || !folderId) throw new Error("Admin belum menjalankan setupHagics().");

    const orderId = "HGS-" + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd-HHmmss") + "-" + Math.floor(1000 + Math.random() * 9000);
    const safeName = orderId + extByMime[mime];
    const blob = Utilities.newBlob(bytes, mime, safeName);
    const file = DriveApp.getFolderById(folderId).createFile(blob);
    file.setDescription("Payment proof for " + orderId + " — verify payment in merchant account before marking as paid.");

    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName("Orders") || ss.getSheets()[0];
    const itemText = calculated.items.map(x => x.name + " x" + x.qty + " (Rp" + x.subtotal + ")").join("\n");
    sheet.appendRow([
      orderId, new Date(), clean_(customer.name), clean_(customer.email),
      clean_(customer.phone), itemText, calculated.total, clean_(customer.notes),
      "QRIS STATIS", "MENUNGGU VERIFIKASI", file.getUrl()
    ]);

    return jsonOutput({ success: true, orderId: orderId, total: calculated.total, status: "MENUNGGU VERIFIKASI" });
  } catch (err) {
    return jsonOutput({ success: false, message: err.message || "Terjadi kesalahan." });
  }
}

function validateCustomer_(c) {
  if (!c.name || !c.email || !c.phone) throw new Error("Nama, email, dan WhatsApp wajib diisi.");
  if (String(c.name).length > 100 || String(c.email).length > 150 || String(c.phone).length > 25) {
    throw new Error("Data pelanggan terlalu panjang.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(c.email))) throw new Error("Format email tidak valid.");
}

function calculateOrder_(items) {
  if (!Array.isArray(items) || !items.length || items.length > 30) throw new Error("Keranjang pesanan tidak valid.");
  let total = 0;
  const normalized = items.map(row => {
    const product = CONFIG.PRODUCTS[String(row.id)];
    const qty = Number(row.qty);
    if (!product || !Number.isInteger(qty) || qty < 1 || qty > 20) throw new Error("Produk atau jumlah pesanan tidak valid.");
    const subtotal = product.price * qty;
    total += subtotal;
    return { name: product.name, qty: qty, subtotal: subtotal };
  });
  if (total <= 0 || total > 100000000) throw new Error("Total pesanan tidak valid.");
  return { items: normalized, total: total };
}

function clean_(value) {
  // Prevent spreadsheet formula injection from customer-entered text.
  const s = String(value || "").trim().slice(0, 1000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function jsonOutput(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
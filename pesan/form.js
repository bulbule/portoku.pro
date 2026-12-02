/* =========================================================
   Portoku.pro  -  Form pemesanan (pesan/form.js)
   Ubah pengaturan di blok CONFIG saja.
   ========================================================= */
const CONFIG = {
  // Tempel URL Web App Apps Script (yang berakhiran /exec) di sini:
  API_URL: "https://script.google.com/macros/s/AKfycbyOcMbyQFBN2Sk5CFIEO6dpotDh281LX-nkQrXD2wtLw2f2xGV4AbZCsMMqRf3y0BDagQ/exec",
  WA_NUMBER: "62895321868008",
  MAX_BYTES: 5 * 1024 * 1024,
  MAX_FILES: 5,
  MAX_SOCIALS: 8,
  IMAGE_MAX_SIDE: 2200,        // sisi terpanjang foto setelah dikecilkan (px)
  IMAGE_COMPRESS_ABOVE: 1.2 * 1024 * 1024,
  // Gambar QRIS donasi. Upload file-nya ke repo di assets/qris.png (boleh .jpg, ubah di sini).
  QRIS_IMAGE: "../assets/qris.png?v=1",
  // Penghapus background (MediaPipe, berjalan di perangkat customer)
  SEG_CDN: "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14",
  SEG_MODEL: "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite",
  CUTOUT_MAX_SIDE: 1600
};
const PRESETS = [
  ["Ocean Fresh", "#F8FCFF", "#1558D6", "#C6F36B"],
  ["Navy Orange", "#002347", "#F97316", "#F8FAFC"],
  ["Sunset", "#FFF7ED", "#EA580C", "#FBBF24"],
  ["Forest", "#F0FDF4", "#166534", "#A3E635"],
  ["Monokrom", "#FFFFFF", "#111827", "#9CA3AF"],
  ["Rose", "#FFF1F2", "#BE185D", "#FDA4AF"],
  ["Lavender", "#F5F3FF", "#6D28D9", "#C4B5FD"],
  ["Burgundy", "#7B1E2E", "#F5EDE3", "#F8FAFC"]
];
// Gaya cepat: [tata letak, huruf, background, pendamping (tombol), aksen]
const QUICK_STYLES = {
  "Minimalis profesional": ["Split Klasik", "Sans Serif", "#F8FCFF", "#1558D6", "#C6F36B"],
  "Modern kreatif": ["Bento Grid", "Display / Decorative", "#002347", "#F97316", "#F8FAFC"],   // navy, oranye, off-white
  "Elegan premium": ["Panggung Tengah", "Serif", "#7B1E2E", "#F5EDE3", "#F8FAFC"],     // burgundy, krem, off-white
  "Dark modern": ["Editorial Foto Penuh", "Sans Serif", "#111827", "#F8FAFC", "#22D3EE"]
};
const STEP_INFO = [
  ["Profil", "±1 menit", "Santai, cuma butuh sekitar 3 menit ✨"],
  ["Pengalaman", "±1 menit", "Mantap! Ceritakan perjalananmu 💼"],
  ["Tema", "bagian paling seru", "Bagian paling seru: pilih gayamu 🎨"],
  ["Berkas", "±30 detik", "Hampir selesai, tinggal foto 📸"],
  ["Konfirmasi", "langkah terakhir", "Langkah terakhir, cek lalu kirim 🚀"]
];
const LAYOUTS = { "Split Klasik": "split", "Panggung Tengah": "center", "Editorial Foto Penuh": "editorial", "Bento Grid": "bento" };

// Font per jenis: judul (h) dan teks isi (b). Nama font tidak ditampilkan ke customer.
const SANS = "'Plus Jakarta Sans',system-ui,sans-serif";
const FONT_STACKS = {
  "Sans Serif": { h: SANS, b: SANS },
  "Serif": { h: "'Fraunces',Georgia,serif", b: SANS },
  "Slab Serif": { h: "'Roboto Slab',Rockwell,serif", b: SANS },
  "Script": { h: "'Dancing Script',cursive", b: SANS },
  "Display / Decorative": { h: "'Abril Fatface',serif", b: SANS },
  "Monospace": { h: "'JetBrains Mono',ui-monospace,monospace", b: "'JetBrains Mono',ui-monospace,monospace" }
};

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const PLATFORMS = ["Instagram", "LinkedIn", "Behance", "Dribbble", "GitHub", "TikTok",
  "YouTube", "X (Twitter)", "Facebook", "Website / Portofolio", "Lainnya"];

let currentStep = 0;
let createdSubmissionId = null;
let uploadedCount = 0;
let revision = null;                   // {code, number, used, max} saat mode revisi
let revisionCode = "";                 // kode revisi dari server setelah pesanan baru dibuat                 // untuk melanjutkan jika koneksi putus di tengah jalan
const clientToken = (crypto.randomUUID ? crypto.randomUUID() : fallbackUuid());

const palette = [
  ["Putih", "#FFFFFF"], ["Off-white", "#F8FAFC"], ["Abu muda", "#E5E7EB"], ["Abu", "#9CA3AF"],
  ["Hitam", "#111827"], ["Navy", "#002347"], ["Merah", "#EF4444"], ["Burgundy", "#7B1E2E"], ["Maroon", "#7F1D1D"],
  ["Oranye", "#F97316"], ["Kuning", "#FACC15"], ["Olive", "#737C36"], ["Hijau", "#16A34A"],
  ["Forest", "#166534"], ["Mint", "#A7F3D0"], ["Teal", "#0F766E"], ["Cyan", "#06B6D4"],
  ["Biru", "#3B82F6"], ["Royal blue", "#1D4ED8"], ["Sky blue", "#7DD3FC"], ["Ungu", "#8B5CF6"],
  ["Lavender", "#DDD6FE"], ["Pink", "#EC4899"], ["Rose", "#FDA4AF"], ["Cokelat", "#92400E"],
  ["Beige", "#D6C2A1"], ["Gold", "#C9A227"]
];

/* ---------- util ---------- */
function fallbackUuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
  });
}
function el(id) { return document.getElementById(id); }
function val(id) { return el(id).value.trim(); }
function checkedRadio(name) {
  const item = document.querySelector('input[name="' + name + '"]:checked');
  return item ? item.value : "";
}
function escapeHtml(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}
function showStatus(message, type) {
  const box = el("status");
  box.className = "status show " + type;
  box.textContent = message;
}
function clearStatus() { el("status").className = "status"; el("status").textContent = ""; }

/* ---------- palet warna & preview ---------- */
function buildPalettes() {
  document.querySelectorAll("[data-color-group]").forEach(group => {
    const id = group.dataset.colorGroup;
    group.innerHTML = palette.map(([name, hex]) =>
      '<button type="button" class="swatch" data-hex="' + hex + '" aria-label="' + name + " " + hex + '">' +
      '<span class="swatch-color" style="background:' + hex + '"></span>' + escapeHtml(name) + "</button>"
    ).join("");
    group.addEventListener("click", event => {
      const button = event.target.closest("button[data-hex]");
      if (!button) return;
      el(id).value = button.dataset.hex;
      updateColorUI(id);
    });
  });
  ["backgroundColor", "secondaryColor", "accentColor"].forEach(id => {
    el(id).addEventListener("input", () => updateColorUI(id));
    updateColorUI(id);
  });
}
function buildPresets() {
  el("presetGrid").innerHTML = PRESETS.map((p, i) =>
    '<button type="button" class="preset" data-i="' + i + '" aria-label="Kombinasi ' + p[0] + '"><span class="sw"><i style="background:' + p[1] + '"></i><i style="background:' + p[2] + '"></i><i style="background:' + p[3] + '"></i></span><b>' + p[0] + "</b></button>").join("");
  el("presetGrid").addEventListener("click", e => {
    const b = e.target.closest(".preset");
    if (!b) return;
    const p = PRESETS[Number(b.dataset.i)];
    [["backgroundColor", p[1]], ["secondaryColor", p[2]], ["accentColor", p[3]]].forEach(([id, hex]) => { el(id).value = hex.toLowerCase(); updateColorUI(id); });
  });
}
function markPreset() {
  const cur = ["backgroundColor", "secondaryColor", "accentColor"].map(id => el(id).value.toUpperCase()).join();
  document.querySelectorAll(".preset").forEach(b => {
    const p = PRESETS[Number(b.dataset.i)];
    b.classList.toggle("on", [p[1], p[2], p[3]].join() === cur);
  });
}
function updateColorUI(id) {
  const color = el(id).value.toUpperCase();
  el(id + "Hex").textContent = color;
  const group = document.querySelector('[data-color-group="' + id + '"]');
  if (group) group.querySelectorAll(".swatch").forEach(button => {
    const selected = button.dataset.hex === color;
    button.classList.toggle("selected", selected);
    button.querySelector(".swatch-color").textContent = selected ? "✓" : "";
  });
  if (el("presetGrid") && el("presetGrid").children.length) markPreset();
  updatePreview();
}
function readableText(hex) {
  const h = hex.replace("#", "");
  const r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 155 ? "#17231B" : "#FFFFFF";
}
let photoUrl = null;
let cutoutFile = null;                 // PNG tanpa background
let cutoutUrl = null;
function initials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "NK";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
function luminance(hex) {
  const h = hex.replace("#", "");
  const c = [0, 2, 4].map(i => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const l1 = luminance(a), l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
const FONT_CLASS = { "Serif": "f-serif", "Script": "f-script", "Display / Decorative": "f-display", "Monospace": "f-mono" };
function updatePreview() {
  const bg = el("backgroundColor").value, secondary = el("secondaryColor").value, accent = el("accentColor").value;
  const fontName = checkedRadio("fontStyle") || "Sans Serif";
  const font = FONT_STACKS[fontName] || FONT_STACKS["Sans Serif"];
  const layout = LAYOUTS[checkedRadio("layout")] || "split";
  const name = val("name") || "Nama Kamu";
  const bio = val("bio") || "Deskripsi singkat tentang dirimu akan tampil di sini.";
  const text = readableText(bg);
  // Warna pendamping = tombol. Warna aksen = bentuk/dekorasi, dan label profesi kalau cukup kontras.
  const heading = text;
  const roleColor = contrast(accent, bg) >= 3 ? accent : text;
  const site = el("lpSite");
  site.className = "lp-site lay-" + layout + (FONT_CLASS[fontName] ? " " + FONT_CLASS[fontName] : "") +
    (el("glassEffect").checked ? " glass" : "") + (cutoutFile && el("removeBg").checked ? " cutout" : "");
  site.style.setProperty("--acc", accent);
  site.style.setProperty("--sec", secondary);
  site.style.setProperty("--on-sec", readableText(secondary));
  site.style.setProperty("--bgc", bg);
  site.style.background = bg;
  site.style.color = text;
  site.style.fontFamily = font.b;
  const chips = val("skills").split(/[,\n;]+/).map(x => x.trim()).filter(Boolean).slice(0, 4);
  el("lpChips").innerHTML = (chips.length ? chips : [val("profession") || "Portofolio"]).map(c => "<span>" + escapeHtml(c.length > 22 ? c.slice(0, 21) + "…" : c) + "</span>").join("");
  el("lpUrl").textContent = (val("slug") || "namakamu") + ".portoku.pro";
  el("lpBrand").textContent = name.split(/\s+/)[0].toLowerCase() + ".";
  el("lpBrand").style.cssText = "font-family:" + font.h + ";color:" + (layout === "editorial" ? "#fff" : heading);
  el("lpName").textContent = name;
  el("lpName").style.cssText = "color:" + heading + ";font-family:" + font.h;
  el("lpRole").textContent = val("profession");
  el("lpRole").style.color = roleColor;
  el("lpBio").textContent = bio;
  ["lpPill", "lpBtn"].forEach(id => { el(id).style.background = secondary; el(id).style.color = readableText(secondary); });
  el("lpPhoto").style.background = accent;
  el("lpInitials").textContent = initials(name);
  el("lpInitials").style.color = readableText(accent);
}
function setPreviewPhoto() {
  const file = el("profilePhoto").files[0];
  if (photoUrl) { URL.revokeObjectURL(photoUrl); photoUrl = null; }
  const img = el("lpImg"), back = el("lpBack");
  if (file && isImage(file)) photoUrl = URL.createObjectURL(file);
  const useCut = cutoutFile && el("removeBg").checked && cutoutUrl;
  if (useCut) { img.src = cutoutUrl; img.hidden = false; back.src = photoUrl; back.hidden = false; }
  else if (photoUrl) { img.src = photoUrl; img.hidden = false; back.removeAttribute("src"); back.hidden = true; }
  else { img.removeAttribute("src"); img.hidden = true; back.removeAttribute("src"); back.hidden = true; }
  el("lpInitials").hidden = !img.hidden;
  updatePreview();
}

/* ---------- hapus background otomatis ---------- */
let segmenterPromise = null;
function getSegmenter() {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      const m = await import(CONFIG.SEG_CDN + "/vision_bundle.mjs");
      const vision = await m.FilesetResolver.forVisionTasks(CONFIG.SEG_CDN + "/wasm");
      return m.ImageSegmenter.createFromOptions(vision, {
        baseOptions: { modelAssetPath: CONFIG.SEG_MODEL, delegate: "CPU" },
        runningMode: "IMAGE", outputCategoryMask: false, outputConfidenceMasks: true
      });
    })();
    segmenterPromise.catch(() => { segmenterPromise = null; });
  }
  return segmenterPromise;
}
async function makeCutout(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, CONFIG.CUTOUT_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale), h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, w, h);
  const segmenter = await getSegmenter();
  const result = segmenter.segment(canvas);
  const mask = result.confidenceMasks[0];
  const conf = mask.getAsFloat32Array();
  const mw = mask.width, mh = mask.height;
  const data = ctx.getImageData(0, 0, w, h);
  let kept = 0;
  for (let y = 0; y < h; y++) {
    const my = Math.min(mh - 1, Math.floor(y * mh / h));
    for (let x = 0; x < w; x++) {
      const c = conf[my * mw + Math.min(mw - 1, Math.floor(x * mw / w))];
      const a = Math.max(0, Math.min(1, (c - 0.35) / 0.3));   // pinggiran halus
      data.data[(y * w + x) * 4 + 3] = Math.round(a * 255);
      if (a > 0.5) kept++;
    }
  }
  result.confidenceMasks.forEach(m => m.close && m.close());
  if (kept < w * h * 0.03) throw new Error("Tidak ada orang yang terdeteksi di foto ini.");
  ctx.putImageData(data, 0, 0);
  // Potong area kosong di sekitar orang (bawah tetap rapat) supaya orangnya tampil lebih besar.
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    if (data.data[(y * w + x) * 4 + 3] > 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  const padX = Math.round((x1 - x0) * 0.06), padT = Math.round((y1 - y0) * 0.04);
  x0 = Math.max(0, x0 - padX); x1 = Math.min(w - 1, x1 + padX); y0 = Math.max(0, y0 - padT); y1 = Math.min(h - 1, y1 + 2);
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
  out.getContext("2d").drawImage(canvas, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  const blob = await new Promise(res => out.toBlob(res, "image/png"));
  return new File([blob], file.name.replace(/\.[^.]+$/, "") + "-tanpa-bg.png", { type: "image/png" });
}
async function updateCutout() {
  const box = el("nobgStatus");
  if (cutoutUrl) { URL.revokeObjectURL(cutoutUrl); cutoutUrl = null; }
  cutoutFile = null;
  const file = el("profilePhoto").files[0];
  if (!el("removeBg").checked) { box.textContent = ""; box.className = "hint"; setPreviewPhoto(); return; }
  if (!file || !isImage(file)) { box.className = "hint"; box.textContent = "Pilih foto profil dulu, background-nya akan dihapus otomatis."; setPreviewPhoto(); return; }
  box.className = "hint"; box.textContent = "Menghapus background… (pertama kali butuh beberapa detik)";
  try {
    const out = await makeCutout(file);
    if (el("profilePhoto").files[0] !== file || !el("removeBg").checked) return;   // pilihan berubah saat proses
    cutoutFile = out;
    cutoutUrl = URL.createObjectURL(out);
    box.className = "hint ok"; box.textContent = "Background berhasil dihapus. Lihat hasilnya di preview.";
    showPreviewToast("Background berhasil dihapus ✨", previewHint(), cutoutUrl);
  } catch (e) {
    el("removeBg").checked = false;
    box.className = "hint err";
    box.textContent = "Background belum bisa dihapus: " + (e.message || "coba foto lain") + " Foto asli tetap dipakai.";
  }
  setPreviewPhoto();
  checkFilesNow();
}

/* ---------- media sosial (banyak link) ---------- */
function addSocialRow(platform, url) {
  const list = el("socialList");
  if (list.children.length >= CONFIG.MAX_SOCIALS) return;
  let customName = "";
  if (platform && PLATFORMS.indexOf(platform) === -1) { customName = platform; platform = "Lainnya"; }
  const row = document.createElement("div");
  row.className = "social-row";
  row.innerHTML =
    '<select class="s-platform" aria-label="Nama media sosial">' +
      PLATFORMS.map(p => "<option" + (p === platform ? " selected" : "") + ">" + escapeHtml(p) + "</option>").join("") +
    "</select>" +
    '<input class="s-url" type="text" inputmode="url" autocapitalize="none" spellcheck="false" maxlength="300" placeholder="https://instagram.com/namakamu" aria-label="Link media sosial">' +
    '<button type="button" class="icon-btn" aria-label="Hapus link">✕</button>' +
    '<input class="s-custom" type="text" maxlength="40" placeholder="Nama media sosial / situs" aria-label="Nama media sosial lainnya" style="display:none">';
  if (url) row.querySelector(".s-url").value = url;
  const select = row.querySelector(".s-platform"), custom = row.querySelector(".s-custom");
  if (platform === "Lainnya") { custom.style.display = "block"; custom.value = customName; }
  select.addEventListener("change", () => {
    custom.style.display = select.value === "Lainnya" ? "block" : "none";
    if (select.value === "Lainnya") custom.focus();
  });
  row.querySelector(".icon-btn").addEventListener("click", () => { row.remove(); syncSocialButton(); });
  list.appendChild(row);
  syncSocialButton();
}
function syncSocialButton() {
  const full = el("socialList").children.length >= CONFIG.MAX_SOCIALS;
  el("addSocial").disabled = full;
  el("addSocial").textContent = full ? "Maksimal " + CONFIG.MAX_SOCIALS + " link" : "+ Tambah link";
}
function normalizeUrl(raw) {
  let u = String(raw || "").trim();
  if (!u) return "";
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(u)) u = "https://" + u.replace(/^\/+/, "");
  let parsed;
  try { parsed = new URL(u); } catch (e) { return null; }
  if (!/^https?:$/.test(parsed.protocol) || !parsed.hostname.includes(".")) return null;
  return u;
}
/** Mengembalikan {items:[{platform,url}], error:string|null}. Baris kosong diabaikan. */
function readSocials() {
  const items = [];
  for (const row of el("socialList").children) {
    const rawUrl = row.querySelector(".s-url").value;
    if (!rawUrl.trim()) continue;
    const url = normalizeUrl(rawUrl);
    if (!url) return { items: [], error: 'Link "' + rawUrl.trim() + '" belum benar. Contoh: https://instagram.com/namakamu' };
    let platform = row.querySelector(".s-platform").value;
    if (platform === "Lainnya") platform = row.querySelector(".s-custom").value.trim() || "Tautan";
    items.push({ platform: platform, url: url });
  }
  return { items: items, error: null };
}

/* ---------- langkah & validasi ---------- */
function updateProgress() {
  document.querySelectorAll(".progress-item").forEach((item, i) => {
    item.classList.toggle("active", i === currentStep);
    item.classList.toggle("done", i < currentStep);
  });
  document.querySelectorAll(".step").forEach((section, i) => section.classList.toggle("active", i === currentStep));
  el("backBtn").style.display = currentStep === 0 ? "none" : "inline-block";
  el("nextBtn").style.display = currentStep === 4 ? "none" : "inline-block";
  el("submitBtn").style.display = currentStep === 4 ? "inline-block" : "none";
  if (currentStep === 4) renderSummary();
  el("progressPct").textContent = Math.round(currentStep / 5 * 100) + "%";
  el("progressMsg").textContent = STEP_INFO[currentStep][2];
  updatePreview();
  clearStatus();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function validateStep() {
  const section = document.querySelector('.step[data-step="' + currentStep + '"]');
  for (const field of section.querySelectorAll("[required]")) {
    if (!field.checkValidity()) { field.reportValidity(); return false; }
  }
  if (currentStep === 0) {
    if (revision && !val("revisionNote")) { showStatus("Tuliskan dulu apa yang ingin direvisi.", "error"); el("revisionNote").focus(); return false; }
    const slug = val("slug").toLowerCase();
    if (!/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(slug)) {
      showStatus("Subdomain harus 1–40 karakter, menggunakan huruf, angka, atau tanda hubung; tanda hubung tidak boleh di awal/akhir.", "error");
      return false;
    }
    el("slug").value = slug;
    const digits = val("phone").replace(/\D/g, "");
    if (digits.length < 9 || digits.length > 15) {
      showStatus("Nomor WhatsApp harus berisi 9–15 digit.", "error");
      return false;
    }
  }
  if (currentStep === 1) {
    const s = readSocials();
    if (s.error) { showStatus(s.error, "error"); return false; }
  }
  return true;
}

function renderSummary() {
  const socials = readSocials().items;
  const rows = [
    ["Nama", val("name")],
    ["Subdomain", val("slug") + ".portoku.pro"],
    ["Profesi", val("profession")],
    ["Email", val("email")],
    ["Nomor WhatsApp", val("phone")],
    ["Deskripsi", val("bio")],
    ["Pengalaman", val("experience") || "—"],
    ["Keahlian", val("skills") || "—"],
    ["Media sosial", socials.length ? socials.map(s => s.platform + "\n" + s.url).join("\n\n") : "—"],
    ["Donasi", donationLabel()],
    ["Gaya desain", checkedRadio("designStyle") || "Rekomendasi Portoku"],
    ["Tata letak", checkedRadio("layout") || "Split Klasik"],
    ["Jenis huruf", checkedRadio("fontStyle") || "Sans Serif"],
    ["Efek kaca", el("glassEffect").checked ? (isDonor() ? "Ya (donatur)" : "Dipilih, aktif kalau kamu berdonasi") : "Tidak"],
    ["Background", el("backgroundColor").value.toUpperCase()],
    ["Warna pendamping", el("secondaryColor").value.toUpperCase()],
    ["Warna aksen", el("accentColor").value.toUpperCase()],
    ["Catatan desain", val("designNotes") || "—"],
    ["Foto profil", el("profilePhoto").files[0] ? el("profilePhoto").files[0].name + (cutoutFile && el("removeBg").checked ? " + versi tanpa background" : "") : "Tidak ada"],
    ["Berkas pendukung", el("referenceFiles").files.length ? Array.from(el("referenceFiles").files).map(f => f.name).join(", ") : "Tidak ada"],
    ["Bukti donasi", el("donationProof").files[0] ? el("donationProof").files[0].name : "Tidak ada"]
  ];
  if (revision) rows.unshift(["Revisi", "Ke-" + revision.number + " dari " + revision.max + "\n" + val("revisionNote")]);
  el("summary").innerHTML = rows.map(r =>
    '<div class="summary-row"><span>' + escapeHtml(r[0]) + "</span><strong>" + escapeHtml(r[1]) + "</strong></div>").join("");
}

function isDonor() { return checkedRadio("donation") === "Donatur" || !!el("donationProof").files[0]; }
function donationLabel() {
  if (!isDonor()) return "Tanpa donasi (antrean biasa)";
  return el("donationProof").files[0] ? "Sudah berdonasi, bukti terlampir (prioritas)" : "Sudah berdonasi, tanpa bukti";
}
function getFormData() {
  return {
    website: val("website"),
    name: val("name"),
    slug: val("slug").toLowerCase(),
    profession: val("profession"),
    email: val("email"),
    phone: val("phone"),
    bio: val("bio"),
    experience: val("experience"),
    skills: val("skills"),
    socials: readSocials().items,
    // Kolom "Paket" di sheet sekarang berisi status donasi.
    packageName: isDonor() ? "Donatur (prioritas)" : "Gratis",
    fontStyle: checkedRadio("fontStyle") || "Sans Serif",
    layout: checkedRadio("layout") || "Split Klasik",
    glassEffect: el("glassEffect").checked && isDonor() ? "Ya" : "Tidak",
    removeBg: cutoutFile && el("removeBg").checked ? "Ya" : "Tidak",
    donation: isDonor() ? "Ya" : "Tidak",
    designStyle: checkedRadio("designStyle") || "Rekomendasi Portoku",
    backgroundColor: el("backgroundColor").value.toUpperCase(),
    secondaryColor: el("secondaryColor").value.toUpperCase(),
    accentColor: el("accentColor").value.toUpperCase(),
    // Sampai Apps Script punya kolom Font sendiri, jenis huruf ikut dicatat di Catatan Desain.
    designNotes: ("Font: " + (checkedRadio("fontStyle") || "Sans Serif") + (val("designNotes") ? "\n" + val("designNotes") : "")),
    consent: el("consent").checked,
    revisionNote: revision ? val("revisionNote") : ""
  };
}

/* ---------- berkas ---------- */
function selectedFiles() {
  const files = [];
  const photo = el("profilePhoto").files[0];
  if (photo) files.push({ file: photo, category: "Foto profil" });
  Array.from(el("referenceFiles").files).forEach(f => files.push({ file: f, category: "Berkas pendukung" }));
  if (cutoutFile && el("removeBg").checked) files.push({ file: cutoutFile, category: "Foto tanpa background", keepPng: true });
  const proof = el("donationProof").files[0];
  if (proof) files.push({ file: proof, category: "Bukti donasi" });
  return files;
}
function isImage(file) { return /^image\/(jpeg|png|webp)$/.test(file.type); }
function validateFiles(files) {
  if (files.length > CONFIG.MAX_FILES) throw new Error("Maksimal " + CONFIG.MAX_FILES + " file termasuk foto profil dan bukti donasi.");
  for (const item of files) {
    const f = item.file;
    if (!ALLOWED.includes(f.type)) throw new Error('Format "' + f.name + '" tidak didukung. Gunakan PDF, JPG, PNG, atau WebP.');
    if (!isImage(f) && f.size > CONFIG.MAX_BYTES) throw new Error('File "' + f.name + '" lebih dari 5 MB.');
  }
}
function renderFileList(inputId, listId) {
  const files = Array.from(el(inputId).files);
  const box = el(listId);
  if (!files.length) { box.textContent = "Belum ada file dipilih"; return; }
  box.innerHTML = "<ul>" + files.map(f =>
    "<li><span>" + escapeHtml(f.name) + '</span><span class="size">' + formatSize(f.size) + "</span></li>").join("") + "</ul>";
}
function checkFilesNow() {
  try { validateFiles(selectedFiles()); clearStatus(); }
  catch (e) { showStatus(e.message, "error"); }
}

/** Kecilkan foto besar (HP bisa 5–10 MB) supaya upload cepat dan lolos batas 5 MB. */
async function prepareFile(file) {
  if (!isImage(file) || file.size <= CONFIG.IMAGE_COMPRESS_ABOVE) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, CONFIG.IMAGE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(res => canvas.toBlob(res, "image/jpeg", 0.86));
    if (blob && blob.size < file.size) {
      return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
    }
  } catch (e) { /* kalau gagal, pakai file asli */ }
  return file;
}
function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => { const r = String(reader.result || ""); resolve(r.substring(r.indexOf(",") + 1)); };
    reader.onerror = () => reject(new Error("Gagal membaca file " + file.name));
    reader.readAsDataURL(file);
  });
}

/* ---------- komunikasi ke Apps Script ---------- */
function apiConfigured() { return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(CONFIG.API_URL); }

async function api(action, payload) {
  if (!apiConfigured()) throw new Error("Alamat server form belum diatur. Hubungi admin Portoku.");
  let res;
  try {
    // text/plain = "simple request": tidak memicu preflight CORS yang tidak didukung Apps Script
    res = await fetch(CONFIG.API_URL, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(Object.assign({ action: action }, payload))
    });
  } catch (e) {
    throw new Error("Tidak dapat terhubung ke server. Periksa koneksi internetmu lalu coba lagi.");
  }
  let json;
  try { json = await res.json(); } catch (e) { throw new Error("Respons server tidak dikenali. Coba lagi sebentar lagi."); }
  if (!json || json.ok !== true) throw new Error((json && json.error) || "Terjadi kesalahan di server.");
  return json.data;
}

/* ---------- kirim ---------- */
function setBusy(busy) {
  el("submitBtn").disabled = busy;
  el("backBtn").disabled = busy;
  el("nextBtn").disabled = busy;
}

async function submitAll(event) {
  event.preventDefault();
  clearStatus();
  if (!el("consent").checked) { showStatus("Centang persetujuan terlebih dahulu.", "error"); return; }
  let files;
  try { files = selectedFiles(); validateFiles(files); }
  catch (error) { showStatus(error.message, "error"); return; }

  setBusy(true);
  try {
    if (!createdSubmissionId) {
      showStatus(revision ? "Mengirim data revisi…" : "Mengirim data dasar…", "info");
      if (revision) {
        const r = await api("revise", { code: revision.code, data: getFormData() });
        createdSubmissionId = r.submissionId;
        revision.number = r.revisionNumber || revision.number;
      } else {
        const draft = await api("create", { token: clientToken, data: getFormData() });
        createdSubmissionId = draft.submissionId;
        revisionCode = draft.revisionCode || "";
      }
    }

    for (let i = uploadedCount; i < files.length; i++) {
      const item = files[i];
      showStatus("Menyiapkan berkas " + (i + 1) + " dari " + files.length + ": " + item.file.name, "info");
      const ready = item.keepPng ? item.file : await prepareFile(item.file);
      if (ready.size > CONFIG.MAX_BYTES) throw new Error('File "' + item.file.name + '" masih lebih dari 5 MB setelah dikecilkan.');
      showStatus("Mengunggah berkas " + (i + 1) + " dari " + files.length + ": " + ready.name, "info");
      const base64 = await readFileAsBase64(ready);
      await api("upload", {
        submissionId: createdSubmissionId,
        file: { name: ready.name, mimeType: ready.type, base64: base64, category: item.category }
      });
      uploadedCount = i + 1;
    }

    showStatus("Menyelesaikan pesanan…", "info");
    const fin = await api("finalize", { submissionId: createdSubmissionId });
    if (fin && fin.revisionCode) revisionCode = fin.revisionCode;
    showSuccess();
  } catch (error) {
    showStatus("Pengiriman belum selesai: " + error.message +
      (createdSubmissionId ? " Datamu sudah tersimpan sebagian. Tekan “Kirim” lagi untuk melanjutkan, tidak perlu mengisi ulang." : ""), "error");
    setBusy(false);
  }
}

function showSuccess() {
  document.querySelectorAll(".step").forEach(s => s.classList.remove("active"));
  el("actions").style.display = "none";
  el("progress").style.display = "none";
  el("progressMeta").style.display = "none";
  clearStatus();
  const name = val("name"), slug = val("slug");
  document.querySelector(".hero h1").textContent = revision ? "Revisimu sudah kami terima." : "Pesananmu sudah kami terima.";
  el("revToggle").hidden = true;
  el("successTitle").textContent = "Terima kasih, " + name + "!";
  el("successText").textContent = "Data portofoliomu berhasil dikirim. Tim Portoku akan meninjau data dan ketersediaan subdomain " +
    slug + ".portoku.pro sebelum menghubungimu lewat WhatsApp." +
    (isDonor() ? " Terima kasih atas donasinya, pesananmu masuk antrean prioritas." : "");
  const id = revision ? revision.code : revisionCode;
  const msg = "Halo Portoku.pro, saya " + name + ". Saya baru mengisi form pesanan portofolio.\n" +
    "Domain: " + slug + ".portoku.pro\n" + (id ? "ID revisi: " + id + "\n" : "") +
    (isDonor() ? "Saya sudah berdonasi (bukti terlampir di form)." : "");
  el("successWa").href = "https://wa.me/" + CONFIG.WA_NUMBER + "?text=" + encodeURIComponent(msg.trim());
  if (revision) {
    el("successText").textContent = "Permintaan revisi ke-" + revision.number + " untuk " + slug +
      ".portoku.pro sudah kami terima. Kami kabari lewat email begitu perubahannya tampil." +
      (revision.number >= revision.max ? " Ini revisi gratis terakhir; revisi berikutnya lewat admin." : "");
    el("successWa").href = "https://wa.me/" + CONFIG.WA_NUMBER + "?text=" + encodeURIComponent(
      "Halo Portoku.pro, saya " + name + ". Saya baru mengirim revisi ke-" + revision.number + ".\nDomain: " + slug + ".portoku.pro\nID revisi: " + revision.code);
  }
  const code = revision ? revision.code : revisionCode;
  if (code) { el("codeText").textContent = code; el("codeBox").hidden = false; }
  el("success").classList.add("show");
  el("previewFab").hidden = true;
  el("pvToast").hidden = true;
  el("previewSide").classList.remove("open");
  confetti();
  el("success").scrollIntoView({ behavior: "smooth", block: "center" });
}

/* ---------- revisi dengan kode ---------- */
function setRadio(name, value) {
  const r = Array.from(document.querySelectorAll('input[name="' + name + '"]')).find(x => x.value === value);
  if (r) r.checked = true;
}
function fillForm(d) {
  ["name", "email", "bio", "experience", "skills", "designNotes"].forEach(id => { el(id).value = d[id] || ""; });
  el("slug").value = d.slug || "";
  el("phone").value = d.phone || "";
  if (d.profession) {
    if (!Array.from(el("profession").options).some(o => o.value === d.profession)) el("profession").add(new Option(d.profession, d.profession));
    el("profession").value = d.profession;
  }
  setRadio("designStyle", d.designStyle);
  setRadio("fontStyle", d.fontStyle || "Sans Serif");
  setRadio("layout", d.layout || "Split Klasik");
  el("glassEffect").checked = d.glassEffect === "Ya";
  setRadio("donation", d.donation === "Ya" ? "Donatur" : "Gratis");
  el("proofField").classList.toggle("show", d.donation === "Ya");
  [["backgroundColor", d.backgroundColor], ["secondaryColor", d.secondaryColor], ["accentColor", d.accentColor]].forEach(([id, hex]) => {
    if (/^#[0-9A-F]{6}$/i.test(hex || "")) { el(id).value = hex.toLowerCase(); updateColorUI(id); }
  });
  el("socialList").innerHTML = "";
  (d.socials || []).forEach(s => addSocialRow(s.platform, s.url));
  if (!el("socialList").children.length) addSocialRow("Instagram", "");
  syncSocialButton();
  updatePreview();
}
async function loadRevisionCode(raw) {
  const code = String(raw || "").toUpperCase().replace(/\s+/g, "");
  if (!/^PK-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) { showStatus("Format kode belum benar. Contoh: PK-AB12-CD34", "error"); return; }
  el("revLoad").disabled = true;
  showStatus("Membuka data pesananmu…", "info");
  try {
    const r = await api("loadRevision", { code: code });
    revision = { code: code, number: r.nextRevision, used: r.revisionsUsed, max: r.maxRevisions };
    fillForm(r.data);
    el("slug").readOnly = true;
    el("revPanel").hidden = true;
    el("revToggle").hidden = true;
    el("revNoteField").hidden = false;
    el("revBanner").hidden = false;
    el("revBanner").innerHTML = "<div>↻</div><div><b>Mode revisi ke-" + revision.number + " dari " + revision.max + "</b>" +
      "Data lamamu sudah terisi. Ubah yang perlu saja. Subdomain " + escapeHtml(r.data.slug) + ".portoku.pro tidak bisa diganti.</div>";
    if (r.files && r.files.length) {
      el("revFilesNote").hidden = false;
      el("revFilesNote").innerHTML = "<div>▤</div><div><strong>Berkas lama tetap tersimpan</strong>" +
        r.files.map(escapeHtml).join("<br>") + "<br>Unggah hanya foto atau berkas yang baru.</div>";
    }
    document.querySelector(".hero h1").textContent = "Revisi websitemu.";
    el("submitBtn").textContent = "Kirim Revisi";
    currentStep = 0;
    updateProgress();
    showStatus("Data ditemukan. Tulis dulu apa yang ingin direvisi di kolom paling atas.", "success");
  } catch (e) {
    showStatus(e.message, "error");
  } finally {
    el("revLoad").disabled = false;
  }
}
el("revToggle").addEventListener("click", () => { el("revPanel").hidden = !el("revPanel").hidden; if (!el("revPanel").hidden) el("revCode").focus(); });
el("revLoad").addEventListener("click", () => loadRevisionCode(el("revCode").value));
el("revCode").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); loadRevisionCode(el("revCode").value); } });
el("codeCopy").addEventListener("click", () => {
  const t = el("codeText").textContent;
  const done = () => { el("codeCopy").lastChild.textContent = "ID tersalin!"; };
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, () => {});
});

/* ---------- arahan lihat preview setelah upload foto ---------- */
let toastTimer = null;
function showPreviewToast(title, text, imgUrl) {
  const t = el("pvToast");
  el("pvToastTitle").textContent = title;
  el("pvToastText").textContent = text;
  if (imgUrl) { el("pvToastImg").src = imgUrl; el("pvToastImg").hidden = false; } else el("pvToastImg").hidden = true;
  t.hidden = false;
  t.style.animation = "none"; void t.offsetWidth; t.style.animation = "";
  const desktop = window.matchMedia("(min-width:1000px)").matches;
  if (desktop) { const s = document.querySelector(".side-inner"); s.classList.add("flash"); setTimeout(() => s.classList.remove("flash"), 2400); }
  else { el("previewFab").classList.remove("nudge"); void el("previewFab").offsetWidth; el("previewFab").classList.add("nudge"); }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 6000);
}
el("pvToast").addEventListener("click", () => {
  el("pvToast").hidden = true;
  if (!window.matchMedia("(min-width:1000px)").matches) { updatePreview(); setPreviewOpen(true); }
});
function previewHint() {
  return window.matchMedia("(min-width:1000px)").matches ? "Lihat hasilnya di preview sebelah kanan 👉" : "Ketuk di sini atau \"Lihat preview\" untuk melihat hasilnya 👀";
}

/* ---------- gaya cepat ---------- */
function applyQuickStyle(name) {
  const q = QUICK_STYLES[name];
  if (!q) return;                               // "Rekomendasikan untuk saya" tidak mengubah apa pun
  setRadio("layout", q[0]);
  setRadio("fontStyle", q[1]);
  [["backgroundColor", q[2]], ["secondaryColor", q[3]], ["accentColor", q[4]]].forEach(([id, hex]) => { el(id).value = hex.toLowerCase(); updateColorUI(id); });
  updatePreview();
}
document.querySelectorAll('input[name="designStyle"]').forEach(r => r.addEventListener("change", () => applyQuickStyle(r.value)));

/* ---------- preview mengambang (HP), konfeti, penghitung ---------- */
function setPreviewOpen(open) {
  el("previewSide").classList.toggle("open", open);
  document.body.style.overflow = open ? "hidden" : "";
}
el("previewFab").addEventListener("click", () => { updatePreview(); setPreviewOpen(true); });
el("previewClose").addEventListener("click", () => setPreviewOpen(false));
el("previewSide").addEventListener("click", e => { if (e.target === el("previewSide")) setPreviewOpen(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape") setPreviewOpen(false); });
function confetti() {
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["#1558D6", "#C6F36B", "#53DAFF", "#FBBF24", "#F472B6", "#12243A"];
  for (let i = 0; i < 90; i++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = colors[i % colors.length];
    c.style.setProperty("--dx", (Math.random() * 160 - 80) + "px");
    c.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
    c.style.animationDuration = (2.2 + Math.random() * 1.8) + "s";
    c.style.animationDelay = (Math.random() * 0.5) + "s";
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 4800);
  }
}
el("bio").addEventListener("input", () => { el("bioCount").textContent = el("bio").value.length + "/3000"; });
document.querySelectorAll(".step").forEach((sec, i) => {
  const head = sec.querySelector(".step-head");
  if (head) head.insertAdjacentHTML("afterbegin", '<span class="step-badge">Langkah ' + (i + 1) + " dari 5 · " + STEP_INFO[i][1] + "</span>");
});

/* ---------- init ---------- */
el("nextBtn").addEventListener("click", () => { if (validateStep() && currentStep < 4) { currentStep++; updateProgress(); } });
el("backBtn").addEventListener("click", () => { if (currentStep > 0) { currentStep--; updateProgress(); } });
el("customerForm").addEventListener("submit", submitAll);
el("addSocial").addEventListener("click", () => addSocialRow("Instagram", ""));
el("slug").addEventListener("input", () => {
  const start = el("slug").selectionStart;
  el("slug").value = el("slug").value.toLowerCase().replace(/[^a-z0-9-]/g, "");
  try { el("slug").setSelectionRange(start, start); } catch (e) { /* abaikan */ }
});
el("profilePhoto").addEventListener("change", () => { renderFileList("profilePhoto", "photoList"); checkFilesNow(); });
el("referenceFiles").addEventListener("change", () => { renderFileList("referenceFiles", "referenceList"); checkFilesNow(); });

["name", "slug", "profession", "bio"].forEach(id => el(id).addEventListener("input", updatePreview));
el("profession").addEventListener("change", updatePreview);
document.querySelectorAll('input[name="fontStyle"]').forEach(r => r.addEventListener("change", updatePreview));
el("profilePhoto").addEventListener("change", () => {
  setPreviewPhoto();
  if (el("removeBg").checked) updateCutout();
  else if (photoUrl) showPreviewToast("Fotomu sudah masuk preview!", previewHint(), photoUrl);
});
el("removeBg").addEventListener("change", updateCutout);
el("glassEffect").addEventListener("change", updatePreview);
el("skills").addEventListener("input", updatePreview);
document.querySelectorAll('input[name="layout"], input[name="designStyle"]').forEach(r => r.addEventListener("change", updatePreview));
document.querySelectorAll('input[name="donation"]').forEach(r => r.addEventListener("change", () => {
  el("proofField").classList.toggle("show", checkedRadio("donation") === "Donatur");
  renderSummary();
}));
el("donationProof").addEventListener("change", () => { renderFileList("donationProof", "proofList"); checkFilesNow(); renderSummary(); });

// QRIS: tampilkan gambar kalau file-nya sudah diunggah, kalau belum tampil "segera hadir".
(function loadQris() {
  const img = el("qrisImg");
  img.onload = () => { img.hidden = false; el("qrisEmpty").hidden = true; el("qrisSave").hidden = false; };
  img.onerror = () => { img.hidden = true; el("qrisEmpty").hidden = false; };
  img.src = CONFIG.QRIS_IMAGE;
})();

buildPresets();
buildPalettes();
addSocialRow("Instagram", "");
updateProgress();
// portoku.pro/pesan/?revisi=PK-XXXX-XXXX membuka mode revisi langsung; ?revisi saja membuka kolom kode
(function revisionFromUrl() {
  const q = new URLSearchParams(location.search);
  if (!q.has("revisi")) return;
  el("revPanel").hidden = false;
  const code = q.get("revisi");
  if (code) { el("revCode").value = code; loadRevisionCode(code); } else el("revCode").focus();
})();
if (!apiConfigured()) {
  const w = el("configWarning");
  w.style.display = "block";
  w.textContent = "Catatan admin: URL Web App Apps Script belum diisi di pesan/form.js (CONFIG.API_URL). Form belum bisa mengirim data.";
}

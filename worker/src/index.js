const OWNER = "bulbule";
const REPO = "portoku.pro";
const BRANCH = "main";
const CACHE_VERSION = "20261206-1";
const ROOT_HOSTS = new Set(["portoku.pro", "www.portoku.pro"]);

const CUSTOMERS = {
  yazka: "customers/yazka",
  sudutcerita: "customers/sudutcerita",
  rakatest123: "customers/rakatest123",
  faishal: "customers/faishal"
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8"
};

function contentType(path) {
  const ext = path.slice(path.lastIndexOf(".")).toLowerCase();
  return MIME[ext] || "application/octet-stream";
}

function notFound() {
  return new Response(
    "<!doctype html><html lang=\"id\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Website belum tersedia</title><body style=\"font:16px system-ui;display:grid;place-items:center;min-height:90vh;color:#1e293b\"><main style=\"text-align:center;padding:24px\"><h1>Website belum tersedia</h1><p>Halaman yang kamu cari belum dipublikasikan.</p><a href=\"https://portoku.pro\">Kembali ke Portoku.pro</a></main></body></html>",
    { status: 404, headers: { "content-type": "text/html; charset=utf-8" } }
  );
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    }

    const host = url.hostname.toLowerCase();
    let base;
    if (ROOT_HOSTS.has(host)) {
      base = "";
    } else {
      const slug = host.split(".")[0];
      base = CUSTOMERS[slug];
      if (!base || !host.endsWith(".portoku.pro")) return notFound();
    }

    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch {
      return new Response("Bad request", { status: 400 });
    }
    if (pathname.includes("\\") || pathname.split("/").some(part => part === "..")) {
      return new Response("Bad request", { status: 400 });
    }
    pathname = pathname.replace(/^\/+/, "");
    if (!pathname || pathname.endsWith("/")) pathname += "index.html";

    const filePath = [base, pathname].filter(Boolean).join("/");
    const cache = caches.default;
    const cacheKey = new Request("https://portoku-edge-cache.invalid/" + CACHE_VERSION + "/" + host + "/" + pathname, { method: "GET" });
    let response = await cache.match(cacheKey);

    if (!response) {
      const upstream = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/${filePath}?v=${Date.now()}`;
      const origin = await fetch(upstream, {
        headers: { "User-Agent": "Portoku-Edge/1.0" },
        cf: { cacheTtl: 300, cacheEverything: true }
      });
      if (!origin.ok) return notFound();

      // Jangan salin header dari raw.githubusercontent.com: header itu berisi
      // Content-Security-Policy "default-src 'none'; sandbox" yang memblokir semua foto,
      // font, dan JavaScript di halaman customer. Buat header baru yang bersih.
      const headers = new Headers();
      headers.set("Content-Type", contentType(pathname));
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
      headers.set("Cache-Control", pathname.endsWith(".html") ? "public, max-age=60, s-maxage=300" : "public, max-age=3600, s-maxage=86400");
      response = new Response(origin.body, { status: 200, headers });
      await cache.put(cacheKey, response.clone());
    }

    if (request.method === "HEAD") return new Response(null, { status: response.status, headers: response.headers });
    return response;
  }
};

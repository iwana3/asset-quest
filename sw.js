const CACHE_NAME = "asset-quest-v45-cache";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/style.css",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./assets/art/pc_home_lv1.png",
  "./assets/art/pc_home_lv2.png",
  "./assets/art/pc_home_lv3.png",
  "./assets/art/pc_home_lv4.png",
  "./assets/art/pc_home_lv5.png",
  "./assets/art/pc_home_lv6.png",
  "./assets/art/pc_work.png",
  "./assets/art/pc_cafe.png",
  "./assets/art/room_onsen.png",
  "./assets/art/pc_home_lv1_fg.png",
  "./assets/art/pc_home_lv2_fg.png",
  "./assets/art/pc_home_lv3_fg.png",
  "./assets/art/pc_home_lv4_fg.png",
  "./assets/art/pc_home_lv5_fg.png",
  "./assets/art/pc_home_lv6_fg.png",
  "./assets/art/pc_work_fg.png",
  "./assets/art/pc_cafe_fg.png",
  "./assets/art/room_onsen_fg.png",
  "./assets/art/pc_hero.png",
  "./assets/art/pc_hero_work.png",
  "./assets/art/pc_hero_sauna.png",
  "./assets/art/pc_shiba.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Never intercept Firebase / Google Auth / Firestore API calls
  if (
    url.hostname.includes("firebase") ||
    url.hostname.includes("googleapis.com") ||
    url.hostname.includes("gstatic.com") ||
    url.hostname.includes("google.com")
  ) {
    return;
  }

  // Strict Network-First (bypassing browser HTTP cache) for all same-origin app assets
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || Response.error()))
    );
  }
});

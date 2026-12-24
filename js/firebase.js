// =========================================================================
// FIREBASE v10.12.2 ESM CDN & E2EE WEB CRYPTO (PBKDF2 + AES-256-GCM)
// Keeps 100% compatibility with existing Firestore users/{uid} documents.
// =========================================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { store, saveState, replaceState, esc } from "./state.js";

const firebaseConfig = {
  apiKey: "AIzaSyCp2WWFiplFI3ciPW14pGikzKgflZmb0_4",
  authDomain: "asset-quest-da836.firebaseapp.com",
  projectId: "asset-quest-da836",
  storageBucket: "asset-quest-da836.firebasestorage.app",
  messagingSenderId: "704222310583",
  appId: "1:704222310583:web:d7a8b7396aaa1a5a0a5d32"
};

let fbAuth = null;
let fbDb = null;
let fbReady = false;

try {
  const app = initializeApp(firebaseConfig);
  fbAuth = getAuth(app);
  fbDb = getFirestore(app);
  fbReady = true;
} catch (e) {
  console.warn("Firebase init skipped:", e);
}

const PASS_SESSION_KEY = "aq_e2ee_pass_session";
const PASS_LOCAL_KEY = "aq_e2ee_pass_local";

export const cloud = {
  user: null,
  passphrase: sessionStorage.getItem(PASS_SESSION_KEY) || localStorage.getItem(PASS_LOCAL_KEY) || "",
  unlocked: false,
  hasCloudDoc: false,
  cloudDocData: null,
  lastSyncedAt: 0,
  syncStatus: "idle", // idle | syncing | synced | locked | error
  debounceTimer: null
};

const bufToB64 = (buf) => {
  const b = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s);
};

const b64ToBuf = (b64) => {
  const bin = atob(b64);
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return b;
};

async function deriveKey(passphrase, saltBytes) {
  const km = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: saltBytes, iterations: 100000, hash: "SHA-256" },
    km,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptE2EE(obj, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(JSON.stringify(obj))
  );
  return {
    v: 1,
    salt: bufToB64(salt),
    iv: bufToB64(iv),
    ciphertext: bufToB64(cipher),
    updatedAt: Date.now()
  };
}

export async function decryptE2EE(payload, passphrase) {
  const key = await deriveKey(passphrase, b64ToBuf(payload.salt));
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: b64ToBuf(payload.iv) },
    key,
    b64ToBuf(payload.ciphertext)
  );
  return JSON.parse(new TextDecoder().decode(plain));
}

let deps = {
  t: (k) => k,
  showToast: () => {},
  updateHeaderAndNav: () => {},
  renderCurrentTab: () => {},
  closeModal: () => {}
};

export function initFirebaseBindings(callbacks) {
  deps = { ...deps, ...callbacks };
  if (fbReady && fbAuth) {
    onAuthStateChanged(fbAuth, handleAuthChange);
  }
}

export function scheduleCloudSync() {
  if (!cloud.user || !cloud.unlocked || !cloud.passphrase) return;
  cloud.syncStatus = "syncing";
  updateCloudBadge();
  clearTimeout(cloud.debounceTimer);
  cloud.debounceTimer = setTimeout(() => uploadCloudData(false), 1400);
}

export async function uploadCloudData(showMsg = true) {
  if (!fbReady || !cloud.user || !cloud.passphrase) return;
  try {
    cloud.syncStatus = "syncing";
    updateCloudBadge();
    const encrypted = await encryptE2EE(store.state, cloud.passphrase);
    await setDoc(doc(fbDb, "users", cloud.user.uid), encrypted);
    cloud.hasCloudDoc = true;
    cloud.cloudDocData = encrypted;
    cloud.lastSyncedAt = encrypted.updatedAt;
    store.localUpdatedAt = encrypted.updatedAt;
    try {
      localStorage.setItem("aq_local_updated_at", String(encrypted.updatedAt));
    } catch {}
    cloud.syncStatus = "synced";
    updateCloudBadge();
    if (showMsg) deps.showToast(deps.t("cloud.syncedMsg"), "☁️");
  } catch (e) {
    console.error(e);
    cloud.syncStatus = "error";
    updateCloudBadge();
    if (showMsg) deps.showToast(deps.t("cloud.errOffline"), "⚠️");
  }
}

export async function loginGoogle() {
  if (!fbReady) {
    deps.showToast(deps.t("cloud.errOffline"), "⚠️");
    return;
  }
  try {
    await signInWithPopup(fbAuth, new GoogleAuthProvider());
  } catch (e) {
    if (e.code === "auth/popup-blocked") deps.showToast(deps.t("cloud.errPopup"), "⚠️");
    else deps.showToast(e.message || deps.t("cloud.errOffline"), "⚠️");
  }
}

export async function logoutCloud() {
  cloud.passphrase = "";
  cloud.unlocked = false;
  cloud.syncStatus = "idle";
  sessionStorage.removeItem(PASS_SESSION_KEY);
  localStorage.removeItem(PASS_LOCAL_KEY);
  if (fbReady && fbAuth.currentUser) {
    try {
      await signOut(fbAuth);
    } catch (e) {}
  }
  cloud.user = null;
  updateCloudBadge();
  renderCloudModalBody();
  if (store.currentTab === "quests") deps.renderCurrentTab();
  deps.showToast("🔒 Signed out", "🔒");
}

async function handleAuthChange(user) {
  cloud.user = user;
  if (!user) {
    cloud.unlocked = false;
    cloud.syncStatus = "idle";
    updateCloudBadge();
    return;
  }
  try {
    const snap = await getDoc(doc(fbDb, "users", user.uid));
    cloud.hasCloudDoc = snap.exists();
    cloud.cloudDocData = snap.exists() ? snap.data() : null;
    if (cloud.hasCloudDoc && cloud.passphrase) {
      try {
        const decrypted = await decryptE2EE(cloud.cloudDocData, cloud.passphrase);
        const ts = cloud.cloudDocData.updatedAt || Date.now();
        replaceState(decrypted, true, ts);
        cloud.lastSyncedAt = ts;
        cloud.unlocked = true;
        cloud.syncStatus = "synced";
        deps.updateHeaderAndNav();
        deps.renderCurrentTab();
      } catch {
        cloud.unlocked = false;
        cloud.syncStatus = "locked";
      }
    } else if (!cloud.hasCloudDoc && cloud.passphrase) {
      cloud.unlocked = true;
      await uploadCloudData(false);
    } else {
      cloud.unlocked = false;
      cloud.syncStatus = "locked";
    }
  } catch (e) {
    cloud.syncStatus = "error";
  }
  updateCloudBadge();
  const modal = document.getElementById("cloudModal");
  if (modal && !modal.classList.contains("hidden")) renderCloudModalBody();
  if (store.currentTab === "quests") deps.renderCurrentTab();
}

export function updateCloudBadge() {
  const b = document.getElementById("hdrCloudBadge");
  const btn = document.getElementById("hdrBtnCloud");
  if (!b || !btn) return;
  if (!cloud.user) {
    b.textContent = "";
    btn.className =
      "rpg-btn px-2 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-[11px] font-semibold text-slate-300 flex items-center gap-1";
  } else if (cloud.syncStatus === "syncing") {
    b.textContent = deps.t("cloud.statusSyncing");
    btn.className =
      "rpg-btn px-2 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/35 text-[11px] font-semibold text-sky-300 flex items-center gap-1";
  } else if (cloud.unlocked) {
    b.textContent = deps.t("cloud.statusSynced");
    btn.className =
      "rpg-btn px-2 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-semibold text-emerald-300 flex items-center gap-1";
  } else {
    b.textContent = deps.t("cloud.statusLocked");
    btn.className =
      "rpg-btn px-2 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-[11px] font-semibold text-amber-300 flex items-center gap-1";
  }
}

function storePass(pass, rem) {
  cloud.passphrase = pass;
  sessionStorage.setItem(PASS_SESSION_KEY, pass);
  if (rem) localStorage.setItem(PASS_LOCAL_KEY, pass);
  else localStorage.removeItem(PASS_LOCAL_KEY);
}

export function openCloudModal() {
  document.getElementById("cmTitle").textContent = deps.t("cloud.title");
  renderCloudModalBody();
  const m = document.getElementById("cloudModal");
  m.classList.remove("hidden");
  m.classList.add("flex");
}

export function renderCloudModalBody() {
  const el = document.getElementById("cloudModalBody");
  if (!el) return;
  const t = deps.t;

  if (!cloud.user) {
    el.innerHTML = `
      <p class="text-slate-300 leading-relaxed">${t("cloud.desc")}</p>
      <div class="rpg-sub p-3 text-slate-400 text-xs">📍 ${t("cloud.statusLocal")}</div>
      <button onclick="AQ.loginGoogle()" class="w-full rpg-btn py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm">${t("cloud.loginGoogle")}</button>`;
    return;
  }

  if (!cloud.unlocked) {
    if (cloud.hasCloudDoc) {
      el.innerHTML = `
        <div class="rpg-sub p-2.5 text-xs text-emerald-400">✅ ${esc(cloud.user.email)}</div>
        <div class="font-bold text-white">${t("cloud.unlockTitle")}</div>
        <p class="text-xs text-slate-400">${t("cloud.unlockDesc")}</p>
        <input id="cmPass" type="password" placeholder="${t("cloud.passPh")}" class="w-full rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-white" />
        <label class="flex items-center gap-2 text-xs text-slate-300"><input id="cmRem" type="checkbox" checked class="accent-emerald-500" />${t("cloud.rememberDevice")}</label>
        <div id="cmErr" class="text-xs text-rose-400 hidden"></div>
        <div class="space-y-2 pt-1">
          <button onclick="AQ.unlockAndLoadCloud()" class="w-full rpg-btn py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs">${t("cloud.btnDecryptLoad")}</button>
          <button onclick="AQ.overwriteCloudWithLocal()" class="w-full rpg-btn py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-white font-semibold text-xs">${t("cloud.btnOverwriteCloud")}</button>
          <button onclick="AQ.logoutCloud()" class="w-full rpg-btn py-2 rounded-lg bg-white/[0.05] text-slate-300 font-semibold text-xs">${t("cloud.logout")}</button>
        </div>`;
    } else {
      el.innerHTML = `
        <div class="rpg-sub p-2.5 text-xs text-emerald-400">✅ ${esc(cloud.user.email)}</div>
        <div class="font-bold text-white">${t("cloud.setPassTitle")}</div>
        <p class="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/30 p-2.5 rounded-lg">${t("cloud.setPassWarn")}</p>
        <input id="cmPass1" type="password" placeholder="${t("cloud.passPh")}" class="w-full rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-white" />
        <input id="cmPass2" type="password" placeholder="${t("cloud.passConfPh")}" class="w-full rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-white" />
        <label class="flex items-center gap-2 text-xs text-slate-300"><input id="cmRem" type="checkbox" checked class="accent-emerald-500" />${t("cloud.rememberDevice")}</label>
        <div id="cmErr" class="text-xs text-rose-400 hidden"></div>
        <button onclick="AQ.createPassAndUpload()" class="w-full rpg-btn py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs">${t("cloud.createAndUpload")}</button>
        <button onclick="AQ.logoutCloud()" class="w-full rpg-btn py-2 rounded-lg bg-white/[0.05] text-slate-300 font-semibold text-xs">${t("cloud.logout")}</button>`;
    }
    return;
  }

  el.innerHTML = `
    <div class="rpg-sub p-3 space-y-1 text-xs">
      <div class="text-emerald-400 font-bold">🔓 E2EE Active (${esc(cloud.user.email)})</div>
      <div class="text-slate-400">Status: ${cloud.syncStatus === "syncing" ? t("cloud.statusSyncing") : t("cloud.statusSynced")}</div>
    </div>
    <div class="grid grid-cols-2 gap-2">
      <button onclick="AQ.uploadCloudData(true)" class="rpg-btn py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs">${t("cloud.saveNow")}</button>
      <button onclick="AQ.manualLoadCloud()" class="rpg-btn py-2.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-white font-semibold text-xs">${t("cloud.loadNow")}</button>
    </div>
    <button onclick="AQ.logoutCloud()" class="w-full rpg-btn py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 font-semibold text-xs">${t("cloud.logout")}</button>`;
}

export async function createPassAndUpload() {
  const p1 = document.getElementById("cmPass1").value;
  const p2 = document.getElementById("cmPass2").value;
  const rem = document.getElementById("cmRem").checked;
  const err = document.getElementById("cmErr");
  if (p1.length < 4 || p1 !== p2) {
    err.textContent = deps.t("cloud.errMismatch");
    err.classList.remove("hidden");
    return;
  }
  storePass(p1, rem);
  cloud.unlocked = true;
  await uploadCloudData(true);
  renderCloudModalBody();
  if (store.currentTab === "quests") deps.renderCurrentTab();
}

export async function unlockAndLoadCloud() {
  const pass = document.getElementById("cmPass").value;
  const rem = document.getElementById("cmRem").checked;
  const err = document.getElementById("cmErr");
  try {
    const decrypted = await decryptE2EE(cloud.cloudDocData, pass);
    const ts = cloud.cloudDocData.updatedAt || Date.now();
    replaceState(decrypted, true, ts);
    cloud.lastSyncedAt = ts;
    storePass(pass, rem);
    cloud.unlocked = true;
    cloud.syncStatus = "synced";
    deps.updateHeaderAndNav();
    deps.renderCurrentTab();
    deps.closeModal("cloudModal");
    deps.showToast(deps.t("cloud.loadedMsg"), "☁️");
  } catch {
    err.textContent = deps.t("cloud.errWrongPass");
    err.classList.remove("hidden");
  }
}

export async function overwriteCloudWithLocal() {
  const pass = document.getElementById("cmPass").value;
  const rem = document.getElementById("cmRem").checked;
  const err = document.getElementById("cmErr");
  if (pass.length < 4) {
    err.textContent = deps.t("cloud.errMismatch");
    err.classList.remove("hidden");
    return;
  }
  storePass(pass, rem);
  cloud.unlocked = true;
  await uploadCloudData(true);
  renderCloudModalBody();
  if (store.currentTab === "quests") deps.renderCurrentTab();
}

export async function manualLoadCloud() {
  if (!fbReady || !cloud.user || !cloud.passphrase) return;
  try {
    const snap = await getDoc(doc(fbDb, "users", cloud.user.uid));
    if (!snap.exists()) return;
    const data = snap.data();
    const decrypted = await decryptE2EE(data, cloud.passphrase);
    const ts = data.updatedAt || Date.now();
    replaceState(decrypted, true, ts);
    cloud.lastSyncedAt = ts;
    deps.updateHeaderAndNav();
    deps.renderCurrentTab();
    deps.showToast(deps.t("cloud.loadedMsg"), "☁️");
  } catch {
    deps.showToast(deps.t("cloud.errWrongPass"), "⚠️");
  }
}

// Auto-resync on app foreground return (for 2-device couple sharing!)
let checkingFreshness = false;
export async function checkCloudFreshness() {
  if (checkingFreshness || !fbReady || !cloud.user || !cloud.unlocked || !cloud.passphrase) return;
  if (cloud.syncStatus === "syncing") return;
  checkingFreshness = true;
  try {
    const snap = await getDoc(doc(fbDb, "users", cloud.user.uid));
    if (!snap.exists()) return;
    const data = snap.data();
    cloud.cloudDocData = data;
    const remoteTs = Number(data?.updatedAt) || 0;
    const localTs = Math.max(cloud.lastSyncedAt || 0, store.localUpdatedAt || 0);
    if (remoteTs > localTs + 1500) {
      const decrypted = await decryptE2EE(data, cloud.passphrase);
      replaceState(decrypted, true, remoteTs);
      cloud.lastSyncedAt = remoteTs;
      deps.updateHeaderAndNav();
      deps.renderCurrentTab();
      deps.showToast(deps.t("cloud.autoSyncedOtherDevice"), "☁️");
    }
  } catch (e) {
    console.info("Cloud freshness check skipped:", e.message || e);
  } finally {
    checkingFreshness = false;
  }
}

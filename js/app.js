// =========================================================================
// ASSET QUEST - MAIN ENTRY POINT & PUBLIC API (window.AQ)
// =========================================================================

import { createTranslator } from "./i18n.js";
import { EGGS, EVO_THRESHOLDS, MONSTERS, RARITY_META, TROPHIES, TX_CATS } from "./data.js";
import {
  store,
  uid,
  getMonthStr,
  makeFreshState,
  saveState,
  setSaveHook,
  loadMarketData,
  syncHoldingsWithMarketData,
  findMarketItemForAsset,
  searchMarketCatalog,
  getAssetPriceUnit,
  recomputeAssetFromLots,
  getMergedPresets,
  getStats,
  getMonsterStats,
  getMonsterEvoStage,
  getStatPointSummary,
  fmtMoney,
  esc
} from "./state.js";
import {
  initFirebaseBindings,
  scheduleCloudSync,
  checkCloudFreshness,
  openCloudModal,
  loginGoogle,
  logoutCloud,
  createPassAndUpload,
  unlockAndLoadCloud,
  overwriteCloudWithLocal,
  uploadCloudData,
  manualLoadCloud
} from "./firebase.js";
import { Audio, SFX } from "./audio.js";
import { drawPixelMonster } from "./sprites.js";
import {
  px,
  initDungeonDeps,
  pickRogueCard,
  castPixelSpell,
  resetPixelRun,
  startPixelLoop,
  openOfflineChestModal,
  claimOfflineChest
} from "./dungeon.js";
import { updateFutureSimulatorLive } from "./simulator.js";
import {
  buildMyInviteCode,
  registerGuildFriend,
  addSampleGuildFriend,
  removeGuildFriend
} from "./guild.js";
import {
  setUITranslator,
  updateHeaderAndNav,
  renderTutorialText,
  renderCurrentTab,
  renderDashboard,
  renderBudget,
  renderAssets,
  renderAdventure,
  renderQuests,
  renderCardChoiceOverlay,
  renderDeathOverlay,
  renderQuickTxPresetsUI,
  updateTxCats
} from "./ui.js";

const t = createTranslator(() => store.state?.lang || "ja");
setUITranslator(t);

// =========================================================================
// TOAST, CONFIRM MODAL & CONFETTI
// =========================================================================
let pendingConfirm = null;

function closeModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.classList.add("hidden");
  m.classList.remove("flex");
}

function showToast(msg, icon = "✨") {
  const el = document.getElementById("toast");
  document.getElementById("toastMsg").textContent = msg;
  document.getElementById("toastIcon").textContent = icon;
  el.classList.remove("hidden");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add("hidden"), 2800);
}

function openConfirm(body, cb) {
  document.getElementById("confirmTitle").textContent = t("common.confirmTitle");
  document.getElementById("confirmBody").textContent = body;
  document.getElementById("btnConfirmCancel").textContent = t("common.cancel");
  document.getElementById("btnConfirmOk").textContent = t("common.ok");
  pendingConfirm = cb;
  const m = document.getElementById("confirmModal");
  m.classList.remove("hidden");
  m.classList.add("flex");
}

function closeConfirm(ok) {
  closeModal("confirmModal");
  if (ok && pendingConfirm) pendingConfirm();
  pendingConfirm = null;
}

const cCanvas = document.getElementById("confettiCanvas");
const cCtx = cCanvas.getContext("2d");
let parts = [];
let cRun = false;

function resizeC() {
  cCanvas.width = innerWidth;
  cCanvas.height = innerHeight;
}
addEventListener("resize", resizeC);
resizeC();

function launchConfetti(n = 60) {
  const cols = ["#f59e0b", "#fbbf24", "#10b981", "#38bdf8", "#f43f5e", "#a78bfa"];
  for (let i = 0; i < n; i++) {
    parts.push({
      x: Math.random() * cCanvas.width,
      y: -10 - Math.random() * 80,
      w: 6,
      h: 9,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4,
      a: 1,
      c: cols[i % cols.length]
    });
  }
  if (!cRun) {
    cRun = true;
    requestAnimationFrame(loopC);
  }
}

function loopC() {
  cCtx.clearRect(0, 0, cCanvas.width, cCanvas.height);
  parts = parts.filter((p) => p.y < cCanvas.height + 20 && p.a > 0.05);
  for (const p of parts) {
    p.x += p.vx;
    p.y += p.vy;
    if (p.y > cCanvas.height * 0.75) p.a -= 0.03;
    cCtx.globalAlpha = Math.max(0, p.a);
    cCtx.fillStyle = p.c;
    cCtx.fillRect(p.x, p.y, p.w, p.h);
  }
  cCtx.globalAlpha = 1;
  if (parts.length) requestAnimationFrame(loopC);
  else cRun = false;
}

// =========================================================================
// TROPHIES
// =========================================================================
function evaluateTrophies(notify) {
  const st = getStats();
  const state = store.state;
  const hasEvolved = state.adventure.monsters.some((m) => getMonsterEvoStage(m.lb) >= 1);
  const c = {
    first_tx: state.transactions.length >= 1,
    asset_100: st.totalAssets >= 1000000,
    asset_500: st.totalAssets >= 5000000,
    asset_1000: st.totalAssets >= 10000000,
    asset_3000: st.totalAssets >= 30000000,
    asset_5000: st.totalAssets >= 50000000,
    div_10k: st.monthlyDiv >= 10000,
    div_50k: st.monthlyDiv >= 50000,
    hatch_1: state.adventure.monsters.length >= 1,
    evo_1: hasEvolved,
    boss_5f: state.adventure.maxFloor >= 5,
    guild_1: state.guildFriends.length >= 1,
    fire_100: st.coverRate >= 100
  };
  let chg = false;
  Object.entries(c).forEach(([id, ok]) => {
    if (ok && !state.unlockedTrophies.includes(id)) {
      state.unlockedTrophies.push(id);
      chg = true;
      if (notify) {
        const tr = TROPHIES.find((x) => x.id === id);
        if (tr) showToast(`🏆 ${tr.name[state.lang]}`, "🏆");
        launchConfetti(50);
      }
    }
  });
  if (chg) saveState();
}

// =========================================================================
// NAVIGATION & EGG HATCH + EVOLUTION MODAL
// =========================================================================
function switchTab(tab) {
  store.currentTab = tab;
  SFX.play("click");
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
  const target = document.getElementById(`tab-${tab}`);
  if (target) target.classList.remove("hidden");
  updateHeaderAndNav();
  renderCurrentTab();
}

function hatchEgg(eggId) {
  const state = store.state;
  const egg = EGGS.find((e) => e.id === eggId);
  if (!egg) return;
  if (state.adventure.gold < egg.cost) {
    showToast(t("adv.notEnoughG"), "⚠️");
    return;
  }
  state.adventure.gold -= egg.cost;
  const r = Math.random();
  let rar = "C";
  if (r < egg.rates.L) rar = "L";
  else if (r < egg.rates.L + egg.rates.E) rar = "E";
  else if (r < egg.rates.L + egg.rates.E + egg.rates.R) rar = "R";

  const pool = MONSTERS.filter((m) => m.r === rar);
  const picked = pool[Math.floor(Math.random() * pool.length)];
  const ex = state.adventure.monsters.find((m) => m.id === picked.id);

  let evolvedNow = false;
  let newEvoStage = 0;
  let meta = `[${rar}] HP ${picked.hp} / ATK ${picked.atk}`;

  if (ex) {
    const prevStage = getMonsterEvoStage(ex.lb);
    ex.lb++;
    newEvoStage = getMonsterEvoStage(ex.lb);
    evolvedNow = newEvoStage > prevStage && EVO_THRESHOLDS.includes(ex.lb);
    const updatedStats = getMonsterStats(picked.id);
    meta = `${t("adv.lb")} +${ex.lb} → HP ${updatedStats.hp} / ATK ${updatedStats.atk}`;
  } else {
    state.adventure.monsters.push({ id: picked.id, lb: 0 });
    if (state.adventure.party.length < 3) state.adventure.party.push(picked.id);
  }

  const mStats = getMonsterStats(picked.id);

  if (evolvedNow) {
    // Show Evolution Reveal Modal!
    const rMeta = RARITY_META[mStats.effectiveRarity] || RARITY_META.R;
    document.getElementById("evoTitle").textContent = t("adv.evoModalTitle");
    document.getElementById("evoSub").textContent = t("adv.evoModalSub");
    document.getElementById("evoName").textContent = `${newEvoStage >= 2 ? "👑 " : "✨ "}${picked.name[state.lang]}`;
    document.getElementById("evoMeta").innerHTML = `<span class="px-2 py-0.5 rounded border text-xs font-bold ${rMeta.cls}">${rMeta.label}</span> <span>HP ${mStats.hp} / ATK ${mStats.atk}</span>`;
    const cv = document.getElementById("evoPreviewCanvas");
    const ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    drawPixelMonster(ctx, mStats, 18, 26, 5, performance.now(), false);
    cv.classList.remove("animate-evo-flash");
    void cv.offsetWidth;
    cv.classList.add("animate-evo-flash");

    const em = document.getElementById("evoModal");
    em.classList.remove("hidden");
    em.classList.add("flex");
    SFX.play("evolve");
    launchConfetti(90);
  } else {
    // Regular Hatch Reveal Modal
    document.getElementById("hatchName").textContent = picked.name[state.lang];
    document.getElementById("hatchMeta").textContent = meta;
    const cv = document.getElementById("hatchPreviewCanvas");
    const ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    drawPixelMonster(ctx, mStats, 18, 26, 5, performance.now(), false);
    const hm = document.getElementById("hatchModal");
    hm.classList.remove("hidden");
    hm.classList.add("flex");
    SFX.play("hatch");
    if (rar === "E" || rar === "L") launchConfetti(60);
  }

  saveState();
  evaluateTrophies(true);
  renderAdventure();
}

// =========================================================================
// QUARTERLY REAL DIVIDEND SCHEDULE EDITOR MODAL
// =========================================================================
let editingDivAssetId = null;

function openDivScheduleModal(assetId) {
  const a = store.state.assets.find((x) => x.id === assetId);
  if (!a) return;
  editingDivAssetId = assetId;
  const live = a.ticker ? store.marketData.items[a.ticker] : null;
  const unitPrice = Number(a.unitPrice) || (live ? Number(live.priceJpy) : 0);

  document.getElementById("divModalTitle").textContent = `${t("assets.divModalTitle")} - ${a.name}`;
  document.getElementById("divModalDesc").textContent = t("assets.divModalDesc");
  document.getElementById("divLblShares").textContent = t("assets.divModalShares");
  document.getElementById("divLblPrice").textContent = t("assets.divModalPrice");
  document.getElementById("divLblSync").textContent = t("assets.divModalSyncBal");
  document.getElementById("divBtnPreset").textContent = t("assets.divModalPresetFill");
  document.getElementById("divBtnClear").textContent = t("assets.divModalClear");
  document.getElementById("divBtnSave").textContent = t("assets.divModalSave");

  document.getElementById("divSharesIn").value = a.shares || 0;
  document.getElementById("divPriceIn").value = unitPrice || 0;
  document.getElementById("divSyncBalChk").checked = false;

  const grid = document.getElementById("divMonthsGrid");
  const months = t("common.months");
  const sched = a.divSchedule || {};
  grid.innerHTML = months
    .map((mName, idx) => {
      const m = idx + 1;
      const val = sched[String(m)] ?? sched[m] ?? "";
      return `<div class="rpg-sub p-2">
        <label class="block text-[10px] text-amber-300 font-bold mb-1">${mName}</label>
        <input type="number" min="0" step="0.1" data-month="${m}" value="${val}" oninput="AQ.updateDivModalPreview()" placeholder="0" class="div-m-in w-full rounded bg-slate-900 border border-slate-600 px-2 py-1 text-right font-rpg text-xs text-white" />
      </div>`;
    })
    .join("");

  updateDivModalPreview();
  const modal = document.getElementById("divScheduleModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function updateDivModalPreview() {
  const shares = Math.max(0, Number(document.getElementById("divSharesIn")?.value) || 0);
  let sum = 0;
  document.querySelectorAll(".div-m-in").forEach((inp) => {
    const v = Math.max(0, Number(inp.value) || 0);
    sum += shares * v;
  });
  const el = document.getElementById("divModalAnnualEst");
  if (el) {
    el.textContent = `${t("assets.divModalAnnualEst")}: ${fmtMoney(sum)}`;
  }
}

function fillDivModalFromMarket() {
  const a = store.state.assets.find((x) => x.id === editingDivAssetId);
  if (!a) return;
  let live = a.ticker ? store.marketData.items[a.ticker] : null;
  if (!live) {
    // Try matching by name substring (e.g. "2564" or "518A" or "VYM")
    live = Object.values(store.marketData.items).find((item) => {
      const code = item.ticker.replace(".T", "");
      return a.name.toUpperCase().includes(code.toUpperCase());
    });
  }
  if (!live || !live.divSchedule) {
    showToast(t("assets.marketNoShares"), "⚠️");
    return;
  }
  a.ticker = live.ticker;
  document.getElementById("divPriceIn").value = live.priceJpy || 0;
  document.querySelectorAll(".div-m-in").forEach((inp) => {
    const m = inp.dataset.month;
    inp.value = live.divSchedule[m] ?? "";
  });
  updateDivModalPreview();
  SFX.play("coin");
}

function clearDivModalSchedule() {
  document.getElementById("divSharesIn").value = 0;
  document.querySelectorAll(".div-m-in").forEach((inp) => (inp.value = ""));
  updateDivModalPreview();
  SFX.play("click");
}

function saveDivScheduleModal() {
  const a = store.state.assets.find((x) => x.id === editingDivAssetId);
  if (!a) return;
  const shares = Math.max(0, Number(document.getElementById("divSharesIn").value) || 0);
  const price = Math.max(0, Number(document.getElementById("divPriceIn").value) || 0);
  const syncBal = document.getElementById("divSyncBalChk").checked;

  const sched = {};
  const activeMonths = [];
  document.querySelectorAll(".div-m-in").forEach((inp) => {
    const m = inp.dataset.month;
    const v = Math.max(0, Number(inp.value) || 0);
    if (v > 0) {
      sched[m] = v;
      activeMonths.push(m);
    }
  });

  a.shares = shares;
  a.unitPrice = price;
  a.divSchedule = Object.keys(sched).length > 0 ? sched : null;
  if (activeMonths.length > 0) a.divMonths = activeMonths.join(",");
  const unit = getAssetPriceUnit(a);
  if (syncBal && shares > 0 && price > 0) {
    a.balance = Math.round((shares / unit) * price);
  }
  if (a.balance > 0 && shares > 0 && Object.keys(sched).length > 0) {
    const ann = Object.values(sched).reduce((s, v) => s + v * shares, 0);
    a.yieldPct = Number(((ann / a.balance) * 100).toFixed(2));
  }

  saveState();
  SFX.play("coin");
  showToast(t("common.saved"), "📅");
  closeModal("divScheduleModal");
  evaluateTrophies(true);
  updateHeaderAndNav();
  renderCurrentTab();
}

// =========================================================================
// PURCHASE LOTS & ACQUISITION COST / DATE MANAGER MODAL
// =========================================================================
let editingLotAssetId = null;

function openLotModal(assetId) {
  const a = store.state.assets.find((x) => x.id === assetId);
  if (!a) return;
  editingLotAssetId = assetId;
  // Seed initial lot if user already has shares & avgCost but no lots array yet
  if ((!Array.isArray(a.lots) || a.lots.length === 0) && Number(a.shares) > 0 && Number(a.avgCost) > 0) {
    a.lots = [{ id: uid(), date: a.acquiredDate || new Date().toISOString().slice(0, 10), shares: Number(a.shares), unitCost: Number(a.avgCost) }];
  }
  const live = findMarketItemForAsset(a);
  document.getElementById("lotModalTitle").textContent = `${t("assets.lotModalTitle")} - ${a.name}`;
  document.getElementById("lotModalDesc").textContent = t("assets.lotModalDesc");
  document.getElementById("lotLblDate").textContent = t("assets.lotDateLbl");
  document.getElementById("lotLblShares").textContent = t("assets.lotSharesLbl");
  document.getElementById("lotLblUnitCost").textContent = t("assets.lotUnitCostLbl");
  document.getElementById("lotAddBtn").textContent = t("assets.lotAddBtn");
  document.getElementById("lotHistoryTitle").textContent = t("assets.lotHistoryTitle");
  document.getElementById("lotDateIn").value = new Date().toISOString().slice(0, 10);
  document.getElementById("lotSharesIn").value = "";
  document.getElementById("lotUnitCostIn").value = live?.priceJpy || a.unitPrice || a.avgCost || "";

  renderLotModalBody();
  const modal = document.getElementById("lotModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function renderLotModalBody() {
  const a = store.state.assets.find((x) => x.id === editingLotAssetId);
  if (!a) return;
  const shares = Number(a.shares) || 0;
  const avg = Number(a.avgCost) || 0;
  const unit = getAssetPriceUnit(a);
  const cost = shares > 0 && avg > 0 ? Math.round((shares / unit) * avg) : Number(a.balance) || 0;
  document.getElementById("lotSummaryBox").textContent = t("assets.lotSummary", {
    shares: store.state.privacy ? "***" : shares.toLocaleString(),
    avg: store.state.privacy ? "***" : Math.round(avg).toLocaleString(),
    cost: fmtMoney(cost)
  });

  const list = document.getElementById("lotHistoryList");
  const lots = Array.isArray(a.lots) ? [...a.lots].sort((x, y) => (y.date || "").localeCompare(x.date || "")) : [];
  list.innerHTML = lots.length
    ? lots
        .map(
          (l) => `<div class="rpg-sub px-3 py-2 flex items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2 min-w-0">
          <span class="text-slate-400 font-mono text-[11px]">${esc(l.date)}</span>
          <span class="font-rpg text-sky-300 font-bold">${store.state.privacy ? "***" : Number(l.shares).toLocaleString()}${t("assets.sharesUnit")}</span>
          <span class="text-amber-300">@¥${store.state.privacy ? "***" : Number(l.unitCost).toLocaleString()}${unit === 10000 ? "/1万口" : ""}</span>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span class="font-rpg text-slate-200">${fmtMoney((l.shares / unit) * l.unitCost)}</span>
          <button type="button" onclick="AQ.deleteLot('${l.id}')" class="text-slate-500 hover:text-rose-400">✕</button>
        </div>
      </div>`
        )
        .join("")
    : `<p class="text-xs text-slate-400 text-center py-3">${t("assets.lotNoHistory")}</p>`;
}

function submitAddLot(e) {
  e.preventDefault();
  const a = store.state.assets.find((x) => x.id === editingLotAssetId);
  if (!a) return;
  const date = document.getElementById("lotDateIn").value || new Date().toISOString().slice(0, 10);
  const shares = Math.max(1, Number(document.getElementById("lotSharesIn").value) || 0);
  const unitCost = Math.max(0.1, Number(document.getElementById("lotUnitCostIn").value) || 0);
  if (!Array.isArray(a.lots)) a.lots = [];
  a.lots.push({ id: uid(), date, shares, unitCost });
  recomputeAssetFromLots(a);
  saveState();
  SFX.play("coin");
  showToast(t("assets.lotAdded"), "📈");
  document.getElementById("lotSharesIn").value = "";
  renderLotModalBody();
  evaluateTrophies(true);
  updateHeaderAndNav();
  renderCurrentTab();
}

function deleteLot(lotId) {
  const a = store.state.assets.find((x) => x.id === editingLotAssetId);
  if (!a || !Array.isArray(a.lots)) return;
  a.lots = a.lots.filter((l) => l.id !== lotId);
  if (a.lots.length > 0) {
    recomputeAssetFromLots(a);
  } else {
    a.shares = 0;
    a.avgCost = 0;
  }
  saveState();
  SFX.play("click");
  renderLotModalBody();
  updateHeaderAndNav();
  renderCurrentTab();
}

// =========================================================================
// PUBLIC API (window.AQ)
// =========================================================================
window.AQ = {
  switchTab,
  closeModal,
  closeConfirm,
  openCloudModal,
  loginGoogle,
  logoutCloud,
  createPassAndUpload,
  unlockAndLoadCloud,
  overwriteCloudWithLocal,
  uploadCloudData,
  manualLoadCloud,
  pickRogueCard,
  castPixelSpell,
  resetPixelRun,
  hatchEgg,
  updateTxCats,
  openDivScheduleModal,
  updateDivModalPreview,
  fillDivModalFromMarket,
  clearDivModalSchedule,
  saveDivScheduleModal,
  openLotModal,
  submitAddLot,
  deleteLot,
  claimOfflineChest,

  openOfflineChest(force = true) {
    openOfflineChestModal(force);
  },

  setLang(l) {
    store.state.lang = l;
    saveState();
    SFX.play("click");
    updateHeaderAndNav();
    renderTutorialText();
    renderCurrentTab();
  },

  togglePrivacy() {
    store.state.privacy = !store.state.privacy;
    saveState();
    SFX.play("click");
    updateHeaderAndNav();
    renderCurrentTab();
  },

  toggleSound() {
    store.state.sound = !store.state.sound;
    saveState();
    if (store.state.sound) SFX.play("click");
    updateHeaderAndNav();
    if (store.currentTab === "adventure") renderAdventure();
  },

  toggleBgm() {
    store.state.bgm = !store.state.bgm;
    saveState();
    Audio.syncBgmState();
    if (store.state.sound) SFX.play("click");
    updateHeaderAndNav();
    if (store.currentTab === "adventure") renderAdventure();
  },

  toggleTaxMode() {
    store.state.taxMode = !store.state.taxMode;
    saveState();
    SFX.play("click");
    showToast(store.state.taxMode ? t("tax.net") : t("tax.gross"), "🧾");
    renderCurrentTab();
  },

  allocStat(key, delta) {
    const valid = ["vit", "str", "agi", "int", "luk"];
    if (!valid.includes(key)) return;
    const sp = getStatPointSummary();
    const add = Math.min(sp.remainSp, Math.max(1, Number(delta) || 1));
    if (add <= 0) return;
    if (!store.state.adventure.alloc) {
      store.state.adventure.alloc = { vit: 0, str: 0, agi: 0, int: 0, luk: 0 };
    }
    store.state.adventure.alloc[key] = (store.state.adventure.alloc[key] || 0) + add;
    if (key === "vit" && !px.dead) {
      px.hp += add * 18;
    }
    saveState();
    SFX.play("statUp");
    renderAdventure();
  },

  resetStatAlloc() {
    store.state.adventure.alloc = { vit: 0, str: 0, agi: 0, int: 0, luk: 0 };
    saveState();
    SFX.play("click");
    showToast(t("adv.spResetDone"), "🔄");
    renderAdventure();
  },

  toggleAutoRetry() {
    store.state.adventure.autoRetry = !store.state.adventure.autoRetry;
    if (store.state.adventure.autoRetry && px.dead) {
      px.autoRetryTimer = 5.0;
    }
    saveState();
    SFX.play("click");
    renderAdventure();
  },

  retryAfterDeath() {
    SFX.play("coin");
    resetPixelRun();
    renderAdventure();
  },

  openStatusFromDeath() {
    store.advSubTab = "status";
    SFX.play("click");
    renderAdventure();
  },

  dismissTutorial() {
    store.state.tutorialDone = true;
    saveState();
    closeModal("tutorialModal");
  },

  finishTutorial(e) {
    e.preventDefault();
    store.state.heroName = document.getElementById("tutName").value.trim() || "冒険者";
    store.state.monthlyBudgetTarget = Number(document.getElementById("tutExpense").value) || 200000;
    const initA = Number(document.getElementById("tutAsset").value) || 0;
    store.state.assets =
      initA > 0
        ? [{ id: uid(), name: "現金・預金", category: "現金・預金", balance: initA, yieldPct: 0.1, divMonths: "", nisaType: "特定・現金" }]
        : [];
    store.state.history = [{ month: getMonthStr(), total: initA }];
    store.state.tutorialDone = true;
    saveState();
    closeModal("tutorialModal");
    SFX.play("victory");
    launchConfetti(60);
    updateHeaderAndNav();
    renderCurrentTab();
  },

  // --- Quick TX Modal + 0.5s Presets + Payer Tag ---
  openQuickTxModal() {
    store.editingPresets = false;
    document.getElementById("qtxTitle").textContent = t("hdrTx");
    document.getElementById("qtxDate").value = new Date().toISOString().slice(0, 10);
    document.getElementById("qtxType").innerHTML = `
      <option value="expense">${t("budget.types.expense")}</option>
      <option value="invest">${t("budget.types.invest")}</option>
      <option value="saving">${t("budget.types.saving")}</option>
      <option value="income">${t("budget.types.income")}</option>`;
    document.getElementById("qtxLblPayer").textContent = t("budget.payerLbl");
    document.getElementById("qtxSubmitBtn").textContent = t("budget.submit");
    document.getElementById("qtxAmt").value = "";
    document.getElementById("qtxMemo").value = "";
    this.updateQuickTxCats();
    renderQuickTxPresetsUI();
    const m = document.getElementById("quickTxModal");
    m.classList.remove("hidden");
    m.classList.add("flex");
  },

  updateQuickTxCats() {
    const tp = document.getElementById("qtxType").value;
    document.getElementById("qtxCat").innerHTML = (TX_CATS[tp] || TX_CATS.expense)
      .map((c) => `<option value="${c}">${c}</option>`)
      .join("");
  },

  setQuickTxPayer(p) {
    store.quickTxPayer = p;
    SFX.play("click");
    renderQuickTxPresetsUI();
  },

  togglePresetInstant(checked) {
    store.state.quickPresetInstant = Boolean(checked);
    saveState();
    SFX.play("click");
  },

  toggleEditPresets() {
    store.editingPresets = !store.editingPresets;
    SFX.play("click");
    renderQuickTxPresetsUI();
  },

  applyQuickPreset(presetId) {
    const p = store.state.quickPresets.find((x) => x.id === presetId);
    if (!p) return;
    if (store.state.quickPresetInstant) {
      // 0.5s instant save!
      const dateStr = document.getElementById("qtxDate")?.value || new Date().toISOString().slice(0, 10);
      store.state.transactions.unshift({
        id: uid(),
        date: dateStr,
        type: p.type,
        category: p.category,
        amount: Number(p.amount) || 0,
        memo: p.label,
        payer: p.payer || "shared"
      });
      if (p.type === "invest" || p.type === "saving") {
        const g = Math.max(10, Math.floor(p.amount / 1000) * 10);
        store.state.adventure.gold += g;
        SFX.play("coin");
        showToast(t("budget.goldEarned", { g }), "🪙");
      } else {
        SFX.play("coin");
        showToast(`${p.icon || "⚡"} ${p.label} ${t("common.saved")}`, "⚡");
      }
      saveState();
      evaluateTrophies(true);
      closeModal("quickTxModal");
      renderCurrentTab();
      return;
    }

    document.getElementById("qtxType").value = p.type;
    this.updateQuickTxCats();
    const catSel = document.getElementById("qtxCat");
    if (![...catSel.options].some((o) => o.value === p.category)) {
      catSel.insertAdjacentHTML("beforeend", `<option value="${esc(p.category)}">${esc(p.category)}</option>`);
    }
    catSel.value = p.category;
    document.getElementById("qtxAmt").value = p.amount;
    document.getElementById("qtxMemo").value = p.label;
    store.quickTxPayer = p.payer || "shared";
    renderQuickTxPresetsUI();
    SFX.play("click");
  },

  addQuickPreset() {
    const icon = document.getElementById("npIcon").value.trim() || "⚡";
    const label = document.getElementById("npLabel").value.trim();
    const type = document.getElementById("npType").value;
    const amount = Number(document.getElementById("npAmt").value) || 0;
    const payer = document.getElementById("npPayer").value;
    if (!label || amount <= 0) return;
    const category = (TX_CATS[type] || TX_CATS.expense)[0];
    store.state.quickPresets.push({ id: uid(), icon, label, type, category, amount, payer });
    saveState();
    SFX.play("coin");
    showToast(t("budget.presetAdded"), "⚡");
    renderQuickTxPresetsUI();
  },

  deleteQuickPreset(id) {
    store.state.quickPresets = store.state.quickPresets.filter((p) => p.id !== id);
    saveState();
    SFX.play("click");
    showToast(t("budget.presetDeleted"), "🗑️");
    renderQuickTxPresetsUI();
  },

  submitQuickTx(e) {
    e.preventDefault();
    const type = document.getElementById("qtxType").value;
    const amount = Number(document.getElementById("qtxAmt").value);
    store.state.transactions.unshift({
      id: uid(),
      date: document.getElementById("qtxDate").value,
      type,
      category: document.getElementById("qtxCat").value,
      amount,
      memo: document.getElementById("qtxMemo").value.trim(),
      payer: store.quickTxPayer || "shared"
    });
    if (type === "invest" || type === "saving") {
      const g = Math.max(10, Math.floor(amount / 1000) * 10);
      store.state.adventure.gold += g;
      SFX.play("coin");
      showToast(t("budget.goldEarned", { g }), "🪙");
    } else {
      SFX.play("click");
      showToast(t("common.saved"));
    }
    saveState();
    evaluateTrophies(true);
    closeModal("quickTxModal");
    renderCurrentTab();
  },

  // --- Quick Balance Modal ---
  openQuickBalModal() {
    document.getElementById("qbalTitle").textContent = t("hdrBal");
    const list = document.getElementById("qbalList");
    list.innerHTML = store.state.assets.length
      ? store.state.assets
          .map(
            (a) => `
      <div class="rpg-sub p-2.5 flex items-center justify-between gap-2">
        <span class="text-xs font-bold text-white truncate">${esc(a.name)}</span>
        <input type="${store.state.privacy ? "password" : "number"}" data-aid="${a.id}" value="${a.balance}" step="1" class="qbal-in w-28 rounded bg-slate-900 border border-amber-500/50 px-2 py-1 text-right font-rpg text-xs font-bold text-amber-300" />
      </div>`
          )
          .join("")
      : `<p class="text-xs text-slate-400 text-center py-4">${t("assets.noAssets")}</p>`;
    const m = document.getElementById("quickBalModal");
    m.classList.remove("hidden");
    m.classList.add("flex");
  },

  saveQuickBalances() {
    document.querySelectorAll(".qbal-in").forEach((inp) => {
      const a = store.state.assets.find((x) => x.id === inp.dataset.aid);
      if (a) a.balance = Math.max(0, Number(inp.value) || 0);
    });
    this.snapshotAssets(false);
    closeModal("quickBalModal");
    updateHeaderAndNav();
    renderCurrentTab();
  },

  snapshotAssets(rerender = true) {
    const st = getStats();
    const ym = getMonthStr();
    const idx = store.state.history.findIndex((h) => h.month === ym);
    if (idx >= 0) store.state.history[idx].total = st.totalAssets;
    else store.state.history.push({ month: ym, total: st.totalAssets });
    saveState();
    SFX.play("coin");
    showToast(t("common.saved"), "📸");
    if (rerender && store.currentTab === "dashboard") renderDashboard();
  },

  openFuturePreview() {
    store.assetsSubTab = "future";
    switchTab("assets");
  },

  setAssetsSub(sub) {
    store.assetsSubTab = sub;
    SFX.play("click");
    renderAssets();
  },

  onSimChange() {
    updateFutureSimulatorLive(t);
  },

  addGoal(e) {
    e.preventDefault();
    store.state.goals.push({
      id: uid(),
      title: document.getElementById("gTitle").value.trim(),
      target: Number(document.getElementById("gTarget").value),
      link: document.getElementById("gLink").value
    });
    saveState();
    SFX.play("coin");
    renderDashboard();
  },

  delGoal(id) {
    store.state.goals = store.state.goals.filter((x) => x.id !== id);
    saveState();
    renderDashboard();
  },

  setBudgetMonth(m) {
    store.budgetMonth = m;
    renderBudget();
  },

  shiftMonth(d) {
    const [y, m] = store.budgetMonth.split("-").map(Number);
    const dt = new Date(y, m - 1 + d, 1);
    store.budgetMonth = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    renderBudget();
  },

  setTxFilter(f) {
    store.txFilter = f;
    renderBudget();
  },

  setPayerFilter(p) {
    store.payerFilter = p;
    renderBudget();
  },

  setBudgetPayer(p) {
    store.selectedPayer = p;
    SFX.play("click");
    renderBudget();
  },

  addTx(e) {
    e.preventDefault();
    const type = document.getElementById("txType").value;
    const amount = Number(document.getElementById("txAmt").value);
    store.state.transactions.unshift({
      id: uid(),
      date: document.getElementById("txDate").value,
      type,
      category: document.getElementById("txCat").value,
      amount,
      memo: document.getElementById("txMemo").value.trim(),
      payer: store.selectedPayer || "shared"
    });
    if (type === "invest" || type === "saving") {
      const g = Math.max(10, Math.floor(amount / 1000) * 10);
      store.state.adventure.gold += g;
      SFX.play("coin");
      showToast(t("budget.goldEarned", { g }), "🪙");
    } else {
      SFX.play("click");
      showToast(t("common.saved"));
    }
    saveState();
    evaluateTrophies(true);
    renderBudget();
  },

  delTx(id) {
    store.state.transactions = store.state.transactions.filter((x) => x.id !== id);
    saveState();
    renderBudget();
  },

  addTemplate(e) {
    e.preventDefault();
    store.state.templates.push({
      id: uid(),
      type: document.getElementById("tplType").value,
      payer: document.getElementById("tplPayer").value,
      category: document.getElementById("tplCat").value.trim(),
      amount: Number(document.getElementById("tplAmt").value),
      memo: document.getElementById("tplMemo").value.trim()
    });
    saveState();
    SFX.play("click");
    renderBudget();
  },

  delTpl(id) {
    store.state.templates = store.state.templates.filter((x) => x.id !== id);
    saveState();
    renderBudget();
  },

  applyTemplates() {
    if (!store.state.templates.length) return;
    let g = 0;
    store.state.templates.forEach((tp) => {
      store.state.transactions.unshift({
        id: uid(),
        date: `${store.budgetMonth}-01`,
        type: tp.type,
        category: tp.category,
        amount: tp.amount,
        memo: tp.memo,
        payer: tp.payer || "shared"
      });
      if (tp.type === "invest" || tp.type === "saving") g += Math.floor(tp.amount / 1000) * 10;
    });
    if (g > 0) {
      store.state.adventure.gold += g;
      SFX.play("coin");
      showToast(t("budget.goldEarned", { g }), "🪙");
    } else {
      SFX.play("click");
      showToast(t("common.saved"));
    }
    saveState();
    evaluateTrophies(true);
    renderBudget();
  },

  setNisaMode(m) {
    store.state.nisaMode = m;
    saveState();
    renderAssets();
  },

  onMarketSearchInput(q) {
    const box = document.getElementById("marketSearchResults");
    if (!box) return;
    const trimmed = String(q || "").trim();
    if (!trimmed) {
      box.classList.add("hidden");
      box.innerHTML = "";
      return;
    }
    const matches = searchMarketCatalog(trimmed, 12);
    box.classList.remove("hidden");
    if (!matches.length) {
      box.innerHTML = `<div class="p-3 text-xs text-slate-400 text-center">${t("assets.searchNoMatch")}</div>`;
      return;
    }
    box.innerHTML = matches
      .map((item) => {
        const isFund = Number(item.priceUnit) === 10000;
        return `<button type="button" onclick="AQ.selectMarketTicker('${esc(item.ticker)}')" class="w-full text-left px-3 py-2 hover:bg-slate-800/90 flex items-center justify-between gap-2 transition">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-[10px] px-1.5 py-0.5 rounded font-bold ${isFund ? "bg-violet-500/20 text-violet-300 border border-violet-400/40" : "bg-sky-500/20 text-sky-300 border border-sky-400/40"}">${isFund ? t("assets.fundBadge") : t("assets.etfStockBadge")}</span>
              <span class="text-xs font-bold text-white truncate">${esc(item.name)}</span>
            </div>
            <div class="text-[10px] text-slate-400 mt-0.5">${esc(item.ticker)} ・ ${esc(item.nisa)}${item.divMonths ? ` ・ 📅 ${esc(item.divMonths)}月` : ""}</div>
          </div>
          <div class="text-right shrink-0">
            <div class="font-rpg text-xs text-amber-300 font-bold">¥${Math.round(item.priceJpy || 0).toLocaleString()}${isFund ? "/1万口" : ""}</div>
            <div class="text-[10px] text-emerald-300">${Number(item.yieldPct || 0).toFixed(2)}%</div>
          </div>
        </button>`;
      })
      .join("");
  },

  selectMarketTicker(ticker) {
    const item = store.marketData.items?.[ticker];
    if (!item) return;
    const unit = Number(item.priceUnit) || 1;
    document.getElementById("asTicker").value = item.ticker;
    document.getElementById("asPriceUnit").value = String(unit);
    document.getElementById("asUnitPrice").value = item.priceJpy || 0;
    document.getElementById("asDivScheduleJson").value =
      item.divSchedule && Object.keys(item.divSchedule).length ? JSON.stringify(item.divSchedule) : "";
    document.getElementById("asName").value = item.name;
    document.getElementById("asCat").value = item.cat;
    document.getElementById("asYld").value = item.yieldPct || 0;
    document.getElementById("asMonths").value = item.divMonths || "";
    document.getElementById("asNisa").value = item.nisa || "成長枠";
    const avgEl = document.getElementById("asAvgCost");
    if (avgEl) avgEl.value = item.priceJpy > 0 ? item.priceJpy : "";
    const shEl = document.getElementById("asShares");
    if (shEl) {
      shEl.placeholder = unit === 10000 ? t("assets.fundSharesHint") : t("assets.sharesPh");
      const shares = Number(shEl.value) || 0;
      if (shares > 0 && item.priceJpy > 0) {
        document.getElementById("asBal").value = Math.round((shares / unit) * item.priceJpy);
      }
    }
    const inp = document.getElementById("marketSearchInput");
    if (inp) inp.value = "";
    const box = document.getElementById("marketSearchResults");
    if (box) box.classList.add("hidden");
    SFX.play("coin");
  },

  fillPreset(i) {
    const p = getMergedPresets()[i];
    if (!p) return;
    if (p.ticker && store.marketData.items?.[p.ticker]) {
      this.selectMarketTicker(p.ticker);
      return;
    }
    const unit = Number(p.priceUnit) || 1;
    document.getElementById("asTicker").value = p.ticker || "";
    document.getElementById("asPriceUnit").value = String(unit);
    document.getElementById("asUnitPrice").value = p.priceJpy || 0;
    document.getElementById("asDivScheduleJson").value = p.divSchedule ? JSON.stringify(p.divSchedule) : "";
    document.getElementById("asName").value = p.name;
    document.getElementById("asCat").value = p.cat;
    document.getElementById("asYld").value = p.yld;
    document.getElementById("asMonths").value = p.months;
    document.getElementById("asNisa").value = p.nisa;
    const avgEl = document.getElementById("asAvgCost");
    if (avgEl) avgEl.value = p.priceJpy > 0 ? p.priceJpy : "";
    const shEl = document.getElementById("asShares");
    if (shEl) {
      shEl.placeholder = unit === 10000 ? t("assets.fundSharesHint") : t("assets.sharesPh");
      const shares = Number(shEl.value) || 0;
      if (shares > 0 && p.priceJpy > 0) {
        document.getElementById("asBal").value = Math.round((shares / unit) * p.priceJpy);
      }
    }
    SFX.play("click");
  },

  onAddSharesInput() {
    const shares = Number(document.getElementById("asShares")?.value) || 0;
    const unit = Number(document.getElementById("asPriceUnit")?.value) || 1;
    const price = Number(document.getElementById("asUnitPrice")?.value) || 0;
    const avgCost = Number(document.getElementById("asAvgCost")?.value) || 0;
    const refPrice = price > 0 ? price : avgCost;
    if (shares > 0 && refPrice > 0) {
      document.getElementById("asBal").value = Math.round((shares / unit) * refPrice);
    }
  },

  addAsset(e) {
    e.preventDefault();
    const ticker = document.getElementById("asTicker").value.trim();
    const priceUnit = Number(document.getElementById("asPriceUnit")?.value) || 1;
    const unitPrice = Number(document.getElementById("asUnitPrice").value) || 0;
    const shares = Number(document.getElementById("asShares").value) || 0;
    const avgCost = Number(document.getElementById("asAvgCost")?.value) || 0;
    const acquiredDate = document.getElementById("asAcqDate")?.value || "";
    let divSchedule = null;
    try {
      const raw = document.getElementById("asDivScheduleJson").value;
      if (raw) divSchedule = JSON.parse(raw);
    } catch {}

    const lots =
      shares > 0 && avgCost > 0
        ? [{ id: uid(), date: acquiredDate || new Date().toISOString().slice(0, 10), shares, unitCost: avgCost }]
        : [];

    store.state.assets.push({
      id: uid(),
      ticker: ticker || undefined,
      priceUnit,
      unitPrice: unitPrice || undefined,
      shares: shares || 0,
      avgCost: avgCost || 0,
      acquiredDate: acquiredDate || "",
      lots,
      divSchedule,
      name: document.getElementById("asName").value.trim(),
      category: document.getElementById("asCat").value,
      balance: Number(document.getElementById("asBal").value) || 0,
      yieldPct: Number(document.getElementById("asYld").value) || 0,
      divMonths: document.getElementById("asMonths").value.trim(),
      nisaType: document.getElementById("asNisa").value
    });
    saveState();
    SFX.play("coin");
    evaluateTrophies(true);
    updateHeaderAndNav();
    renderAssets();
  },

  toggleAutoMarketSync() {
    store.state.autoMarketSync = !store.state.autoMarketSync;
    if (store.state.autoMarketSync) {
      const res = syncHoldingsWithMarketData();
      if (res.updatedCount > 0) {
        const sign = res.totalDiff >= 0 ? "+" : "-";
        const diffStr = store.state.privacy ? "¥***,***" : `${sign}¥${Math.abs(res.totalDiff).toLocaleString()}`;
        showToast(t("assets.autoSyncedToast", { n: res.updatedCount, diff: diffStr }), "📈");
      }
    }
    saveState();
    SFX.play("click");
    updateHeaderAndNav();
    renderCurrentTab();
  },

  refreshAssetsFromMarket() {
    const { updatedCount, totalDiff } = syncHoldingsWithMarketData();
    if (updatedCount === 0) {
      // Check if any holdings matched even with 0 yen change
      const hasShares = store.state.assets.some((a) => Number(a.shares) > 0);
      showToast(hasShares ? t("common.saved") : t("assets.marketNoShares"), hasShares ? "📈" : "ℹ️");
      return;
    }
    saveState();
    SFX.play("coin");
    const sign = totalDiff >= 0 ? "+" : "-";
    const diffStr = store.state.privacy ? "¥***,***" : `${sign}¥${Math.abs(totalDiff).toLocaleString()}`;
    showToast(t("assets.autoSyncedToast", { n: updatedCount, diff: diffStr }), "📈");
    evaluateTrophies(true);
    updateHeaderAndNav();
    renderAssets();
  },

  updateAssetField(id, field, val) {
    const a = store.state.assets.find((x) => x.id === id);
    if (!a) return;
    a[field] = field === "divMonths" ? val.trim() : Math.max(0, Number(val) || 0);
    saveState();
    SFX.play("click");
    evaluateTrophies(true);
    updateHeaderAndNav();
    renderAssets();
  },

  delAsset(id) {
    store.state.assets = store.state.assets.filter((x) => x.id !== id);
    saveState();
    updateHeaderAndNav();
    renderAssets();
  },

  setAdvSub(sub) {
    store.advSubTab = sub;
    SFX.play("click");
    renderAdventure();
  },

  toggleSpeed(btn) {
    px.speed = px.speed === 1 ? 2 : 1;
    btn.textContent = px.speed + "x";
    SFX.play("click");
  },

  toggleAutoSpell() {
    px.autoSpell = !px.autoSpell;
    SFX.play("click");
    renderAdventure();
  },

  togglePartyMon(mId) {
    const idx = store.state.adventure.party.indexOf(mId);
    if (idx >= 0) store.state.adventure.party.splice(idx, 1);
    else if (store.state.adventure.party.length < 3) store.state.adventure.party.push(mId);
    saveState();
    SFX.play("click");
    renderAdventure();
  },

  // --- Guild Tavern ---
  setQuestsSub(sub) {
    store.questsSubTab = sub;
    SFX.play("click");
    renderQuests();
  },

  async copyMyGuildCode(withShareText = false) {
    const code = buildMyInviteCode();
    const st = getStats();
    const text = withShareText
      ? `⚔️ ASSET QUEST ギルド招待！\nLv.${st.lv} ${store.state.heroName} [${t("jobs")[st.stage]}] / 最高${store.state.adventure.maxFloor}F / 貯蓄率${st.savingsRate.toFixed(1)}% / 配当カバー${st.coverRate.toFixed(1)}%\n招待コード: ${code}\n#ASSETQUEST`
      : code;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const inp = document.getElementById("myGuildCodeInput");
      if (inp) {
        inp.select();
        document.execCommand("copy");
      }
    }
    SFX.play("coin");
    showToast(t("guild.copied"), "📋");
  },

  submitGuildFriend(e) {
    e.preventDefault();
    const inp = document.getElementById("friendGuildCodeInput");
    const res = registerGuildFriend(inp.value);
    if (!res.ok) {
      showToast(t("guild.invalidCode"), "⚠️");
      return;
    }
    inp.value = "";
    SFX.play("victory");
    evaluateTrophies(true);
    showToast(t(res.updated ? "guild.friendUpdated" : "guild.friendAdded", { name: res.friend.name }), "🍺");
    renderQuests();
  },

  addSampleFriend() {
    const f = addSampleGuildFriend();
    SFX.play("coin");
    evaluateTrophies(true);
    showToast(t("guild.friendAdded", { name: f.name }), "🍺");
    renderQuests();
  },

  delGuildFriend(idx) {
    removeGuildFriend(idx);
    SFX.play("click");
    renderQuests();
  },

  saveProfile(e) {
    e.preventDefault();
    store.state.heroName = document.getElementById("pfName").value.trim() || "冒険者";
    store.state.monthlyBudgetTarget = Number(document.getElementById("pfExp").value) || 200000;
    saveState();
    SFX.play("coin");
    showToast(t("common.saved"));
    updateHeaderAndNav();
  },

  confirmReset() {
    openConfirm(t("quests.resetConfirm"), () => {
      store.state = makeFreshState(store.state.lang);
      store.state.tutorialDone = true;
      saveState();
      resetPixelRun();
      updateHeaderAndNav();
      switchTab("dashboard");
    });
  },

  downloadStatusCard() {
    const st = getStats();
    const state = store.state;
    const cv = document.createElement("canvas");
    cv.width = 720;
    cv.height = 400;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#0b1020";
    ctx.fillRect(0, 0, 720, 400);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 696, 376);
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("⚔️ ASSET QUEST STATUS", 36, 60);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(`Lv.${st.lv} ${state.heroName}  [${t("jobs")[st.stage]}]`, 36, 115);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "20px sans-serif";
    ctx.fillText(`${t("dash.kpiAsset")}: ${fmtMoney(st.totalAssets)}`, 36, 175);
    ctx.fillText(`${t("dash.kpiDiv")}: ${fmtMoney(st.annualDiv)}`, 36, 215);
    ctx.fillText(`${t("dash.kpiCover")}: ${st.coverRate.toFixed(1)}%`, 36, 255);
    ctx.fillText(`${t("adv.maxFloor")}: ${state.adventure.maxFloor}F  |  🏆 ${state.unlockedTrophies.length}/${TROPHIES.length}`, 36, 305);
    ctx.fillStyle = "#64748b";
    ctx.font = "14px sans-serif";
    ctx.fillText("#ASSETQUEST", 36, 360);
    const a = document.createElement("a");
    a.download = "asset_quest_card.png";
    a.href = cv.toDataURL("image/png");
    a.click();
    SFX.play("coin");
    showToast(t("common.saved"), "📸");
  }
};

// =========================================================================
// INITIALIZATION
// =========================================================================
setSaveHook(scheduleCloudSync);

initFirebaseBindings({
  t,
  showToast,
  updateHeaderAndNav,
  renderCurrentTab,
  closeModal
});

initDungeonDeps({
  t,
  evaluateTrophies,
  launchConfetti,
  showToast,
  closeModal,
  onCardModalReady: renderCardChoiceOverlay,
  onDeathOverlayReady: renderDeathOverlay
});

async function fetchAndAutoSyncMarket(silentIfUnchanged = true) {
  await loadMarketData();
  if (store.state.autoMarketSync) {
    const { updatedCount, totalDiff } = syncHoldingsWithMarketData();
    if (updatedCount > 0) {
      saveState();
      evaluateTrophies(true);
      updateHeaderAndNav();
      renderCurrentTab();
      const sign = totalDiff >= 0 ? "+" : "-";
      const diffStr = store.state.privacy ? "¥***,***" : `${sign}¥${Math.abs(totalDiff).toLocaleString()}`;
      showToast(t("assets.autoSyncedToast", { n: updatedCount, diff: diffStr }), "📈");
      return;
    }
  }
  if (!silentIfUnchanged || store.currentTab === "assets") {
    renderCurrentTab();
  }
}

// Auto-resync from cloud & refresh market prices when returning to the app on mobile
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    checkCloudFreshness();
    if (Date.now() - (store.marketData.fetchedAt || 0) > 30 * 60 * 1000) {
      fetchAndAutoSyncMarket(true);
    }
  }
});
window.addEventListener("focus", () => {
  checkCloudFreshness();
});

// Unlock Web Audio BGM on first user gesture if BGM was saved as ON
window.addEventListener(
  "pointerdown",
  () => {
    if (store.state.bgm) Audio.syncBgmState();
  },
  { once: true }
);

window.addEventListener("load", async () => {
  // Register PWA Service Worker with automatic refresh when a new SW takes control
  if ("serviceWorker" in navigator) {
    let swReloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (swReloading) return;
      swReloading = true;
      window.location.reload();
    });
    navigator.serviceWorker
      .register("./sw.js?v=11", { updateViaCache: "none" })
      .then((reg) => reg.update().catch(() => {}))
      .catch((e) => console.info("SW register skipped:", e));
  }

  updateHeaderAndNav();
  evaluateTrophies(false);

  const showTutorial =
    !store.state.tutorialDone &&
    store.state.assets.length === 0 &&
    store.state.transactions.length === 0;

  if (showTutorial) {
    renderTutorialText();
    const m = document.getElementById("tutorialModal");
    m.classList.remove("hidden");
    m.classList.add("flex");
  }

  switchTab("dashboard");
  startPixelLoop();

  // Load daily market data JSON & automatically revalue share-based holdings!
  await fetchAndAutoSyncMarket(true);

  // Show Offline Treasure Chest if returning after >= 5 minutes
  if (!showTutorial) {
    setTimeout(() => openOfflineChestModal(false), 600);
  }
});

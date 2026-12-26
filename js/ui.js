// =========================================================================
// UI RENDERING ENGINE (ALL TABS, MODALS, CHARTS, MONSTER DEX, PAYER TAGS)
// =========================================================================

import {
  CLUB_ACTIONS,
  CLUB_LOCATIONS,
  CLUB_SKILLS,
  DIVIDEND_MILESTONES,
  HERO_STAGE_THRESHOLDS,
  HOME_UPGRADES,
  INVESTOR_RANKS,
  TRADE_STOCKS,
  TROPHIES,
  TX_CATS
} from "./data.js";
import {
  store,
  getLocalDateStr,
  getStats,
  getClubStats,
  getMergedPresets,
  hasRealDivSchedule,
  calcAssetAnnualDividend,
  getDailyLoginStatus,
  getBudgetStreakBonus,
  findMarketItemForAsset,
  getAssetMetrics,
  isAssetTaxable,
  fmtMoney,
  esc
} from "./state.js";
import { cloud, updateCloudBadge } from "./firebase.js";
import { drawPortraitCanvas } from "./sprites.js";
import { clubSim, getEffectiveActionCost, getActionDailyRemaining } from "./club.js";
import {
  tradeSim,
  ensureTradeInitialized,
  getStock,
  fmtStockPrice,
  calcUnrealizedPnl,
  calcTechnicals,
  getActiveNewsForStock,
  getOtherStockNewsTarget,
  getSecondsToNextCandle
} from "./daytrade.js";
import { renderFutureSimulator, computeFireCountdown } from "./simulator.js";
import { renderGuildTavern, stopTavernLoop } from "./guild.js";

let tFn = (k) => k;
export function setUITranslator(fn) {
  tFn = fn;
}
const t = (k, p) => tFn(k, p);

export function updateHeaderAndNav() {
  const st = getStats();
  const lang = store.state.lang || "ja";
  document.getElementById("hdrLvBadge").textContent =
    lang === "en" ? `Assets Lv.${st.lv}` : lang === "th" ? `สินทรัพย์ Lv.${st.lv}` : `資産Rank ${st.lv}`;
  document.getElementById("hdrSubtitle").textContent = t("subtitle");
  document.getElementById("hdrBtnTx").textContent = t("hdrTx");
  document.getElementById("hdrBtnBal").textContent = t("hdrBal");
  document.getElementById("btnPrivacy").textContent = store.state.privacy ? "🙈" : "👁️";
  document.getElementById("btnSound").textContent = store.state.sound ? "🔊" : "🔇";
  document.getElementById("btnSound").title = store.state.sound ? t("audio.sfxOn") : t("audio.sfxOff");

  const bgmBtn = document.getElementById("btnBgm");
  if (bgmBtn) {
    bgmBtn.textContent = store.state.bgm ? "🎵" : "🔕";
    bgmBtn.title = store.state.bgm ? t("audio.bgmOn") : t("audio.bgmOff");
    bgmBtn.className = `hidden md:inline-flex rpg-btn px-1.5 py-1.5 rounded-lg border text-xs ${
      store.state.bgm
        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
        : "bg-white/[0.06] hover:bg-white/[0.11] border-white/10 text-slate-400"
    }`;
  }

  ["ja", "th", "en"].forEach((l) => {
    const b = document.getElementById(`langBtn-${l}`);
    if (b) {
      b.className = `px-1.5 py-0.5 rounded transition ${
        store.state.lang === l ? "bg-white text-slate-950 font-bold" : "text-slate-400 hover:text-white"
      }`;
    }
  });

  const icons = { dashboard: "🏠", budget: "📝", assets: "💎", adventure: "📈", quests: "⚙️" };
  const mobileLabels = {
    ja: { dashboard: "ホーム", budget: "家計簿", assets: "資産", adventure: "ミニゲーム", quests: "設定" },
    en: { dashboard: "Home", budget: "Budget", assets: "Assets", adventure: "Game", quests: "More" },
    th: { dashboard: "หน้าหลัก", budget: "รายจ่าย", assets: "สินทรัพย์", adventure: "มินิเกม", quests: "ตั้งค่า" }
  };
  const mMap = mobileLabels[lang] || mobileLabels.ja;
  document.querySelectorAll("#desktopNav .nav-btn").forEach((btn) => {
    const k = btn.dataset.tab;
    btn.textContent = `${icons[k]} ${t("nav." + k)}`;
    btn.classList.toggle("tab-active", k === store.currentTab);
  });
  document.querySelectorAll("#mobileNav .nav-btn").forEach((btn) => {
    const k = btn.dataset.tab;
    btn.innerHTML = `<span class="text-base leading-none">${icons[k]}</span><span class="mt-0.5 text-[10px] leading-tight whitespace-nowrap">${mMap[k] || t("nav." + k)}</span>`;
    btn.classList.toggle("tab-active", k === store.currentTab);
  });
  updateCloudBadge();
}

export function renderTutorialText() {
  document.getElementById("tutTitle").textContent = t("tut.title");
  document.getElementById("tutDesc").textContent = t("tut.desc");
  document.getElementById("tutLblName").textContent = t("tut.name");
  document.getElementById("tutLblExp").textContent = t("tut.exp");
  document.getElementById("tutLblAsset").textContent = t("tut.asset");
  document.getElementById("tutBtnStart").textContent = t("tut.start");
  document.getElementById("tutName").value = store.state.heroName || "FIRE投資家";
}

export function renderCurrentTab() {
  if (store.currentTab !== "quests" || store.questsSubTab !== "tavern") {
    stopTavernLoop();
  }
  if (store.currentTab === "dashboard") renderDashboard();
  if (store.currentTab === "budget") renderBudget();
  if (store.currentTab === "assets") renderAssets();
  if (store.currentTab === "adventure") renderAdventure();
  if (store.currentTab === "quests") renderQuests();
}

// =========================================================================
// TAB 1: 🏰 ステータス (DASHBOARD)
// =========================================================================
export function renderDashboard() {
  const st = getStats();
  const state = store.state;
  const remainHp = Math.max(0, st.baseExpense - st.monthlyDiv);
  const hpPct = Math.max(0, Math.min(100, (remainHp / st.baseExpense) * 100));
  const nextStageIdx = st.stage + 1;
  const nextStageReq = HERO_STAGE_THRESHOLDS[nextStageIdx] || null;
  const nextStageRem = nextStageReq ? Math.max(0, nextStageReq - st.totalAssets) : 0;

  // Dividend Milestone Stairs status
  let clearedCount = 0;
  DIVIDEND_MILESTONES.forEach((m) => {
    if (st.monthlyDiv >= m.monthly) clearedCount++;
  });
  const nextMilestone = DIVIDEND_MILESTONES[clearedCount] || null;
  const nextMilestoneRem = nextMilestone ? Math.max(0, nextMilestone.monthly - st.monthlyDiv) : 0;

  // C-10: Side-FIRE (50%) & Full-FIRE (100%) Target Date Countdown
  const fire = computeFireCountdown();
  const formatEtaMain = (eta) => {
    if (eta.reached) return t("dash.fireReached");
    if (eta.over50) return t("dash.fireOver50");
    return t("dash.fireEta", { y: eta.targetYear, m: eta.targetMonth });
  };
  const formatEtaSub = (eta) => {
    if (eta.reached) return "100% CLEAR!";
    if (eta.over50) return "50Y+";
    if (eta.years === 0) return t("dash.fireRemainMonths", { m: eta.remMonths });
    return t("dash.fireRemain", { y: eta.years, m: eta.remMonths });
  };
  const sideProg = Math.min(100, (st.coverRate / 50) * 100);
  const fullProg = Math.min(100, st.coverRate);

  document.getElementById("tab-dashboard").innerHTML = `
    <div class="rpg-card-gold p-4 sm:p-5">
      <div class="flex flex-col md:flex-row items-center gap-5">
        <div class="flex flex-col items-center shrink-0">
          <canvas id="heroPortraitCanvas" width="96" height="96" class="pixel-art w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border border-white/15 shadow-lg"></canvas>
          <span class="font-rpg text-xs px-3 py-1 rounded-full bg-white/[0.07] border border-white/15 text-slate-200 mt-2 font-semibold">${t("jobs")[st.stage]}</span>
          <span class="text-[10px] text-slate-500 mt-1">🏡 ${t("equips")[st.stage]}</span>
        </div>
        <div class="flex-1 w-full space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="font-rpg text-xl sm:text-2xl font-bold text-emerald-400">Rank ${st.lv}</span>
              <span class="text-lg sm:text-xl font-bold text-white">${esc(state.heroName)}</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button onclick="AQ.toggleTaxMode()" class="rpg-btn px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${state.taxMode ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300" : "bg-white/[0.05] border-white/10 text-slate-300"}">${state.taxMode ? t("tax.net") : t("tax.gross")}</button>
              <button onclick="AQ.openFuturePreview()" class="rpg-btn px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-slate-200 text-xs font-semibold">${t("dash.timeMachineJump")}</button>
              <button onclick="AQ.snapshotAssets(true)" class="rpg-btn px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-slate-200 text-xs font-semibold">${t("dash.snapshot")}</button>
              <button onclick="AQ.downloadStatusCard()" class="rpg-btn px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold">${t("dash.cardBtn")}</button>
            </div>
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-rpg text-slate-400">${t("dash.nextLv")}</span><span class="font-rpg text-slate-300 font-semibold">${fmtMoney(st.nextLvRem)}</span></div>
            <div class="w-full h-2 bg-white/[0.07] rounded-full overflow-hidden"><div class="h-full rounded-full bg-emerald-400" style="width:${st.lvProg}%"></div></div>
            <div class="text-[10px] text-slate-500 mt-1 text-right">${nextStageReq ? t("dash.nextStageLbl", { job: t("jobs")[nextStageIdx], rem: fmtMoney(nextStageRem) }) : t("dash.maxStageLbl")}</div>
          </div>
          <div class="rpg-sub p-3">
            <div class="flex items-center justify-between text-xs mb-1.5">
              <div class="flex items-center gap-1.5"><span class="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-rpg text-[10px] font-bold">FIRE</span><span class="font-semibold text-white">${st.coverRate >= 100 ? t("dash.bossDefeated") : t("dash.bossTitle")}</span></div>
              <span class="font-rpg text-slate-300 font-semibold">${t("dash.bossHp")} ${fmtMoney(remainHp)}</span>
            </div>
            <div class="w-full h-2 bg-white/[0.07] rounded-full overflow-hidden"><div class="h-full rounded-full bg-emerald-400" style="width:${Math.min(100, st.coverRate)}%"></div></div>
            <p class="text-[11px] text-slate-400 mt-1.5">${st.coverRate >= 100 ? t("dash.bossClear") : t("dash.bossSub", { div: fmtMoney(st.monthlyDiv), pct: st.coverRate.toFixed(1) })}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="rpg-card p-3.5"><div class="text-xs text-slate-400 flex justify-between"><span>${t("dash.kpiAsset")}</span><span>💎</span></div><div class="font-rpg text-lg sm:text-2xl font-bold text-white mt-1">${fmtMoney(st.totalAssets)}</div><div class="text-[11px] text-slate-500 mt-1">${st.hasAnyCostBasis ? `${t("dash.unrealizedLbl")}: <span class="font-semibold ${st.totalUnrealizedPL >= 0 ? "text-emerald-400" : "text-rose-400"}">${st.totalUnrealizedPL >= 0 ? "+" : "-"}${fmtMoney(Math.abs(st.totalUnrealizedPL))} (${st.totalUnrealizedPL >= 0 ? "+" : ""}${st.totalUnrealizedPct.toFixed(1)}%)</span>` : t("dash.kpiAssetSub", { n: state.assets.length })}</div></div>
      <div class="rpg-card p-3.5"><div class="text-xs text-slate-400 flex justify-between"><span>${t("dash.kpiMonth")}</span><span>💰</span></div><div class="font-rpg text-lg sm:text-2xl font-bold mt-1 ${st.mCashflow >= 0 ? "text-emerald-400" : "text-rose-400"}">${st.mCashflow >= 0 ? "+" : ""}${fmtMoney(st.mCashflow)}</div><div class="text-[11px] text-slate-400 mt-1">${t("dash.kpiSaveRate", { pct: st.savingsRate.toFixed(1) })}</div></div>
      <div class="rpg-card p-3.5"><div class="text-xs text-slate-400 flex justify-between"><span>${t("dash.kpiDiv")}</span><span>🌱</span></div><div class="font-rpg text-lg sm:text-2xl font-bold text-emerald-400 mt-1">${fmtMoney(st.annualDiv)}</div><div class="text-[11px] text-slate-500 mt-1">${t("dash.kpiDivMonth", { div: fmtMoney(st.monthlyDiv) })}</div></div>
      <div class="rpg-card p-3.5"><div class="text-xs text-slate-400 flex justify-between"><span>${t("dash.kpiCover")}</span><span>🛡️</span></div><div class="font-rpg text-lg sm:text-2xl font-bold text-sky-400 mt-1">${st.coverRate.toFixed(1)}%</div><div class="text-[11px] text-slate-500 mt-1">${t("dash.kpiCoverSub", { exp: fmtMoney(st.baseExpense) })}</div></div>
    </div>

    <!-- Side-FIRE & Full-FIRE Countdown Card -->
    <div class="rpg-card p-4 sm:p-5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="font-rpg text-sm sm:text-base font-bold text-white">${t("dash.fireCountdownTitle")}</h3>
          <p class="text-[10px] text-slate-500 mt-0.5">${t("dash.fireCountdownSub", {
            inv: fmtMoney(fire.params.monthlyInvest),
            cap: fire.params.capPct,
            div: fire.params.divPct
          })}</p>
        </div>
        <button onclick="AQ.openFuturePreview()" class="rpg-btn px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-slate-200 text-[11px] font-semibold">${t("dash.fireEditParams")}</button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="rpg-sub p-3.5 space-y-2">
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-slate-300">${t("dash.sideFireTitle")}</span>
            <span class="font-rpg text-[11px] px-2 py-0.5 rounded-md ${fire.side.reached ? "bg-emerald-500/15 text-emerald-400" : "bg-white/[0.06] text-slate-300"}">${formatEtaSub(fire.side)}</span>
          </div>
          <div class="font-rpg text-xl sm:text-2xl font-bold ${fire.side.reached ? "text-emerald-400" : "text-white"}">${formatEtaMain(fire.side)}</div>
          <div class="w-full h-1.5 bg-white/[0.07] rounded-full overflow-hidden">
            <div class="h-full bg-sky-400 rounded-full" style="width:${sideProg}%"></div>
          </div>
        </div>
        <div class="rpg-sub p-3.5 space-y-2">
          <div class="flex items-center justify-between text-xs">
            <span class="font-semibold text-slate-300">${t("dash.fullFireTitle")}</span>
            <span class="font-rpg text-[11px] px-2 py-0.5 rounded-md ${fire.full.reached ? "bg-emerald-500/15 text-emerald-400" : "bg-white/[0.06] text-slate-300"}">${formatEtaSub(fire.full)}</span>
          </div>
          <div class="font-rpg text-xl sm:text-2xl font-bold ${fire.full.reached ? "text-emerald-400" : "text-white"}">${formatEtaMain(fire.full)}</div>
          <div class="w-full h-1.5 bg-white/[0.07] rounded-full overflow-hidden">
            <div class="h-full bg-emerald-400 rounded-full" style="width:${fullProg}%"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="rpg-card p-4"><h3 class="font-rpg text-sm font-bold text-white mb-3">${t("dash.chartAlloc")}</h3><div class="relative h-56 w-full"><canvas id="cAlloc"></canvas></div></div>
      <div class="rpg-card p-4"><h3 class="font-rpg text-sm font-bold text-white mb-3">${t("dash.chartHist")}</h3><div class="relative h-56 w-full"><canvas id="cHist"></canvas></div></div>
    </div>

    <div class="rpg-card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 class="font-rpg text-sm font-bold text-white">${t("dash.chartDivCal")}</h3>
          <p class="text-[10px] text-slate-500 mt-0.5">${t("dash.divCalSub")}</p>
        </div>
        <span class="font-rpg text-xs text-emerald-400 font-bold">${fmtMoney(st.annualDiv)} / yr</span>
      </div>
      <div class="relative h-48 w-full"><canvas id="cDashDivCal"></canvas></div>
    </div>

    <!-- Dividend Milestone Stairs -->
    <div class="rpg-card p-4 sm:p-5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="font-rpg text-sm sm:text-base font-bold text-white">${t("dash.milestoneTitle")}</h3>
          <p class="text-[10px] text-slate-500 mt-0.5">${t("dash.milestoneSub")}</p>
        </div>
        <span class="font-rpg text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-semibold">${clearedCount} / ${DIVIDEND_MILESTONES.length} STEP</span>
      </div>
      <div class="rpg-sub p-2.5 text-xs text-center ${nextMilestone ? "text-slate-300" : "text-emerald-400 font-bold"}">
        ${
          nextMilestone
            ? t("dash.milestoneNext", {
                label: nextMilestone.label[state.lang],
                target: fmtMoney(nextMilestone.monthly),
                rem: fmtMoney(nextMilestoneRem)
              })
            : t("dash.milestoneAllClear")
        }
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 items-end pt-2">
        ${DIVIDEND_MILESTONES.map((ms, idx) => {
          const done = st.monthlyDiv >= ms.monthly;
          const isCurrent = idx === clearedCount - 1;
          const isNext = idx === clearedCount;
          const stepH = 74 + idx * 10;
          const prog = done ? 100 : isNext ? Math.min(99, Math.round((st.monthlyDiv / ms.monthly) * 100)) : 0;
          return `<div class="relative rounded-xl border p-2 flex flex-col justify-between transition ${
            done
              ? "bg-emerald-500/[0.08] border-emerald-500/40"
              : isNext
              ? "bg-white/[0.04] border-white/25"
              : "bg-[#0e1118] border-white/[0.05] opacity-50"
          }" style="min-height:${stepH}px">
            ${isCurrent ? `<span class="absolute -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-rpg text-[9px] font-bold whitespace-nowrap">${t("dash.milestoneYou")}</span>` : ""}
            <div class="flex items-center justify-between">
              <span class="text-base">${ms.icon}</span>
              <span class="font-rpg text-[10px] ${done ? "text-emerald-400" : "text-slate-500"}">${done ? "✅" : `S${idx + 1}`}</span>
            </div>
            <div class="mt-1">
              <div class="font-rpg text-xs font-bold ${done ? "text-white" : isNext ? "text-slate-200" : "text-slate-500"}">${state.privacy ? "¥***" : `¥${(ms.monthly >= 10000 ? ms.monthly / 10000 + "万" : ms.monthly.toLocaleString())}`}/m</div>
              <div class="text-[9px] text-slate-400 leading-tight mt-0.5">${ms.label[state.lang]}</div>
              ${isNext ? `<div class="w-full h-1 bg-white/[0.07] rounded-full overflow-hidden mt-1.5"><div class="h-full bg-emerald-400" style="width:${prog}%"></div></div>` : ""}
            </div>
          </div>`;
        }).join("")}
      </div>
    </div>

    <div class="rpg-card p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 class="font-rpg text-sm sm:text-base font-bold text-white">${t("dash.goalsTitle")}</h3>
        <button onclick="document.getElementById('goalForm').classList.toggle('hidden')" class="rpg-btn px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-white text-xs font-semibold">${t("dash.addGoal")}</button>
      </div>
      <form id="goalForm" onsubmit="AQ.addGoal(event)" class="hidden rpg-sub p-3 mb-3 grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input id="gTitle" required placeholder="${t("dash.goalNamePh")}" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-white" />
        <input id="gTarget" type="number" required min="10000" step="10000" placeholder="${t("dash.goalTargetPh")}" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-white" />
        <select id="gLink" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-white"><option value="total">${t("dash.goalLinks.total")}</option><option value="cash">${t("dash.goalLinks.cash")}</option><option value="nisa">${t("dash.goalLinks.nisa")}</option></select>
        <button type="submit" class="rpg-btn rounded-lg bg-emerald-600 text-white text-xs font-bold py-2">${t("dash.goalSubmit")}</button>
      </form>
      <div class="space-y-2.5">
        ${
          state.goals.length
            ? state.goals
                .map((g) => {
                  const cur = g.link === "cash" ? st.cashAssets : g.link === "nisa" ? st.nisaAssets : st.totalAssets;
                  const pct = Math.min(100, (cur / g.target) * 100);
                  return `<div class="rpg-sub p-3">
                    <div class="flex justify-between items-center text-xs mb-1"><span class="font-bold ${pct >= 100 ? "text-amber-300" : "text-white"}">${pct >= 100 ? "🏆" : "🎯"} ${esc(g.title)}</span><div class="flex items-center gap-2"><span class="font-rpg text-amber-300">${pct.toFixed(1)}%</span><button onclick="AQ.delGoal('${g.id}')" class="text-slate-500 hover:text-rose-400">✕</button></div></div>
                    <div class="w-full h-2 bg-slate-950 rounded-full overflow-hidden"><div class="h-full bg-gradient-to-r from-sky-500 to-amber-400" style="width:${pct}%"></div></div>
                    <div class="flex justify-between text-[11px] text-slate-400 mt-1"><span>${t("dash.goalNow")}: ${fmtMoney(cur)}</span><span>${t("dash.goalTarget")}: ${fmtMoney(g.target)}</span></div>
                  </div>`;
                })
                .join("")
            : `<p class="text-xs text-slate-400 text-center py-3">${t("dash.noGoals")}</p>`
        }
      </div>
    </div>`;

  drawPortraitCanvas("heroPortraitCanvas", st.stage);

  if (typeof Chart === "undefined") return;
  const catMap = {};
  state.assets.forEach((a) => (catMap[a.category] = (catMap[a.category] || 0) + (Number(a.balance) || 0)));
  if (store.charts.alloc) store.charts.alloc.destroy();
  store.charts.alloc = new Chart(document.getElementById("cAlloc"), {
    type: "doughnut",
    data: {
      labels: Object.keys(catMap).length ? Object.keys(catMap) : ["-"],
      datasets: [
        {
          data: Object.values(catMap).length ? Object.values(catMap).map((v) => Math.round(v / 10000)) : [1],
          backgroundColor: ["#10b981", "#38bdf8", "#f59e0b", "#8b5cf6", "#fb7185"],
          borderColor: "#13161f",
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: window.innerWidth < 640 ? "bottom" : "right",
          labels: { color: "#cbd5e1", font: { size: 11 }, boxWidth: 12, padding: 10 }
        },
        tooltip: { enabled: !state.privacy }
      }
    }
  });

  const hist = [...state.history].sort((a, b) => a.month.localeCompare(b.month));
  if (store.charts.hist) store.charts.hist.destroy();
  store.charts.hist = new Chart(document.getElementById("cHist"), {
    type: "line",
    data: {
      labels: hist.map((h) => h.month),
      datasets: [
        {
          label: t("dash.kpiAsset"),
          data: state.privacy ? hist.map(() => 0) : hist.map((h) => Math.round(h.total / 10000)),
          borderColor: "#10b981",
          backgroundColor: "rgba(16,185,129,0.14)",
          fill: true,
          tension: 0.25
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: !state.privacy } },
      scales: {
        x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.04)" } },
        y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.06)" }, beginAtZero: true }
      }
    }
  });

  if (store.charts.dashDiv) store.charts.dashDiv.destroy();
  store.charts.dashDiv = new Chart(document.getElementById("cDashDivCal"), {
    type: "bar",
    data: {
      labels: t("common.months"),
      datasets: [
        {
          data: state.privacy ? st.monthlyDivArr.map(() => 0) : st.monthlyDivArr,
          backgroundColor: st.monthlyDivArr.map((v) => {
            const max = Math.max(...st.monthlyDivArr, 1);
            return v >= max * 0.75 && v > 0 ? "#34d399" : "rgba(16,185,129,0.65)";
          }),
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: !state.privacy } },
      scales: {
        x: { ticks: { color: "#94a3b8" }, grid: { display: false } },
        y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.06)" }, beginAtZero: true }
      }
    }
  });
}

// =========================================================================
// TAB 2: 📝 家計簿 (BUDGET + PAYER TAGS & BREAKDOWN)
// =========================================================================
function payerBadgeHtml(payer) {
  const p = payer === "self" || payer === "spouse" || payer === "shared" ? payer : "shared";
  const cls =
    p === "self"
      ? "bg-sky-500/20 text-sky-300 border-sky-500/40"
      : p === "spouse"
      ? "bg-pink-500/20 text-pink-300 border-pink-500/40"
      : "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
  return `<span class="text-[10px] px-1.5 py-0.5 rounded border ${cls} shrink-0">${t("payers." + p)}</span>`;
}

export function renderBudget() {
  const st = getStats();
  const state = store.state;
  const list = st.monthTx
    .filter((tx) => {
      const okType = store.txFilter === "all" || tx.type === store.txFilter;
      const p = tx.payer === "self" || tx.payer === "spouse" || tx.payer === "shared" ? tx.payer : "shared";
      const okPayer = store.payerFilter === "all" || p === store.payerFilter;
      return okType && okPayer;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const tColors = {
    income: "text-emerald-400",
    expense: "text-rose-400",
    fixed: "text-rose-400",
    variable: "text-rose-400",
    invest: "text-sky-400",
    saving: "text-violet-400"
  };

  const pTot = st.payerTotals;
  const pSum = pTot.self + pTot.spouse + pTot.shared;
  const pPct = (v) => (pSum > 0 ? ((v / pSum) * 100).toFixed(0) : "0");
  const streak = getBudgetStreakBonus();

  document.getElementById("tab-budget").innerHTML = `
    <!-- Streak Blessing Banner -->
    <div class="rpg-card p-3.5 flex flex-wrap items-center justify-between gap-2 ${streak.activeToday ? "border-emerald-500/35 bg-emerald-500/[0.04]" : ""}">
      <div class="min-w-0">
        <div class="font-rpg text-xs sm:text-sm font-bold ${streak.activeToday ? "text-emerald-400" : "text-white"}">${t("streak.title")}</div>
        <div class="text-[11px] ${streak.activeToday ? "text-slate-300" : "text-slate-400"} mt-0.5">
          ${
            streak.activeToday
              ? t("streak.activeDesc", { days: streak.streakDays, disc: streak.discountPct, gold: streak.goldPct })
              : streak.streakDays > 0
              ? t("streak.inactiveDesc", { days: streak.streakDays })
              : t("streak.noneDesc")
          }
        </div>
      </div>
      ${
        !streak.activeToday
          ? `<button onclick="AQ.openQuickTxModal()" class="rpg-btn px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shrink-0">${t("streak.btnLogNow")}</button>`
          : `<span class="font-rpg text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 shrink-0 font-semibold">🔥 ${streak.streakDays} DAYS ACTIVE</span>`
      }
    </div>

    <div class="rpg-card p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 class="font-rpg text-base sm:text-lg font-bold text-white">${t("budget.title")}</h2>
        <div class="flex items-center gap-1.5">
          <button onclick="AQ.shiftMonth(-1)" class="rpg-btn px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-bold text-slate-200">◀</button>
          <input type="month" value="${store.budgetMonth}" onchange="AQ.setBudgetMonth(this.value)" class="rounded-lg bg-[#0a0c10] border border-white/15 px-3 py-1.5 text-xs font-semibold text-white" />
          <button onclick="AQ.shiftMonth(1)" class="rpg-btn px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-bold text-slate-200">▶</button>
        </div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
        <div class="rpg-sub p-2.5"><div class="text-[11px] text-slate-400">${t("budget.income")}</div><div class="font-rpg text-base text-emerald-400 font-bold">${fmtMoney(st.mIncome)}</div></div>
        <div class="rpg-sub p-2.5"><div class="text-[11px] text-slate-400">${t("budget.expense")}</div><div class="font-rpg text-base text-rose-400 font-bold">${fmtMoney(st.mExpense)}</div></div>
        <div class="rpg-sub p-2.5"><div class="text-[11px] text-slate-400">🔵 ${t("budget.investOnly")}</div><div class="font-rpg text-base text-sky-400 font-bold">${fmtMoney(st.mInvestOnly)}</div></div>
        <div class="rpg-sub p-2.5"><div class="text-[11px] text-slate-400">🟣 ${t("budget.savingOnly")}</div><div class="font-rpg text-base text-violet-400 font-bold">${fmtMoney(st.mSaving)}</div></div>
        <div class="rpg-sub p-2.5"><div class="text-[11px] text-slate-400">${t("budget.free")}</div><div class="font-rpg text-base ${st.mIncome > 0 ? (st.mFree >= 0 ? "text-white" : "text-rose-400") : "text-slate-500"} font-bold">${st.mIncome > 0 ? fmtMoney(st.mFree) : "—"}</div>${st.mIncome === 0 ? `<div class="text-[9px] text-slate-500">${t("budget.noIncomeDash")}</div>` : ""}</div>
        <div class="rpg-sub p-2.5"><div class="text-[11px] text-slate-400">${t("budget.rate")}</div><div class="font-rpg text-base text-emerald-400 font-bold">${st.savingsRate.toFixed(1)}%</div></div>
      </div>
    </div>

    <!-- Payer Breakdown Bar (Couple Shared Feature) -->
    <div class="rpg-card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <h3 class="font-rpg text-sm font-bold text-white">${t("budget.payerSummaryTitle")}</h3>
        <span class="text-xs text-slate-400">${t("budget.expense")}: <b class="text-rose-400 font-rpg">${fmtMoney(pSum)}</b></span>
      </div>
      <div class="grid grid-cols-3 gap-2 text-center mb-2.5">
        <div class="rpg-sub p-2"><div class="text-[11px] text-sky-400 font-semibold">${t("payers.self")}</div><div class="font-rpg text-sm text-white font-bold">${fmtMoney(pTot.self)}</div><div class="text-[10px] text-slate-500">${pPct(pTot.self)}%</div></div>
        <div class="rpg-sub p-2"><div class="text-[11px] text-pink-400 font-semibold">${t("payers.spouse")}</div><div class="font-rpg text-sm text-white font-bold">${fmtMoney(pTot.spouse)}</div><div class="text-[10px] text-slate-500">${pPct(pTot.spouse)}%</div></div>
        <div class="rpg-sub p-2"><div class="text-[11px] text-emerald-400 font-semibold">${t("payers.shared")}</div><div class="font-rpg text-sm text-white font-bold">${fmtMoney(pTot.shared)}</div><div class="text-[10px] text-slate-500">${pPct(pTot.shared)}%</div></div>
      </div>
      <div class="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden flex">
        <div class="bg-sky-400 h-full" style="width:${pPct(pTot.self)}%"></div>
        <div class="bg-pink-400 h-full" style="width:${pPct(pTot.spouse)}%"></div>
        <div class="bg-emerald-400 h-full" style="width:${pPct(pTot.shared)}%"></div>
      </div>
    </div>

    <div class="rpg-card p-4 sm:p-5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="font-rpg text-xs sm:text-sm font-bold text-white">${t("budget.quickTitle")}</h3>
        <div class="flex items-center gap-1" id="budgetPayerPills">
          ${["self", "spouse", "shared"]
            .map(
              (p) =>
                `<button type="button" onclick="AQ.setBudgetPayer('${p}')" class="rpg-btn px-2.5 py-1 rounded-lg border border-white/10 bg-[#0a0c10] text-[11px] font-semibold text-slate-400 ${
                  store.selectedPayer === p ? "payer-pill-active" : ""
                }">${t("payers." + p)}</button>`
            )
            .join("")}
        </div>
      </div>
      <form onsubmit="AQ.addTx(event)" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
        <input id="txDate" type="date" required value="${getLocalDateStr(0)}" class="rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-white" />
        <select id="txType" onchange="AQ.updateTxCats()" class="rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs font-semibold text-white">
          <option value="invest">${t("budget.types.invest")}</option><option value="saving">${t("budget.types.saving")}</option><option value="expense">${t("budget.types.expense")}</option><option value="income">${t("budget.types.income")}</option>
        </select>
        <select id="txCat" class="rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-white"></select>
        <input id="txAmt" type="number" required min="1" placeholder="${t("budget.amountPh")}" class="rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs font-bold text-white" />
        <input id="txMemo" type="text" placeholder="${t("budget.memoPh")}" class="rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-white" />
        <button type="submit" class="rpg-btn rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs py-2">${t("budget.submit")}</button>
      </form>
      <label class="inline-flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer select-none">
        <input type="checkbox" ${state.syncSavingToCash ? "checked" : ""} onchange="AQ.toggleSyncSavingToCash(this.checked)" class="accent-violet-500 w-4 h-4" />
        <span>${t("budget.syncCashChk")}</span>
      </label>
    </div>

    <div class="rpg-card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 class="font-rpg text-sm font-bold text-white">${t("budget.tplTitle")}</h3>
        <div class="flex gap-2">
          <button onclick="AQ.applyTemplates()" class="rpg-btn px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold">${t("budget.tplApply")}</button>
          <button onclick="document.getElementById('tplForm').classList.toggle('hidden')" class="rpg-btn px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-slate-200 text-xs font-semibold">${t("budget.tplAdd")}</button>
        </div>
      </div>
      <form id="tplForm" onsubmit="AQ.addTemplate(event)" class="hidden rpg-sub p-3 mb-3 grid grid-cols-1 sm:grid-cols-6 gap-2">
        <select id="tplType" class="rounded-lg bg-[#0a0c10] border border-white/10 px-2 py-1.5 text-xs text-white"><option value="expense">${t("budget.types.expense")}</option><option value="invest">${t("budget.types.invest")}</option><option value="saving">${t("budget.types.saving")}</option></select>
        <select id="tplPayer" class="rounded-lg bg-[#0a0c10] border border-white/10 px-2 py-1.5 text-xs text-white"><option value="shared">${t("payers.shared")}</option><option value="self">${t("payers.self")}</option><option value="spouse">${t("payers.spouse")}</option></select>
        <input id="tplCat" required placeholder="カテゴリ / Category" class="rounded-lg bg-[#0a0c10] border border-white/10 px-2 py-1.5 text-xs text-white" />
        <input id="tplAmt" type="number" required min="1" placeholder="${t("budget.amountPh")}" class="rounded-lg bg-[#0a0c10] border border-white/10 px-2 py-1.5 text-xs text-white" />
        <input id="tplMemo" placeholder="${t("budget.memoPh")}" class="rounded-lg bg-[#0a0c10] border border-white/10 px-2 py-1.5 text-xs text-white" />
        <button type="submit" class="rpg-btn rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs py-1.5">${t("budget.submit")}</button>
      </form>
      <div class="flex flex-wrap gap-2">
        ${state.templates
          .map(
            (tp) =>
              `<div class="rpg-sub px-2.5 py-1.5 text-xs flex items-center gap-2">${payerBadgeHtml(tp.payer)}<span class="${tColors[tp.type] || "text-white"} font-semibold">${esc(tp.category)}</span><span class="font-rpg text-slate-200">${fmtMoney(tp.amount)}</span><button onclick="AQ.delTpl('${tp.id}')" class="text-slate-500 hover:text-rose-400">✕</button></div>`
          )
          .join("")}
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div class="lg:col-span-5 rpg-card p-4"><h3 class="font-rpg text-sm font-bold text-white mb-3">${t("budget.chartExp")}</h3><div class="relative h-56 w-full"><canvas id="cExp"></canvas></div></div>
      <div class="lg:col-span-7 rpg-card p-4">
        <div class="flex flex-wrap justify-between items-center gap-2 mb-3">
          <h3 class="font-rpg text-sm font-bold text-white">${t("budget.txList")}</h3>
          <div class="flex flex-wrap items-center gap-1.5">
            <select onchange="AQ.setPayerFilter(this.value)" class="rounded-lg bg-[#0a0c10] border border-white/10 px-2 py-1 text-xs text-white">
              <option value="all" ${store.payerFilter === "all" ? "selected" : ""}>${t("payers.all")}</option>
              <option value="self" ${store.payerFilter === "self" ? "selected" : ""}>${t("payers.self")}</option>
              <option value="spouse" ${store.payerFilter === "spouse" ? "selected" : ""}>${t("payers.spouse")}</option>
              <option value="shared" ${store.payerFilter === "shared" ? "selected" : ""}>${t("payers.shared")}</option>
            </select>
            <select onchange="AQ.setTxFilter(this.value)" class="rounded-lg bg-[#0a0c10] border border-white/10 px-2 py-1 text-xs text-white">
              <option value="all" ${store.txFilter === "all" ? "selected" : ""}>${t("budget.filterAll")}</option>
              <option value="income" ${store.txFilter === "income" ? "selected" : ""}>${t("budget.types.income")}</option>
              <option value="expense" ${store.txFilter === "expense" ? "selected" : ""}>${t("budget.types.expense")}</option>
              <option value="invest" ${store.txFilter === "invest" ? "selected" : ""}>${t("budget.types.invest")}</option>
              <option value="saving" ${store.txFilter === "saving" ? "selected" : ""}>${t("budget.types.saving")}</option>
            </select>
          </div>
        </div>
        <div class="custom-scroll space-y-2 max-h-64 overflow-y-auto pr-1">
          ${
            list.length
              ? list
                  .map(
                    (tx) => `<div class="rpg-sub px-3 py-2 flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    ${payerBadgeHtml(tx.payer)}
                    <span class="text-xs font-bold text-white truncate">${esc(tx.category)}</span>
                    ${tx.linkedCashAssetId ? `<span class="text-[9px] px-1.5 py-0.5 rounded bg-violet-500/20 border border-violet-500/40 text-violet-300 shrink-0">${t("budget.syncedCashBadge")}</span>` : ""}
                    <span class="text-[10px] text-slate-400">${tx.date.slice(5)}</span>
                  </div>
                  ${tx.memo ? `<div class="text-[11px] text-slate-400 truncate mt-0.5">${esc(tx.memo)}</div>` : ""}
                </div>
                <div class="flex items-center gap-2 shrink-0"><span class="font-rpg text-sm font-bold ${tColors[tx.type] || "text-white"}">${tx.type === "income" ? "+" : ""}${fmtMoney(tx.amount)}</span><button onclick="AQ.delTx('${tx.id}')" class="text-slate-500 hover:text-rose-400 text-xs">✕</button></div>
              </div>`
                  )
                  .join("")
              : `<p class="text-xs text-slate-400 text-center py-6">${t("budget.noTx")}</p>`
          }
        </div>
      </div>
    </div>`;

  updateTxCats();
  if (typeof Chart === "undefined") return;
  const expMap = {};
  st.monthTx
    .filter((tx) => tx.type === "expense" || tx.type === "fixed" || tx.type === "variable")
    .forEach((tx) => (expMap[tx.category] = (expMap[tx.category] || 0) + tx.amount));
  if (store.charts.exp) store.charts.exp.destroy();
  store.charts.exp = new Chart(document.getElementById("cExp"), {
    type: "doughnut",
    data: {
      labels: Object.keys(expMap).length ? Object.keys(expMap) : ["-"],
      datasets: [
        {
          data: Object.values(expMap).length ? Object.values(expMap) : [1],
          backgroundColor: ["#f43f5e", "#fb923c", "#f59e0b", "#8b5cf6", "#38bdf8"],
          borderColor: "#13161f",
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: window.innerWidth < 640 ? "bottom" : "right",
          labels: { color: "#cbd5e1", font: { size: 11 }, boxWidth: 12, padding: 10 }
        },
        tooltip: { enabled: !state.privacy }
      }
    }
  });
}

export function updateTxCats() {
  const sel = document.getElementById("txCat");
  const tp = document.getElementById("txType")?.value || "invest";
  if (sel) sel.innerHTML = (TX_CATS[tp] || TX_CATS.expense).map((c) => `<option value="${c}">${c}</option>`).join("");
}

// =========================================================================
// TAB 3: 💎 資産・NISA (PORTFOLIO + MARKET DATA + REAL DIVIDENDS + TIME MACHINE)
// =========================================================================
export function renderAssets() {
  const st = getStats();
  const state = store.state;
  const isC = state.nisaMode === "couple";
  const maxG = isC ? 2400 : 1200;
  const maxT = isC ? 1200 : 600;
  const maxL = isC ? 3600 : 1800;
  const uG = Math.round(st.nisaGrowth / 10000);
  const uT = Math.round(st.nisaTsumi / 10000);
  const uL = Math.round(st.nisaAssets / 10000);
  const presets = getMergedPresets();
  const md = store.marketData;

  document.getElementById("tab-assets").innerHTML = `
    <!-- Assets Sub-Tab Bar -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="inline-flex gap-1 p-1 rounded-xl bg-[#0a0c10] border border-white/[0.07]">
        <button onclick="AQ.setAssetsSub('portfolio')" class="rpg-btn px-3 py-1.5 rounded-lg border border-transparent text-xs font-semibold ${store.assetsSubTab === "portfolio" ? "tab-active" : "text-slate-400 hover:text-white"}">${t("assets.subPortfolio")}</button>
        <button onclick="AQ.setAssetsSub('future')" class="rpg-btn px-3 py-1.5 rounded-lg border border-transparent text-xs font-semibold ${store.assetsSubTab === "future" ? "tab-active" : "text-slate-400 hover:text-white"}">${t("assets.subFuture")}</button>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <button onclick="AQ.toggleTaxMode()" class="rpg-btn px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${state.taxMode ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300" : "bg-white/[0.05] border-white/10 text-slate-300"}">${state.taxMode ? t("tax.net") : t("tax.gross")}</button>
        <div class="text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-slate-400">
          ${t("assets.marketBadge")}: <span class="${md.isFallback ? "text-amber-400" : "text-emerald-400"} font-semibold">${md.updatedAt || t("assets.marketFallback")}</span>
        </div>
      </div>
    </div>

    <div id="assetsBody" class="space-y-4"></div>
  `;

  if (store.assetsSubTab === "future") {
    renderFutureSimulator("assetsBody", t);
    return;
  }

  document.getElementById("assetsBody").innerHTML = `
    <div class="rpg-card-gold p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div><h2 class="font-rpg text-base sm:text-lg font-bold text-white">${t("assets.nisaTitle")}</h2><p class="text-xs text-slate-400">${t("assets.nisaSub")}</p></div>
        <div class="inline-flex rounded-lg bg-[#0a0c10] p-1 border border-white/10">
          <button onclick="AQ.setNisaMode('single')" class="px-3 py-1 rounded text-xs font-semibold ${!isC ? "bg-white text-slate-950 font-bold" : "text-slate-400 hover:text-white"}">${t("assets.single")}</button>
          <button onclick="AQ.setNisaMode('couple')" class="px-3 py-1 rounded text-xs font-semibold ${isC ? "bg-white text-slate-950 font-bold" : "text-slate-400 hover:text-white"}">${t("assets.couple")}</button>
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div class="rpg-sub p-3 space-y-2"><div class="flex justify-between text-xs"><span class="font-semibold text-slate-200">${t("assets.growth")}</span><span class="font-rpg text-slate-300">${Math.min(100, (uG / maxG) * 100).toFixed(1)}%</span></div><div class="h-1.5 bg-white/[0.07] rounded-full overflow-hidden"><div class="h-full bg-amber-400 rounded-full" style="width:${Math.min(100, (uG / maxG) * 100)}%"></div></div><div class="flex justify-between text-xs"><span class="font-bold text-white">${state.privacy ? "***" : uG.toLocaleString()}</span><span class="text-slate-500">/ ${maxG.toLocaleString()} ${t("common.man")}</span></div></div>
        <div class="rpg-sub p-3 space-y-2"><div class="flex justify-between text-xs"><span class="font-semibold text-slate-200">${t("assets.tsumi")}</span><span class="font-rpg text-slate-300">${Math.min(100, (uT / maxT) * 100).toFixed(1)}%</span></div><div class="h-1.5 bg-white/[0.07] rounded-full overflow-hidden"><div class="h-full bg-sky-400 rounded-full" style="width:${Math.min(100, (uT / maxT) * 100)}%"></div></div><div class="flex justify-between text-xs"><span class="font-bold text-white">${state.privacy ? "***" : uT.toLocaleString()}</span><span class="text-slate-500">/ ${maxT.toLocaleString()} ${t("common.man")}</span></div></div>
        <div class="rpg-sub p-3 space-y-2"><div class="flex justify-between text-xs"><span class="font-semibold text-slate-200">${t("assets.life")}</span><span class="font-rpg text-emerald-400">${Math.min(100, (uL / maxL) * 100).toFixed(1)}%</span></div><div class="h-1.5 bg-white/[0.07] rounded-full overflow-hidden"><div class="h-full bg-emerald-400 rounded-full" style="width:${Math.min(100, (uL / maxL) * 100)}%"></div></div><div class="flex justify-between text-xs"><span class="font-bold text-white">${state.privacy ? "***" : uL.toLocaleString()}</span><span class="text-slate-500">/ ${maxL.toLocaleString()} ${t("common.man")}</span></div></div>
      </div>
    </div>

    <div class="rpg-card p-4 sm:p-5 space-y-3">
      <div class="text-xs font-semibold text-slate-300">${t("assets.presetTitle", { n: Object.keys(md.items || {}).length || presets.length })}</div>
      <!-- Instant Predictive Search (105+ Rakuten / NISA Mutual Funds, ETFs & Stocks) -->
      <div class="relative">
        <input id="marketSearchInput" type="text" autocomplete="off" oninput="AQ.onMarketSearchInput(this.value)" onfocus="AQ.onMarketSearchInput(this.value)" placeholder="${t("assets.searchPh")}" class="w-full rounded-xl bg-[#0a0c10] border border-white/15 focus:border-emerald-500 focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500" />
        <div id="marketSearchResults" class="hidden absolute z-30 left-0 right-0 mt-1 rounded-xl bg-[#0d1017] border border-white/15 shadow-2xl max-h-64 overflow-y-auto custom-scroll divide-y divide-white/[0.06]"></div>
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${presets
          .map(
            (p, i) =>
              `<button type="button" onclick="AQ.fillPreset(${i})" class="rpg-btn px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.11] border border-white/10 text-[11px] text-slate-200">${esc(p.name)} (${p.yld}%${p.priceJpy ? ` / ¥${Math.round(p.priceJpy).toLocaleString()}` : ""})</button>`
          )
          .join("")}
      </div>
      <h3 class="font-rpg text-sm font-bold text-white pt-2">${t("assets.addTitle")}</h3>
      <form onsubmit="AQ.addAsset(event)" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
        <input id="asTicker" type="hidden" value="" />
        <input id="asPriceUnit" type="hidden" value="1" />
        <input id="asUnitPrice" type="hidden" value="0" />
        <input id="asDivScheduleJson" type="hidden" value="" />
        <input id="asName" required placeholder="${t("assets.namePh")}" class="lg:col-span-2 rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-white" />
        <select id="asCat" class="rounded-lg bg-[#0a0c10] border border-white/10 px-2 py-2 text-xs text-white"><option value="高配当株・ETF">高配当株・ETF</option><option value="インデックス投信">インデックス投信</option><option value="現金・預金">現金・預金</option><option value="個別株・その他">個別株・その他</option></select>
        <input id="asBal" type="number" required min="0" step="1" placeholder="${t("assets.balPh")}" class="rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs font-bold text-white" />
        <input id="asYld" type="number" min="0" max="30" step="0.01" value="0" placeholder="${t("assets.yldPh")}" class="rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-white" />
        <input id="asMonths" placeholder="${t("assets.divMonthPh")}" class="rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-white" />
        <input id="asShares" type="number" min="0" step="1" oninput="AQ.onAddSharesInput()" placeholder="${t("assets.sharesPh")}" class="rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-sky-300" />
        <input id="asAvgCost" type="number" min="0" step="0.1" placeholder="${t("assets.avgCostPh")}" class="rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-slate-200" />
        <input id="asAcqDate" type="date" value="${getLocalDateStr(0)}" title="${t("assets.acquiredDatePh")}" class="rounded-lg bg-[#0a0c10] border border-white/10 px-2.5 py-2 text-xs text-slate-300" />
        <select id="asNisa" class="rounded-lg bg-[#0a0c10] border border-white/10 px-2 py-2 text-xs text-white"><option value="成長枠">NISA成長枠</option><option value="つみたて枠">NISAつみたて枠</option><option value="特定・現金">特定・現金</option></select>
        <button type="submit" class="lg:col-span-2 rpg-btn rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs py-2">${t("assets.addBtn")}</button>
      </form>
    </div>

    <div class="rpg-card p-4 sm:p-5">
      <div class="flex flex-wrap justify-between items-center gap-2 mb-3">
        <div>
          <h3 class="font-rpg text-base font-bold text-white">${t("assets.listTitle")}</h3>
          <span class="text-[11px] text-slate-500">${t("assets.listHint")}</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button onclick="AQ.toggleAutoMarketSync()" class="rpg-btn px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${state.autoMarketSync ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-300" : "bg-white/[0.05] border-white/10 text-slate-400"}">${state.autoMarketSync ? t("assets.autoMarketOn") : t("assets.autoMarketOff")}</button>
          <button onclick="AQ.refreshAssetsFromMarket()" class="rpg-btn px-3 py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-white text-xs font-semibold">${t("assets.marketRefreshBtn")}</button>
        </div>
      </div>
      <div class="space-y-2.5">
        ${
          state.assets.length
            ? state.assets
                .map((a) => {
                  const metrics = getAssetMetrics(a);
                  const est = metrics.annualDiv;
                  const realMode = hasRealDivSchedule(a);
                  const taxable = isAssetTaxable(a);
                  const liveInfo = findMarketItemForAsset(a);
                  const autoSynced = state.autoMarketSync && Number(a.shares) > 0 && Boolean(liveInfo);
                  const plSign = metrics.pl >= 0 ? "+" : "-";
                  const plColor = metrics.pl >= 0 ? "text-emerald-400" : "text-rose-400";
                  return `<div class="rpg-sub p-3 flex flex-wrap items-center justify-between gap-2">
                <div class="min-w-0 space-y-0.5">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-sm font-bold text-white truncate">${esc(a.name)}</span>
                    <span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">${esc(a.nisaType)}</span>
                    ${state.taxMode ? `<span class="text-[10px] px-1.5 py-0.5 rounded border ${taxable ? "bg-rose-500/15 text-rose-300 border-rose-500/40" : "bg-sky-500/15 text-sky-300 border-sky-500/40"}">${taxable ? t("tax.taxedBadge") : t("tax.nisaFreeBadge")}</span>` : ""}
                    ${autoSynced ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">🔄 ${t("assets.autoSyncBadge")}</span>` : ""}
                    ${realMode ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">📊 ${t("assets.divModeReal")} (${state.privacy ? "***" : Number(a.shares).toLocaleString()}${t("assets.sharesUnit")})</span>` : ""}
                    ${a.acquiredDate ? `<span class="text-[10px] text-slate-400">📅 ${esc(a.acquiredDate)}</span>` : ""}
                  </div>
                  <div class="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
                    <span>${t("assets.estDiv")}: <span class="text-emerald-300 font-bold">${fmtMoney(est)}</span>${metrics.hasCostBasis && metrics.yoc > 0 ? ` <span class="text-amber-300">(YOC ${metrics.yoc.toFixed(2)}%)</span>` : ""}</span>
                    ${metrics.hasCostBasis ? `<span>${t("assets.costBasisLbl")}: <span class="text-slate-200">${fmtMoney(metrics.costBasis)}</span> (@¥${Math.round(metrics.avgCost).toLocaleString()}${liveInfo ? `→¥${Math.round(liveInfo.priceJpy).toLocaleString()}` : ""}${metrics.unit === 10000 ? "/1万口" : ""})</span>` : (liveInfo ? `<span class="text-sky-300">@¥${Math.round(liveInfo.priceJpy).toLocaleString()}${liveInfo.priceUnit === 10000 ? "/1万口" : ""}</span>` : "")}
                    ${metrics.hasCostBasis ? `<span class="font-bold ${plColor}">${t("assets.unrealizedLbl")}: ${plSign}${fmtMoney(Math.abs(metrics.pl))} (${plSign}${Math.abs(metrics.plPct).toFixed(1)}%)</span>` : ""}
                  </div>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <input type="${state.privacy ? "password" : "number"}" value="${a.balance}" step="1" onchange="AQ.updateAssetField('${a.id}','balance',this.value)" class="w-28 rounded-lg bg-[#0a0c10] border border-white/15 px-2 py-1.5 text-right font-rpg text-xs font-bold text-white" title="Balance" />
                  <input type="number" value="${a.yieldPct}" step="0.01" min="0" max="30" onchange="AQ.updateAssetField('${a.id}','yieldPct',this.value)" class="w-16 rounded-lg bg-[#0a0c10] border border-white/10 px-1.5 py-1.5 text-right text-xs text-emerald-400" title="Yield %" />%
                  <input type="text" value="${esc(a.divMonths || "")}" onchange="AQ.updateAssetField('${a.id}','divMonths',this.value)" placeholder="2,5,8,11" class="w-20 rounded-lg bg-[#0a0c10] border border-white/10 px-1.5 py-1.5 text-xs text-slate-300" title="Payout Months" />
                  <button onclick="AQ.openLotModal('${a.id}')" class="rpg-btn tap-chip px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-emerald-300">${t("assets.lotBtn")}</button>
                  <button onclick="AQ.openDivScheduleModal('${a.id}')" class="rpg-btn tap-chip px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-slate-200">${t("assets.editDivBtn")}</button>
                  <button onclick="AQ.delAsset('${a.id}')" class="tap-icon text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 text-sm">✕</button>
                </div>
              </div>`;
                })
                .join("")
            : `<p class="text-xs text-slate-400 text-center py-4">${t("assets.noAssets")}</p>`
        }
      </div>
    </div>`;
}

// =========================================================================
// TAB 4: 📈 INVEST LIFE (PUNCH CLUB LIFE + HOME PC DAY-TRADE MINIGAME)
// =========================================================================
export function updateTownCoinHud() {
  const txt = `💴 ¥${(store.state.adventure.gold || 0).toLocaleString()}`;
  const el = document.getElementById("advGoldVal");
  if (el) el.textContent = txt;
  const elM = document.getElementById("advGoldValMobile");
  if (elM) elM.textContent = txt;
}

export function renderAdventure() {
  const state = store.state;
  const cs = getClubStats();
  const c = cs.club;
  const lb = getDailyLoginStatus();
  const streak = cs.streak;
  const lang = state.lang || "ja";
  const cash = state.adventure.gold || 0;
  const busy = Boolean(clubSim.busyAction);

  if (!["life", "trade", "skills"].includes(store.advSubTab)) {
    store.advSubTab = "life";
  }

  const titleLabel = cs.investorRank?.name?.[lang] || t("club.unrankedTitle");
  const titleIcon = cs.investorRank?.icon || "🌱";
  const homeTiers = t("club.homeTiers");
  const homeGrade = Array.isArray(homeTiers) ? homeTiers[Math.min(homeTiers.length - 1, cs.homeTier)] : "🏠 Studio";
  const tradePnlSign = (c.tradeProfit || 0) >= 0 ? "+" : "-";
  const tradePnlCol = (c.tradeProfit || 0) >= 0 ? "text-emerald-300" : "text-rose-400";
  const mobileHudOpen = Boolean(store.mobileHudOpen);
  const subLabels = {
    ja: { life: "🏠 生活", trade: "💻 デイトレ", skills: `🌳 スキル` },
    en: { life: "🏠 Life", trade: "💻 Trade", skills: `🌳 Skills` },
    th: { life: "🏠 ชีวิต", trade: "💻 เทรด", skills: `🌳 สกิล` }
  };
  const mSub = subLabels[lang] || subLabels.ja;
  const detailsLbl =
    lang === "en"
      ? mobileHudOpen ? "Close ▲" : "Stats ▾"
      : lang === "th"
      ? mobileHudOpen ? "ปิด ▲" : "สถานะ ▾"
      : mobileHudOpen ? "閉じる ▲" : "詳細 ▾";

  const makeBar = (icon, label, val, barCol, lowWarn = false) => `
    <div>
      <div class="flex justify-between text-[11px] mb-1">
        <span class="font-medium ${lowWarn && val < 25 ? "text-rose-400" : "text-slate-400"}">${icon} ${label}</span>
        <span class="font-rpg font-semibold ${lowWarn && val < 25 ? "text-rose-400" : "text-slate-200"}">${val}%</span>
      </div>
      <div class="h-1.5 bg-white/[0.07] rounded-full overflow-hidden">
        <div class="h-full ${barCol} rounded-full transition-all duration-300" style="width:${val}%"></div>
      </div>
    </div>`;

  const makeMiniVital = (icon, val, barCol, lowWarn = false) => `
    <div class="min-w-0">
      <div class="flex items-center justify-between text-[10px] mb-0.5">
        <span class="${lowWarn && val < 25 ? "text-rose-400 font-bold" : "text-slate-300"}">${icon}</span>
        <span class="font-rpg font-bold ${lowWarn && val < 25 ? "text-rose-400" : "text-slate-200"}">${val}%</span>
      </div>
      <div class="h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
        <div class="h-full ${barCol} rounded-full transition-all duration-300" style="width:${val}%"></div>
      </div>
    </div>`;

  const makeStat = (label, lv, baseLv, xp, need, colorCls, barCls) => {
    const pct = Math.min(100, Math.round((xp / Math.max(1, need)) * 100));
    return `
      <div class="rpg-sub p-2.5 space-y-1.5">
        <div class="flex items-center justify-between gap-1">
          <span class="text-xs font-semibold ${colorCls}">${label}</span>
          <span class="font-rpg text-sm font-bold text-white">Lv.${lv}</span>
        </div>
        <div class="h-1 bg-white/[0.07] rounded-full overflow-hidden">
          <div class="h-full ${barCls} rounded-full" style="width:${pct}%"></div>
        </div>
        <div class="flex justify-between text-[10px] text-slate-500">
          <span>XP ${xp}/${need}</span>
          <span>${pct}%</span>
        </div>
      </div>`;
  };

  document.getElementById("tab-adventure").innerHTML = `
    <!-- MOBILE-FIRST TOP SEGMENTED SUB-TABS (Always 1 clean row!) -->
    <div class="grid grid-cols-3 md:hidden gap-1 p-1 rounded-xl bg-[#0e1118] border border-white/[0.08]">
      <button onclick="AQ.setAdvSub('life')" class="rpg-btn py-2 px-2 rounded-lg border border-transparent text-xs font-bold whitespace-nowrap ${store.advSubTab === "life" ? "tab-active" : "text-slate-400"}">${mSub.life}</button>
      <button onclick="AQ.setAdvSub('trade')" class="rpg-btn py-2 px-2 rounded-lg border border-transparent text-xs font-bold whitespace-nowrap ${store.advSubTab === "trade" ? "tab-active text-emerald-300" : "text-emerald-400/80"}">${mSub.trade}</button>
      <button onclick="AQ.setAdvSub('skills')" class="rpg-btn py-2 px-2 rounded-lg border border-transparent text-xs font-bold whitespace-nowrap ${store.advSubTab === "skills" ? "tab-active" : "text-slate-400"}">${mSub.skills} (${c.unlockedSkills.length}/${CLUB_SKILLS.length})</button>
    </div>

    <!-- COMPACT MOBILE HUD BAR (Hidden in Day-Trade so chart stays above the fold!) -->
    ${
      store.advSubTab !== "trade"
        ? `<div class="md:hidden rpg-card-gold px-3 py-2.5 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.07] border border-white/10 text-slate-300 font-rpg font-semibold shrink-0">D${c.day} ${String(c.hour).padStart(2, "0")}:00</span>
                <span id="advGoldValMobile" class="font-rpg text-base text-white font-bold truncate">💴 ¥${cash.toLocaleString()}</span>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                ${lb.canClaim ? `<button onclick="AQ.openLoginBonusModal(false)" class="rpg-btn px-2 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-bold animate-pulse-gold whitespace-nowrap">🎁 +¥${lb.todayReward.toLocaleString()}</button>` : ""}
                <button onclick="AQ.toggleMobileHud()" class="rpg-btn px-2.5 py-1 min-h-[30px] rounded-lg bg-white/[0.07] border border-white/10 text-[11px] font-semibold text-slate-200 whitespace-nowrap">${detailsLbl}</button>
              </div>
            </div>
            <div class="grid grid-cols-3 gap-2.5">
              ${makeMiniVital("⚡", c.energy, "bg-amber-400", true)}
              ${makeMiniVital("🍙", c.hunger, "bg-orange-400", true)}
              ${makeMiniVital("😊", c.mood, "bg-emerald-400", false)}
            </div>
          </div>`
        : ""
    }

    <!-- FULL INVESTOR LIFE HUD (Always visible on Desktop; Collapsible Details Drawer on Mobile) -->
    <div class="${mobileHudOpen && store.advSubTab !== "trade" ? "block" : "hidden"} md:block rpg-card-gold p-3.5 sm:p-4 space-y-3.5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-4 sm:gap-6">
          <div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-[10px] px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-slate-300 font-semibold">${t("club.dayLbl", { d: c.day })} · ${String(c.hour).padStart(2, "0")}:00</span>
              <span class="text-[10px] px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-slate-300 font-semibold">${homeGrade}</span>
            </div>
            <div class="font-rpg text-sm sm:text-base text-white font-bold mt-1">${titleIcon} ${esc(titleLabel)}</div>
          </div>
          <div>
            <div class="text-[10px] text-slate-500">${t("club.cashLbl")}</div>
            <div id="advGoldVal" class="font-rpg text-lg text-white font-bold">💴 ¥${cash.toLocaleString()}</div>
          </div>
          <div>
            <div class="text-[10px] text-slate-500">${t("club.passiveLbl")} / ${t("club.utilLbl")}</div>
            <div class="font-rpg text-sm sm:text-base font-bold"><span class="text-emerald-400">+¥${cs.dailyPassive.toLocaleString()}</span> <span class="text-rose-400 text-xs">/ -¥${cs.dailyUtil.toLocaleString()}${t("club.perDay")}</span></div>
          </div>
          <div>
            <div class="text-[10px] text-slate-500">${t("club.powerLbl")} / ${t("club.spLbl")}</div>
            <div class="font-rpg text-sm sm:text-base font-bold"><span class="${tradePnlCol}">${tradePnlSign}¥${Math.abs(c.tradeProfit || 0).toLocaleString()}</span> <span class="text-slate-400 text-xs ml-1.5">✨ ${c.sp} SP</span></div>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button onclick="AQ.openLoginBonusModal(false)" class="rpg-btn px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${lb.canClaim ? "bg-emerald-500 text-slate-950 border-emerald-400 animate-pulse-gold" : "bg-white/[0.05] border-white/10 text-slate-300"}">${lb.canClaim ? `${t("loginBonus.btnReady")} (+¥${lb.todayReward.toLocaleString()})` : t("loginBonus.btn")}</button>
          <button onclick="AQ.toggleBgm()" class="rpg-btn px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${state.bgm ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300" : "bg-white/[0.05] border-white/10 text-slate-400"}">${state.bgm ? t("audio.bgmOn") : t("audio.bgmOff")}</button>
        </div>
      </div>

      <!-- Daily Action Limits + 5-Day Rent Countdown + Daily Event Strip -->
      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07] text-[11px]">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2 py-0.5 rounded-md border ${(cs.daily.meals || 0) >= cs.dailyLimits.meals ? "bg-rose-500/15 border-rose-500/35 text-rose-300" : "bg-white/[0.04] border-white/10 text-slate-300"} font-medium">🍜 ${t("club.limMeal")} ${cs.daily.meals || 0}/${cs.dailyLimits.meals}</span>
          <span class="px-2 py-0.5 rounded-md border ${(cs.daily.workShifts || 0) >= cs.dailyLimits.workShifts ? "bg-rose-500/15 border-rose-500/35 text-rose-300" : "bg-white/[0.04] border-white/10 text-slate-300"} font-medium">🏪 ${t("club.limWork")} ${cs.daily.workShifts || 0}/${cs.dailyLimits.workShifts}</span>
          <span class="px-2 py-0.5 rounded-md border ${(cs.daily.saunas || 0) >= cs.dailyLimits.saunas ? "bg-white/[0.03] border-white/10 text-slate-500" : "bg-white/[0.04] border-white/10 text-slate-300"} font-medium">🧖 ${t("club.limSauna")} ${cs.daily.saunas || 0}/${cs.dailyLimits.saunas}</span>
          <span class="px-2 py-0.5 rounded-md border ${(cs.daily.trades || 0) >= cs.dailyLimits.trades ? "bg-rose-500/15 border-rose-500/35 text-rose-300" : "bg-white/[0.04] border-white/10 text-slate-300"} font-medium">💻 ${t("club.limTrade")} ${cs.daily.trades || 0}/${cs.dailyLimits.trades}</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="px-2 py-0.5 rounded-md border ${cs.daysUntilRent <= 1 ? "bg-amber-500/20 border-amber-400/50 text-amber-200 font-bold" : "bg-white/[0.04] border-white/10 text-slate-300 font-medium"}">🏠 ${cs.daysUntilRent <= 1 ? t("club.rentTomorrow", { rent: cs.cycleRent.toLocaleString() }) : t("club.rentCountdown", { d: cs.daysUntilRent, rent: cs.cycleRent.toLocaleString() })}</span>
          ${cs.isFireCovered ? `<span class="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold">🔥 ${t("club.fireCoveredBadge")}</span>` : ""}
          ${c.rentArrears ? `<span class="px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-400/50 text-rose-200 font-bold">⚠️ ${t("club.arrearsBadge")}</span>` : ""}
          ${c.overworked ? `<span class="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 font-semibold">😵 ${t("club.overworkedBadge")}</span>` : ""}
          <span title="${esc(cs.dailyEventObj.desc[lang])}" class="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/30 text-sky-200 font-semibold">${cs.dailyEventObj.icon} ${esc(cs.dailyEventObj.name[lang])}</span>
        </div>
      </div>

      <!-- 3 Clean Vitals (Desktop) -->
      <div class="hidden md:grid grid-cols-3 gap-3 pt-2.5 border-t border-white/[0.07]">
        ${makeBar("⚡", t("club.energy"), c.energy, "bg-amber-400", true)}
        ${makeBar("🍙", t("club.hunger"), c.hunger, "bg-orange-400", true)}
        ${makeBar("😊", t("club.mood"), c.mood, "bg-emerald-400", false)}
      </div>

      <!-- 3 Core Investor Training Stats -->
      <div class="grid grid-cols-3 gap-2">
        ${makeStat(t("club.statEarn"), cs.effEarn, c.earnLv, c.earnXp, cs.earnNeed, "text-slate-200", "bg-amber-400")}
        ${makeStat(t("club.statInvest"), cs.effInvest, c.investLv, c.investXp, cs.investNeed, "text-slate-200", "bg-sky-400")}
        ${makeStat(t("club.statHold"), cs.effHold, c.holdLv, c.holdXp, cs.holdNeed, "text-slate-200", "bg-emerald-400")}
      </div>

      <!-- Desktop Segmented Sub-Tabs + Synergy Badges -->
      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
        <div class="hidden md:inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0a0c10] border border-white/[0.07]">
          <button onclick="AQ.setAdvSub('life')" class="rpg-btn px-3 py-1.5 rounded-lg border border-transparent text-xs font-semibold ${store.advSubTab === "life" ? "tab-active" : "text-slate-400 hover:text-white"}">${t("club.subLife")}</button>
          <button onclick="AQ.setAdvSub('trade')" class="rpg-btn px-3 py-1.5 rounded-lg border border-transparent text-xs font-semibold ${store.advSubTab === "trade" ? "tab-active" : "text-emerald-400 hover:text-emerald-300"}">${t("club.subTrade")}</button>
          <button onclick="AQ.setAdvSub('skills')" class="rpg-btn px-3 py-1.5 rounded-lg border border-transparent text-xs font-semibold ${store.advSubTab === "skills" ? "tab-active" : "text-slate-400 hover:text-white"}">${t("club.subSkills")} (${c.unlockedSkills.length}/${CLUB_SKILLS.length})</button>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-[11px]">
          <span class="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-slate-300 font-medium">${t("club.assetSyncBadge", { lv: cs.loginRankLv, mult: cs.loginRankMult.toFixed(2) })}</span>
          ${streak.activeToday ? `<span class="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">${t("club.streakBuffBadge")}</span>` : `<button onclick="AQ.openQuickTxModal()" class="rpg-btn px-2.5 py-0.5 rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-slate-200 font-medium">${t("streak.btnLogNow")}</button>`}
        </div>
      </div>
    </div>

    <div id="advBody"></div>`;

  if (store.advSubTab === "life") {
    const loc = c.location || "home";
    const locActions = CLUB_ACTIONS.filter((a) => a.loc === loc);
    const shortSpotNames = {
      ja: { home: "自宅", work: "バイト", cafe: "ラーメン", onsen: "サウナ" },
      en: { home: "Home", work: "Work", cafe: "Ramen", onsen: "Sauna" },
      th: { home: "บ้าน", work: "งาน", cafe: "ราเมน", onsen: "ซาวน่า" }
    };
    const mSpot = shortSpotNames[lang] || shortSpotNames.ja;

    document.getElementById("advBody").innerHTML = `
      <div class="space-y-3 sm:space-y-4">
        <div class="rpg-card p-2.5 sm:p-4 space-y-2.5 sm:space-y-3.5">
          <!-- 4 Clean Spots: Single 4-col row on Mobile so Canvas stays above the fold! -->
          <div class="grid grid-cols-4 gap-1.5 sm:gap-2">
            ${CLUB_LOCATIONS.map((l) => {
              const active = l.id === loc;
              return `<button onclick="AQ.setClubLocation('${l.id}')" ${busy ? "disabled" : ""} class="rpg-btn px-1.5 sm:px-3 py-2 sm:py-2.5 rounded-xl border text-center transition flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 ${
                active
                  ? "bg-white/[0.11] border-white/30 text-white"
                  : "bg-[#0e1118] border-white/[0.06] text-slate-400 hover:text-slate-200 hover:border-white/15"
              }">
                <span class="text-base leading-none">${l.icon}</span>
                <span class="text-[10px] sm:hidden font-bold whitespace-nowrap">${mSpot[l.id] || l.name[lang]}</span>
                <span class="hidden sm:inline text-xs font-semibold truncate">${l.name[lang]}</span>
              </button>`;
            }).join("")}
          </div>

          <!-- Clean Pixel-Art Interactive Room Stage -->
          <div class="relative space-y-1">
            <canvas id="clubCanvas" onclick="AQ.onClubTap(event)" onmousemove="AQ.onClubMove(event)" onmouseleave="AQ.onClubLeave()" class="border border-white/10"></canvas>
            <div class="flex items-center justify-between gap-2">
              <div class="md:hidden flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[10px] py-0.5">
                <span class="px-1.5 py-0.5 rounded border shrink-0 ${cs.daysUntilRent <= 1 ? "bg-amber-500/20 border-amber-400/50 text-amber-200 font-bold" : "bg-white/[0.04] border-white/10 text-slate-300"}">🏠 ${cs.daysUntilRent <= 1 ? t("club.rentTomorrow", { rent: cs.cycleRent.toLocaleString() }) : `家賃あと${cs.daysUntilRent}日`}</span>
                <span class="px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-sky-200 font-semibold shrink-0">${cs.dailyEventObj.icon} ${esc(cs.dailyEventObj.name[lang])}</span>
                ${c.rentArrears ? `<span class="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-200 font-bold shrink-0">⚠️ 滞納中</span>` : ""}
              </div>
              <div class="hidden sm:block text-[11px] text-slate-500 text-right w-full">${t("club.canvasInteractHint")}</div>
            </div>
          </div>

          <!-- Clean Home PC Day-Trade Launch & Home Upgrade Cards -->
          ${
            loc === "home"
              ? `<div class="grid grid-cols-1 lg:grid-cols-2 gap-2">
                  <div class="rpg-sub p-2.5 sm:p-3 flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <div class="text-xs sm:text-sm font-bold text-white truncate">${t("club.tradeTitle")}</div>
                      <div class="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 truncate">${t("club.capitalSourceHint")}</div>
                    </div>
                    <button onclick="AQ.openDayTradePc()" class="rpg-btn px-3.5 py-2 min-h-[38px] rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shrink-0 whitespace-nowrap">${t("club.openPcBtn")}</button>
                  </div>
                  ${
                    cs.nextHomeUpgrade
                      ? (() => {
                          const upProg = Math.min(100, Math.round((cash / cs.nextHomeUpgrade.cost) * 100));
                          return `<div class="rpg-sub p-2.5 sm:p-3 space-y-2">
                            <div class="flex items-center justify-between gap-2.5">
                              <div class="flex items-center gap-2 min-w-0">
                                <img src="./assets/art/pc_home_lv${cs.nextHomeUpgrade.tier + 1}.png?v=32" alt="" class="pixel-art w-12 h-9 sm:w-14 sm:h-10 rounded-lg object-cover border border-white/15 shrink-0" />
                                <div class="min-w-0">
                                  <div class="text-xs font-bold text-white truncate">${cs.nextHomeUpgrade.name[lang]}</div>
                                  <div class="text-[10px] text-slate-400 truncate mt-0.5">${cs.nextHomeUpgrade.perk[lang]}</div>
                                </div>
                              </div>
                              <button onclick="AQ.upgradeHome()" ${busy || cash < cs.nextHomeUpgrade.cost ? "disabled" : ""} class="rpg-btn px-2.5 sm:px-3 py-2 min-h-[36px] rounded-lg text-[11px] sm:text-xs font-bold shrink-0 whitespace-nowrap ${
                                cash >= cs.nextHomeUpgrade.cost
                                  ? "bg-white text-slate-950 hover:bg-slate-200"
                                  : "bg-white/[0.06] border border-white/10 text-slate-400"
                              }">${t("club.homeUpgradeBtn", { cost: cs.nextHomeUpgrade.cost.toLocaleString() })}</button>
                            </div>
                            <div class="flex items-center gap-2 text-[10px] text-slate-500">
                              <div class="flex-1 h-1 bg-white/[0.07] rounded-full overflow-hidden"><div class="h-full bg-emerald-400 rounded-full" style="width:${upProg}%"></div></div>
                              <span class="font-rpg shrink-0">¥${Math.min(cash, cs.nextHomeUpgrade.cost).toLocaleString()} / ¥${cs.nextHomeUpgrade.cost.toLocaleString()} (${upProg}%)</span>
                            </div>
                          </div>`;
                        })()
                      : `<div class="rpg-sub p-2.5 sm:p-3 flex items-center justify-between gap-2">
                          <div class="text-xs font-semibold text-emerald-400">${t("club.homeUpgradeMax")}</div>
                          <span class="text-[11px] text-slate-400">${cs.homeInfo.perk[lang]}</span>
                        </div>`
                  }
                </div>`
              : ""
          }

          <!-- Midnight / Day-End Sleep Required Banner (Never auto-advances!) -->
          ${
            (c.hour || 8) >= 24
              ? `<div class="rounded-xl bg-indigo-500/15 border border-indigo-400/45 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span class="text-xs font-semibold text-indigo-100 leading-snug">${t("club.dayEndBanner")}</span>
                  ${
                    loc !== "home"
                      ? `<button onclick="AQ.setClubLocation('home')" class="rpg-btn px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold shrink-0 whitespace-nowrap">${t("club.goHomeSleepBtn")}</button>`
                      : ""
                  }
                </div>`
              : ""
          }

          <!-- Context Action Cards (2-col compact on mobile so actions are immediately reachable!) -->
          <div class="space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-semibold text-slate-300">${t("club.actionsTitle")}</span>
              ${loc === "home" ? `<span class="text-[11px] font-semibold text-emerald-400">${t("club.divSharesBadge", { n: c.divShares || 0, g: ((c.divShares || 0) * 2500).toLocaleString() })}</span>` : ""}
            </div>
            <div class="grid ${locActions.length === 1 ? "grid-cols-1" : "grid-cols-2"} ${locActions.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"} gap-2 sm:gap-2.5">
              ${locActions
                .map((act) => {
                  const reqOk =
                    !act.reqStat ||
                    (act.reqStat.stat === "earn"
                      ? cs.effEarn
                      : act.reqStat.stat === "invest"
                      ? cs.effInvest
                      : cs.effHold) >= act.reqStat.lv;
                  const lim = getActionDailyRemaining(act, cs);
                  const limitHit = Boolean(lim && lim.rem <= 0);
                  const isOvertime = act.dailyKey === "workShifts" && (cs.daily.workShifts || 0) >= 1 && !limitHit;
                  let baseEn = act.energy;
                  if (isOvertime && baseEn < 0) baseEn = Math.round(baseEn * 1.2);
                  const effEnDelta = baseEn < 0 && streak.activeToday ? Math.round(baseEn * 0.85) : baseEn;
                  const notEnoughTime = !act.isEndDay && ((c.hour || 8) >= 24 || (c.hour || 8) + (act.hours || 0) > 24);
                  const notEnoughEnergy = !act.isEndDay && effEnDelta < 0 && (c.energy || 0) < Math.abs(effEnDelta);
                  const effCost = getEffectiveActionCost(act, cs);
                  const canPay = !effCost || cash >= effCost;
                  const pills = [];
                  if (effCost) pills.push(`<span class="text-rose-400">-¥${effCost.toLocaleString()}</span>`);
                  if (act.cashGain) {
                    let estPay = act.cashGain * (1 + (cs.effEarn - 1) * 0.08);
                    if (cs.dailyEventObj?.id === "work_boom") estPay *= 1.25;
                    pills.push(`<span class="text-emerald-400">+¥${Math.round(estPay).toLocaleString()}+</span>`);
                  }
                  if (act.energy > 0) pills.push(`<span class="text-amber-300">⚡+${act.energy + (act.isEndDay ? (cs.homeInfo?.sleepBonus || 0) : 0)}</span>`);
                  if (act.energy < 0) pills.push(`<span class="text-slate-400">⚡${effEnDelta}</span>`);
                  if (act.hunger > 0) pills.push(`<span class="text-orange-300">🍜+${act.hunger}</span>`);
                  if (act.mood > 0) pills.push(`<span class="text-emerald-300">😊+${act.mood}</span>`);
                  if (act.earnXp) pills.push(`<span class="text-slate-300">💪XP</span>`);
                  if (act.investXp) pills.push(`<span class="text-sky-300">🧠XP</span>`);
                  if (act.holdXp) pills.push(`<span class="text-emerald-300">🛡️XP</span>`);
                  if (act.spGain) pills.push(`<span class="text-slate-200">+${act.spGain}SP</span>`);

                  const topBadge = !reqOk
                    ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-400 whitespace-nowrap">${t("club.needStat", { stat: act.reqStat.stat === "earn" ? "💪" : "🧠", lv: act.reqStat.lv })}</span>`
                    : notEnoughTime
                    ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold whitespace-nowrap">${t("club.timeUpTag")}</span>`
                    : limitHit
                    ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-semibold whitespace-nowrap">${t("club.doneToday")}</span>`
                    : notEnoughEnergy
                    ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-semibold whitespace-nowrap">${t("club.lowEnergyTag")}</span>`
                    : act.isEndDay
                    ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200 font-semibold whitespace-nowrap">${t("club.endDayTag")}</span>`
                    : lim
                    ? `<span class="text-[10px] px-1.5 py-0.5 rounded ${isOvertime ? "bg-amber-500/20 text-amber-300" : "bg-white/[0.06] text-slate-300"} font-semibold whitespace-nowrap">${act.hours}h · ${t("club.remBadge", { r: lim.rem, m: lim.limit })}${isOvertime ? " 残業" : ""}</span>`
                    : `<span class="text-[10px] font-medium text-slate-500 whitespace-nowrap">${act.hours}h</span>`;

                  return `<button onclick="AQ.runClubAction('${act.id}')" ${busy ? "disabled" : ""} class="rpg-btn rpg-sub p-2.5 sm:p-3 text-left flex flex-col justify-between gap-1.5 sm:gap-2 border transition ${
                    !reqOk || limitHit || notEnoughTime || notEnoughEnergy
                      ? "border-white/[0.04] opacity-55 hover:border-amber-400/35"
                      : act.isEndDay
                      ? `border-indigo-400/45 bg-indigo-500/[0.1] hover:border-indigo-300/75 ${(c.hour || 8) >= 24 ? "ring-2 ring-indigo-400/60" : ""}`
                      : !canPay
                      ? "border-rose-500/30 opacity-75 hover:border-rose-400/50"
                      : "border-white/[0.07] hover:border-white/20 hover:bg-white/[0.03]"
                  }">
                    <div class="space-y-1">
                      <div class="flex items-center justify-between gap-1">
                        <span class="text-base sm:text-lg leading-none">${act.icon}</span>
                        ${topBadge}
                      </div>
                      <div class="text-xs font-bold text-white leading-snug">${act.name[lang]}</div>
                      <div class="hidden sm:block text-[11px] text-slate-400 leading-snug">${act.desc[lang]}</div>
                    </div>
                    <div class="flex flex-wrap gap-x-1.5 gap-y-0.5 text-[10px] font-semibold pt-1.5 border-t border-white/[0.06]">${pills.join(" · ")}</div>
                  </button>`;
                })
                .join("")}
            </div>
          </div>
        </div>
      </div>`;
  } else if (store.advSubTab === "trade") {
    // STRATEGIC 15-SEC CANDLESTICK + CROSS-MARKET NEWS DAY-TRADE TERMINAL
    ensureTradeInitialized();
    const curStock = getStock();
    const { pnl: unreal, pct: unrealPct, equity: curVal } = calcUnrealizedPnl();
    const tech = calcTechnicals();
    const activeNews = getActiveNewsForStock(tradeSim.stockId);
    const otherTarget = getOtherStockNewsTarget();
    const anyNews = tradeSim.activeNews;
    const uSign = unreal >= 0 ? "+" : "";
    const hasPos = Boolean(tradeSim.side && tradeSim.shares > 0);
    const sideBadge = tradeSim.side === "long" ? `LONG ${tradeSim.posLeverage}x` : `SHORT ${tradeSim.posLeverage}x`;

    const rsiTag =
      tech.rsi <= 32 ? t("club.rsiOversold") : tech.rsi >= 68 ? t("club.rsiOverbought") : t("club.rsiNeutral");
    const maTxt = tech.maTrend === "bull" ? t("club.maBull") : tech.maTrend === "bear" ? t("club.maBear") : t("club.maFlat");

    let preLeakHtml = `<span class="text-[11px] text-slate-400">${t("club.tradeNextEventIn", { n: Math.max(1, tradeSim.nextEventIn) })}</span>`;
    if (tradeSim.upcomingNews && tradeSim.nextEventIn <= 2) {
      const upStock = TRADE_STOCKS.find((s) => s.id === tradeSim.preLeakStockId);
      const codeLbl = upStock ? upStock.code : "市場全体";
      const dirLbl = tradeSim.preLeakDir > 0 ? t("club.tradePreLeakBull") : t("club.tradePreLeakBear");
      preLeakHtml = `<span class="text-[11px] font-semibold ${tradeSim.preLeakDir > 0 ? "text-emerald-400" : "text-rose-400"}">${t("club.tradePreLeakLbl", {
        acc: cs.signalAccuracy,
        code: codeLbl,
        dir: dirLbl
      })}</span>`;
    }

    document.getElementById("advBody").innerHTML = `
      <div class="space-y-3 sm:space-y-4">
        <div class="rpg-card p-2.5 sm:p-4 space-y-2.5 sm:space-y-3.5">
          <!-- Terminal Header (Compact 1-row on mobile!) -->
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="hidden sm:block">
              <h3 class="font-rpg text-sm sm:text-base text-white font-bold">${t("club.tradeTitle")}</h3>
              <p class="text-[11px] text-slate-400">${t("club.capitalSourceHint")}</p>
            </div>
            <div class="sm:hidden flex items-center gap-2 min-w-0">
              <span id="advGoldValMobile" class="font-rpg text-sm text-white font-bold whitespace-nowrap">💴 ¥${cash.toLocaleString()}</span>
              <span class="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 font-semibold whitespace-nowrap ${(cs.daily.trades || 0) >= cs.dailyLimits.trades ? "text-rose-400" : "text-slate-300"}">💻 ${Math.max(0, cs.dailyLimits.trades - (cs.daily.trades || 0))}/${cs.dailyLimits.trades}</span>
            </div>
            <div class="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button onclick="document.getElementById('dtGuideBox')?.classList.toggle('hidden')" class="rpg-btn px-2 py-1.5 min-h-[34px] rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-300 text-[11px] font-semibold whitespace-nowrap">❓<span class="hidden sm:inline"> ${t("club.tradeGuideToggle").replace(/^❓\s*/, "")}</span></button>
              <span id="dtCandleTimer" class="font-rpg text-[11px] px-2 py-1.5 min-h-[34px] inline-flex items-center rounded-lg bg-white/[0.06] border border-white/10 text-slate-200 font-semibold whitespace-nowrap">${t("club.tradeNextCandleSec", { s: getSecondsToNextCandle() })}</span>
              <button onclick="AQ.skipNextCandle()" class="rpg-btn px-2 sm:px-2.5 py-1.5 min-h-[34px] rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 text-[11px] font-semibold whitespace-nowrap">⏭<span class="hidden sm:inline"> ${t("club.tradeSkipBtn").replace(/^⏭\s*/, "")}</span></button>
              <button onclick="AQ.setAdvSub('life')" class="hidden sm:inline-flex rpg-btn px-2.5 py-1.5 min-h-[34px] items-center rounded-lg bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-slate-200 text-[11px] font-semibold whitespace-nowrap">🏠 自宅へ戻る</button>
            </div>
          </div>

          <div id="dtGuideBox" class="hidden rpg-sub px-3 py-2 text-[11px] text-slate-300 leading-relaxed border-emerald-500/25">
            ${t("club.tradeGuideBody")}
          </div>

          <!-- 6 Classic Instruments: Compact 3x2 grid on Mobile, 6x1 on Desktop -->
          <div class="grid grid-cols-3 lg:grid-cols-6 gap-1.5">
            ${TRADE_STOCKS.map((s) => {
              const sel = s.id === tradeSim.stockId;
              const stockNews = getActiveNewsForStock(s.id);
              const stars = "●".repeat(s.riskLevel);
              return `<button onclick="AQ.selectTradeStock('${s.id}')" class="rpg-btn px-2 py-1.5 sm:p-2.5 rounded-xl border text-left transition ${
                sel
                  ? "bg-white/[0.12] border-white/30 text-white"
                  : stockNews
                  ? stockNews.stockBias > 0
                    ? "bg-emerald-500/[0.08] border-emerald-500/40 text-slate-200"
                    : "bg-rose-500/[0.08] border-rose-500/40 text-slate-200"
                  : "bg-[#0e1118] border-white/[0.06] text-slate-400 hover:text-slate-200 hover:border-white/15"
              }">
                <div class="flex items-center justify-between gap-1 text-[10px]">
                  <span class="font-rpg font-bold truncate ${sel ? "text-emerald-400" : "text-slate-300"}">${s.icon} ${s.code}</span>
                  ${
                    stockNews
                      ? `<span class="px-1 py-0.5 rounded text-[9px] font-bold shrink-0 ${stockNews.stockBias > 0 ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"}">${stockNews.stockBias > 0 ? "📈" : "📉"}<span class="hidden sm:inline">${stockNews.stockBias > 0 ? t("club.badgeBullNews") : t("club.badgeBearNews")}</span></span>`
                      : `<span class="hidden sm:inline text-[8px] text-slate-500 tracking-tighter">${stars}</span>`
                  }
                </div>
                <div class="text-[10px] sm:text-[11px] font-semibold text-white truncate mt-0.5">${s.name[lang]}</div>
                <div class="hidden sm:block text-[9px] text-slate-500 truncate">${s.tag[lang]}</div>
              </button>`;
            }).join("")}
          </div>

          <!-- Compact Strategic News + RSI Strip -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-2">
            <div class="lg:col-span-7 rpg-sub px-3 py-2 sm:p-3 border ${
              activeNews
                ? activeNews.stockBias > 0
                  ? "border-emerald-500/35 bg-emerald-500/[0.04]"
                  : "border-rose-500/35 bg-rose-500/[0.04]"
                : "border-white/[0.06]"
            }">
              <div class="flex items-center justify-between gap-2 mb-0.5">
                <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">📰 NEWS</span>
                ${
                  activeNews
                    ? `<span id="dtNewsBadge" class="text-[10px] px-2 py-0.5 rounded-full font-bold whitespace-nowrap ${
                        activeNews.stockBias > 0 ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                      }">${activeNews.stockBias > 0 ? "📈 LONG有利" : "📉 SHORT有利"} · ${t("club.tradeNewsRem", { n: activeNews.remaining })}</span>`
                    : otherTarget
                    ? `<button onclick="AQ.selectTradeStock('${otherTarget.stockId}')" class="rpg-btn text-[10px] px-2 py-0.5 rounded-full font-bold whitespace-nowrap ${
                        otherTarget.bias > 0 ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35" : "bg-rose-500/20 text-rose-300 border border-rose-500/35"
                      }">${otherTarget.icon} ${t("club.tradeJumpStockBtn", { code: otherTarget.code })}</button>`
                    : `<span class="text-[10px] text-slate-500">待機中</span>`
                }
              </div>
              <div id="dtNewsBanner" class="text-xs sm:text-sm font-bold text-white leading-snug">
                ${esc(activeNews ? activeNews[lang] || activeNews.ja : anyNews ? t("club.tradeOtherStockNews", { msg: anyNews[lang] || anyNews.ja }) : t("club.tradeNewsWait"))}
              </div>
              <div id="dtNewsTip" class="text-[10px] sm:text-[11px] font-semibold mt-0.5 ${
                activeNews ? (activeNews.stockBias > 0 ? "text-emerald-400" : "text-rose-400") : "text-slate-400"
              }">
                ${
                  activeNews
                    ? `${activeNews.tip?.[lang] || activeNews.tip?.ja || ""} · ${activeNews.remaining <= 1 ? t("club.tradeNewsFading") : t("club.tradeNewsRem", { n: activeNews.remaining })}`
                    : t("club.tradeNextEventIn", { n: Math.max(1, tradeSim.nextEventIn) })
                }
              </div>
            </div>

            <div class="lg:col-span-5 rpg-sub px-3 py-2 sm:p-3 flex flex-col justify-between gap-1">
              <div class="flex flex-wrap items-center justify-between gap-1.5">
                <span id="dtRsiVal" class="font-rpg text-xs font-bold ${
                  tech.rsi <= 32 ? "text-emerald-400" : tech.rsi >= 68 ? "text-rose-400" : "text-slate-300"
                }">RSI ${tech.rsi} (${rsiTag})</span>
                <span class="text-[10px] sm:text-[11px] font-semibold text-slate-300 whitespace-nowrap">${maTxt}</span>
              </div>
              <div class="pt-1 border-t border-white/[0.06] text-left leading-snug">${preLeakHtml}</div>
            </div>
          </div>

          <!-- LIVE 15-SEC CANDLESTICK CHART CANVAS (Tall & Readable on Mobile!) -->
          <div class="relative rounded-xl overflow-hidden border border-white/10 bg-[#0d1017]">
            <canvas id="tradeCanvas" class="w-full block"></canvas>
          </div>

          <!-- LIVE POSITION & ORDER EXECUTION PANEL (Thumb-Friendly Touch Targets!) -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-3 items-stretch">
            <div class="lg:col-span-6 rpg-sub p-3 sm:p-3.5 flex flex-col justify-between gap-2">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <div class="text-[10px] text-slate-500">LIVE PRICE / ${t("club.cashLbl")}</div>
                  <div class="flex items-baseline gap-2.5 mt-0.5">
                    <span id="dtPriceVal" class="font-rpg text-xl sm:text-2xl font-bold text-emerald-400">${fmtStockPrice(tradeSim.price, curStock)}</span>
                    <span id="dtCapitalVal" class="font-rpg text-xs sm:text-sm font-semibold text-slate-300">💴 ¥${cash.toLocaleString()}</span>
                  </div>
                </div>
                <div class="text-right">
                  <div class="text-[10px] text-slate-500">${t("club.tradeUnrealized")}</div>
                  <div id="dtUnrealized" class="font-rpg text-base sm:text-lg font-bold mt-0.5 ${hasPos ? (unreal >= 0 ? "text-emerald-400" : "text-rose-400") : "text-slate-500"}">
                    ${hasPos ? `${unreal >= 0 ? "+" : "-"}¥${Math.abs(unreal).toLocaleString()} (${uSign}${unrealPct.toFixed(1)}%)` : "—"}
                  </div>
                </div>
              </div>
              <div id="dtPosInfo" class="text-xs font-medium text-slate-200 bg-[#0a0c10] rounded-lg px-2.5 py-1.5 border border-white/[0.06]">
                ${
                  hasPos
                    ? `${sideBadge} · ${t("club.tradePosInfo", { shares: tradeSim.shares < 1 ? tradeSim.shares.toFixed(3) : tradeSim.shares.toFixed(2), avg: fmtStockPrice(tradeSim.avgCost, curStock), val: curVal.toLocaleString() })}`
                    : t("club.tradePosNone")
                }
              </div>
              <div class="flex flex-wrap items-center justify-between text-[11px] text-slate-500 gap-1">
                <span>${t("club.tradeRealized")}: <strong class="${tradePnlCol}">${tradePnlSign}¥${Math.abs(c.tradeProfit || 0).toLocaleString()}</strong></span>
                <span class="${(cs.daily.trades || 0) >= cs.dailyLimits.trades ? "text-rose-400 font-bold" : "text-slate-300 font-semibold"}">💻 ${t("club.tradeRemEntries", { r: Math.max(0, cs.dailyLimits.trades - (cs.daily.trades || 0)), m: cs.dailyLimits.trades })}</span>
              </div>
              <div class="text-[10px] text-slate-500">${t("club.tradeWinRate", { w: c.tradeWins || 0, n: c.tradeCount || 0 })} · +${cs.profitBonusPct}% · -${cs.lossGuardPct}% Guard · ${t("club.tradeEntryCostNote")}</div>
            </div>

            <div class="lg:col-span-6 rpg-sub p-3 sm:p-3.5 flex flex-col justify-between gap-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-1">
                  <span class="text-[10px] text-slate-500 mr-0.5">${t("club.tradeSizeLbl")}</span>
                  ${[25, 50, 100]
                    .map(
                      (p) =>
                        `<button onclick="AQ.setTradeSize(${p})" class="rpg-btn tap-chip px-2.5 rounded-lg text-xs font-semibold border ${
                          tradeSim.sizePct === p ? "bg-white text-slate-950 border-white" : "bg-white/[0.05] text-slate-300 border-white/10"
                        }">${p}%</button>`
                    )
                    .join("")}
                </div>
                <div class="flex items-center gap-1">
                  <span class="text-[10px] text-slate-500 mr-0.5">${t("club.tradeLevLbl")}</span>
                  ${[1, 2, 3]
                    .map(
                      (lv) =>
                        `<button onclick="AQ.setTradeLeverage(${lv})" ${hasPos ? "disabled" : ""} class="rpg-btn tap-chip px-2.5 rounded-lg text-xs font-semibold border ${
                          tradeSim.leverage === lv ? "bg-white text-slate-950 border-white" : "bg-white/[0.05] text-slate-300 border-white/10"
                        }">${lv}x</button>`
                    )
                    .join("")}
                </div>
                <div class="flex items-center gap-1">
                  ${[
                    { v: 1, lbl: "1x" },
                    { v: 2, lbl: "2x" },
                    { v: 4, lbl: "4x" }
                  ]
                    .map(
                      (sp) =>
                        `<button onclick="AQ.setTradeSpeed(${sp.v})" class="rpg-btn tap-chip px-2.5 rounded-lg text-xs font-semibold border ${
                          tradeSim.speed === sp.v ? "bg-white text-slate-950 border-white" : "bg-white/[0.05] text-slate-300 border-white/10"
                        }">${sp.lbl}</button>`
                    )
                    .join("")}
                  <button onclick="AQ.toggleTradeRunning()" class="rpg-btn tap-chip px-3 rounded-lg text-xs font-semibold border bg-white/[0.05] border-white/10 text-slate-200">${tradeSim.running ? "⏸" : "▶"}</button>
                </div>
              </div>

              ${
                !hasPos
                  ? `<div class="grid grid-cols-2 gap-2">
                      <button onclick="AQ.buyTradeStock()" ${cash < 5000 || (cs.daily.trades || 0) >= cs.dailyLimits.trades || c.rentArrears ? "disabled" : ""} class="rpg-btn py-3.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm">${t("club.tradeBuyBtn")} (${tradeSim.sizePct}% · ${tradeSim.leverage}x)</button>
                      <button onclick="AQ.shortTradeStock()" ${cash < 5000 || (cs.daily.trades || 0) >= cs.dailyLimits.trades || c.rentArrears ? "disabled" : ""} class="rpg-btn py-3.5 px-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-xs sm:text-sm">${t("club.tradeShortBtn")} (${tradeSim.sizePct}% · ${tradeSim.leverage}x)</button>
                    </div>`
                  : `<div class="grid grid-cols-3 gap-2">
                      <button onclick="${tradeSim.side === "long" ? "AQ.buyTradeStock()" : "AQ.shortTradeStock()"}" ${cash < 5000 || c.rentArrears ? "disabled" : ""} class="rpg-btn py-3.5 px-2 rounded-xl ${
                        tradeSim.side === "long" ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950" : "bg-indigo-500 hover:bg-indigo-400 text-white"
                      } font-bold text-xs">${tradeSim.side === "long" ? t("club.tradeBuyMoreBtn") : t("club.tradeShortMoreBtn")}</button>
                      <button onclick="AQ.sellTradeStock(0.5)" class="rpg-btn py-3.5 px-2 rounded-xl bg-white/[0.12] hover:bg-white/[0.18] text-white font-bold text-xs">${t("club.tradeSellHalfBtn")}</button>
                      <button onclick="AQ.sellTradeStock(1.0)" class="rpg-btn py-3.5 px-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs">${t("club.tradeSellAllBtn")}</button>
                    </div>`
              }
            </div>
          </div>

          ${
            tradeSim.recentTrades.length
              ? `<div class="rpg-sub p-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span class="text-slate-500 font-semibold shrink-0 mr-1">${t("club.tradeRecentTitle")}:</span>
                  ${tradeSim.recentTrades
                    .map(
                      (rt) =>
                        `<span class="px-2 py-0.5 rounded-md bg-[#0a0c10] border ${rt.pnl >= 0 ? "border-emerald-500/30 text-emerald-400" : "border-rose-500/30 text-rose-400"} font-rpg font-semibold">${rt.icon} ${rt.code} ${rt.side === "long" ? "L" : "S"}${rt.lev}x ${rt.pnl >= 0 ? "+" : "-"}¥${Math.abs(rt.pnl).toLocaleString()} (${rt.pct >= 0 ? "+" : ""}${rt.pct}%)</span>`
                    )
                    .join("")}
                </div>`
              : ""
          }
        </div>
      </div>`;
  } else {
    // CLEAN PASSIVE INVESTOR SKILL TREE & RISING MILESTONES SUB-TAB
    const branches = [
      { id: "income", title: t("club.branchIncome"), accent: "text-emerald-400" },
      { id: "index", title: t("club.branchIndex"), accent: "text-sky-400" },
      { id: "growth", title: t("club.branchGrowth"), accent: "text-slate-200" }
    ];
    const unlockedSet = new Set(c.unlockedSkills || []);
    const tierNames = t("town.surfaceTiers");

    document.getElementById("advBody").innerHTML = `
      <div class="space-y-4">
        <div class="rpg-card p-4 sm:p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="font-rpg text-base font-bold text-white">${t("club.skillTreeTitle")}</h3>
              <p class="text-xs text-slate-400 mt-0.5">${t("club.skillTreeSub")}</p>
            </div>
            <div class="px-3 py-1 rounded-lg bg-white/[0.07] border border-white/10 font-rpg text-sm font-bold text-white">✨ ${c.sp} SP</div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-3">
            ${branches
              .map((br) => {
                const list = CLUB_SKILLS.filter((s) => s.branch === br.id);
                return `<div class="rpg-sub p-3.5 space-y-2.5">
                  <h4 class="font-rpg text-sm font-bold ${br.accent}">${br.title}</h4>
                  <div class="space-y-2">
                    ${list
                      .map((sk) => {
                        const isUnl = unlockedSet.has(sk.id);
                        return `<div class="p-2.5 rounded-lg bg-[#0a0c10] border ${isUnl ? "border-emerald-500/40 bg-emerald-500/[0.06]" : "border-white/[0.06]"} space-y-1.5">
                          <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-semibold text-white">${sk.icon} ${sk.name[lang]}</span>
                            ${
                              isUnl
                                ? `<span class="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 text-[10px] font-bold">${t("club.unlockedBadge")}</span>`
                                : `<button onclick="AQ.unlockClubSkill('${sk.id}')" class="rpg-btn px-2 py-0.5 rounded-md text-[10px] font-bold ${c.sp >= sk.spCost ? "bg-emerald-500 text-slate-950" : "bg-white/[0.06] text-slate-500"}">${t("club.unlockSkillBtn", { sp: sk.spCost })}</button>`
                            }
                          </div>
                          <p class="text-[11px] text-slate-400 leading-snug">${sk.desc[lang]}</p>
                        </div>`;
                      })
                      .join("")}
                  </div>
                </div>`;
              })
              .join("")}
          </div>
        </div>

        <!-- Investor Career Ranks & 3-Stage Home Evolution Gallery -->
        <div class="rpg-card p-4 sm:p-5 space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="font-rpg text-sm font-bold text-white">${t("club.milestoneGalleryTitle")} <span class="ml-1.5 text-xs font-semibold text-emerald-400">RANK ${cs.investorRank.tier} · ¥${cs.careerScore.toLocaleString()}</span></h3>
              <p class="text-[11px] text-slate-400 mt-0.5">${t("club.rankPureHint")}</p>
            </div>
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs font-semibold text-emerald-400">${
                cs.nextRank
                  ? t("club.nextRankLbl", { name: cs.nextRank.name[lang], rem: Math.max(0, cs.nextRank.reqScore - cs.careerScore).toLocaleString() })
                  : "👑 MAX INVESTOR RANK"
              }</span>
              <button onclick="AQ.resetMiniGame()" class="rpg-btn px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/40 text-[11px] font-semibold text-slate-300 hover:text-rose-200">${t("club.resetMiniBtn")}</button>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            ${INVESTOR_RANKS.map((rk) => {
              const reached = cs.careerScore >= rk.reqScore;
              const isCur = cs.investorRank.tier === rk.tier;
              return `<div class="rpg-sub p-2.5 border ${isCur ? "border-emerald-500/50 bg-emerald-500/[0.07]" : reached ? "border-white/15" : "opacity-45"}">
                <div class="flex items-center justify-between text-[10px]">
                  <span class="font-semibold text-slate-500">RANK ${rk.tier}</span>
                  <span>${reached ? "✅" : "🔒"}</span>
                </div>
                <div class="text-xs font-bold text-white mt-0.5 truncate">${rk.icon} ${rk.name[lang]}</div>
                <div class="text-[10px] text-slate-400 font-rpg">¥${rk.reqScore.toLocaleString()}</div>
              </div>`;
            }).join("")}
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            ${HOME_UPGRADES.map((hu, idx) => {
              const img = `pc_home_lv${idx + 1}.png`;
              const unlocked = idx <= cs.homeTier;
              const isCur = idx === cs.homeTier;
              const label = Array.isArray(tierNames) && tierNames[idx] ? tierNames[idx] : `Stage ${idx + 1}: ${hu.name[lang]}`;
              const costSub = hu.cost > 0 ? `¥${hu.cost.toLocaleString()}` : t("club.homeStartFree");
              return `<div class="rpg-sub overflow-hidden border ${isCur ? "border-emerald-500/50 bg-emerald-500/[0.04]" : unlocked ? "border-white/15" : "border-white/[0.06] opacity-55"}">
                <img src="./assets/art/${img}?v=32" alt="${esc(label)}" class="pixel-art w-full h-32 object-cover ${unlocked ? "" : "grayscale brightness-50"}" />
                <div class="p-2.5 space-y-1">
                  <div class="flex items-center justify-between gap-2">
                    <div class="text-[11px] font-bold ${unlocked ? "text-white" : "text-slate-400"} truncate">${unlocked ? "✅" : "🔒"} ${esc(label)}</div>
                    <span class="text-[10px] font-rpg ${unlocked ? "text-emerald-400" : "text-slate-400"} shrink-0">${esc(costSub)}</span>
                  </div>
                  <div class="text-[10px] text-slate-400 truncate">${esc(hu.perk[lang])}</div>
                </div>
              </div>`;
            }).join("")}
          </div>
        </div>
      </div>`;
  }
}

// =========================================================================
// TAB 5: 🍺 ギルド酒場 ＆ 🏆 クエスト＆設定
// =========================================================================
export function renderQuests() {
  const st = getStats();
  const state = store.state;

  document.getElementById("tab-quests").innerHTML = `
    <div class="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[#0a0c10] border border-white/[0.07]">
      <button onclick="AQ.setQuestsSub('quests')" class="rpg-btn px-3 py-1.5 rounded-lg border border-transparent text-xs font-semibold ${store.questsSubTab === "quests" ? "tab-active" : "text-slate-400 hover:text-white"}">${t("guild.subQuests")}</button>
      <button onclick="AQ.setQuestsSub('tavern')" class="rpg-btn px-3 py-1.5 rounded-lg border border-transparent text-xs font-semibold ${store.questsSubTab === "tavern" ? "tab-active" : "text-slate-400 hover:text-white"}">${t("guild.subTavern")} (${state.guildFriends.length + 1})</button>
    </div>
    <div id="questsBody" class="space-y-4"></div>`;

  if (store.questsSubTab === "tavern") {
    renderGuildTavern("questsBody", t);
    return;
  }

  const lang = state.lang || "ja";
  const mLabels = {
    ja: {
      log: `今月の記帳 ${st.monthTx.length} / 3件`,
      rate: `貯蓄・投資率 ${st.savingsRate.toFixed(1)}% / 20%`,
      cf: `今月の黒字収支 ${fmtMoney(st.mCashflow)}`
    },
    en: {
      log: `Monthly logs: ${st.monthTx.length} / 3`,
      rate: `Savings rate: ${st.savingsRate.toFixed(1)}% / 20%`,
      cf: `Monthly cashflow: ${fmtMoney(st.mCashflow)}`
    },
    th: {
      log: `บันทึกเดือนนี้ ${st.monthTx.length} / 3 รายการ`,
      rate: `อัตราออม/ลงทุน ${st.savingsRate.toFixed(1)}% / 20%`,
      cf: `กระแสเงินสดเดือนนี้ ${fmtMoney(st.mCashflow)}`
    }
  }[lang] || {
    log: `今月の記帳 ${st.monthTx.length} / 3件`,
    rate: `貯蓄・投資率 ${st.savingsRate.toFixed(1)}% / 20%`,
    cf: `今月の黒字収支 ${fmtMoney(st.mCashflow)}`
  };

  const missions = [
    { done: st.monthTx.length >= 3, label: `📝 ${mLabels.log}` },
    { done: st.savingsRate >= 20 && (st.mIncome > 0 || st.mInvest > 0), label: `🔥 ${mLabels.rate}` },
    { done: st.mCashflow > 0, label: `💰 ${mLabels.cf}` }
  ];

  const appSettingsTitle = lang === "en" ? "⚙️ App Settings (Language / Audio)" : lang === "th" ? "⚙️ ตั้งค่าแอป (ภาษา / เสียง)" : "⚙️ アプリ設定（言語・サウンド）";

  document.getElementById("questsBody").innerHTML = `
    <!-- Mobile & General App Settings Card (Language, BGM, SFX, Privacy) -->
    <div class="rpg-card p-4 sm:p-5 space-y-3">
      <h2 class="font-rpg text-base font-bold text-white">${appSettingsTitle}</h2>
      <div class="flex flex-wrap items-center justify-between gap-2.5">
        <div class="inline-flex rounded-xl bg-[#0a0c10] border border-white/10 p-1 gap-1">
          <button onclick="AQ.setLang('ja')" class="rpg-btn px-3 py-1.5 rounded-lg text-xs font-semibold ${state.lang === "ja" ? "bg-white text-slate-950 font-bold" : "text-slate-400"}">🇯🇵 日本語</button>
          <button onclick="AQ.setLang('th')" class="rpg-btn px-3 py-1.5 rounded-lg text-xs font-semibold ${state.lang === "th" ? "bg-white text-slate-950 font-bold" : "text-slate-400"}">🇹🇭 ไทย</button>
          <button onclick="AQ.setLang('en')" class="rpg-btn px-3 py-1.5 rounded-lg text-xs font-semibold ${state.lang === "en" ? "bg-white text-slate-950 font-bold" : "text-slate-400"}">🇺🇸 EN</button>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button onclick="AQ.toggleBgm()" class="rpg-btn tap-chip px-3 rounded-lg border text-xs font-semibold ${state.bgm ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300" : "bg-white/[0.05] border-white/10 text-slate-300"}">${state.bgm ? t("audio.bgmOn") : t("audio.bgmOff")}</button>
          <button onclick="AQ.toggleSound()" class="rpg-btn tap-chip px-3 rounded-lg border text-xs font-semibold ${state.sound ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300" : "bg-white/[0.05] border-white/10 text-slate-300"}">${state.sound ? t("audio.sfxOn") : t("audio.sfxOff")}</button>
        </div>
      </div>
    </div>

    <div class="rpg-card-gold p-4 sm:p-5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="font-rpg text-base font-bold text-white">${t("cloud.title")}</h2><p class="text-xs text-slate-400 mt-0.5">${t("cloud.desc")}</p></div>
        <button onclick="AQ.openCloudModal()" class="rpg-btn px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs">${cloud.user ? "⚙️ " + (cloud.unlocked ? t("cloud.statusSynced") : t("cloud.statusLocked")) : t("cloud.loginGoogle")}</button>
      </div>
      ${
        cloud.user
          ? `<div class="rpg-sub p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span class="text-emerald-400">✅ ${esc(cloud.user.email)} (${cloud.unlocked ? "🔓 E2EE Active" : "🔒 " + t("cloud.statusLocked")})</span>
        <div class="flex gap-2">
          ${cloud.unlocked ? `<button onclick="AQ.uploadCloudData(true)" class="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold">${t("cloud.saveNow")}</button><button onclick="AQ.manualLoadCloud()" class="px-2.5 py-1 rounded-lg bg-white/[0.08] text-white font-semibold">${t("cloud.loadNow")}</button>` : ""}
          <button onclick="AQ.logoutCloud()" class="px-2.5 py-1 rounded-lg bg-white/[0.06] text-slate-300 font-semibold">${t("cloud.logout")}</button>
        </div>
      </div>`
          : ""
      }
    </div>

    <div class="rpg-card p-4 sm:p-5">
      <h2 class="font-rpg text-base font-bold text-white mb-3">${t("quests.missions")}</h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        ${missions.map((m) => `<div class="rpg-sub p-3 flex justify-between items-center text-xs ${m.done ? "border-emerald-500/40" : ""}"><span class="font-semibold text-slate-200">${m.done ? "✅" : "⬜"} ${m.label}</span><span class="font-rpg ${m.done ? "text-emerald-400" : "text-slate-500"}">${m.done ? t("common.clear") : t("common.active")}</span></div>`).join("")}
      </div>
    </div>

    <div class="rpg-card p-4 sm:p-5">
      <div class="flex justify-between items-center mb-3"><h2 class="font-rpg text-base font-bold text-white">${t("quests.trophies")}</h2><span class="font-rpg text-xs text-emerald-400 font-semibold">${state.unlockedTrophies.length} / ${TROPHIES.length}</span></div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        ${TROPHIES.map((tr) => {
          const ok = state.unlockedTrophies.includes(tr.id);
          return `<div class="p-3 rounded-xl border flex items-center gap-3 ${ok ? "trophy-unlocked" : "border-white/[0.06] bg-[#0e1118] opacity-50"}"><span class="text-2xl ${ok ? "" : "grayscale"}">${tr.icon}</span><div><div class="text-xs font-bold ${ok ? "text-white" : "text-slate-400"}">${tr.name[state.lang]}</div><div class="text-[10px] text-slate-400">${tr.desc[state.lang]}</div></div></div>`;
        }).join("")}
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="rpg-card p-4 space-y-3">
        <h2 class="font-rpg text-base font-bold text-white">${t("quests.profileTitle")}</h2>
        <form onsubmit="AQ.saveProfile(event)" class="space-y-2.5">
          <div><label class="block text-xs text-slate-400 mb-1">${t("quests.heroName")}</label><input id="pfName" value="${esc(state.heroName)}" class="w-full rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-white" /></div>
          <div><label class="block text-xs text-slate-400 mb-1">${t("quests.monthTarget")}</label><input id="pfExp" type="number" step="10000" value="${state.monthlyBudgetTarget}" class="w-full rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs font-bold text-white" /></div>
          <button type="submit" class="w-full rpg-btn py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs">${t("quests.saveProf")}</button>
        </form>
      </div>
      <div class="rpg-card p-4 flex flex-col justify-between space-y-3">
        <div>
          <h2 class="font-rpg text-base font-bold text-rose-400">${t("quests.dangerTitle")}</h2>
          <p class="text-xs text-slate-400 mt-1">${t("quests.resetConfirm")}</p>
        </div>
        <button onclick="AQ.confirmReset()" class="rpg-btn w-full py-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-xs font-bold text-rose-300">${t("quests.resetBtn")}</button>
      </div>
    </div>`;
}

// =========================================================================
// QUICK TX MODAL PRESET BAR & PAYER PILLS RENDERER
// =========================================================================
export function renderQuickTxPresetsUI() {
  const wrap = document.getElementById("qtxPresetWrap");
  if (!wrap) return;
  const state = store.state;
  const editing = store.editingPresets;

  wrap.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-1.5 mb-2">
      <span class="text-[11px] font-semibold text-slate-300 whitespace-nowrap">${t("budget.presetBarTitle")}</span>
      <div class="flex items-center gap-2 shrink-0">
        <label class="inline-flex items-center gap-1 text-[10px] text-slate-400 cursor-pointer whitespace-nowrap">
          <input type="checkbox" ${state.quickPresetInstant ? "checked" : ""} onchange="AQ.togglePresetInstant(this.checked)" class="accent-emerald-500" />
          <span>${t("budget.presetInstant")}</span>
        </label>
        <button type="button" onclick="AQ.toggleEditPresets()" class="text-[10px] px-2.5 py-1 rounded bg-white/[0.06] border border-white/10 text-slate-200 font-semibold whitespace-nowrap">${editing ? t("budget.presetDoneBtn") : t("budget.presetEditBtn")}</button>
      </div>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
      ${state.quickPresets
        .map(
          (p) => `
        <div class="relative">
          <button type="button" onclick="AQ.applyQuickPreset('${p.id}')" class="w-full rpg-btn rpg-sub px-2 py-1.5 text-left hover:border-white/20 flex items-center gap-1.5">
            <span class="text-sm shrink-0">${esc(p.icon || "⚡")}</span>
            <div class="min-w-0 flex-1">
              <div class="text-[11px] font-semibold text-white truncate">${esc(p.label)}</div>
              <div class="text-[10px] font-rpg ${p.type === "invest" || p.type === "saving" ? "text-emerald-400" : "text-slate-300"}">${fmtMoney(p.amount)}</div>
            </div>
          </button>
          ${editing ? `<button type="button" onclick="AQ.deleteQuickPreset('${p.id}')" class="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow">✕</button>` : ""}
        </div>`
        )
        .join("")}
    </div>
    ${
      editing
        ? `<div class="mt-2.5 p-2.5 rounded-lg bg-[#0a0c10] border border-white/15 space-y-2">
            <div class="text-[11px] font-semibold text-emerald-400">${t("budget.presetAddTitle")}</div>
            <div class="grid grid-cols-4 gap-1.5">
              <input id="npIcon" value="⚡" maxlength="2" class="rounded bg-[#13161f] border border-white/10 px-2 py-1 text-center text-xs text-white" />
              <input id="npLabel" placeholder="${t("budget.presetNamePh")}" class="col-span-3 rounded bg-[#13161f] border border-white/10 px-2 py-1 text-xs text-white" />
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <select id="npType" class="rounded bg-[#13161f] border border-white/10 px-1.5 py-1 text-[11px] text-white">
                <option value="expense">${t("budget.types.expense")}</option>
                <option value="invest">${t("budget.types.invest")}</option>
                <option value="saving">${t("budget.types.saving")}</option>
                <option value="income">${t("budget.types.income")}</option>
              </select>
              <input id="npAmt" type="number" min="1" placeholder="${t("budget.amountPh")}" class="rounded bg-[#13161f] border border-white/10 px-2 py-1 text-xs text-white" />
              <select id="npPayer" class="rounded bg-[#13161f] border border-white/10 px-1.5 py-1 text-[11px] text-white">
                <option value="shared">${t("payers.shared")}</option>
                <option value="self">${t("payers.self")}</option>
                <option value="spouse">${t("payers.spouse")}</option>
              </select>
            </div>
            <button type="button" onclick="AQ.addQuickPreset()" class="w-full rpg-btn py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold">${t("budget.presetAddBtn")}</button>
          </div>`
        : ""
    }
  `;

  const pills = document.getElementById("qtxPayerPills");
  if (pills) {
    pills.innerHTML = ["self", "spouse", "shared"]
      .map(
        (p) =>
          `<button type="button" onclick="AQ.setQuickTxPayer('${p}')" class="rpg-btn flex-1 py-1.5 rounded-lg border border-white/10 bg-[#0a0c10] text-xs font-semibold text-slate-400 ${
            store.quickTxPayer === p ? "payer-pill-active" : ""
          }">${t("payers." + p)}</button>`
      )
      .join("");
  }
  const syncWrap = document.getElementById("qtxSyncCashWrap");
  if (syncWrap) {
    syncWrap.innerHTML = `<label class="inline-flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer select-none">
      <input type="checkbox" ${state.syncSavingToCash ? "checked" : ""} onchange="AQ.toggleSyncSavingToCash(this.checked)" class="accent-violet-500 w-4 h-4" />
      <span>${t("budget.syncCashChk")}</span>
    </label>`;
  }
}

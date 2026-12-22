// =========================================================================
// UI RENDERING ENGINE (ALL TABS, MODALS, CHARTS, MONSTER DEX, PAYER TAGS)
// =========================================================================

import {
  DIVIDEND_MILESTONES,
  EGGS,
  HERO_PASSIVES,
  HERO_SPELLS,
  HERO_STAGE_THRESHOLDS,
  MONSTERS,
  RARITY_META,
  ROGUE_CARDS,
  TROPHIES,
  TX_CATS
} from "./data.js";
import {
  store,
  getStats,
  getMergedPresets,
  getMonsterStats,
  hasRealDivSchedule,
  calcAssetAnnualDividend,
  calcOfflineChestReward,
  findMarketItemForAsset,
  getAssetMetrics,
  isAssetTaxable,
  getStatPointSummary,
  fmtMoney,
  esc
} from "./state.js";
import { cloud, updateCloudBadge } from "./firebase.js";
import { drawPortraitCanvas, drawPixelMonster } from "./sprites.js";
import { px, getPartyPower, resetPixelRun, renderBattleLogLive } from "./dungeon.js";
import { renderFutureSimulator } from "./simulator.js";
import { renderGuildTavern, stopTavernLoop } from "./guild.js";

let tFn = (k) => k;
export function setUITranslator(fn) {
  tFn = fn;
}
const t = (k, p) => tFn(k, p);

export function updateHeaderAndNav() {
  const st = getStats();
  document.getElementById("hdrLvBadge").textContent = `Lv.${st.lv}`;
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
    bgmBtn.className = `rpg-btn px-1.5 py-1.5 rounded-lg border text-xs ${
      store.state.bgm
        ? "bg-amber-500/25 border-amber-400 text-amber-200"
        : "bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-400"
    }`;
  }

  ["ja", "th", "en"].forEach((l) => {
    const b = document.getElementById(`langBtn-${l}`);
    if (b) {
      b.className = `px-1.5 py-0.5 rounded transition ${
        store.state.lang === l ? "bg-amber-500 text-slate-950" : "text-slate-400 hover:text-white"
      }`;
    }
  });

  const icons = { dashboard: "🏰", budget: "📝", assets: "💎", adventure: "⚔️", quests: "🍺" };
  document.querySelectorAll("#desktopNav .nav-btn").forEach((btn) => {
    const k = btn.dataset.tab;
    btn.textContent = `${icons[k]} ${t("nav." + k)}`;
    btn.classList.toggle("tab-active", k === store.currentTab);
  });
  document.querySelectorAll("#mobileNav .nav-btn").forEach((btn) => {
    const k = btn.dataset.tab;
    btn.innerHTML = `<span class="text-base">${icons[k]}</span><span class="truncate max-w-full">${t("nav." + k)}</span>`;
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
  document.getElementById("tutName").value = store.state.heroName || "冒険者";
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

  document.getElementById("tab-dashboard").innerHTML = `
    <div class="rpg-card-gold p-4 sm:p-5">
      <div class="flex flex-col md:flex-row items-center gap-5">
        <div class="flex flex-col items-center shrink-0">
          <canvas id="heroPortraitCanvas" width="96" height="96" class="pixel-art w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-2 border-amber-400/70 shadow-lg"></canvas>
          <span class="font-rpg text-xs px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400 text-amber-200 mt-2">${t("jobs")[st.stage]}</span>
          <span class="text-[10px] text-slate-400 mt-1">🗡️ ${t("equips")[st.stage]}</span>
        </div>
        <div class="flex-1 w-full space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="font-rpg text-xl sm:text-2xl font-bold text-amber-300">Lv.${st.lv}</span>
              <span class="text-lg sm:text-xl font-bold text-white">${esc(state.heroName)}</span>
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button onclick="AQ.toggleTaxMode()" class="rpg-btn px-2.5 py-1.5 rounded-lg border text-xs font-bold ${state.taxMode ? "bg-emerald-900/70 border-emerald-400 text-emerald-200" : "bg-slate-800 border-slate-600 text-slate-300"}">${state.taxMode ? t("tax.net") : t("tax.gross")}</button>
              <button onclick="AQ.openFuturePreview()" class="rpg-btn px-2.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold">${t("dash.timeMachineJump")}</button>
              <button onclick="AQ.snapshotAssets(true)" class="rpg-btn px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold">${t("dash.snapshot")}</button>
              <button onclick="AQ.downloadStatusCard()" class="rpg-btn px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold">${t("dash.cardBtn")}</button>
            </div>
          </div>
          <div>
            <div class="flex justify-between text-xs mb-1"><span class="font-rpg text-amber-300">${t("dash.nextLv")}</span><span class="font-rpg text-slate-300">${fmtMoney(st.nextLvRem)}</span></div>
            <div class="w-full h-3 bg-slate-900 rounded-full border border-amber-500/40 overflow-hidden p-0.5"><div class="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400" style="width:${st.lvProg}%"></div></div>
            <div class="text-[10px] text-amber-200/80 mt-1 text-right">${nextStageReq ? t("dash.nextStageLbl", { job: t("jobs")[nextStageIdx], rem: fmtMoney(nextStageRem) }) : t("dash.maxStageLbl")}</div>
          </div>
          <div class="rpg-sub p-3">
            <div class="flex items-center justify-between text-xs mb-1.5">
              <div class="flex items-center gap-1.5"><span class="px-1.5 py-0.5 rounded bg-rose-600 text-white font-rpg text-[10px]">BOSS</span><span class="font-bold text-rose-300">${st.coverRate >= 100 ? t("dash.bossDefeated") : t("dash.bossTitle")}</span></div>
              <span class="font-rpg text-rose-200">${t("dash.bossHp")} ${fmtMoney(remainHp)}</span>
            </div>
            <div class="w-full h-3.5 bg-slate-950 rounded-full border border-rose-500/50 overflow-hidden p-0.5"><div class="h-full rounded-full bg-gradient-to-r from-rose-600 via-red-500 to-orange-400" style="width:${hpPct}%"></div></div>
            <p class="text-[11px] text-slate-300 mt-1.5">${st.coverRate >= 100 ? t("dash.bossClear") : t("dash.bossSub", { div: fmtMoney(st.monthlyDiv), pct: st.coverRate.toFixed(1) })}</p>
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div class="rpg-card p-3.5"><div class="text-xs text-slate-400 flex justify-between"><span>${t("dash.kpiAsset")}</span><span>💎</span></div><div class="font-rpg text-lg sm:text-2xl font-bold text-amber-300 mt-1">${fmtMoney(st.totalAssets)}</div><div class="text-[11px] text-slate-400 mt-1">${st.hasAnyCostBasis ? `${t("dash.unrealizedLbl")}: <span class="font-bold ${st.totalUnrealizedPL >= 0 ? "text-emerald-400" : "text-rose-400"}">${st.totalUnrealizedPL >= 0 ? "+" : "-"}${fmtMoney(Math.abs(st.totalUnrealizedPL))} (${st.totalUnrealizedPL >= 0 ? "+" : ""}${st.totalUnrealizedPct.toFixed(1)}%)</span>` : t("dash.kpiAssetSub", { n: state.assets.length })}</div></div>
      <div class="rpg-card p-3.5"><div class="text-xs text-slate-400 flex justify-between"><span>${t("dash.kpiMonth")}</span><span>💰</span></div><div class="font-rpg text-lg sm:text-2xl font-bold mt-1 ${st.mCashflow >= 0 ? "text-emerald-400" : "text-rose-400"}">${st.mCashflow >= 0 ? "+" : ""}${fmtMoney(st.mCashflow)}</div><div class="text-[11px] text-sky-300 mt-1">${t("dash.kpiSaveRate", { pct: st.savingsRate.toFixed(1) })}</div></div>
      <div class="rpg-card p-3.5"><div class="text-xs text-slate-400 flex justify-between"><span>${t("dash.kpiDiv")}</span><span>🌱</span></div><div class="font-rpg text-lg sm:text-2xl font-bold text-emerald-300 mt-1">${fmtMoney(st.annualDiv)}</div><div class="text-[11px] text-slate-400 mt-1">${t("dash.kpiDivMonth", { div: fmtMoney(st.monthlyDiv) })}</div></div>
      <div class="rpg-card p-3.5"><div class="text-xs text-slate-400 flex justify-between"><span>${t("dash.kpiCover")}</span><span>🛡️</span></div><div class="font-rpg text-lg sm:text-2xl font-bold text-sky-300 mt-1">${st.coverRate.toFixed(1)}%</div><div class="text-[11px] text-slate-400 mt-1">${t("dash.kpiCoverSub", { exp: fmtMoney(st.baseExpense) })}</div></div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="rpg-card p-4"><h3 class="font-rpg text-sm text-amber-300 mb-3">${t("dash.chartAlloc")}</h3><div class="relative h-56 w-full"><canvas id="cAlloc"></canvas></div></div>
      <div class="rpg-card p-4"><h3 class="font-rpg text-sm text-amber-300 mb-3">${t("dash.chartHist")}</h3><div class="relative h-56 w-full"><canvas id="cHist"></canvas></div></div>
    </div>

    <div class="rpg-card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 class="font-rpg text-sm text-amber-300">${t("dash.chartDivCal")}</h3>
          <p class="text-[10px] text-slate-400 mt-0.5">${t("dash.divCalSub")}</p>
        </div>
        <span class="font-rpg text-xs text-emerald-300 font-bold">${fmtMoney(st.annualDiv)} / yr</span>
      </div>
      <div class="relative h-48 w-full"><canvas id="cDashDivCal"></canvas></div>
    </div>

    <!-- Dividend Milestone Stairs -->
    <div class="rpg-card-gold p-4 sm:p-5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="font-rpg text-sm sm:text-base text-amber-300">${t("dash.milestoneTitle")}</h3>
          <p class="text-[10px] text-slate-400 mt-0.5">${t("dash.milestoneSub")}</p>
        </div>
        <span class="font-rpg text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/60 text-emerald-200">${clearedCount} / ${DIVIDEND_MILESTONES.length} STEP</span>
      </div>
      <div class="rpg-sub p-2.5 text-xs text-center ${nextMilestone ? "text-sky-200" : "text-amber-300 font-bold"}">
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
              ? "bg-gradient-to-t from-amber-900/50 via-amber-700/25 to-emerald-900/20 border-amber-400 shadow-lg"
              : isNext
              ? "bg-slate-900/90 border-dashed border-sky-400/80"
              : "bg-slate-950/75 border-slate-800 opacity-60"
          }" style="min-height:${stepH}px">
            ${isCurrent ? `<span class="absolute -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-rpg text-[9px] font-bold whitespace-nowrap shadow">⚔️ ${t("dash.milestoneYou")}</span>` : ""}
            <div class="flex items-center justify-between">
              <span class="text-base">${ms.icon}</span>
              <span class="font-rpg text-[10px] ${done ? "text-emerald-300" : "text-slate-500"}">${done ? "✅" : `S${idx + 1}`}</span>
            </div>
            <div class="mt-1">
              <div class="font-rpg text-xs font-bold ${done ? "text-amber-200" : isNext ? "text-sky-300" : "text-slate-400"}">${state.privacy ? "¥***" : `¥${(ms.monthly >= 10000 ? ms.monthly / 10000 + "万" : ms.monthly.toLocaleString())}`}/m</div>
              <div class="text-[9px] text-slate-300 leading-tight mt-0.5">${ms.label[state.lang]}</div>
              ${isNext ? `<div class="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden mt-1.5"><div class="h-full bg-sky-400" style="width:${prog}%"></div></div>` : ""}
            </div>
          </div>`;
        }).join("")}
      </div>
    </div>

    <div class="rpg-card p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 class="font-rpg text-base text-amber-300">${t("dash.goalsTitle")}</h3>
        <button onclick="document.getElementById('goalForm').classList.toggle('hidden')" class="rpg-btn px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold">${t("dash.addGoal")}</button>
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
          backgroundColor: ["#f59e0b", "#38bdf8", "#10b981", "#8b5cf6", "#fb7185"],
          borderColor: "#0b1020",
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "right", labels: { color: "#cbd5e1", font: { size: 11 } } },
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
          borderColor: "#fbbf24",
          backgroundColor: "rgba(245,158,11,0.16)",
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
        x: { ticks: { color: "#94a3b8" } },
        y: { ticks: { color: "#94a3b8" }, beginAtZero: true }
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
          backgroundColor: st.monthlyDivArr.map((v, i) => {
            const max = Math.max(...st.monthlyDivArr, 1);
            return v >= max * 0.75 && v > 0 ? "#fbbf24" : "#10b981";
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
        x: { ticks: { color: "#94a3b8" } },
        y: { ticks: { color: "#94a3b8" }, beginAtZero: true }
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

  document.getElementById("tab-budget").innerHTML = `
    <div class="rpg-card p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 class="font-rpg text-lg text-amber-300">${t("budget.title")}</h2>
        <div class="flex items-center gap-2">
          <button onclick="AQ.shiftMonth(-1)" class="rpg-btn px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-bold">◀</button>
          <input type="month" value="${store.budgetMonth}" onchange="AQ.setBudgetMonth(this.value)" class="rounded-lg bg-slate-900 border border-amber-500/50 px-3 py-1.5 text-xs font-bold text-amber-200" />
          <button onclick="AQ.shiftMonth(1)" class="rpg-btn px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs font-bold">▶</button>
        </div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
        <div class="rpg-sub p-2.5"><div class="text-[11px] text-slate-400">${t("budget.income")}</div><div class="font-rpg text-base text-emerald-400 font-bold">${fmtMoney(st.mIncome)}</div></div>
        <div class="rpg-sub p-2.5"><div class="text-[11px] text-slate-400">${t("budget.expense")}</div><div class="font-rpg text-base text-rose-400 font-bold">${fmtMoney(st.mExpense)}</div></div>
        <div class="rpg-sub p-2.5"><div class="text-[11px] text-slate-400">${t("budget.invest")}</div><div class="font-rpg text-base text-sky-400 font-bold">${fmtMoney(st.mInvest)}</div></div>
        <div class="rpg-sub p-2.5"><div class="text-[11px] text-slate-400">${t("budget.free")}</div><div class="font-rpg text-base text-amber-300 font-bold">${fmtMoney(st.mFree)}</div></div>
        <div class="rpg-sub p-2.5 col-span-2 sm:col-span-1"><div class="text-[11px] text-slate-400">${t("budget.rate")}</div><div class="font-rpg text-base text-emerald-300 font-bold">${st.savingsRate.toFixed(1)}%</div></div>
      </div>
    </div>

    <!-- Payer Breakdown Bar (Couple Shared Feature) -->
    <div class="rpg-card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <h3 class="font-rpg text-sm text-amber-300">${t("budget.payerSummaryTitle")}</h3>
        <span class="text-xs text-slate-400">${t("budget.expense")}: <b class="text-rose-300 font-rpg">${fmtMoney(pSum)}</b></span>
      </div>
      <div class="grid grid-cols-3 gap-2 text-center mb-2.5">
        <div class="rpg-sub p-2 border-sky-500/30"><div class="text-[11px] text-sky-300 font-bold">${t("payers.self")}</div><div class="font-rpg text-sm text-white font-bold">${fmtMoney(pTot.self)}</div><div class="text-[10px] text-slate-400">${pPct(pTot.self)}%</div></div>
        <div class="rpg-sub p-2 border-pink-500/30"><div class="text-[11px] text-pink-300 font-bold">${t("payers.spouse")}</div><div class="font-rpg text-sm text-white font-bold">${fmtMoney(pTot.spouse)}</div><div class="text-[10px] text-slate-400">${pPct(pTot.spouse)}%</div></div>
        <div class="rpg-sub p-2 border-emerald-500/30"><div class="text-[11px] text-emerald-300 font-bold">${t("payers.shared")}</div><div class="font-rpg text-sm text-white font-bold">${fmtMoney(pTot.shared)}</div><div class="text-[10px] text-slate-400">${pPct(pTot.shared)}%</div></div>
      </div>
      <div class="w-full h-2.5 rounded-full bg-slate-950 overflow-hidden flex">
        <div class="bg-sky-400 h-full" style="width:${pPct(pTot.self)}%"></div>
        <div class="bg-pink-400 h-full" style="width:${pPct(pTot.spouse)}%"></div>
        <div class="bg-emerald-400 h-full" style="width:${pPct(pTot.shared)}%"></div>
      </div>
    </div>

    <div class="rpg-card p-4 sm:p-5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="font-rpg text-xs sm:text-sm text-amber-300">${t("budget.quickTitle")}</h3>
        <div class="flex items-center gap-1" id="budgetPayerPills">
          ${["self", "spouse", "shared"]
            .map(
              (p) =>
                `<button type="button" onclick="AQ.setBudgetPayer('${p}')" class="rpg-btn px-2.5 py-1 rounded-lg border border-slate-600 bg-slate-900 text-[11px] font-bold text-slate-300 ${
                  store.selectedPayer === p ? "payer-pill-active" : ""
                }">${t("payers." + p)}</button>`
            )
            .join("")}
        </div>
      </div>
      <form onsubmit="AQ.addTx(event)" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
        <input id="txDate" type="date" required value="${new Date().toISOString().slice(0, 10)}" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-white" />
        <select id="txType" onchange="AQ.updateTxCats()" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs font-bold text-white">
          <option value="invest">${t("budget.types.invest")}</option><option value="saving">${t("budget.types.saving")}</option><option value="expense">${t("budget.types.expense")}</option><option value="income">${t("budget.types.income")}</option>
        </select>
        <select id="txCat" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-white"></select>
        <input id="txAmt" type="number" required min="1" placeholder="${t("budget.amountPh")}" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs font-bold text-white" />
        <input id="txMemo" type="text" placeholder="${t("budget.memoPh")}" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-white" />
        <button type="submit" class="rpg-btn rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-bold text-xs py-2">${t("budget.submit")}</button>
      </form>
    </div>

    <div class="rpg-card p-4">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 class="font-rpg text-sm text-amber-300">${t("budget.tplTitle")}</h3>
        <div class="flex gap-2">
          <button onclick="AQ.applyTemplates()" class="rpg-btn px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">${t("budget.tplApply")}</button>
          <button onclick="document.getElementById('tplForm').classList.toggle('hidden')" class="rpg-btn px-3 py-1.5 rounded-lg bg-slate-700 text-white text-xs font-bold">${t("budget.tplAdd")}</button>
        </div>
      </div>
      <form id="tplForm" onsubmit="AQ.addTemplate(event)" class="hidden rpg-sub p-3 mb-3 grid grid-cols-1 sm:grid-cols-6 gap-2">
        <select id="tplType" class="rounded bg-slate-900 border border-slate-600 px-2 py-1.5 text-xs text-white"><option value="expense">${t("budget.types.expense")}</option><option value="invest">${t("budget.types.invest")}</option><option value="saving">${t("budget.types.saving")}</option></select>
        <select id="tplPayer" class="rounded bg-slate-900 border border-slate-600 px-2 py-1.5 text-xs text-white"><option value="shared">${t("payers.shared")}</option><option value="self">${t("payers.self")}</option><option value="spouse">${t("payers.spouse")}</option></select>
        <input id="tplCat" required placeholder="カテゴリ / Category" class="rounded bg-slate-900 border border-slate-600 px-2 py-1.5 text-xs text-white" />
        <input id="tplAmt" type="number" required min="1" placeholder="${t("budget.amountPh")}" class="rounded bg-slate-900 border border-slate-600 px-2 py-1.5 text-xs text-white" />
        <input id="tplMemo" placeholder="${t("budget.memoPh")}" class="rounded bg-slate-900 border border-slate-600 px-2 py-1.5 text-xs text-white" />
        <button type="submit" class="rpg-btn rounded bg-amber-500 text-slate-950 font-bold text-xs py-1.5">${t("budget.submit")}</button>
      </form>
      <div class="flex flex-wrap gap-2">
        ${state.templates
          .map(
            (tp) =>
              `<div class="rpg-sub px-2.5 py-1.5 text-xs flex items-center gap-2">${payerBadgeHtml(tp.payer)}<span class="${tColors[tp.type] || "text-white"} font-bold">${esc(tp.category)}</span><span class="font-rpg text-amber-200">${fmtMoney(tp.amount)}</span><button onclick="AQ.delTpl('${tp.id}')" class="text-slate-500 hover:text-rose-400">✕</button></div>`
          )
          .join("")}
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div class="lg:col-span-5 rpg-card p-4"><h3 class="font-rpg text-sm text-amber-300 mb-3">${t("budget.chartExp")}</h3><div class="relative h-56 w-full"><canvas id="cExp"></canvas></div></div>
      <div class="lg:col-span-7 rpg-card p-4">
        <div class="flex flex-wrap justify-between items-center gap-2 mb-3">
          <h3 class="font-rpg text-sm text-amber-300">${t("budget.txList")}</h3>
          <div class="flex flex-wrap items-center gap-1.5">
            <select onchange="AQ.setPayerFilter(this.value)" class="rounded bg-slate-900 border border-slate-600 px-2 py-1 text-xs text-white">
              <option value="all" ${store.payerFilter === "all" ? "selected" : ""}>${t("payers.all")}</option>
              <option value="self" ${store.payerFilter === "self" ? "selected" : ""}>${t("payers.self")}</option>
              <option value="spouse" ${store.payerFilter === "spouse" ? "selected" : ""}>${t("payers.spouse")}</option>
              <option value="shared" ${store.payerFilter === "shared" ? "selected" : ""}>${t("payers.shared")}</option>
            </select>
            <select onchange="AQ.setTxFilter(this.value)" class="rounded bg-slate-900 border border-slate-600 px-2 py-1 text-xs text-white">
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
          borderColor: "#0b1020",
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "right", labels: { color: "#cbd5e1", font: { size: 11 } } },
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
      <div class="flex gap-1.5">
        <button onclick="AQ.setAssetsSub('portfolio')" class="rpg-btn px-3 py-1.5 rounded-lg border text-xs font-bold ${store.assetsSubTab === "portfolio" ? "tab-active" : "border-slate-600 bg-slate-800 text-slate-300"}">${t("assets.subPortfolio")}</button>
        <button onclick="AQ.setAssetsSub('future')" class="rpg-btn px-3 py-1.5 rounded-lg border text-xs font-bold ${store.assetsSubTab === "future" ? "tab-active" : "border-slate-600 bg-slate-800 text-slate-300"}">${t("assets.subFuture")}</button>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <button onclick="AQ.toggleTaxMode()" class="rpg-btn px-2.5 py-1 rounded-lg border text-[11px] font-bold ${state.taxMode ? "bg-emerald-900/70 border-emerald-400 text-emerald-200" : "bg-slate-800 border-slate-600 text-slate-300"}">${state.taxMode ? t("tax.net") : t("tax.gross")}</button>
        <div class="text-[11px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-300">
          ${t("assets.marketBadge")}: <span class="${md.isFallback ? "text-amber-300" : "text-emerald-300"} font-bold">${md.updatedAt || t("assets.marketFallback")}</span>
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
        <div><h2 class="font-rpg text-lg text-amber-300">${t("assets.nisaTitle")}</h2><p class="text-xs text-slate-400">${t("assets.nisaSub")}</p></div>
        <div class="inline-flex rounded-lg bg-slate-900 p-1 border border-slate-700">
          <button onclick="AQ.setNisaMode('single')" class="px-3 py-1 rounded text-xs font-bold ${!isC ? "bg-amber-500 text-slate-950" : "text-slate-400"}">${t("assets.single")}</button>
          <button onclick="AQ.setNisaMode('couple')" class="px-3 py-1 rounded text-xs font-bold ${isC ? "bg-amber-500 text-slate-950" : "text-slate-400"}">${t("assets.couple")}</button>
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div class="rpg-sub p-3 space-y-2"><div class="flex justify-between text-xs"><span class="font-bold text-amber-300">${t("assets.growth")}</span><span class="font-rpg">${Math.min(100, (uG / maxG) * 100).toFixed(1)}%</span></div><div class="h-2.5 bg-slate-950 rounded-full overflow-hidden"><div class="h-full bg-amber-400" style="width:${Math.min(100, (uG / maxG) * 100)}%"></div></div><div class="flex justify-between text-xs"><span class="font-bold">${state.privacy ? "***" : uG.toLocaleString()}</span><span class="text-slate-400">/ ${maxG.toLocaleString()} ${t("common.man")}</span></div></div>
        <div class="rpg-sub p-3 space-y-2"><div class="flex justify-between text-xs"><span class="font-bold text-sky-300">${t("assets.tsumi")}</span><span class="font-rpg">${Math.min(100, (uT / maxT) * 100).toFixed(1)}%</span></div><div class="h-2.5 bg-slate-950 rounded-full overflow-hidden"><div class="h-full bg-sky-400" style="width:${Math.min(100, (uT / maxT) * 100)}%"></div></div><div class="flex justify-between text-xs"><span class="font-bold">${state.privacy ? "***" : uT.toLocaleString()}</span><span class="text-slate-400">/ ${maxT.toLocaleString()} ${t("common.man")}</span></div></div>
        <div class="rpg-sub p-3 space-y-2"><div class="flex justify-between text-xs"><span class="font-bold text-emerald-300">${t("assets.life")}</span><span class="font-rpg">${Math.min(100, (uL / maxL) * 100).toFixed(1)}%</span></div><div class="h-2.5 bg-slate-950 rounded-full overflow-hidden"><div class="h-full bg-emerald-400" style="width:${Math.min(100, (uL / maxL) * 100)}%"></div></div><div class="flex justify-between text-xs"><span class="font-bold">${state.privacy ? "***" : uL.toLocaleString()}</span><span class="text-slate-400">/ ${maxL.toLocaleString()} ${t("common.man")}</span></div></div>
      </div>
    </div>

    <div class="rpg-card p-4 sm:p-5 space-y-3">
      <div class="text-xs font-bold text-sky-300">${t("assets.presetTitle", { n: Object.keys(md.items || {}).length || presets.length })}</div>
      <!-- Instant Predictive Search (105+ Rakuten / NISA Mutual Funds, ETFs & Stocks) -->
      <div class="relative">
        <input id="marketSearchInput" type="text" autocomplete="off" oninput="AQ.onMarketSearchInput(this.value)" onfocus="AQ.onMarketSearchInput(this.value)" placeholder="${t("assets.searchPh")}" class="w-full rounded-lg bg-slate-950 border-2 border-sky-500/60 focus:border-amber-400 focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-400" />
        <div id="marketSearchResults" class="hidden absolute z-30 left-0 right-0 mt-1 rounded-xl bg-[#060b18] border-2 border-amber-400/80 shadow-2xl max-h-64 overflow-y-auto custom-scroll divide-y divide-slate-800"></div>
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${presets
          .map(
            (p, i) =>
              `<button type="button" onclick="AQ.fillPreset(${i})" class="rpg-btn px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] text-amber-200">${esc(p.name)} (${p.yld}%${p.priceJpy ? ` / ¥${Math.round(p.priceJpy).toLocaleString()}` : ""})</button>`
          )
          .join("")}
      </div>
      <h3 class="font-rpg text-sm text-amber-300 pt-2">${t("assets.addTitle")}</h3>
      <form onsubmit="AQ.addAsset(event)" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
        <input id="asTicker" type="hidden" value="" />
        <input id="asPriceUnit" type="hidden" value="1" />
        <input id="asUnitPrice" type="hidden" value="0" />
        <input id="asDivScheduleJson" type="hidden" value="" />
        <input id="asName" required placeholder="${t("assets.namePh")}" class="lg:col-span-2 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-white" />
        <select id="asCat" class="rounded-lg bg-slate-900 border border-slate-600 px-2 py-2 text-xs text-white"><option value="高配当株・ETF">高配当株・ETF</option><option value="インデックス投信">インデックス投信</option><option value="現金・預金">現金・預金</option><option value="個別株・その他">個別株・その他</option></select>
        <input id="asBal" type="number" required min="0" step="1" placeholder="${t("assets.balPh")}" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs font-bold text-white" />
        <input id="asYld" type="number" min="0" max="30" step="0.01" value="0" placeholder="${t("assets.yldPh")}" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-white" />
        <input id="asMonths" placeholder="${t("assets.divMonthPh")}" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-white" />
        <input id="asShares" type="number" min="0" step="1" oninput="AQ.onAddSharesInput()" placeholder="${t("assets.sharesPh")}" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-sky-300" />
        <input id="asAvgCost" type="number" min="0" step="0.1" placeholder="${t("assets.avgCostPh")}" class="rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-amber-200" />
        <input id="asAcqDate" type="date" value="${new Date().toISOString().slice(0, 10)}" title="${t("assets.acquiredDatePh")}" class="rounded-lg bg-slate-900 border border-slate-600 px-2.5 py-2 text-xs text-slate-300" />
        <select id="asNisa" class="rounded-lg bg-slate-900 border border-slate-600 px-2 py-2 text-xs text-white"><option value="成長枠">NISA成長枠</option><option value="つみたて枠">NISAつみたて枠</option><option value="特定・現金">特定・現金</option></select>
        <button type="submit" class="lg:col-span-2 rpg-btn rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2">${t("assets.addBtn")}</button>
      </form>
    </div>

    <div class="rpg-card p-4 sm:p-5">
      <div class="flex flex-wrap justify-between items-center gap-2 mb-3">
        <div>
          <h3 class="font-rpg text-base text-amber-300">${t("assets.listTitle")}</h3>
          <span class="text-[11px] text-slate-400">${t("assets.listHint")}</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <button onclick="AQ.toggleAutoMarketSync()" class="rpg-btn px-2.5 py-1.5 rounded-lg border text-xs font-bold ${state.autoMarketSync ? "bg-emerald-900/70 border-emerald-400 text-emerald-200" : "bg-slate-800 border-slate-600 text-slate-400"}">${state.autoMarketSync ? t("assets.autoMarketOn") : t("assets.autoMarketOff")}</button>
          <button onclick="AQ.refreshAssetsFromMarket()" class="rpg-btn px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold">${t("assets.marketRefreshBtn")}</button>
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
                  <input type="${state.privacy ? "password" : "number"}" value="${a.balance}" step="1" onchange="AQ.updateAssetField('${a.id}','balance',this.value)" class="w-28 rounded bg-slate-900 border border-amber-500/50 px-2 py-1 text-right font-rpg text-xs font-bold text-amber-300" title="Balance" />
                  <input type="number" value="${a.yieldPct}" step="0.01" min="0" max="30" onchange="AQ.updateAssetField('${a.id}','yieldPct',this.value)" class="w-16 rounded bg-slate-900 border border-slate-600 px-1.5 py-1 text-right text-xs text-emerald-300" title="Yield %" />%
                  <input type="text" value="${esc(a.divMonths || "")}" onchange="AQ.updateAssetField('${a.id}','divMonths',this.value)" placeholder="2,5,8,11" class="w-20 rounded bg-slate-900 border border-slate-600 px-1.5 py-1 text-xs text-slate-300" title="Payout Months" />
                  <button onclick="AQ.openLotModal('${a.id}')" class="rpg-btn px-2 py-1 rounded bg-emerald-900/70 hover:bg-emerald-800 border border-emerald-400/50 text-[11px] font-bold text-emerald-200">${t("assets.lotBtn")}</button>
                  <button onclick="AQ.openDivScheduleModal('${a.id}')" class="rpg-btn px-2 py-1 rounded bg-indigo-900/70 hover:bg-indigo-800 border border-indigo-400/50 text-[11px] font-bold text-indigo-200">${t("assets.editDivBtn")}</button>
                  <button onclick="AQ.delAsset('${a.id}')" class="text-slate-500 hover:text-rose-400 text-xs px-1">✕</button>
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
// TAB 4: ⚔️ 冒険 (DUNGEON + EGGS + BESTIARY DEX + SKILLS + OFFLINE CHEST)
// =========================================================================
export function renderCardChoiceOverlay() {
  const ov = document.getElementById("cardOverlay");
  if (!ov || !px.cardModal) return;
  const rBorder = { C: "border-slate-500", R: "border-sky-400", E: "border-violet-400", L: "border-amber-400" };
  ov.classList.remove("hidden");
  ov.innerHTML = `
    <div class="rpg-card-gold p-4 max-w-lg w-full space-y-3 text-center">
      <div class="font-rpg text-sm text-amber-300">${t("adv.pickCard")}</div>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
        ${px.cardModal
          .map(
            (c, i) => `<button onclick="AQ.pickRogueCard(${i})" class="rpg-btn rpg-sub border-2 ${rBorder[c.r] || "border-amber-400"} hover:scale-105 p-3 space-y-1">
          <div class="text-2xl">${c.icon}</div><div class="text-xs font-bold text-amber-200">${c.name[store.state.lang]}</div><div class="text-[10px] text-slate-400">${c.desc[store.state.lang]}</div>
        </button>`
          )
          .join("")}
      </div>
    </div>`;
}

export function renderDeathOverlay() {
  const ov = document.getElementById("deathOverlay");
  if (!ov || !px.dead || !px.deathInfo) return;
  const d = px.deathInfo;
  const autoR = store.state.adventure.autoRetry;
  ov.classList.remove("hidden");
  ov.innerHTML = `
    <div class="rpg-card border-2 border-rose-500/90 bg-slate-950/95 p-4 sm:p-5 max-w-md w-full space-y-3 text-center shadow-2xl">
      <div class="font-rpg text-lg sm:text-xl text-rose-400 font-bold tracking-wider">${t("adv.deathTitle")}</div>
      <p class="text-xs text-rose-200">${t("adv.deathSub", { enemy: esc(d.killer) })}</p>
      <div class="grid grid-cols-4 gap-1.5 text-center">
        <div class="rpg-sub p-2"><div class="text-[9px] text-slate-400">${t("adv.deathFloor")}</div><div class="font-rpg text-sm text-sky-300 font-bold">${d.floor}F</div></div>
        <div class="rpg-sub p-2"><div class="text-[9px] text-slate-400">${t("adv.deathKills")}</div><div class="font-rpg text-sm text-white font-bold">${d.kills}</div></div>
        <div class="rpg-sub p-2"><div class="text-[9px] text-slate-400">${t("adv.deathGold")}</div><div class="font-rpg text-sm text-amber-300 font-bold">+${d.gold}G</div></div>
        <div class="rpg-sub p-2"><div class="text-[9px] text-slate-400">${t("adv.deathRelics")}</div><div class="font-rpg text-sm text-violet-300 font-bold">${d.relics}</div></div>
      </div>
      ${autoR ? `<div id="deathAutoRetryTxt" class="font-rpg text-xs text-amber-300">${t("adv.autoRetryCountdown", { s: Math.max(1, Math.ceil(px.autoRetryTimer || 5)) })}</div>` : ""}
      <div class="grid grid-cols-2 gap-2 pt-1">
        <button onclick="AQ.retryAfterDeath()" class="rpg-btn py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-bold text-xs">${t("adv.deathRetryBtn")}</button>
        <button onclick="AQ.openStatusFromDeath()" class="rpg-btn py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs">${t("adv.deathStatusBtn")}</button>
      </div>
      <button onclick="AQ.toggleAutoRetry()" class="rpg-btn px-3 py-1 rounded border text-[11px] font-bold ${autoR ? "bg-emerald-900/60 border-emerald-400 text-emerald-200" : "bg-slate-800 border-slate-600 text-slate-400"}">${autoR ? t("adv.autoRetryOn") : t("adv.autoRetryOff")}</button>
    </div>`;
}

export function renderAdventure() {
  const pw = getPartyPower();
  const state = store.state;
  const chest = calcOfflineChestReward();
  const spInfo = getStatPointSummary();

  document.getElementById("tab-adventure").innerHTML = `
    <div class="rpg-card-gold p-3.5 flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-3 sm:gap-4">
        <div><div class="text-[10px] text-slate-400">${t("adv.gold")}</div><div id="advGoldVal" class="font-rpg text-lg text-amber-300 font-bold">🪙 ${state.adventure.gold.toLocaleString()} G</div></div>
        <div><div class="text-[10px] text-slate-400">${t("adv.maxFloor")}</div><div id="advFloorVal" class="font-rpg text-lg text-sky-300 font-bold">🏰 ${state.adventure.maxFloor}F</div></div>
        <div><div class="text-[10px] text-slate-400">${t("adv.heroAura")}</div><div class="font-rpg text-xs sm:text-sm text-emerald-300 font-bold">Lv.${pw.st.lv} (ATK ${pw.atk})</div></div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <button onclick="AQ.openOfflineChest(true)" class="rpg-btn px-2.5 py-1.5 rounded-lg border text-xs font-bold ${chest.ready ? "bg-amber-500 text-slate-950 border-amber-200 animate-pulse-gold" : "bg-slate-800 border-slate-600 text-amber-200"}">${t("adv.offlineChestBtn")}${chest.gold > 0 ? ` (+${chest.gold}G)` : ""}</button>
        <button onclick="AQ.setAdvSub('dungeon')" class="rpg-btn px-2.5 py-1.5 rounded-lg border text-xs font-bold ${store.advSubTab === "dungeon" ? "tab-active" : "border-slate-600 bg-slate-800 text-slate-300"}">${t("adv.subDungeon")}</button>
        <button onclick="AQ.setAdvSub('status')" class="rpg-btn px-2.5 py-1.5 rounded-lg border text-xs font-bold ${store.advSubTab === "status" ? "tab-active" : "border-slate-600 bg-slate-800 text-slate-300"} ${spInfo.remainSp > 0 ? "border-amber-400" : ""}">${t("adv.subStatus")}${spInfo.remainSp > 0 ? ` <span class="px-1 rounded bg-amber-500 text-slate-950 text-[10px]">+${spInfo.remainSp}</span>` : ""}</button>
        <button onclick="AQ.setAdvSub('eggs')" class="rpg-btn px-2.5 py-1.5 rounded-lg border text-xs font-bold ${store.advSubTab === "eggs" ? "tab-active" : "border-slate-600 bg-slate-800 text-slate-300"}">${t("adv.subEggs")}</button>
        <button onclick="AQ.setAdvSub('dex')" class="rpg-btn px-2.5 py-1.5 rounded-lg border text-xs font-bold ${store.advSubTab === "dex" ? "tab-active" : "border-slate-600 bg-slate-800 text-slate-300"}">${t("adv.subDex")}</button>
        <button onclick="AQ.setAdvSub('skills')" class="rpg-btn px-2.5 py-1.5 rounded-lg border text-xs font-bold ${store.advSubTab === "skills" ? "tab-active" : "border-slate-600 bg-slate-800 text-slate-300"}">${t("adv.subSkills")}</button>
      </div>
    </div>
    <div id="advBody"></div>`;

  if (store.advSubTab === "dungeon") {
    if (!px.enemy) resetPixelRun();
    const autoR = state.adventure.autoRetry;
    document.getElementById("advBody").innerHTML = `
      <div class="rpg-card p-3.5 sm:p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <button onclick="AQ.toggleSpeed(this)" class="rpg-btn px-2.5 py-1 rounded bg-slate-800 border border-amber-500/50 text-xs font-bold text-amber-300">${px.speed}x</button>
            <button onclick="AQ.toggleAutoSpell()" class="rpg-btn px-2.5 py-1 rounded border text-xs font-bold ${px.autoSpell ? "bg-indigo-600 border-indigo-400 text-white" : "bg-slate-800 border-slate-600 text-slate-400"}">${t("adv.autoSpell")}: ${px.autoSpell ? "ON" : "OFF"}</button>
            <button onclick="AQ.toggleAutoRetry()" class="rpg-btn px-2.5 py-1 rounded border text-xs font-bold ${autoR ? "bg-emerald-900/60 border-emerald-400 text-emerald-200" : "bg-slate-800 border-slate-600 text-slate-400"}">${autoR ? t("adv.autoRetryOn") : t("adv.autoRetryOff")}</button>
            <button onclick="AQ.toggleBgm()" class="rpg-btn px-2.5 py-1 rounded border text-xs font-bold ${state.bgm ? "bg-amber-500/25 border-amber-400 text-amber-200" : "bg-slate-800 border-slate-600 text-slate-400"}">${state.bgm ? t("audio.bgmOn") : t("audio.bgmOff")}</button>
            <button onclick="AQ.toggleSound()" class="rpg-btn px-2.5 py-1 rounded border text-xs font-bold ${state.sound ? "bg-emerald-900/50 border-emerald-400/60 text-emerald-200" : "bg-slate-800 border-slate-600 text-slate-400"}">${state.sound ? t("audio.sfxOn") : t("audio.sfxOff")}</button>
          </div>
          <button onclick="AQ.resetPixelRun()" class="rpg-btn px-2.5 py-1 rounded bg-slate-800 border border-slate-600 text-xs text-slate-300">${t("adv.resetRun")}</button>
        </div>
        <div class="relative">
          <canvas id="dungeonCanvas" class="pixel-art border border-amber-500/40"></canvas>
          <div id="cardOverlay" class="hidden absolute inset-0 bg-black/75 rounded-xl flex items-center justify-center p-3"></div>
          <div id="deathOverlay" class="hidden absolute inset-0 bg-black/75 rounded-xl flex items-center justify-center p-3"></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><div class="flex justify-between text-[11px] mb-1"><span class="text-emerald-300 font-bold">HP</span><span id="pxHpTxt" class="font-rpg">${px.hp}/${px.maxHp}</span></div><div class="h-2.5 bg-slate-950 rounded-full overflow-hidden"><div id="pxHpBar" class="h-full bg-emerald-500" style="width:100%"></div></div></div>
          <div><div class="flex justify-between text-[11px] mb-1"><span class="text-sky-300 font-bold">MP</span><span id="pxMpTxt" class="font-rpg">0/100</span></div><div class="h-2.5 bg-slate-950 rounded-full overflow-hidden"><div id="pxMpBar" class="h-full bg-sky-500" style="width:0%"></div></div></div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
          ${HERO_SPELLS.map((sp) => {
            const unl = pw.st.totalAssets >= sp.req;
            return `<button onclick="AQ.castPixelSpell('${sp.id}')" data-req="${sp.req}" data-mp="${sp.mp}" class="px-sp-btn rpg-btn p-2 rounded-lg border text-left text-[11px] ${unl ? "border-indigo-400/60 bg-indigo-950/50 text-white" : "border-slate-700 bg-slate-900/60 text-slate-500"}">
              <div class="font-bold truncate">${sp.icon} ${sp.name[state.lang]}</div>
              <div class="text-[10px] ${unl ? "text-sky-300" : "text-slate-500"}">${unl ? `MP ${sp.mp}` : `🔒 ${fmtMoney(sp.req)}`}</div>
            </button>`;
          }).join("")}
        </div>
        <!-- Retro RPG Battle Log Window -->
        <div class="rpg-sub p-2.5 border-amber-500/30">
          <div class="text-[10px] font-rpg text-amber-300 mb-1">${t("adv.logTitle")}</div>
          <div id="pxBattleLog" class="space-y-0.5 min-h-[44px]"></div>
        </div>
      </div>`;
    renderBattleLogLive();
    if (px.cardModal) renderCardChoiceOverlay();
    if (px.dead && px.deathOverlayShown) renderDeathOverlay();
  } else if (store.advSubTab === "status") {
    const statRows = [
      { key: "vit", icon: "❤️", color: "text-emerald-300", bar: "bg-emerald-400", name: t("adv.statsVit"), desc: t("adv.statsVitDesc") },
      { key: "str", icon: "⚔️", color: "text-rose-300", bar: "bg-rose-400", name: t("adv.statsStr"), desc: t("adv.statsStrDesc") },
      { key: "agi", icon: "⚡", color: "text-sky-300", bar: "bg-sky-400", name: t("adv.statsAgi"), desc: t("adv.statsAgiDesc") },
      { key: "int", icon: "🔮", color: "text-violet-300", bar: "bg-violet-400", name: t("adv.statsInt"), desc: t("adv.statsIntDesc") },
      { key: "luk", icon: "🍀", color: "text-amber-300", bar: "bg-amber-400", name: t("adv.statsLuk"), desc: t("adv.statsLukDesc") }
    ];

    // Group active floor-clear relics by card id
    const relicCountsMap = {};
    px.cards.forEach((cid) => (relicCountsMap[cid] = (relicCountsMap[cid] || 0) + 1));
    const activeRelics = Object.entries(relicCountsMap)
      .map(([cid, cnt]) => ({ card: ROGUE_CARDS.find((c) => c.id === cid), cnt }))
      .filter((x) => x.card);

    document.getElementById("advBody").innerHTML = `
      <div class="space-y-4">
        <!-- Hero Status Header + SP Summary -->
        <div class="rpg-card-gold p-4 sm:p-5">
          <div class="flex flex-col sm:flex-row items-center gap-4">
            <div class="flex flex-col items-center shrink-0">
              <canvas id="advStatusHeroCanvas" width="88" height="88" class="pixel-art w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-2 border-amber-400 shadow-lg"></canvas>
              <span class="font-rpg text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400 text-amber-200 mt-1.5">${t("jobs")[pw.st.stage]}</span>
            </div>
            <div class="flex-1 w-full space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 class="font-rpg text-base sm:text-lg text-amber-300">${t("adv.statusTitle")}</h3>
                  <p class="text-[11px] text-slate-300 mt-0.5">${t("adv.statusSub")}</p>
                </div>
                <button onclick="AQ.resetStatAlloc()" class="rpg-btn px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200">${t("adv.spReset")}</button>
              </div>
              <div class="rpg-sub p-3 flex flex-wrap items-center justify-between gap-2 border-amber-400/50">
                <div>
                  <div class="text-[11px] text-slate-400">${t("adv.spRemain")}</div>
                  <div class="font-rpg text-2xl font-bold ${spInfo.remainSp > 0 ? "text-amber-300" : "text-slate-400"}">${spInfo.remainSp} SP</div>
                </div>
                <div class="text-[11px] text-sky-300 text-right">
                  ${t("adv.spBreakdown", { lvSp: spInfo.lvSp, flSp: spInfo.floorSp, totSp: spInfo.totalSp })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <!-- Left: Stat Point Allocation -->
          <div class="lg:col-span-7 rpg-card p-4 space-y-2.5">
            <h4 class="font-rpg text-sm text-amber-300">${t("adv.statsAllocTitle")}</h4>
            ${statRows
              .map((sr) => {
                const val = spInfo.alloc[sr.key] || 0;
                const pct = Math.min(100, (val / Math.max(20, spInfo.totalSp)) * 100);
                return `<div class="rpg-sub p-3 space-y-1.5">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="min-w-0">
                      <div class="text-xs font-bold ${sr.color}">${sr.icon} ${sr.name} <span class="font-rpg text-white ml-1.5 text-sm">${val}</span></div>
                      <div class="text-[10px] text-slate-400">${sr.desc}</div>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                      <button onclick="AQ.allocStat('${sr.key}', 1)" ${spInfo.remainSp < 1 ? "disabled" : ""} class="rpg-btn px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-rpg text-xs font-bold">+1</button>
                      <button onclick="AQ.allocStat('${sr.key}', 5)" ${spInfo.remainSp < 1 ? "disabled" : ""} class="rpg-btn px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-rpg text-xs font-bold">+5</button>
                      <button onclick="AQ.allocStat('${sr.key}', 10)" ${spInfo.remainSp < 1 ? "disabled" : ""} class="rpg-btn px-2 py-1 rounded bg-violet-600 hover:bg-violet-500 text-white font-rpg text-xs font-bold">+10</button>
                    </div>
                  </div>
                  <div class="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden"><div class="h-full ${sr.bar}" style="width:${pct}%"></div></div>
                </div>`;
              })
              .join("")}
          </div>

          <!-- Right: Total Effective Combat Stats -->
          <div class="lg:col-span-5 rpg-card p-4 space-y-3">
            <h4 class="font-rpg text-sm text-amber-300">${t("adv.finalStatsTitle")}</h4>
            <div class="grid grid-cols-2 gap-2">
              <div class="rpg-sub p-2.5"><div class="text-[10px] text-slate-400">${t("adv.statMaxHp")}</div><div class="font-rpg text-base text-emerald-300 font-bold">❤️ ${pw.maxHp.toLocaleString()}</div></div>
              <div class="rpg-sub p-2.5"><div class="text-[10px] text-slate-400">${t("adv.statAtk")}</div><div class="font-rpg text-base text-rose-300 font-bold">⚔️ ${pw.atk.toLocaleString()}</div></div>
              <div class="rpg-sub p-2.5"><div class="text-[10px] text-slate-400">${t("adv.statSpd")}</div><div class="font-rpg text-base text-sky-300 font-bold">⚡ ${(pw.spdMult * 100).toFixed(0)}%</div></div>
              <div class="rpg-sub p-2.5"><div class="text-[10px] text-slate-400">${t("adv.statCrit")}</div><div class="font-rpg text-base text-amber-300 font-bold">🔥 ${(pw.critChance * 100).toFixed(1)}%</div></div>
              <div class="rpg-sub p-2.5"><div class="text-[10px] text-slate-400">${t("adv.statDodge")}</div><div class="font-rpg text-base text-cyan-300 font-bold">💨 ${(pw.dodgeChance * 100).toFixed(1)}%</div></div>
              <div class="rpg-sub p-2.5"><div class="text-[10px] text-slate-400">${t("adv.statDef")}</div><div class="font-rpg text-base text-indigo-300 font-bold">🛡️ -${pw.dmgReductionPct.toFixed(1)}%</div></div>
              <div class="rpg-sub p-2.5"><div class="text-[10px] text-slate-400">${t("adv.statSpell")}</div><div class="font-rpg text-base text-violet-300 font-bold">🔮 ${(pw.spellMult * 100).toFixed(0)}%</div></div>
              <div class="rpg-sub p-2.5"><div class="text-[10px] text-slate-400">${t("adv.statGold")}</div><div class="font-rpg text-base text-yellow-300 font-bold">🪙 ${(pw.goldMult * 100).toFixed(0)}%</div></div>
            </div>
            <div class="rpg-sub p-3 border-sky-500/40 space-y-1">
              <div class="text-xs font-bold text-sky-300">${t("adv.floorBonusTitle")}</div>
              <div class="text-[11px] text-slate-300">${t("adv.floorBonusDesc", { f: state.adventure.maxFloor, sp: spInfo.floorSp })}</div>
            </div>
          </div>
        </div>

        <!-- Floor-Clear Relics Acquired in Current Run -->
        <div class="rpg-card p-4 space-y-3">
          <div class="flex items-center justify-between">
            <h4 class="font-rpg text-sm text-amber-300">${t("adv.relicListTitle")} (${px.floor}F / ${px.cards.length})</h4>
          </div>
          ${
            activeRelics.length
              ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  ${activeRelics
                    .map(
                      ({ card, cnt }) => `<div class="rpg-sub p-2.5 flex items-center justify-between gap-2 border-amber-500/40">
                    <div class="flex items-center gap-2 min-w-0">
                      <span class="text-xl shrink-0">${card.icon}</span>
                      <div class="min-w-0">
                        <div class="text-xs font-bold text-amber-200 truncate">${card.name[state.lang]}</div>
                        <div class="text-[10px] text-slate-400 truncate">${card.desc[state.lang]}</div>
                      </div>
                    </div>
                    <span class="font-rpg text-xs px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400 text-amber-200 shrink-0">x${cnt}</span>
                  </div>`
                    )
                    .join("")}
                </div>`
              : `<p class="text-xs text-slate-400 text-center py-3">${t("adv.relicNone")}</p>`
          }
        </div>
      </div>`;

    drawPortraitCanvas("advStatusHeroCanvas", pw.st.stage);
  } else if (store.advSubTab === "eggs") {
    document.getElementById("advBody").innerHTML = `
      <div class="space-y-4">
        <div class="rpg-card p-4">
          <h3 class="font-rpg text-sm text-amber-300 mb-3">${t("adv.eggShop")}</h3>
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
            ${EGGS.map(
              (e) =>
                `<div class="rpg-sub p-3 text-center space-y-2"><div class="text-3xl">${e.icon}</div><div class="text-xs font-bold text-white">${e.name[state.lang]}</div><button onclick="AQ.hatchEgg('${e.id}')" class="rpg-btn w-full py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs">${t("adv.hatchBtn")} (${e.cost}G)</button></div>`
            ).join("")}
          </div>
        </div>
        <div class="rpg-card p-4">
          <h3 class="font-rpg text-sm text-amber-300 mb-3">${t("adv.myBox")} (${state.adventure.monsters.length}/${MONSTERS.length})</h3>
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            ${state.adventure.monsters
              .map((om) => {
                const m = getMonsterStats(om.id);
                const inP = state.adventure.party.includes(om.id);
                const rMeta = RARITY_META[m.effectiveRarity] || RARITY_META.C;
                const evoCls = m.evoStage === 2 ? "evo-aura-2" : m.evoStage === 1 ? "evo-aura-1" : "";
                return `<button onclick="AQ.togglePartyMon('${om.id}')" class="rpg-btn text-left p-2.5 rounded-xl border ${inP ? "border-amber-400 bg-amber-950/30" : "border-slate-700 bg-slate-900/60"} ${evoCls}">
                  <div class="flex justify-between items-center">
                    <span class="text-[10px] px-1.5 py-0.5 rounded border font-bold ${rMeta.cls}">${rMeta.label} ${m.lb > 0 ? `+${m.lb}` : ""}</span>
                    <span class="text-[10px] font-bold ${inP ? "text-emerald-300" : "text-slate-400"}">${inP ? "✅" : "+"}</span>
                  </div>
                  <div class="flex justify-center my-1.5"><canvas id="boxMon-${om.id}" width="56" height="44" class="pixel-art w-14 h-11"></canvas></div>
                  <div class="text-xs font-bold text-white truncate">${m.evoStage >= 2 ? "👑 " : m.evoStage === 1 ? "✨ " : ""}${m.name[state.lang]}</div>
                  <div class="text-[10px] text-slate-400">HP ${m.hp} / ATK ${m.atk}</div>
                </button>`;
              })
              .join("")}
          </div>
        </div>
      </div>`;

    // Render mini pixel sprites for owned monsters
    state.adventure.monsters.forEach((om) => {
      const cv = document.getElementById(`boxMon-${om.id}`);
      if (!cv) return;
      const m = getMonsterStats(om.id);
      const ctx = cv.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, cv.width, cv.height);
      drawPixelMonster(ctx, m, 10, 12, 3, 0, false);
    });
  } else if (store.advSubTab === "dex") {
    const ownedMap = new Map(state.adventure.monsters.map((m) => [m.id, m]));
    const pct = Math.round((ownedMap.size / MONSTERS.length) * 100);
    document.getElementById("advBody").innerHTML = `
      <div class="rpg-card p-4 sm:p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-rpg text-base text-amber-300">${t("adv.dexTitle")}</h3>
            <p class="text-xs text-slate-300 mt-0.5">${t("adv.dexDesc")}</p>
          </div>
          <div class="rpg-sub px-3 py-1.5 text-xs font-rpg text-amber-300 font-bold">
            ${t("adv.dexCollected")}: ${ownedMap.size} / ${MONSTERS.length} (${pct}%)
          </div>
        </div>
        <div class="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-amber-500/30">
          <div class="h-full bg-gradient-to-r from-amber-500 to-emerald-400" style="width:${pct}%"></div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          ${MONSTERS.map((base, idx) => {
            const owned = ownedMap.get(base.id);
            const m = getMonsterStats(base.id, owned ? owned.lb : 0);
            const rMeta = RARITY_META[owned ? m.effectiveRarity : base.r] || RARITY_META.C;
            const evoCls = owned && m.evoStage === 2 ? "evo-aura-2" : owned && m.evoStage === 1 ? "evo-aura-1" : "";
            const evoLabel = !owned ? "" : m.evoStage === 2 ? t("adv.evoStage2") : m.evoStage === 1 ? t("adv.evoStage1") : t("adv.evoStage0");
            return `<div class="rpg-sub p-3 space-y-2 ${owned ? evoCls : "opacity-65"}">
              <div class="flex items-center justify-between gap-1">
                <span class="font-rpg text-[10px] text-slate-400">#${String(idx + 1).padStart(2, "0")}</span>
                <span class="text-[10px] px-1.5 py-0.5 rounded border font-bold ${rMeta.cls}">${rMeta.label}${owned && m.lb > 0 ? ` +${m.lb}` : ""}</span>
              </div>
              <div class="flex justify-center bg-slate-950/80 rounded-lg py-2 border border-slate-800">
                <canvas id="dexMon-${base.id}" width="72" height="56" class="pixel-art w-[72px] h-[56px]"></canvas>
              </div>
              <div>
                <div class="text-xs font-bold ${owned ? "text-white" : "text-slate-500"} truncate">${owned ? m.name[state.lang] : t("adv.dexUnknown")}</div>
                ${owned ? `<div class="text-[10px] text-amber-300 font-bold mt-0.5">${evoLabel}</div>` : ""}
              </div>
              ${
                owned
                  ? `<div class="flex justify-between text-[10px] font-rpg text-emerald-300"><span>HP ${m.hp}</span><span>ATK ${m.atk}</span><span>${t("adv.lb")} ${m.lb}</span></div>
                     <p class="text-[10px] text-slate-400 leading-relaxed">${base.lore[state.lang]}</p>`
                  : `<p class="text-[10px] text-slate-500 leading-relaxed">${t("adv.dexUnknownHint")}</p>`
              }
            </div>`;
          }).join("")}
        </div>
      </div>`;

    MONSTERS.forEach((base) => {
      const cv = document.getElementById(`dexMon-${base.id}`);
      if (!cv) return;
      const owned = ownedMap.get(base.id);
      const m = getMonsterStats(base.id, owned ? owned.lb : 0);
      const ctx = cv.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, cv.width, cv.height);
      drawPixelMonster(ctx, m, 14, 15, 3.5, 0, !owned);
    });
  } else {
    const renderList = (items, isSp) =>
      items
        .map((it) => {
          const ok = pw.st.totalAssets >= it.req;
          return `<div class="rpg-sub p-3 space-y-1 ${ok ? "border-amber-400/60" : "opacity-65"}">
            <div class="flex justify-between text-xs"><span class="font-bold ${ok ? "text-amber-300" : "text-slate-300"}">${it.icon} ${it.name[state.lang]}</span><span class="font-rpg text-[11px] ${ok ? "text-emerald-300" : "text-slate-400"}">${ok ? (isSp ? `MP ${it.mp}` : t("adv.unlocked")) : `🔒 ${fmtMoney(it.req)}`}</span></div>
            <p class="text-[11px] text-slate-400">${it.desc[state.lang]}</p>
          </div>`;
        })
        .join("");
    document.getElementById("advBody").innerHTML = `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4"><div class="rpg-card p-4 space-y-2"><h3 class="font-rpg text-sm text-amber-300">${t("adv.spellsTitle")}</h3>${renderList(HERO_SPELLS, true)}</div><div class="rpg-card p-4 space-y-2"><h3 class="font-rpg text-sm text-amber-300">${t("adv.passivesTitle")}</h3>${renderList(HERO_PASSIVES, false)}</div></div>`;
  }
}

// =========================================================================
// TAB 5: 🍺 ギルド酒場 ＆ 🏆 クエスト＆設定
// =========================================================================
export function renderQuests() {
  const st = getStats();
  const state = store.state;

  document.getElementById("tab-quests").innerHTML = `
    <div class="flex flex-wrap gap-1.5">
      <button onclick="AQ.setQuestsSub('quests')" class="rpg-btn px-3 py-1.5 rounded-lg border text-xs font-bold ${store.questsSubTab === "quests" ? "tab-active" : "border-slate-600 bg-slate-800 text-slate-300"}">${t("guild.subQuests")}</button>
      <button onclick="AQ.setQuestsSub('tavern')" class="rpg-btn px-3 py-1.5 rounded-lg border text-xs font-bold ${store.questsSubTab === "tavern" ? "tab-active" : "border-slate-600 bg-slate-800 text-slate-300"}">${t("guild.subTavern")} (${state.guildFriends.length + 1})</button>
    </div>
    <div id="questsBody" class="space-y-4"></div>`;

  if (store.questsSubTab === "tavern") {
    renderGuildTavern("questsBody", t);
    return;
  }

  const missions = [
    { done: st.monthTx.length >= 3, label: `📝 ${st.monthTx.length} / 3` },
    { done: st.savingsRate >= 20 && st.mIncome > 0, label: `🔥 ${t("budget.rate")} ${st.savingsRate.toFixed(1)}% / 20%` },
    { done: st.mCashflow > 0, label: `💰 ${fmtMoney(st.mCashflow)}` }
  ];

  document.getElementById("questsBody").innerHTML = `
    <div class="rpg-card-gold p-4 sm:p-5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="font-rpg text-base text-amber-300">${t("cloud.title")}</h2><p class="text-xs text-slate-300 mt-0.5">${t("cloud.desc")}</p></div>
        <button onclick="AQ.openCloudModal()" class="rpg-btn px-4 py-2 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-bold text-xs">${cloud.user ? "⚙️ " + (cloud.unlocked ? t("cloud.statusSynced") : t("cloud.statusLocked")) : t("cloud.loginGoogle")}</button>
      </div>
      ${
        cloud.user
          ? `<div class="rpg-sub p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span class="text-emerald-300">✅ ${esc(cloud.user.email)} (${cloud.unlocked ? "🔓 E2EE Active" : "🔒 " + t("cloud.statusLocked")})</span>
        <div class="flex gap-2">
          ${cloud.unlocked ? `<button onclick="AQ.uploadCloudData(true)" class="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold">${t("cloud.saveNow")}</button><button onclick="AQ.manualLoadCloud()" class="px-2.5 py-1 rounded bg-sky-600 text-white font-bold">${t("cloud.loadNow")}</button>` : ""}
          <button onclick="AQ.logoutCloud()" class="px-2.5 py-1 rounded bg-slate-700 text-slate-200 font-bold">${t("cloud.logout")}</button>
        </div>
      </div>`
          : ""
      }
    </div>

    <div class="rpg-card p-4 sm:p-5">
      <h2 class="font-rpg text-base text-amber-300 mb-3">${t("quests.missions")}</h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        ${missions.map((m) => `<div class="rpg-sub p-3 flex justify-between items-center text-xs ${m.done ? "border-emerald-500/60" : ""}"><span class="font-bold text-slate-200">${m.done ? "✅" : "⬜"} ${m.label}</span><span class="font-rpg ${m.done ? "text-emerald-300" : "text-slate-500"}">${m.done ? t("common.clear") : t("common.active")}</span></div>`).join("")}
      </div>
    </div>

    <div class="rpg-card p-4 sm:p-5">
      <div class="flex justify-between items-center mb-3"><h2 class="font-rpg text-base text-amber-300">${t("quests.trophies")}</h2><span class="font-rpg text-xs text-amber-200">${state.unlockedTrophies.length} / ${TROPHIES.length}</span></div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        ${TROPHIES.map((tr) => {
          const ok = state.unlockedTrophies.includes(tr.id);
          return `<div class="p-3 rounded-xl border flex items-center gap-3 ${ok ? "trophy-unlocked" : "border-slate-700 bg-slate-900/50 opacity-50"}"><span class="text-2xl ${ok ? "" : "grayscale"}">${tr.icon}</span><div><div class="text-xs font-bold ${ok ? "text-amber-200" : "text-slate-400"}">${tr.name[state.lang]}</div><div class="text-[10px] text-slate-400">${tr.desc[state.lang]}</div></div></div>`;
        }).join("")}
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="rpg-card p-4 space-y-3">
        <h2 class="font-rpg text-base text-amber-300">${t("quests.profileTitle")}</h2>
        <form onsubmit="AQ.saveProfile(event)" class="space-y-2.5">
          <div><label class="block text-xs text-slate-400 mb-1">${t("quests.heroName")}</label><input id="pfName" value="${esc(state.heroName)}" class="w-full rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-white" /></div>
          <div><label class="block text-xs text-slate-400 mb-1">${t("quests.monthTarget")}</label><input id="pfExp" type="number" step="10000" value="${state.monthlyBudgetTarget}" class="w-full rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs font-bold text-white" /></div>
          <button type="submit" class="w-full rpg-btn py-2 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs">${t("quests.saveProf")}</button>
        </form>
      </div>
      <div class="rpg-card p-4 flex flex-col justify-between space-y-3">
        <div>
          <h2 class="font-rpg text-base text-rose-400">${t("quests.dangerTitle")}</h2>
          <p class="text-xs text-slate-400 mt-1">${t("quests.resetConfirm")}</p>
        </div>
        <button onclick="AQ.confirmReset()" class="rpg-btn w-full py-2.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-xs font-bold text-rose-200">${t("quests.resetBtn")}</button>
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
    <div class="flex items-center justify-between gap-2 mb-2">
      <span class="text-[11px] font-bold text-amber-300">${t("budget.presetBarTitle")}</span>
      <div class="flex items-center gap-2">
        <label class="inline-flex items-center gap-1 text-[10px] text-slate-300 cursor-pointer">
          <input type="checkbox" ${state.quickPresetInstant ? "checked" : ""} onchange="AQ.togglePresetInstant(this.checked)" class="accent-amber-500" />
          <span>${t("budget.presetInstant")}</span>
        </label>
        <button type="button" onclick="AQ.toggleEditPresets()" class="text-[10px] px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200 font-bold">${editing ? t("budget.presetDoneBtn") : t("budget.presetEditBtn")}</button>
      </div>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
      ${state.quickPresets
        .map(
          (p) => `
        <div class="relative">
          <button type="button" onclick="AQ.applyQuickPreset('${p.id}')" class="w-full rpg-btn rpg-sub px-2 py-1.5 text-left hover:border-amber-400 flex items-center gap-1.5">
            <span class="text-sm shrink-0">${esc(p.icon || "⚡")}</span>
            <div class="min-w-0 flex-1">
              <div class="text-[11px] font-bold text-white truncate">${esc(p.label)}</div>
              <div class="text-[10px] font-rpg ${p.type === "invest" || p.type === "saving" ? "text-sky-300" : "text-amber-300"}">${fmtMoney(p.amount)}</div>
            </div>
          </button>
          ${editing ? `<button type="button" onclick="AQ.deleteQuickPreset('${p.id}')" class="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow">✕</button>` : ""}
        </div>`
        )
        .join("")}
    </div>
    ${
      editing
        ? `<div class="mt-2.5 p-2.5 rounded-lg bg-slate-950/90 border border-amber-500/40 space-y-2">
            <div class="text-[11px] font-bold text-emerald-300">${t("budget.presetAddTitle")}</div>
            <div class="grid grid-cols-4 gap-1.5">
              <input id="npIcon" value="⚡" maxlength="2" class="rounded bg-slate-900 border border-slate-600 px-2 py-1 text-center text-xs text-white" />
              <input id="npLabel" placeholder="${t("budget.presetNamePh")}" class="col-span-3 rounded bg-slate-900 border border-slate-600 px-2 py-1 text-xs text-white" />
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <select id="npType" class="rounded bg-slate-900 border border-slate-600 px-1.5 py-1 text-[11px] text-white">
                <option value="expense">${t("budget.types.expense")}</option>
                <option value="invest">${t("budget.types.invest")}</option>
                <option value="saving">${t("budget.types.saving")}</option>
                <option value="income">${t("budget.types.income")}</option>
              </select>
              <input id="npAmt" type="number" min="1" placeholder="${t("budget.amountPh")}" class="rounded bg-slate-900 border border-slate-600 px-2 py-1 text-xs text-white" />
              <select id="npPayer" class="rounded bg-slate-900 border border-slate-600 px-1.5 py-1 text-[11px] text-white">
                <option value="shared">${t("payers.shared")}</option>
                <option value="self">${t("payers.self")}</option>
                <option value="spouse">${t("payers.spouse")}</option>
              </select>
            </div>
            <button type="button" onclick="AQ.addQuickPreset()" class="w-full rpg-btn py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">${t("budget.presetAddBtn")}</button>
          </div>`
        : ""
    }
  `;

  const pills = document.getElementById("qtxPayerPills");
  if (pills) {
    pills.innerHTML = ["self", "spouse", "shared"]
      .map(
        (p) =>
          `<button type="button" onclick="AQ.setQuickTxPayer('${p}')" class="rpg-btn flex-1 py-1.5 rounded-lg border border-slate-600 bg-slate-900 text-xs font-bold text-slate-300 ${
            store.quickTxPayer === p ? "payer-pill-active" : ""
          }">${t("payers." + p)}</button>`
      )
      .join("");
  }
}

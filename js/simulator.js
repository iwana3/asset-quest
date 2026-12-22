// =========================================================================
// FUTURE PREVIEW (TIME MACHINE: 1 TO 30 YEARS PROJECTION)
// =========================================================================

import { store, getStats, getHeroStage, fmtMoney, saveState } from "./state.js";
import { drawPortraitCanvas } from "./sprites.js";

export function computeTimeMachine(params) {
  const st = getStats();
  const targetExpense = store.state.monthlyBudgetTarget || 200000;
  const startAssets = st.totalAssets;
  const monthlyInvest = Math.max(0, Number(params.monthlyInvest) || 0);
  const capRate = (Number(params.capGrowthPct) || 0) / 100;
  const divRate = (Number(params.divYieldPct) || 0) / 100;
  const reinvest = Boolean(params.reinvest);
  const maxYears = 30;

  const series = [];
  let assets = startAssets;

  for (let y = 1; y <= maxYears; y++) {
    for (let m = 0; m < 12; m++) {
      const mGrowth = assets * (capRate / 12);
      const mDiv = assets * (divRate / 12);
      assets = assets + mGrowth + monthlyInvest + (reinvest ? mDiv : 0);
    }
    const annualDiv = assets * divRate;
    const monthlyDiv = annualDiv / 12;
    const lv = 1 + Math.floor(assets / 100000);
    const stage = getHeroStage(assets);
    const coverRate = targetExpense > 0 ? (monthlyDiv / targetExpense) * 100 : 0;
    series.push({ year: y, assets, annualDiv, monthlyDiv, lv, stage, coverRate });
  }

  const targetYears = Math.min(30, Math.max(1, Number(params.years) || 10));
  return {
    selected: series[targetYears - 1],
    series,
    baseExpense: targetExpense
  };
}

export function renderFutureSimulator(containerId, t) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const st = getStats();
  const prefs = store.state.simPrefs;
  if (prefs.divYieldPct === null || prefs.divYieldPct === undefined) {
    prefs.divYieldPct = Number(st.portfolioYieldPct.toFixed(1));
  }
  const res = computeTimeMachine(prefs);
  const sel = res.selected;
  const jobs = t("jobs");
  const equips = t("equips");

  el.innerHTML = `
    <div class="rpg-card-gold p-4 sm:p-5 space-y-4">
      <div>
        <h2 class="font-rpg text-lg text-amber-300">${t("sim.title")}</h2>
        <p class="text-xs text-slate-300 mt-1">${t("sim.desc")}</p>
      </div>

      <!-- Slider Banner -->
      <div class="rpg-sub p-3.5 sm:p-4 space-y-2.5">
        <div class="flex items-center justify-between">
          <span class="font-rpg text-base sm:text-xl text-amber-300" id="simYearHeading">${t("sim.yearsLabel", { y: prefs.years })}</span>
          <span class="text-xs font-bold px-2.5 py-1 rounded-full ${sel.coverRate >= 100 ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400" : "bg-slate-800 text-sky-300 border border-slate-600"}" id="simFireBadge">
            ${sel.coverRate >= 100 ? t("sim.fireAchieved") : t("sim.fireRemaining", { pct: Math.max(0, 100 - sel.coverRate).toFixed(1) })}
          </span>
        </div>
        <input id="simYearsSlider" type="range" min="1" max="30" step="1" value="${prefs.years}" oninput="AQ.onSimChange()" class="aq-range w-full" />
        <div class="flex justify-between text-[10px] text-slate-400 font-rpg">
          <span>1Y</span><span>5Y</span><span>10Y</span><span>15Y</span><span>20Y</span><span>25Y</span><span>30Y</span>
        </div>
      </div>

      <!-- Parameter Inputs -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div class="rpg-sub p-3">
          <label class="block text-[11px] text-slate-400 mb-1">${t("sim.monthlyInvest")}</label>
          <input id="simMonthlyInvest" type="${store.state.privacy ? "password" : "number"}" min="0" step="10000" value="${prefs.monthlyInvest}" oninput="AQ.onSimChange()" class="w-full rounded-lg bg-slate-900 border border-slate-600 px-2.5 py-1.5 font-rpg text-sm font-bold text-amber-200" />
        </div>
        <div class="rpg-sub p-3">
          <label class="block text-[11px] text-slate-400 mb-1">${t("sim.capYield")}</label>
          <input id="simCapGrowth" type="number" min="-5" max="15" step="0.5" value="${prefs.capGrowthPct}" oninput="AQ.onSimChange()" class="w-full rounded-lg bg-slate-900 border border-slate-600 px-2.5 py-1.5 font-rpg text-sm font-bold text-sky-300" />
        </div>
        <div class="rpg-sub p-3">
          <label class="block text-[11px] text-slate-400 mb-1">${t("sim.divYield")}</label>
          <input id="simDivYield" type="number" min="0" max="12" step="0.1" value="${prefs.divYieldPct}" oninput="AQ.onSimChange()" class="w-full rounded-lg bg-slate-900 border border-slate-600 px-2.5 py-1.5 font-rpg text-sm font-bold text-emerald-300" />
        </div>
      </div>

      <label class="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer select-none">
        <input id="simReinvest" type="checkbox" ${prefs.reinvest ? "checked" : ""} onchange="AQ.onSimChange()" class="accent-amber-500 w-4 h-4" />
        <span>${t("sim.reinvest")}</span>
      </label>

      <!-- Live Hero Preview + Projected KPIs -->
      <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
        <div class="md:col-span-4 rpg-sub p-4 flex flex-col items-center text-center">
          <canvas id="simHeroCanvas" width="96" height="96" class="pixel-art w-24 h-24 rounded-2xl border-2 border-amber-400/80 shadow-lg"></canvas>
          <div class="font-rpg text-xl text-amber-300 font-bold mt-2" id="simHeroLv">Lv.${sel.lv}</div>
          <div class="font-rpg text-xs px-3 py-0.5 rounded-full bg-amber-500/20 border border-amber-400 text-amber-200 mt-1" id="simHeroJob">${jobs[sel.stage]}</div>
          <div class="text-[11px] text-slate-400 mt-1" id="simHeroEquip">🗡️ ${equips[sel.stage]}</div>
        </div>
        <div class="md:col-span-8 grid grid-cols-2 gap-3">
          <div class="rpg-sub p-3.5">
            <div class="text-[11px] text-slate-400">${t("sim.projAsset")}</div>
            <div class="font-rpg text-lg sm:text-2xl text-amber-300 font-bold mt-1" id="simProjAsset">${fmtMoney(sel.assets)}</div>
          </div>
          <div class="rpg-sub p-3.5">
            <div class="text-[11px] text-slate-400">${t("sim.projMonthlyDiv")}</div>
            <div class="font-rpg text-lg sm:text-2xl text-emerald-300 font-bold mt-1" id="simProjMDiv">${fmtMoney(sel.monthlyDiv)}</div>
            <div class="text-[10px] text-slate-400 mt-0.5" id="simProjADiv">${t("sim.projAnnualDiv")}: ${fmtMoney(sel.annualDiv)}</div>
          </div>
          <div class="rpg-sub p-3.5 col-span-2 space-y-1.5">
            <div class="flex justify-between text-xs">
              <span class="text-slate-300 font-bold">${t("sim.projCover")}</span>
              <span class="font-rpg text-sky-300 font-bold" id="simProjCover">${sel.coverRate.toFixed(1)}%</span>
            </div>
            <div class="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-sky-500/40">
              <div id="simProjCoverBar" class="h-full bg-gradient-to-r from-sky-500 via-emerald-400 to-amber-300 transition-all duration-200" style="width:${Math.min(100, sel.coverRate)}%"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="rpg-card p-4">
      <h3 class="font-rpg text-sm text-amber-300 mb-3">${t("sim.chartTitle")}</h3>
      <div class="relative h-60 w-full"><canvas id="cSimChart"></canvas></div>
    </div>
  `;

  drawPortraitCanvas("simHeroCanvas", sel.stage);
  renderSimChart(res.series, t);
}

export function updateFutureSimulatorLive(t) {
  const yEl = document.getElementById("simYearsSlider");
  const mEl = document.getElementById("simMonthlyInvest");
  const cEl = document.getElementById("simCapGrowth");
  const dEl = document.getElementById("simDivYield");
  const rEl = document.getElementById("simReinvest");
  if (!yEl) return;

  store.state.simPrefs = {
    years: Number(yEl.value) || 10,
    monthlyInvest: Math.max(0, Number(mEl.value) || 0),
    capGrowthPct: Number(cEl.value) || 0,
    divYieldPct: Math.max(0, Number(dEl.value) || 0),
    reinvest: Boolean(rEl.checked)
  };
  saveState();

  const res = computeTimeMachine(store.state.simPrefs);
  const sel = res.selected;
  const jobs = t("jobs");
  const equips = t("equips");

  document.getElementById("simYearHeading").textContent = t("sim.yearsLabel", { y: store.state.simPrefs.years });
  const badge = document.getElementById("simFireBadge");
  badge.textContent = sel.coverRate >= 100 ? t("sim.fireAchieved") : t("sim.fireRemaining", { pct: Math.max(0, 100 - sel.coverRate).toFixed(1) });
  badge.className = `text-xs font-bold px-2.5 py-1 rounded-full ${
    sel.coverRate >= 100
      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400"
      : "bg-slate-800 text-sky-300 border border-slate-600"
  }`;

  document.getElementById("simHeroLv").textContent = `Lv.${sel.lv}`;
  document.getElementById("simHeroJob").textContent = jobs[sel.stage];
  document.getElementById("simHeroEquip").textContent = `🗡️ ${equips[sel.stage]}`;
  document.getElementById("simProjAsset").textContent = fmtMoney(sel.assets);
  document.getElementById("simProjMDiv").textContent = fmtMoney(sel.monthlyDiv);
  document.getElementById("simProjADiv").textContent = `${t("sim.projAnnualDiv")}: ${fmtMoney(sel.annualDiv)}`;
  document.getElementById("simProjCover").textContent = `${sel.coverRate.toFixed(1)}%`;
  document.getElementById("simProjCoverBar").style.width = `${Math.min(100, sel.coverRate)}%`;

  drawPortraitCanvas("simHeroCanvas", sel.stage);
  renderSimChart(res.series, t);
}

function renderSimChart(series, t) {
  const cv = document.getElementById("cSimChart");
  if (!cv || typeof Chart === "undefined") return;
  if (store.charts.sim) store.charts.sim.destroy();

  const masked = store.state.privacy;
  store.charts.sim = new Chart(cv, {
    type: "bar",
    data: {
      labels: series.map((s) => `${s.year}Y`),
      datasets: [
        {
          type: "line",
          label: t("sim.chartAssetLbl"),
          data: masked ? series.map(() => 0) : series.map((s) => Math.round(s.assets / 10000)),
          borderColor: "#fbbf24",
          backgroundColor: "rgba(251,191,36,0.15)",
          fill: true,
          tension: 0.28,
          yAxisID: "y"
        },
        {
          type: "bar",
          label: t("sim.chartDivLbl"),
          data: masked ? series.map(() => 0) : series.map((s) => Math.round(s.annualDiv / 10000)),
          backgroundColor: "rgba(16,185,129,0.7)",
          borderRadius: 3,
          yAxisID: "y1"
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { labels: { color: "#cbd5e1", font: { size: 11 } } },
        tooltip: {
          enabled: !masked
        }
      },
      scales: {
        x: { ticks: { color: "#94a3b8", maxTicksLimit: 10 } },
        y: {
          position: "left",
          beginAtZero: true,
          ticks: { color: "#fbbf24" }
        },
        y1: {
          position: "right",
          beginAtZero: true,
          grid: { drawOnChartArea: false },
          ticks: { color: "#34d399" }
        }
      }
    }
  });
}

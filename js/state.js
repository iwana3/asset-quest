// =========================================================================
// STATE MANAGEMENT, BACKWARD COMPATIBILITY, MARKET DATA & CORE STATS
// =========================================================================

import {
  DEFAULT_QUICK_PRESETS,
  ETF_PRESETS,
  EVO_THRESHOLDS,
  HERO_STAGE_THRESHOLDS,
  MONSTERS,
  RARITY_ORDER
} from "./data.js";

export const STORAGE_KEY = "asset_quest_v5";

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const getMonthStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export function makeFreshState(lang = "ja") {
  return {
    lang,
    privacy: false,
    sound: true,
    bgm: false,
    taxMode: true,
    autoMarketSync: true,
    tutorialDone: false,
    heroName: "冒険者",
    monthlyBudgetTarget: 200000,
    nisaMode: "couple",
    assets: [],
    goals: [{ id: uid(), title: "資産1,000万円突破", target: 10000000, link: "total" }],
    transactions: [],
    templates: [],
    quickPresets: DEFAULT_QUICK_PRESETS.map((p) => ({ ...p })),
    quickPresetInstant: false,
    history: [{ month: getMonthStr(), total: 0 }],
    unlockedTrophies: [],
    guildFriends: [],
    simPrefs: {
      years: 10,
      monthlyInvest: 100000,
      capGrowthPct: 3.0,
      divYieldPct: null,
      reinvest: true
    },
    adventure: {
      gold: 300,
      maxFloor: 0,
      monsters: [],
      party: [],
      alloc: { vit: 0, str: 0, agi: 0, int: 0, luk: 0 },
      autoRetry: false,
      lastClaimAt: Date.now()
    }
  };
}

export function normalizeState(raw) {
  const base = makeFreshState(raw?.lang || "ja");
  if (!raw || typeof raw !== "object") return base;

  const merged = {
    ...base,
    ...raw,
    bgm: typeof raw.bgm === "boolean" ? raw.bgm : false,
    sound: typeof raw.sound === "boolean" ? raw.sound : true,
    privacy: typeof raw.privacy === "boolean" ? raw.privacy : false,
    taxMode: typeof raw.taxMode === "boolean" ? raw.taxMode : true,
    autoMarketSync: typeof raw.autoMarketSync === "boolean" ? raw.autoMarketSync : true,
    assets: Array.isArray(raw.assets) ? raw.assets : [],
    goals: Array.isArray(raw.goals) ? raw.goals : base.goals,
    transactions: Array.isArray(raw.transactions) ? raw.transactions : [],
    templates: Array.isArray(raw.templates) ? raw.templates : [],
    quickPresets:
      Array.isArray(raw.quickPresets) && raw.quickPresets.length > 0
        ? raw.quickPresets
        : base.quickPresets,
    quickPresetInstant: Boolean(raw.quickPresetInstant),
    history:
      Array.isArray(raw.history) && raw.history.length > 0
        ? raw.history
        : base.history,
    unlockedTrophies: Array.isArray(raw.unlockedTrophies) ? raw.unlockedTrophies : [],
    guildFriends: Array.isArray(raw.guildFriends) ? raw.guildFriends : [],
    simPrefs: {
      ...base.simPrefs,
      ...(raw.simPrefs || {})
    },
    adventure: {
      ...base.adventure,
      ...(raw.adventure || {}),
      monsters: Array.isArray(raw.adventure?.monsters) ? raw.adventure.monsters : [],
      party: Array.isArray(raw.adventure?.party) ? raw.adventure.party : [],
      alloc: {
        vit: Math.max(0, Math.floor(raw.adventure?.alloc?.vit || 0)),
        str: Math.max(0, Math.floor(raw.adventure?.alloc?.str || 0)),
        agi: Math.max(0, Math.floor(raw.adventure?.alloc?.agi || 0)),
        int: Math.max(0, Math.floor(raw.adventure?.alloc?.int || 0)),
        luk: Math.max(0, Math.floor(raw.adventure?.alloc?.luk || 0))
      },
      autoRetry: Boolean(raw.adventure?.autoRetry),
      lastClaimAt:
        typeof raw.adventure?.lastClaimAt === "number"
          ? raw.adventure.lastClaimAt
          : Date.now()
    }
  };

  return merged;
}

export function loadStateFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("asset_quest_v4");
    if (raw) {
      return normalizeState(JSON.parse(raw));
    }
  } catch (e) {
    console.warn("Failed to parse saved state:", e);
  }
  return makeFreshState("ja");
}

// Reactive app store object shared across ES modules
export const store = {
  state: loadStateFromStorage(),
  currentTab: "dashboard",
  assetsSubTab: "portfolio", // portfolio | future
  advSubTab: "dungeon", // dungeon | eggs | dex | skills
  questsSubTab: "quests", // quests | tavern
  budgetMonth: getMonthStr(),
  txFilter: "all",
  payerFilter: "all", // all | self | spouse | shared
  selectedPayer: "shared", // for budget form
  quickTxPayer: "shared", // for quick tx modal
  editingPresets: false,
  localUpdatedAt: Number(localStorage.getItem("aq_local_updated_at") || 0),
  charts: {},
  marketData: {
    loaded: false,
    isFallback: true,
    updatedAt: null,
    fetchedAt: 0,
    usdJpy: 152.0,
    items: {}
  }
};

let onSaveHook = null;
export function setSaveHook(fn) {
  onSaveHook = fn;
}

export function saveState(skipCloud = false, customUpdatedAt = null) {
  const ts = customUpdatedAt || Date.now();
  store.localUpdatedAt = ts;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.state));
    localStorage.setItem("aq_local_updated_at", String(ts));
  } catch (e) {
    console.warn("LocalStorage save failed:", e);
  }
  if (!skipCloud && onSaveHook) {
    onSaveHook();
  }
}

export function replaceState(nextRaw, skipCloud = true, cloudUpdatedAt = null) {
  store.state = normalizeState(nextRaw);
  saveState(skipCloud, cloudUpdatedAt || Date.now());
}

// =========================================================================
// MARKET DATA LOADER (data/market_data.json with built-in fallback)
// =========================================================================
export async function loadMarketData() {
  // Build built-in fallback map first
  const fallbackItems = {};
  ETF_PRESETS.forEach((p) => {
    if (p.ticker) {
      fallbackItems[p.ticker] = {
        ticker: p.ticker,
        name: p.name,
        cat: p.cat,
        nisa: p.nisa,
        priceUnit: p.priceUnit || 1,
        price: p.priceJpy,
        priceJpy: p.priceJpy,
        yieldPct: p.yld,
        divMonths: p.months,
        divSchedule: p.divSchedule ? { ...p.divSchedule } : {},
        keywords: ""
      };
    }
  });
  store.marketData.items = fallbackItems;

  try {
    const res = await fetch(`./data/market_data.json?t=${Math.floor(Date.now() / 60000)}`, {
      cache: "no-store"
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data && data.items && typeof data.items === "object") {
      store.marketData = {
        loaded: true,
        isFallback: false,
        updatedAt: data.updatedAt || null,
        fetchedAt: Date.now(),
        usdJpy: data.usdJpy || 161.59,
        items: { ...fallbackItems, ...data.items }
      };
      return store.marketData;
    }
  } catch (e) {
    console.info("Market data fetch failed, using built-in fallback:", e.message || e);
  }
  store.marketData.loaded = true;
  store.marketData.isFallback = true;
  store.marketData.fetchedAt = Date.now();
  return store.marketData;
}

function normalizeSearchStr(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60)) // Katakana -> Hiragana
    .replace(/[\s\-_・（）()＆&]/g, "");
}

export function searchMarketCatalog(query, limit = 12) {
  const all = Object.values(store.marketData.items || {});
  const q = normalizeSearchStr(query);
  if (!q) return all.slice(0, limit);
  const scored = [];
  for (const item of all) {
    const code = normalizeSearchStr((item.ticker || "").replace(".T", ""));
    const name = normalizeSearchStr(item.name);
    const kw = normalizeSearchStr(item.keywords);
    let score = 0;
    if (code === q) score = 100;
    else if (code.startsWith(q)) score = 80;
    else if (name.includes(q)) score = 60;
    else if (kw.includes(q)) score = 45;
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.item);
}

export function getAssetPriceUnit(asset) {
  if (Number(asset?.priceUnit) === 10000) return 10000;
  const live = findMarketItemForAsset(asset);
  if (live && Number(live.priceUnit) === 10000) return 10000;
  return 1;
}

export function findMarketItemForAsset(asset) {
  if (!asset) return null;
  const items = store.marketData.items || {};
  if (asset.ticker && items[asset.ticker]) return items[asset.ticker];
  const upperName = String(asset.name || "").toUpperCase();
  const normName = normalizeSearchStr(asset.name);
  return (
    Object.values(items).find((item) => {
      const code = String(item.ticker || "").replace(".T", "").toUpperCase();
      if (code && code.length >= 3 && upperName.includes(code)) return true;
      const iname = normalizeSearchStr(item.name);
      if (iname && normName && (normName === iname || (normName.includes("おるかん") && item.ticker === "0331418A") || (normName.includes("sp500") && normName.includes("emaxis") && item.ticker === "03311187"))) {
        return true;
      }
      return false;
    }) || null
  );
}

// Auto-update holdings with shares > 0 using latest market prices/NAVs on app launch / foreground
export function syncHoldingsWithMarketData() {
  let updatedCount = 0;
  let totalDiff = 0;

  store.state.assets.forEach((a) => {
    const shares = Number(a.shares) || 0;
    if (shares <= 0) return;
    const live = findMarketItemForAsset(a);
    if (!live || !(Number(live.priceJpy) > 0)) return;

    const unit = Number(live.priceUnit) || Number(a.priceUnit) || 1;
    const newPrice = Number(live.priceJpy);
    const newBal = Math.round((shares / unit) * newPrice);
    const oldBal = Number(a.balance) || 0;
    const diff = newBal - oldBal;

    a.ticker = live.ticker;
    a.priceUnit = unit;
    a.unitPrice = newPrice;
    if (typeof live.yieldPct === "number" && !hasRealDivSchedule(a)) {
      a.yieldPct = live.yieldPct;
    }
    if (diff !== 0) {
      a.balance = newBal;
      totalDiff += diff;
      updatedCount++;
    }
  });

  if (updatedCount > 0) {
    const ym = getMonthStr();
    const total = store.state.assets.reduce((s, a) => s + (Number(a.balance) || 0), 0);
    const idx = store.state.history.findIndex((h) => h.month === ym);
    if (idx >= 0) store.state.history[idx].total = total;
    else store.state.history.push({ month: ym, total });
  }

  return { updatedCount, totalDiff };
}

export function getMergedPresets() {
  return ETF_PRESETS.map((p) => {
    const live = p.ticker ? store.marketData.items[p.ticker] : null;
    if (!live) return { ...p };
    return {
      ...p,
      yld: typeof live.yieldPct === "number" ? live.yieldPct : p.yld,
      priceJpy: typeof live.priceJpy === "number" ? live.priceJpy : p.priceJpy,
      months: live.divMonths || p.months,
      divSchedule:
        live.divSchedule && Object.keys(live.divSchedule).length > 0
          ? { ...live.divSchedule }
          : p.divSchedule
    };
  });
}

// =========================================================================
// REAL QUARTERLY DIVIDEND & CORE STATS CALCULATION
// =========================================================================
export function hasRealDivSchedule(asset) {
  const shares = Number(asset?.shares) || 0;
  if (shares <= 0 || !asset?.divSchedule || typeof asset.divSchedule !== "object") {
    return false;
  }
  return Object.values(asset.divSchedule).some((v) => Number(v) > 0);
}

export const JP_DIV_TAX_RATE = 0.20315;

export function isAssetTaxable(asset) {
  return asset?.nisaType !== "成長枠" && asset?.nisaType !== "つみたて枠";
}

export function getDividendTaxMultiplier(asset) {
  if (!store.state.taxMode) return 1.0;
  return isAssetTaxable(asset) ? 1 - JP_DIV_TAX_RATE : 1.0;
}

export function calcAssetMonthlyDividends(asset) {
  const arr = new Array(12).fill(0);
  const taxMult = getDividendTaxMultiplier(asset);

  if (hasRealDivSchedule(asset)) {
    const shares = Number(asset.shares) || 0;
    for (let m = 1; m <= 12; m++) {
      const perShare = Number(asset.divSchedule[String(m)] ?? asset.divSchedule[m]) || 0;
      if (perShare > 0) {
        arr[m - 1] = Math.round(shares * perShare * taxMult);
      }
    }
    return arr;
  }

  const ann = (Number(asset.balance) || 0) * ((Number(asset.yieldPct) || 0) / 100) * taxMult;
  if (ann <= 0) return arr;
  const ms = (asset.divMonths || "6,12")
    .split(",")
    .map((x) => parseInt(x.trim(), 10))
    .filter((m) => m >= 1 && m <= 12);
  const listM = ms.length ? ms : [6, 12];
  listM.forEach((m) => {
    arr[m - 1] += Math.round(ann / listM.length);
  });
  return arr;
}

export function calcAssetAnnualDividend(asset) {
  const taxMult = getDividendTaxMultiplier(asset);
  if (hasRealDivSchedule(asset)) {
    return calcAssetMonthlyDividends(asset).reduce((s, v) => s + v, 0);
  }
  return (Number(asset.balance) || 0) * ((Number(asset.yieldPct) || 0) / 100) * taxMult;
}

export function getStatPointSummary() {
  const st = getStats();
  const maxFloor = store.state.adventure.maxFloor || 0;
  const alloc = store.state.adventure.alloc || { vit: 0, str: 0, agi: 0, int: 0, luk: 0 };
  const lvSp = st.lv * 3;
  const floorSp = maxFloor * 2;
  const totalSp = lvSp + floorSp;
  const spentSp = (alloc.vit || 0) + (alloc.str || 0) + (alloc.agi || 0) + (alloc.int || 0) + (alloc.luk || 0);
  const remainSp = Math.max(0, totalSp - spentSp);
  return { lvSp, floorSp, totalSp, spentSp, remainSp, alloc };
}

export function getHeroStage(totalAssets) {
  for (let i = HERO_STAGE_THRESHOLDS.length - 1; i >= 0; i--) {
    if (totalAssets >= HERO_STAGE_THRESHOLDS[i]) return i;
  }
  return 0;
}

export function getAssetCostBasis(asset) {
  const shares = Number(asset?.shares) || 0;
  const avgCost = Number(asset?.avgCost) || 0;
  const unit = getAssetPriceUnit(asset);
  if (shares > 0 && avgCost > 0) {
    return Math.round((shares / unit) * avgCost);
  }
  return Number(asset?.balance) || 0;
}

export function getAssetMetrics(asset) {
  const balance = Number(asset?.balance) || 0;
  const shares = Number(asset?.shares) || 0;
  const avgCost = Number(asset?.avgCost) || 0;
  const unit = getAssetPriceUnit(asset);
  const hasCostBasis = shares > 0 && avgCost > 0;
  const costBasis = hasCostBasis ? Math.round((shares / unit) * avgCost) : balance;
  const pl = hasCostBasis ? balance - costBasis : 0;
  const plPct = hasCostBasis && costBasis > 0 ? (pl / costBasis) * 100 : 0;
  const annualDiv = calcAssetAnnualDividend(asset);
  const yoc = hasCostBasis && costBasis > 0 ? (annualDiv / costBasis) * 100 : 0;
  return { balance, shares, avgCost, unit, hasCostBasis, costBasis, pl, plPct, annualDiv, yoc };
}

export function recomputeAssetFromLots(asset) {
  if (!asset || !Array.isArray(asset.lots) || asset.lots.length === 0) return;
  const unit = getAssetPriceUnit(asset);
  let totalShares = 0;
  let totalWeightedCost = 0;
  let latestDate = "";
  asset.lots.forEach((lot) => {
    const sh = Math.max(0, Number(lot.shares) || 0);
    const uc = Math.max(0, Number(lot.unitCost) || 0);
    totalShares += sh;
    totalWeightedCost += sh * uc;
    if (lot.date && lot.date > latestDate) latestDate = lot.date;
  });
  asset.shares = totalShares;
  asset.avgCost = totalShares > 0 ? Number((totalWeightedCost / totalShares).toFixed(2)) : 0;
  if (latestDate) asset.acquiredDate = latestDate;
  const live = findMarketItemForAsset(asset);
  const price = (live && Number(live.priceJpy) > 0) ? Number(live.priceJpy) : (Number(asset.unitPrice) || asset.avgCost);
  if (totalShares > 0 && price > 0) {
    asset.priceUnit = unit;
    asset.unitPrice = price;
    asset.balance = Math.round((totalShares / unit) * price);
  }
}

export function getStats() {
  const state = store.state;
  const totalAssets = state.assets.reduce((s, a) => s + (Number(a.balance) || 0), 0);
  const cashAssets = state.assets
    .filter((a) => a.category === "現金・預金")
    .reduce((s, a) => s + (Number(a.balance) || 0), 0);
  // Real NISA lifetime quota is tracked by BOOK COST (acquisition cost basis), not inflated market value!
  const nisaGrowth = state.assets
    .filter((a) => a.nisaType === "成長枠")
    .reduce((s, a) => s + getAssetCostBasis(a), 0);
  const nisaTsumi = state.assets
    .filter((a) => a.nisaType === "つみたて枠")
    .reduce((s, a) => s + getAssetCostBasis(a), 0);
  const nisaAssets = nisaGrowth + nisaTsumi;

  let totalCostBasis = 0;
  let totalUnrealizedPL = 0;
  let hasAnyCostBasis = false;
  state.assets.forEach((a) => {
    const m = getAssetMetrics(a);
    totalCostBasis += m.costBasis;
    if (m.hasCostBasis) {
      hasAnyCostBasis = true;
      totalUnrealizedPL += m.pl;
    }
  });
  const totalUnrealizedPct = totalCostBasis > 0 ? (totalUnrealizedPL / totalCostBasis) * 100 : 0;

  const monthlyDivArr = new Array(12).fill(0);
  let annualDiv = 0;
  state.assets.forEach((a) => {
    const mArr = calcAssetMonthlyDividends(a);
    for (let i = 0; i < 12; i++) monthlyDivArr[i] += mArr[i];
    annualDiv += calcAssetAnnualDividend(a);
  });
  const monthlyDiv = annualDiv / 12;
  const portfolioYieldPct = totalAssets > 0 ? (annualDiv / totalAssets) * 100 : 3.5;

  const lv = 1 + Math.floor(totalAssets / 100000);
  const lvProg = ((totalAssets % 100000) / 100000) * 100;
  const nextLvRem = 100000 - (totalAssets % 100000);
  const stage = getHeroStage(totalAssets);

  const monthTx = state.transactions.filter((tx) => tx.date && tx.date.startsWith(store.budgetMonth));
  const mIncome = monthTx.filter((tx) => tx.type === "income").reduce((s, tx) => s + tx.amount, 0);
  const mExpenseTx = monthTx.filter(
    (tx) => tx.type === "expense" || tx.type === "fixed" || tx.type === "variable"
  );
  const mExpense = mExpenseTx.reduce((s, tx) => s + tx.amount, 0);
  const mInvest = monthTx
    .filter((tx) => tx.type === "invest" || tx.type === "saving")
    .reduce((s, tx) => s + tx.amount, 0);
  const mFree = mIncome - mExpense - mInvest;
  const mCashflow = mIncome - mExpense;
  const savingsRate = mIncome > 0 ? Math.max(0, ((mIncome - mExpense) / mIncome) * 100) : 0;
  const baseExpense = mExpense > 0 ? mExpense : state.monthlyBudgetTarget || 200000;
  const coverRate = baseExpense > 0 ? (monthlyDiv / baseExpense) * 100 : 0;

  // Payer expense breakdown (self / spouse / shared)
  const payerTotals = { self: 0, spouse: 0, shared: 0 };
  mExpenseTx.forEach((tx) => {
    const p = tx.payer === "self" || tx.payer === "spouse" || tx.payer === "shared" ? tx.payer : "shared";
    payerTotals[p] += tx.amount;
  });

  return {
    totalAssets,
    totalCostBasis,
    totalUnrealizedPL,
    totalUnrealizedPct,
    hasAnyCostBasis,
    cashAssets,
    nisaGrowth,
    nisaTsumi,
    nisaAssets,
    annualDiv,
    monthlyDiv,
    monthlyDivArr,
    portfolioYieldPct,
    lv,
    lvProg,
    nextLvRem,
    stage,
    monthTx,
    mIncome,
    mExpense,
    mInvest,
    mFree,
    mCashflow,
    savingsRate,
    baseExpense,
    coverRate,
    payerTotals
  };
}

// =========================================================================
// MONSTER EVOLUTION & OFFLINE REWARD CALCULATION
// =========================================================================
export function getMonsterEvoStage(lb = 0) {
  if (lb >= EVO_THRESHOLDS[1]) return 2;
  if (lb >= EVO_THRESHOLDS[0]) return 1;
  return 0;
}

export function getEvolvedRarity(baseRarity, evoStage) {
  const idx = RARITY_ORDER.indexOf(baseRarity);
  if (idx < 0) return baseRarity;
  return RARITY_ORDER[Math.min(RARITY_ORDER.length - 1, idx + evoStage)];
}

export function getMonsterStats(mId, overrideLb = null) {
  const base = MONSTERS.find((m) => m.id === mId) || MONSTERS[0];
  const owned = store.state.adventure.monsters.find((m) => m.id === mId);
  const lb = overrideLb !== null ? overrideLb : owned ? owned.lb : 0;
  const evoStage = getMonsterEvoStage(lb);
  const evoMult = evoStage === 2 ? 1.6 : evoStage === 1 ? 1.3 : 1.0;
  const lbMult = 1 + lb * 0.15;
  const effectiveRarity = getEvolvedRarity(base.r, evoStage);
  return {
    ...base,
    lb,
    evoStage,
    effectiveRarity,
    c1Active: evoStage >= 1 && base.ec1 ? base.ec1 : base.c1,
    c2Active: evoStage >= 1 && base.ec2 ? base.ec2 : base.c2,
    hp: Math.round(base.hp * lbMult * evoMult),
    atk: Math.round(base.atk * lbMult * evoMult)
  };
}

export function calcOfflineChestReward() {
  const st = getStats();
  const last = store.state.adventure.lastClaimAt || Date.now();
  const elapsedMs = Math.max(0, Date.now() - last);
  const elapsedMins = Math.min(1440, Math.floor(elapsedMs / 60000)); // Cap 24h
  const goldPerMin = 1.2 + st.lv * 0.18 + st.monthlyDiv / 8000;
  const gold = Math.floor(elapsedMins * goldPerMin);
  return {
    elapsedMins,
    goldPerMin,
    gold,
    lv: st.lv,
    ready: elapsedMins >= 5 && gold >= 10
  };
}

export const fmtMoney = (n) =>
  store.state.privacy ? "¥***,***" : "¥" + Math.round(n || 0).toLocaleString();

export const fmtMan = (n) =>
  store.state.privacy ? "***" : Math.round((n || 0) / 10000).toLocaleString();

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

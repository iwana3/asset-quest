// =========================================================================
// STATE MANAGEMENT, BACKWARD COMPATIBILITY, MARKET DATA & CORE STATS
// =========================================================================

import {
  CLUB_DAILY_EVENTS,
  CLUB_DAILY_LIMITS,
  CLUB_SKILLS,
  DAILY_ISLAND_WISHES,
  DEFAULT_QUICK_PRESETS,
  ETF_PRESETS,
  EVO_THRESHOLDS,
  HERO_STAGE_THRESHOLDS,
  HOME_UPGRADES,
  INVESTOR_RANKS,
  MONSTERS,
  RARITY_ORDER,
  TOWN_AREAS,
  TOWN_BUILDINGS,
  TOWN_DECOS,
  TOWN_LAWS,
  TOWN_RESIDENTS,
  TOWN_SYNERGIES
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
    syncSavingToCash: true,
    tutorialDone: false,
    heroName: "FIREチャレンジャー",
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
      gold: 50000,
      maxFloor: 0,
      monsters: [],
      party: [],
      alloc: { vit: 0, str: 0, agi: 0, int: 0, luk: 0 },
      autoRetry: false,
      startFloor: 1,
      farmMode: false,
      loginStreak: 0,
      lastLoginDate: "",
      budgetBonusDate: "",
      budgetBonusToday: 0,
      lastClaimAt: Date.now()
    },
    town: {
      buildings: { home: 1 },
      grid: { "0,1": { kind: "bld", id: "home" } },
      clearedTiles: [],
      residents: ["hero", "shiba"],
      laws: [],
      overdriveUntil: 0,
      timeMode: "auto", // auto | morning | day | sunset | night
      weather: "snow", // snow | blizzard | storm | aurora
      islandName: "",
      lastHarvestAt: Date.now(),
      daily: { date: "", greets: 0, builds: 0, claimed: [] }
    },
    club: {
      day: 1,
      hour: 8, // 8..24
      energy: 100,
      hunger: 90,
      mood: 85,
      location: "home", // home | work | lab | cafe | onsen | arena
      earnLv: 1,
      earnXp: 0,
      investLv: 1,
      investXp: 0,
      holdLv: 1,
      holdXp: 0,
      sp: 2,
      unlockedSkills: [],
      equippedSkills: [],
      divShares: 0, // In-game dividend machine units (+35G/day each)
      homeLv: 0, // 0..5 (6-stage Home Evolution purchased with in-game G!)
      tradeProfit: 0,
      tradeWins: 0,
      tradeCount: 0,
      bestTrade: 0,
      selectedStock: "jp_auto",
      totalEarned: 0,
      yenMigrated: true,
      daily: { meals: 0, workShifts: 0, cafes: 0, saunas: 0, trades: 0 },
      dailyEvent: "normal",
      rentArrears: false,
      overworked: false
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
    syncSavingToCash: typeof raw.syncSavingToCash === "boolean" ? raw.syncSavingToCash : true,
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
      startFloor: Math.max(1, Math.floor(raw.adventure?.startFloor || 1)),
      farmMode: Boolean(raw.adventure?.farmMode),
      loginStreak: Math.max(0, Math.floor(raw.adventure?.loginStreak || 0)),
      lastLoginDate: typeof raw.adventure?.lastLoginDate === "string" ? raw.adventure.lastLoginDate : "",
      lastClaimAt:
        typeof raw.adventure?.lastClaimAt === "number"
          ? raw.adventure.lastClaimAt
          : Date.now()
    },
    town: {
      buildings:
        raw.town?.buildings && typeof raw.town.buildings === "object"
          ? { home: 1, ...raw.town.buildings }
          : { home: 1 },
      grid:
        raw.town?.grid && typeof raw.town.grid === "object" && Object.keys(raw.town.grid).length > 0
          ? { ...raw.town.grid }
          : null,
      clearedTiles: Array.isArray(raw.town?.clearedTiles) ? [...raw.town.clearedTiles] : [],
      residents:
        Array.isArray(raw.town?.residents) && raw.town.residents.length > 0
          ? Array.from(new Set(["hero", ...raw.town.residents]))
          : ["hero", "shiba"],
      laws: Array.isArray(raw.town?.laws) ? [...raw.town.laws] : [],
      overdriveUntil: typeof raw.town?.overdriveUntil === "number" ? raw.town.overdriveUntil : 0,
      timeMode: ["auto", "morning", "day", "sunset", "night"].includes(raw.town?.timeMode)
        ? raw.town.timeMode
        : "auto",
      weather: ["snow", "blizzard", "storm", "aurora"].includes(raw.town?.weather)
        ? raw.town.weather
        : "snow",
      islandName: typeof raw.town?.islandName === "string" ? raw.town.islandName : "",
      lastHarvestAt: typeof raw.town?.lastHarvestAt === "number" ? raw.town.lastHarvestAt : Date.now(),
      daily:
        raw.town?.daily && typeof raw.town.daily === "object"
          ? {
              date: typeof raw.town.daily.date === "string" ? raw.town.daily.date : "",
              greets: Number(raw.town.daily.greets) || 0,
              builds: Number(raw.town.daily.builds) || 0,
              claimed: Array.isArray(raw.town.daily.claimed) ? [...raw.town.daily.claimed] : []
            }
          : { date: "", greets: 0, builds: 0, claimed: [] }
    },
    club: {
      day: Math.max(1, Math.floor(raw.club?.day || 1)),
      hour: Math.max(6, Math.min(24, Math.floor(raw.club?.hour ?? 8))),
      energy: Math.max(0, Math.min(100, Math.round(raw.club?.energy ?? 100))),
      hunger: Math.max(0, Math.min(100, Math.round(raw.club?.hunger ?? 90))),
      mood: Math.max(0, Math.min(100, Math.round(raw.club?.mood ?? 85))),
      location: ["home", "work", "town", "sauna"].includes(raw.club?.location)
        ? raw.club.location
        : "home",
      earnLv: Math.max(1, Math.min(99, Math.floor(raw.club?.earnLv || 1))),
      earnXp: Math.max(0, Math.floor(raw.club?.earnXp || 0)),
      investLv: Math.max(1, Math.min(99, Math.floor(raw.club?.investLv || 1))),
      investXp: Math.max(0, Math.floor(raw.club?.investXp || 0)),
      holdLv: Math.max(1, Math.min(99, Math.floor(raw.club?.holdLv || 1))),
      holdXp: Math.max(0, Math.floor(raw.club?.holdXp || 0)),
      sp: Math.max(0, Math.floor(raw.club?.sp ?? 2)),
      unlockedSkills: Array.isArray(raw.club?.unlockedSkills)
        ? [...new Set(raw.club.unlockedSkills)].filter((id) => CLUB_SKILLS.some((s) => s.id === id))
        : [],
      equippedSkills: Array.isArray(raw.club?.equippedSkills)
        ? [...new Set(raw.club.equippedSkills)].filter((id) => CLUB_SKILLS.some((s) => s.id === id)).slice(0, 4)
        : [],
      divShares: Math.max(0, Math.floor(raw.club?.divShares || 0)),
      homeLv: Math.max(0, Math.min(HOME_UPGRADES.length - 1, Math.floor(raw.club?.homeLv || 0))),
      tradeProfit: Math.round(Number(raw.club?.tradeProfit) || 0),
      tradeWins: Math.max(0, Math.floor(raw.club?.tradeWins || 0)),
      tradeCount: Math.max(0, Math.floor(raw.club?.tradeCount || 0)),
      bestTrade: Math.max(0, Math.round(Number(raw.club?.bestTrade) || 0)),
      selectedStock: typeof raw.club?.selectedStock === "string" ? raw.club.selectedStock : "jp_auto",
      totalEarned: Math.max(0, Math.floor(raw.club?.totalEarned || 0)),
      yenMigrated: true,
      daily: {
        meals: Math.max(0, Math.floor(raw.club?.daily?.meals || 0)),
        workShifts: Math.max(0, Math.floor(raw.club?.daily?.workShifts || 0)),
        cafes: Math.max(0, Math.floor(raw.club?.daily?.cafes || 0)),
        saunas: Math.max(0, Math.floor(raw.club?.daily?.saunas || 0)),
        trades: Math.max(0, Math.floor(raw.club?.daily?.trades || 0))
      },
      dailyEvent: CLUB_DAILY_EVENTS.some((e) => e.id === raw.club?.dailyEvent) ? raw.club.dailyEvent : "normal",
      rentArrears: Boolean(raw.club?.rentArrears),
      overworked: Boolean(raw.club?.overworked)
    }
  };

  // Seamless one-time migration from legacy fake "G" currency to realistic Japanese Yen (¥)
  if (!raw.club?.yenMigrated) {
    const oldG = Math.max(0, Number(raw.adventure?.gold || 300));
    merged.adventure.gold = Math.max(50000, Math.round(oldG * 100));
    merged.club.totalEarned = merged.club.totalEarned < 5000 ? 0 : Math.round(merged.club.totalEarned * 100);
    merged.club.tradeProfit = Math.abs(merged.club.tradeProfit) < 5000 ? 0 : Math.round(merged.club.tradeProfit * 100);
    merged.club.bestTrade = merged.club.bestTrade < 5000 ? 0 : Math.round(merged.club.bestTrade * 100);
  }

  // Auto-migrate legacy grids (6x6 / 10x6) into 4x3 underground cross-section bays (B1F..B4F x 3)
  const validKey = (k) => {
    const parts = String(k).split(",").map(Number);
    return parts.length === 2 && parts[0] >= 0 && parts[0] < 4 && parts[1] >= 0 && parts[1] < 3;
  };
  const needsMigrate =
    !merged.town.grid ||
    Object.keys(merged.town.grid).some((k) => !validKey(k)) ||
    !Object.values(merged.town.grid).some((c) => c && c.kind === "bld" && c.id === "home");

  if (needsMigrate) {
    const oldGrid = merged.town.grid || {};
    const newGrid = {};
    const slotOrder = [
      "0,1", "0,0", "0,2",
      "1,1", "1,0", "1,2",
      "2,1", "2,0", "2,2",
      "3,1", "3,0", "3,2"
    ];
    let slotIdx = 0;
    // Place home at B1F center (0,1) first
    newGrid["0,1"] = { kind: "bld", id: "home" };
    slotIdx = 1;
    Object.entries(merged.town.buildings).forEach(([bId, lv]) => {
      if (bId !== "home" && lv > 0 && slotIdx < slotOrder.length) {
        newGrid[slotOrder[slotIdx++]] = { kind: "bld", id: bId };
      }
    });
    // Preserve up to remaining slots of decos if any
    Object.values(oldGrid).forEach((cell) => {
      if (cell && cell.kind === "deco" && slotIdx < slotOrder.length) {
        newGrid[slotOrder[slotIdx++]] = { kind: "deco", id: cell.id };
      }
    });
    merged.town.grid = newGrid;
  }
  merged.town.clearedTiles = (merged.town.clearedTiles || []).filter(validKey);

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
  advSubTab: "island", // island | build | residents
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
  const mInvestOnly = monthTx.filter((tx) => tx.type === "invest").reduce((s, tx) => s + tx.amount, 0);
  const mSaving = monthTx.filter((tx) => tx.type === "saving").reduce((s, tx) => s + tx.amount, 0);
  const mInvest = mInvestOnly + mSaving;
  const mFree = mIncome > 0 ? mIncome - mExpense - mInvest : 0;
  const mCashflow = mIncome - mExpense;
  // Accurate Savings & Investment Rate: directly reflects logged Saving + Invest!
  const savingsRate =
    mIncome > 0
      ? Math.min(100, Math.max(0, (mInvest / mIncome) * 100))
      : mInvest > 0
      ? Math.min(100, (mInvest / Math.max(1, mExpense + mInvest)) * 100)
      : 0;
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
    mInvestOnly,
    mSaving,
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

// =========================================================================
// DAILY CONSECUTIVE LOGIN BONUS, BUDGET STREAK BLESSING & WARP CHECKPOINTS
// =========================================================================
export const LOGIN_BONUS_REWARDS = [5000, 8000, 12000, 15000, 20000, 30000, 50000];

export function getLocalDateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function getDailyLoginStatus() {
  const adv = store.state.adventure;
  const st = getStats();
  const today = getLocalDateStr(0);
  const yesterday = getLocalDateStr(-1);
  const claimedToday = adv.lastLoginDate === today;
  const isConsecutive = adv.lastLoginDate === yesterday;
  const currentStreak = claimedToday ? Math.max(1, adv.loginStreak || 1) : isConsecutive ? adv.loginStreak || 0 : 0;
  const nextStreak = claimedToday ? currentStreak : currentStreak + 1;
  const activeDayIndex = (nextStreak - 1) % 7; // 0..6
  const weekCycle = Math.floor((nextStreak - 1) / 7);
  const weekMult = Math.min(2.0, Number((1 + weekCycle * 0.15).toFixed(2)));
  // Real-world asset Rank ONLY scales the Daily Login Bonus payout!
  const rankMult = Number((1 + Math.min(3.0, Math.max(0, (st.lv || 1) - 1) * 0.04)).toFixed(2));

  const days = LOGIN_BONUS_REWARDS.map((baseG, idx) => {
    const reward = Math.round(baseG * weekMult * rankMult);
    const claimed = claimedToday ? idx <= activeDayIndex : idx < activeDayIndex;
    const isToday = idx === activeDayIndex;
    return { day: idx + 1, reward, claimed, isToday };
  });

  return {
    today,
    claimedToday,
    canClaim: !claimedToday,
    currentStreak,
    nextStreak,
    activeDayIndex,
    activeDay: activeDayIndex + 1,
    weekMult,
    rankLv: st.lv || 1,
    rankMult,
    todayReward: days[activeDayIndex].reward,
    days
  };
}

export function claimDailyLoginBonus() {
  const status = getDailyLoginStatus();
  if (!status.canClaim) return { ok: false, status };
  store.state.adventure.lastLoginDate = status.today;
  store.state.adventure.loginStreak = status.nextStreak;
  store.state.adventure.gold += status.todayReward;
  saveState();
  return {
    ok: true,
    reward: status.todayReward,
    day: status.activeDay,
    streak: status.nextStreak,
    status: getDailyLoginStatus()
  };
}

export function getBudgetStreakBonus() {
  const dates = new Set(
    (store.state.transactions || [])
      .map((tx) => (typeof tx.date === "string" ? tx.date.slice(0, 10) : ""))
      .filter(Boolean)
  );
  const today = getLocalDateStr(0);
  const activeToday = dates.has(today);

  let streakDays = 0;
  let offset = activeToday ? 0 : -1;
  while (dates.has(getLocalDateStr(offset)) && streakDays < 365) {
    streakDays++;
    offset--;
  }

  let atkPct = 0;
  let goldPct = 0;
  let discountPct = 0;
  if (activeToday && streakDays >= 1) {
    if (streakDays >= 30) {
      atkPct = 50;
      goldPct = 75;
      discountPct = 25;
    } else if (streakDays >= 14) {
      atkPct = 38;
      goldPct = 55;
      discountPct = 20;
    } else if (streakDays >= 7) {
      atkPct = 28;
      goldPct = 40;
      discountPct = 15;
    } else if (streakDays >= 3) {
      atkPct = 18;
      goldPct = 25;
      discountPct = 12;
    } else {
      atkPct = 10;
      goldPct = 15;
      discountPct = 10;
    }
  }

  return {
    streakDays,
    activeToday,
    atkPct,
    goldPct,
    discountPct,
    atkMult: 1 + atkPct / 100,
    goldMult: 1 + goldPct / 100,
    discountMult: 1 - discountPct / 100
  };
}

// =========================================================================
// SURFACE DIORAMA + 4x3 UNDERGROUND CROSS-SECTION SHELTER HELPERS
// =========================================================================
export const GRID_ROWS = 4; // B1F (-5m), B2F (-15m), B3F (-30m), B4F (-50m)
export const GRID_COLS = 3; // Left Bay (0), Center Shaft Bay (1), Right Bay (2)
export const GRID_SIZE = 4; // legacy alias
export const PLOT_CLEAR_COST = 60;

export function getSurfaceTier(st = null) {
  const stats = st || getStats();
  if (stats.totalAssets >= 50000000 || stats.monthlyDiv >= 200000) return 3; // Tier 4: Aurora FIRE Sanctuary
  if (stats.totalAssets >= 10000000 || stats.monthlyDiv >= 50000) return 2; // Tier 3: Steampunk Settlement
  if (stats.totalAssets >= 1000000 || stats.monthlyDiv >= 3000) return 1; // Tier 2: Frontier Cabin & Greenhouse
  return 0; // Tier 1: Poor-Start Camp
}

export function getAutoUnlockedGridRing(st = null) {
  return getSurfaceTier(st);
}

export function getTileOreType(r, c) {
  // Rich underground mineral & geothermal magma veins embedded in unexcavated bedrock!
  if (r === 0 && c === 2) return "gold"; // B1F right: starter +110G vein
  if (r === 1 && (c === 0 || c === 2)) return "gold"; // B2F frost gold +110G
  if (r === 2 && (c === 0 || c === 2)) return "crystal"; // B3F deep crystal +150G
  if (r === 3) return "magma"; // B4F geothermal magma vein +250G!
  return null;
}

export function isTileCleared(r, c, st = null) {
  if (r < 0 || c < 0 || r >= GRID_ROWS || c >= GRID_COLS) return false;
  const ring = getAutoUnlockedGridRing(st);
  if (ring >= 3) return true; // All B1F..B4F (12/12)
  if (ring === 2 && r <= 2) return true; // B1F..B3F (9/12)
  if (ring === 1 && r <= 1) return true; // B1F..B2F (6/12)
  if (r === 0 && (c === 0 || c === 1)) return true; // Poor start: B1F Center (Core Lv1) + Left empty bay
  // Always clear any bay that already holds a building/deco
  if (store.state.town?.grid?.[`${r},${c}`]) return true;
  const cleared = store.state.town?.clearedTiles || [];
  return cleared.includes(`${r},${c}`);
}

export function findBuildingTile(bldId) {
  const grid = store.state.town?.grid || {};
  for (const [key, cell] of Object.entries(grid)) {
    if (cell && cell.kind === "bld" && cell.id === bldId) {
      const [r, c] = key.split(",").map(Number);
      return { key, r, c };
    }
  }
  return null;
}

export function findFirstEmptyClearedTile(st = null) {
  const grid = store.state.town?.grid || {};
  const core = findBuildingTile("home") || { r: 0, c: 1 };
  const candidates = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const key = `${r},${c}`;
      if (isTileCleared(r, c, st) && !grid[key]) {
        const dist = Math.hypot(r - core.r, c - core.c);
        candidates.push({ key, r, c, dist });
      }
    }
  }
  candidates.sort((a, b) => a.dist - b.dist);
  return candidates[0] || null;
}

export function getActiveTownSynergies() {
  const grid = store.state.town?.grid || {};
  const active = [];
  const pairs = [];

  for (const syn of TOWN_SYNERGIES) {
    const [aId, bId] = syn.pair;
    const tA = findBuildingTile(aId);
    const tB = findBuildingTile(bId);
    if (!tA || !tB) continue;
    const manhattan = Math.abs(tA.r - tB.r) + Math.abs(tA.c - tB.c);
    if (manhattan === 1) {
      active.push({ ...syn, from: tA, to: tB });
      pairs.push({ from: tA, to: tB, syn });
    }
  }

  const bonusScore = active.reduce((s, x) => s + x.scoreBonus, 0);
  const harvestBonusPct = active.reduce((s, x) => s + x.harvestPct, 0);
  return { active, pairs, bonusScore, harvestBonusPct };
}

export function getLawBonuses() {
  const enacted = new Set(store.state.town?.laws || []);
  let discountPct = 0;
  let harvestPct = 0;
  let heatBonus = 0;
  let hopeBonus = 0;
  let discontentMod = 0;
  TOWN_LAWS.forEach((law) => {
    if (enacted.has(law.id)) {
      discountPct += law.discountPct || 0;
      harvestPct += law.harvestPct || 0;
      heatBonus += law.heatBonus || 0;
      hopeBonus += law.hopeBonus || 0;
      discontentMod += law.discontentMod || 0;
    }
  });
  return { enacted, discountPct, harvestPct, heatBonus, hopeBonus, discontentMod };
}

export function isOverdriveActive() {
  return (store.state.town?.overdriveUntil || 0) > Date.now();
}

export function getPendingTownHarvest() {
  const town = store.state.town || {};
  const bMap = town.buildings || { home: 1 };
  let totalLv = 0;
  Object.values(bMap).forEach((lv) => (totalLv += Math.max(0, Math.floor(lv || 0))));
  const syn = getActiveTownSynergies();
  const laws = getLawBonuses();
  const streak = getBudgetStreakBonus();
  const odMult = isOverdriveActive() ? 1.5 : 1.0;
  const last = town.lastHarvestAt || Date.now();
  const elapsedMins = Math.min(480, Math.max(0, (Date.now() - last) / 60000)); // Cap 8h
  const ratePerHour = Math.round(
    (10 + totalLv * 7) * (1 + (syn.harvestBonusPct + laws.harvestPct) / 100) * streak.goldMult * odMult
  );
  const amount = Math.floor((elapsedMins / 60) * ratePerHour);
  return {
    amount,
    ratePerHour,
    elapsedMins: Math.floor(elapsedMins),
    ready: amount >= 5
  };
}

export function getDailyWishesStatus() {
  const today = getLocalDateStr(0);
  if (!store.state.town.daily || store.state.town.daily.date !== today) {
    store.state.town.daily = { date: today, greets: 0, builds: 0, claimed: [] };
  }
  const d = store.state.town.daily;
  const loggedToday = (store.state.transactions || []).some(
    (tx) => typeof tx.date === "string" && tx.date.slice(0, 10) === today
  );

  return DAILY_ISLAND_WISHES.map((w) => {
    let progress = 0;
    if (w.id === "daily_tx") progress = loggedToday ? 1 : 0;
    if (w.id === "daily_greet") progress = d.greets || 0;
    if (w.id === "daily_build") progress = d.builds || 0;
    const completed = progress >= w.target;
    const claimed = (d.claimed || []).includes(w.id);
    return { ...w, progress: Math.min(w.target, progress), completed, claimed, canClaim: completed && !claimed };
  });
}

export function isAreaUnlocked(areaId, st = null) {
  const area = TOWN_AREAS.find((a) => a.id === areaId);
  if (!area) return false;
  if (area.reqAssets <= 0 && area.reqDiv <= 0) return true;
  const stats = st || getStats();
  return stats.totalAssets >= area.reqAssets || stats.monthlyDiv >= area.reqDiv;
}

export function isBuildingUnlocked(bld, st = null) {
  const stats = st || getStats();
  if (!isAreaUnlocked(bld.area, stats)) return false;
  if (bld.extraReqAssets || bld.extraReqDiv) {
    return (
      stats.totalAssets >= (bld.extraReqAssets || Infinity) ||
      stats.monthlyDiv >= (bld.extraReqDiv || Infinity)
    );
  }
  return true;
}

export function getTotalBuildDiscountMult() {
  const streak = getBudgetStreakBonus();
  const laws = getLawBonuses();
  const totalDisc = Math.min(45, streak.discountPct + laws.discountPct);
  return 1 - totalDisc / 100;
}

export function getTownUpgradeCost(bld, curLv = 0) {
  if (curLv >= 5) return 0;
  const raw = Math.round(bld.baseCost * Math.pow(1.48, curLv));
  return Math.max(20, Math.round(raw * getTotalBuildDiscountMult()));
}

export function getResidentInviteCost(res) {
  if (!res || res.cost <= 0) return 0;
  return Math.max(20, Math.round(res.cost * getTotalBuildDiscountMult()));
}

export function getDecoCost(deco) {
  if (!deco) return 0;
  return Math.max(10, Math.round(deco.cost * getTotalBuildDiscountMult()));
}

export function getTownSummary() {
  const st = getStats();
  const town = store.state.town || { buildings: { home: 1 }, residents: ["hero", "shiba"], grid: {} };
  const bMap = town.buildings || {};
  const rList = Array.isArray(town.residents) ? town.residents : ["hero", "shiba"];
  const streak = getBudgetStreakBonus();
  const syn = getActiveTownSynergies();
  const laws = getLawBonuses();
  const overdrive = isOverdriveActive();

  let totalLv = 0;
  let builtCount = 0;
  let resortScore = 0;
  let basePop = 0;
  let bldHeat = 0;
  let bldHope = 0;
  TOWN_BUILDINGS.forEach((b) => {
    const lv = Math.max(0, Math.min(5, Math.floor(bMap[b.id] || 0)));
    if (lv > 0) {
      builtCount++;
      totalLv += lv;
      resortScore += b.score * lv;
      basePop += b.pop * lv;
      bldHeat += (b.heat || 2) * lv;
      bldHope += (b.hope || 3) * Math.min(3, lv);
    }
  });

  // Add deco scores & heat
  let decoCount = 0;
  let decoHeat = 0;
  Object.values(town.grid || {}).forEach((cell) => {
    if (cell?.kind === "deco") {
      decoCount++;
      const d = TOWN_DECOS.find((x) => x.id === cell.id);
      if (d) {
        resortScore += d.score;
        decoHeat += d.heat || 0;
      }
    }
  });
  resortScore += syn.bonusScore;

  let clearedCount = 0;
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (isTileCleared(r, c, st)) clearedCount++;
    }
  }

  // Frostpunk-inspired Survival Temperature, Hope & Discontent!
  const weather = town.weather || "snow";
  const ambientTemp =
    weather === "storm" ? -42 : weather === "blizzard" ? -32 : weather === "aurora" ? -16 : -24;
  const assetHeat = Math.min(18, Math.floor(st.stage * 3 + st.coverRate * 0.08));
  const odHeat = overdrive ? 15 : 0;
  const streakHeat = streak.activeToday ? 4 : 0;
  const totalHeat = Math.round(bldHeat * 0.55 + decoHeat * 0.8 + assetHeat + laws.heatBonus + odHeat + streakHeat);
  const cityTemp = Math.min(28, ambientTemp + totalHeat);
  const heatStatus = cityTemp >= 10 ? "warm" : cityTemp >= -5 ? "chilly" : "freezing";

  // Heat zone radius in grid tiles (expands from center generator as core Lv & assets grow!)
  const coreLv = Math.max(1, bMap.home || 1);
  const heatRadius = Math.min(4.2, 1.15 + coreLv * 0.42 + st.stage * 0.25 + (overdrive ? 0.85 : 0));

  const unlockedAreas = TOWN_AREAS.filter((a) => isAreaUnlocked(a.id, st)).length;
  const residentCount = rList.length;
  const population = basePop + residentCount * 2;
  const hope = Math.min(
    100,
    Math.max(
      12,
      Math.round(
        26 +
          bldHope +
          residentCount * 2.5 +
          syn.active.length * 5 +
          laws.hopeBonus +
          (streak.activeToday ? 6 : 0) +
          (cityTemp >= 5 ? 10 : cityTemp < -15 ? -10 : 0) +
          Math.min(15, st.coverRate * 0.15)
      )
    )
  );
  const discontent = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        (cityTemp < -15 ? 48 : cityTemp < 0 ? 28 : 10) -
          builtCount * 2.2 -
          residentCount * 1.2 +
          laws.discontentMod -
          (overdrive ? 8 : 0)
      )
    )
  );
  const townRank = 1 + Math.floor((totalLv + syn.active.length * 2 + laws.enacted.size * 2 + Math.floor(decoCount / 3)) / 2);

  store.state.adventure.maxFloor = Math.max(store.state.adventure.maxFloor || 0, townRank);

  return {
    totalLv,
    maxPossibleLv: TOWN_BUILDINGS.length * 5,
    builtCount,
    totalBuildings: TOWN_BUILDINGS.length,
    decoCount,
    clearedCount,
    totalTiles: GRID_ROWS * GRID_COLS,
    unlockedAreas,
    totalAreas: TOWN_AREAS.length,
    residentCount,
    totalResidents: TOWN_RESIDENTS.length,
    population,
    happiness: hope,
    hope,
    discontent,
    ambientTemp,
    cityTemp,
    heatStatus,
    heatRadius,
    overdrive,
    laws,
    resortScore,
    townRank,
    surfaceTier: getSurfaceTier(st),
    synergies: syn,
    harvest: getPendingTownHarvest(),
    wishes: getDailyWishesStatus(),
    streak
  };
}

export function getClubXpNeeded(lv) {
  // Punch Club-style meaningful progression curve — no accidental spam leveling!
  return Math.round(260 + (lv - 1) * 180 + Math.pow(Math.max(0, lv - 1), 1.65) * 85);
}

export function getClubStats() {
  const st = getStats();
  const streak = getBudgetStreakBonus();
  const c = store.state.club || makeFreshState().club;
  const unlocked = new Set(c.unlockedSkills || []);
  const cash = store.state.adventure?.gold || 0;

  // Pure Investment Game progression: real-world asset Rank ONLY scales Daily Login Bonus!
  const loginRankLv = st.lv || 1;
  const loginRankMult = Number((1 + Math.min(3.0, Math.max(0, loginRankLv - 1) * 0.04)).toFixed(2));
  const assetBonus = 0;
  const effEarn = c.earnLv;
  const effInvest = c.investLv;
  const effHold = c.holdLv;
  const totalPower = effEarn + effInvest + effHold;

  // 6-Stage Home Evolution purchased ONLY with in-game Yen (starts at 0: ボロ1ルーム!)
  const homeTier = Math.max(0, Math.min(HOME_UPGRADES.length - 1, Math.floor(c.homeLv || 0)));
  const homeInfo = HOME_UPGRADES[homeTier] || HOME_UPGRADES[0];
  const nextHomeUpgrade = HOME_UPGRADES[homeTier + 1] || null;
  const dailyUtil = homeInfo.dailyUtil || 800;
  const cycleRent = homeInfo.cycleRent || 12000;
  const rentCycle = CLUB_DAILY_LIMITS.rentCycleDays || 5;
  const daysUntilRent = rentCycle - (((c.day || 1) - 1) % rentCycle);
  const dailyRent = dailyUtil;
  const avgDailyCost = dailyUtil + Math.round(cycleRent / rentCycle);

  // Daily counters & daily macro/town event
  const daily = c.daily || { meals: 0, workShifts: 0, cafes: 0, saunas: 0, trades: 0 };
  const dailyEventObj = CLUB_DAILY_EVENTS.find((e) => e.id === c.dailyEvent) || CLUB_DAILY_EVENTS[0];

  // Daily passive dividend cash paid every morning (¥2,500 per dividend stock unit)
  const realDivBonus = 0;
  const rawDailyDiv = (c.divShares || 0) * 2500;
  const divMult =
    1 +
    (unlocked.has("sk_morning_boost") ? 0.4 : 0) +
    (unlocked.has("sk_snowball") ? 0.35 : 0);
  const dailyPassive = Math.round(rawDailyDiv * divMult);
  const netDailyCashflow = dailyPassive - dailyUtil;
  const isFireCovered = dailyPassive >= avgDailyCost;

  // Day-Trading Edge metrics (driven by 🧠 Invest Eye, 🛡️ Hold Grit, Home Tier & Skills)
  const signalAccuracy = Math.min(
    96,
    Math.round(70 + effInvest * 2.5 + (unlocked.has("sk_signal_radar") ? 15 : 0))
  );
  const profitBonusPct =
    (homeInfo.tradeBonusPct || 0) +
    (unlocked.has("sk_trend_bonus") ? 18 : 0) +
    (unlocked.has("sk_whale_lot") ? 20 : 0);
  const lossGuardPct = Math.min(
    45,
    Math.round(effHold * 1.0 + (unlocked.has("sk_stop_guard") ? 30 : 0))
  );
  const spreadPct = unlocked.has("sk_low_spread") ? 0 : 0.0015;

  // Pure Mini-Game Investment Track Record (in ¥) — driven by real investment milestones, NOT spam work/eating!
  let homeEquity = 0;
  for (let i = 1; i <= homeTier; i++) {
    homeEquity += HOME_UPGRADES[i]?.cost || 0;
  }
  const careerScore = Math.round(
    Math.max(0, c.tradeProfit || 0) +
      (c.divShares || 0) * 100000 +
      homeEquity +
      Math.round(Math.max(0, c.totalEarned || 0) * 0.25)
  );
  let investorRank = INVESTOR_RANKS[0];
  let nextRank = INVESTOR_RANKS[1] || null;
  for (let i = 0; i < INVESTOR_RANKS.length; i++) {
    if (careerScore >= INVESTOR_RANKS[i].reqScore) {
      investorRank = INVESTOR_RANKS[i];
      nextRank = INVESTOR_RANKS[i + 1] || null;
    }
  }

  // Strictly mirrors actual 6-Stage Home Evolution (0..5)
  const surfaceTier = homeTier;

  // Sync maxFloor for Friends Club invite code compatibility
  store.state.adventure.maxFloor = investorRank.tier;

  return {
    club: c,
    st,
    streak,
    cash,
    loginRankLv,
    loginRankMult,
    assetBonus,
    effEarn,
    effInvest,
    effHold,
    totalPower,
    dailyPassive,
    dailyRent,
    dailyUtil,
    cycleRent,
    daysUntilRent,
    avgDailyCost,
    isFireCovered,
    netDailyCashflow,
    daily,
    dailyLimits: CLUB_DAILY_LIMITS,
    dailyEventObj,
    realDivBonus,
    signalAccuracy,
    profitBonusPct,
    lossGuardPct,
    spreadPct,
    careerScore,
    investorRank,
    nextRank,
    homeTier,
    homeInfo,
    nextHomeUpgrade,
    surfaceTier,
    unlocked,
    earnNeed: getClubXpNeeded(c.earnLv),
    investNeed: getClubXpNeeded(c.investLv),
    holdNeed: getClubXpNeeded(c.holdLv)
  };
}

export function getUnlockedCheckpoints() {
  const maxF = store.state.adventure.maxFloor || 0;
  const list = [1];
  for (let bossF = 5; bossF <= maxF; bossF += 5) {
    list.push(bossF + 1); // Defeating 5F unlocks 6F, 10F unlocks 11F, etc.
  }
  return list;
}

export const fmtMoney = (n) =>
  store.state.privacy ? "¥***,***" : "¥" + Math.round(n || 0).toLocaleString();

export const fmtMan = (n) =>
  store.state.privacy ? "***" : Math.round((n || 0) / 10000).toLocaleString();

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

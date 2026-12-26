// =========================================================================
// HOME PC DAY-TRADE MINIGAME ENGINE (STRATEGIC 15-SEC CANDLE + MACRO NEWS)
// 6 Classic Instruments: JP Equities (7203/8306/8035), USD/JPY, GOLD, WTI
// Cross-Market Catalysts (e.g., BOJ Hike -> Bank UP + USD/JPY DOWN!)
// =========================================================================

import { TRADE_NEWS, TRADE_STOCKS } from "./data.js";
import { store, getClubStats, getClubXpNeeded, saveState } from "./state.js";

const TW = 1200;
const TH = 460;
const MAX_CANDLES = 46;
const SUB_TICKS_PER_CANDLE = 15; // 15 x 1000ms = 15.0 seconds per candle at 1x!

const LEGACY_STOCK_MAP = {
  idx_etf: "jp_auto",
  high_div: "jp_bank",
  ai_semi: "jp_semi",
  fx_usdjpy: "usdjpy",
  tenbagger: "xauusd"
};

export const tradeSim = {
  stockId: "jp_auto",
  running: true,
  speed: 1, // 1 (15s/candle) | 2 (7.5s) | 4 (3.75s)
  sizePct: 50, // 25 | 50 | 100
  leverage: 1, // 1 | 2 | 3
  candles: [],
  candleSubTicks: 0,
  price: 2850,
  // Strategic Cross-Market News Catalyst System
  activeNews: null, // { impacts, power, kind, remaining, total, ja, th, en, tip }
  upcomingNews: null, // Pre-rolled next catalyst for Invest-Eye pre-leak!
  preLeakStockId: "jp_auto",
  preLeakDir: 0, // +1 | -1 | 0
  nextEventIn: 2,
  side: null, // null | "long" | "short"
  shares: 0,
  avgCost: 0,
  marginLocked: 0,
  posLeverage: 1,
  recentTrades: [],
  floats: [],
  lastTickAt: 0,
  tickCounter: 0
};

let deps = {
  t: (k) => k,
  SFX: { play: () => {} },
  showToast: () => {},
  launchConfetti: () => {},
  onCapitalChanged: () => {}
};

export function initTradeDeps(d) {
  deps = { ...deps, ...d };
}

export function getStock(id = tradeSim.stockId) {
  return TRADE_STOCKS.find((s) => s.id === id) || TRADE_STOCKS[0];
}

export function fmtStockPrice(price, stock = getStock()) {
  const unit = stock?.unit || "¥";
  const dec = Number.isInteger(stock?.decimals) ? stock.decimals : 1;
  const num = Number(price) || 0;
  if (dec === 0) return `${unit}${Math.round(num).toLocaleString()}`;
  return `${unit}${num.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec })}`;
}

function addFloat(text, col = "#fef08a") {
  tradeSim.floats.push({
    nx: 0.5 + (Math.random() - 0.5) * 0.14,
    ny: 0.42,
    text,
    col,
    life: 68
  });
}

export function getNewsBiasForStock(news, stockId) {
  if (!news || !news.impacts) return 0;
  if (news.impacts[stockId]) return news.impacts[stockId];
  if (news.impacts.ALL) return news.impacts.ALL;
  return 0;
}

export function getActiveNewsForStock(stockId = tradeSim.stockId) {
  if (!tradeSim.activeNews || tradeSim.activeNews.remaining <= 0) return null;
  const b = getNewsBiasForStock(tradeSim.activeNews, stockId);
  if (!b) return null;
  return { ...tradeSim.activeNews, stockBias: b };
}

export function getOtherStockNewsTarget() {
  const n = tradeSim.activeNews;
  if (!n || n.remaining <= 0 || getNewsBiasForStock(n, tradeSim.stockId)) return null;
  const entries = Object.entries(n.impacts || {});
  for (const [sid, b] of entries) {
    const st = TRADE_STOCKS.find((s) => s.id === sid);
    if (st && b) return { stockId: st.id, code: st.code, icon: st.icon, bias: b };
  }
  return null;
}

function rollNextUpcomingNews() {
  const relevant = TRADE_NEWS.filter((n) => getNewsBiasForStock(n, tradeSim.stockId) !== 0);
  const pool = Math.random() < 0.65 && relevant.length ? relevant : TRADE_NEWS;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  tradeSim.upcomingNews = { ...pick };

  const curBias = getNewsBiasForStock(pick, tradeSim.stockId);
  let targetSid = tradeSim.stockId;
  let trueBias = curBias;
  if (!trueBias) {
    const first = Object.entries(pick.impacts || {})[0];
    if (first) {
      targetSid = first[0];
      trueBias = first[1];
    }
  }
  const cs = getClubStats();
  const accurate = Math.random() * 100 < cs.signalAccuracy;
  tradeSim.preLeakStockId = targetSid;
  tradeSim.preLeakDir = accurate ? trueBias : -trueBias;
}

function triggerCatalystNews(newsObj) {
  const n = newsObj || TRADE_NEWS[Math.floor(Math.random() * TRADE_NEWS.length)];
  const dur = n.duration || 4;
  tradeSim.activeNews = {
    ...n,
    remaining: dur,
    total: dur
  };
  tradeSim.nextEventIn = dur + 2;
  rollNextUpcomingNews();

  const b = getNewsBiasForStock(tradeSim.activeNews, tradeSim.stockId);
  if (b !== 0) {
    addFloat(
      b > 0 ? "📰 好材料速報！LONGチャンス" : "📰 悪材料速報！SHORT警戒",
      b > 0 ? "#34d399" : "#fb7185"
    );
  }
}

export function calcTechnicals() {
  const cs = tradeSim.candles;
  if (cs.length < 15) return { rsi: 50, maTrend: "flat", ma5: tradeSim.price, ma15: tradeSim.price };

  let gains = 0;
  let losses = 0;
  const start = Math.max(1, cs.length - 14);
  for (let i = start; i < cs.length; i++) {
    const diff = cs[i].c - cs[i - 1].c;
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }
  const avgG = gains / 14;
  const avgL = losses / 14;
  const rsi = avgL === 0 ? 100 : Math.round(100 - 100 / (1 + avgG / avgL));

  let sum5 = 0;
  for (let i = cs.length - 5; i < cs.length; i++) sum5 += cs[i].c;
  let sum15 = 0;
  for (let i = cs.length - 15; i < cs.length; i++) sum15 += cs[i].c;
  const ma5 = sum5 / 5;
  const ma15 = sum15 / 15;
  const diffPct = ((ma5 - ma15) / Math.max(0.01, ma15)) * 100;
  const maTrend = diffPct > 0.35 ? "bull" : diffPct < -0.35 ? "bear" : "flat";

  return { rsi, maTrend, ma5, ma15 };
}

function seedCandlesForStock(stock) {
  tradeSim.candles = [];
  let p = stock.basePrice;
  let bias = (Math.random() - 0.5) * 0.4;
  for (let i = 0; i < 36; i++) {
    if (i % 9 === 0) bias = (Math.random() - 0.5) * 0.55;
    const o = p;
    const move = (Math.random() - 0.5 + bias * 0.25) * stock.vol * p + stock.drift * p;
    const c = Math.max(stock.basePrice * 0.45, o + move);
    const wick = stock.vol * p * (0.2 + Math.random() * 0.55);
    const h = Math.max(o, c) + wick * Math.random();
    const l = Math.max(stock.basePrice * 0.35, Math.min(o, c) - wick * Math.random());
    const v = Math.round(40 + (Math.abs(c - o) / (stock.vol * p + 0.01)) * 85 + Math.random() * 35);
    tradeSim.candles.push({ o, h, l, c, v });
    p = c;
  }
  tradeSim.price = p;
  tradeSim.candleSubTicks = 0;
  if (!tradeSim.activeNews) {
    const relevant = TRADE_NEWS.filter((n) => getNewsBiasForStock(n, stock.id) !== 0);
    triggerCatalystNews(relevant[Math.floor(Math.random() * relevant.length)]);
  }
}

export function ensureTradeInitialized() {
  const rawSaved = store.state.club?.selectedStock || "jp_auto";
  const mapped = LEGACY_STOCK_MAP[rawSaved] || rawSaved;
  const validId = TRADE_STOCKS.some((s) => s.id === mapped) ? mapped : TRADE_STOCKS[0].id;
  if (store.state.club && store.state.club.selectedStock !== validId) {
    store.state.club.selectedStock = validId;
  }
  if (!tradeSim.candles.length || tradeSim.stockId !== validId) {
    tradeSim.stockId = validId;
    seedCandlesForStock(getStock(validId));
  }
}

export function calcUnrealizedPnl() {
  if (!tradeSim.side || tradeSim.shares <= 0) return { pnl: 0, pct: 0, equity: 0 };
  const diffPerShare =
    tradeSim.side === "long"
      ? tradeSim.price - tradeSim.avgCost
      : tradeSim.avgCost - tradeSim.price;
  const rawPnl = diffPerShare * tradeSim.shares;
  const pnl = Math.round(rawPnl);
  const pct = tradeSim.marginLocked > 0 ? (rawPnl / tradeSim.marginLocked) * 100 : 0;
  const equity = Math.max(0, Math.round(tradeSim.marginLocked + rawPnl));
  return { pnl, pct, equity };
}

export function selectTradeStock(stockId) {
  if (!TRADE_STOCKS.some((s) => s.id === stockId)) return;
  if (tradeSim.shares > 0) {
    sellTradeStock(1.0, true);
  }
  tradeSim.stockId = stockId;
  if (store.state.club) store.state.club.selectedStock = stockId;
  seedCandlesForStock(getStock(stockId));
  saveState();
  deps.SFX.play("click");
  deps.onCapitalChanged();
}

export function setTradeSize(pct) {
  tradeSim.sizePct = [25, 50, 100].includes(pct) ? pct : 50;
  deps.SFX.play("click");
  deps.onCapitalChanged();
}

export function setTradeLeverage(lev) {
  tradeSim.leverage = [1, 2, 3].includes(lev) ? lev : 1;
  deps.SFX.play("click");
  deps.onCapitalChanged();
}

export function setTradeSpeed(spd) {
  tradeSim.speed = [1, 2, 4].includes(spd) ? spd : 1;
  deps.SFX.play("click");
  deps.onCapitalChanged();
}

export function toggleTradeRunning() {
  tradeSim.running = !tradeSim.running;
  tradeSim.lastTickAt = performance.now();
  deps.SFX.play("click");
  deps.onCapitalChanged();
}

export function skipNextCandle() {
  ensureTradeInitialized();
  const rem = Math.max(1, SUB_TICKS_PER_CANDLE - tradeSim.candleSubTicks);
  for (let i = 0; i < rem; i++) {
    stepMarketTick();
  }
  tradeSim.lastTickAt = performance.now();
  deps.SFX.play("click");
  deps.onCapitalChanged();
}

export function openTradePosition(side = "long") {
  ensureTradeInitialized();
  const targetSide = side === "short" ? "short" : "long";
  if (tradeSim.side && tradeSim.side !== targetSide) {
    sellTradeStock(1.0, false);
  }

  const cs = getClubStats();
  const c = store.state.club;
  if (!c.daily) c.daily = { meals: 0, workShifts: 0, naps: 0, cafes: 0, onsens: 0, trades: 0 };

  if (c.rentArrears) {
    deps.showToast(deps.t("club.tradeBlockedArrears"), "⚠️");
    return;
  }
  const maxTrades = cs.dailyLimits?.trades || 5;
  if (!tradeSim.side && (c.daily.trades || 0) >= maxTrades) {
    deps.showToast(deps.t("club.tradeDailyLimit", { max: maxTrades }), "⏳");
    return;
  }
  if ((c.energy || 0) < 8) {
    deps.showToast(deps.t("club.needEnergy"), "😴");
    return;
  }
  if ((c.hour || 8) >= 23 && !tradeSim.side) {
    deps.showToast(deps.t("club.tradeMarketClosed"), "🌙");
    return;
  }

  const cash = store.state.adventure.gold || 0;
  if (cash < 5000) {
    deps.showToast(deps.t("club.tradeNoCash"), "💴");
    return;
  }

  const isFreshEntry = !tradeSim.side;
  const margin = Math.max(5000, Math.min(cash, Math.floor((cash * tradeSim.sizePct) / 100)));
  const lev = tradeSim.side ? tradeSim.posLeverage : tradeSim.leverage;
  const notional = margin * lev;
  const execPrice =
    targetSide === "long"
      ? tradeSim.price * (1 + cs.spreadPct)
      : tradeSim.price * (1 - cs.spreadPct);
  const addedShares = notional / execPrice;

  store.state.adventure.gold = Math.max(0, cash - margin);
  if (isFreshEntry) {
    c.daily.trades = (c.daily.trades || 0) + 1;
    c.energy = Math.max(0, (c.energy || 50) - 6);
    c.hunger = Math.max(0, (c.hunger || 50) - 3);
    c.hour = Math.min(23, (c.hour || 8) + 1);
  }
  const prevNotional = tradeSim.shares * tradeSim.avgCost;
  tradeSim.side = targetSide;
  tradeSim.posLeverage = lev;
  tradeSim.marginLocked += margin;
  tradeSim.shares += addedShares;
  tradeSim.avgCost = (prevNotional + notional) / tradeSim.shares;
  tradeSim.running = true;

  saveState();
  deps.SFX.play("coin");
  addFloat(
    `${targetSide === "long" ? "🟢 LONG" : "🟣 SHORT"} ${lev}x (¥${margin.toLocaleString()})`,
    targetSide === "long" ? "#34d399" : "#818cf8"
  );
  syncTradeDomLive();
  deps.onCapitalChanged();
}

export function buyTradeStock() {
  openTradePosition("long");
}

export function shortTradeStock() {
  openTradePosition("short");
}

export function sellTradeStock(fraction = 1.0, silent = false, forced = false) {
  if (!tradeSim.side || tradeSim.shares <= 0) return;
  const frac = Math.max(0.1, Math.min(1.0, fraction));
  const cs = getClubStats();
  const c = store.state.club;
  const stock = getStock();
  const closedSide = tradeSim.side;
  const closedLev = tradeSim.posLeverage;

  const closeShares = tradeSim.shares * frac;
  const closeMargin = tradeSim.marginLocked * frac;
  const execPrice =
    closedSide === "long"
      ? tradeSim.price * (1 - cs.spreadPct)
      : tradeSim.price * (1 + cs.spreadPct);
  const diffPerShare =
    closedSide === "long" ? execPrice - tradeSim.avgCost : tradeSim.avgCost - execPrice;
  let rawPnl = diffPerShare * closeShares;

  if (rawPnl > 0) {
    rawPnl = rawPnl * (1 + cs.profitBonusPct / 100);
  } else if (rawPnl < 0) {
    rawPnl = rawPnl * (1 - cs.lossGuardPct / 100);
  }

  const clampedPnl = Math.max(-closeMargin, rawPnl);
  const finalPnl = Math.round(clampedPnl);
  const payout = Math.max(0, Math.round(closeMargin + finalPnl));
  const pct = closeMargin > 0 ? (finalPnl / closeMargin) * 100 : 0;

  store.state.adventure.gold = (store.state.adventure.gold || 0) + payout;
  if (frac >= 0.99) {
    tradeSim.side = null;
    tradeSim.shares = 0;
    tradeSim.marginLocked = 0;
    tradeSim.avgCost = 0;
    tradeSim.posLeverage = 1;
  } else {
    tradeSim.shares -= closeShares;
    tradeSim.marginLocked -= closeMargin;
  }

  tradeSim.recentTrades.unshift({
    code: stock.code,
    icon: stock.icon,
    side: closedSide,
    lev: closedLev,
    pnl: finalPnl,
    pct: Number(pct.toFixed(1)),
    forced
  });
  if (tradeSim.recentTrades.length > 6) tradeSim.recentTrades.pop();

  c.tradeCount = (c.tradeCount || 0) + 1;
  c.tradeProfit = (c.tradeProfit || 0) + finalPnl;
  if (finalPnl > 0) {
    c.tradeWins = (c.tradeWins || 0) + 1;
    c.bestTrade = Math.max(c.bestTrade || 0, finalPnl);
    c.totalEarned = (c.totalEarned || 0) + finalPnl;
    c.mood = Math.min(100, (c.mood || 80) + 5);
    const xpGain = Math.min(55, Math.max(12, Math.round(finalPnl / 600)));
    c.investXp = (c.investXp || 0) + xpGain;
    while (c.investLv < 99 && c.investXp >= getClubXpNeeded(c.investLv)) {
      c.investXp -= getClubXpNeeded(c.investLv);
      c.investLv++;
    }
    if (cs.unlocked.has("sk_whale_lot") || finalPnl >= Math.max(5000, closeMargin * 0.08)) {
      c.sp = (c.sp || 0) + 1;
    }
  } else if (finalPnl < 0) {
    if (!cs.unlocked.has("sk_stop_guard")) {
      c.mood = Math.max(0, (c.mood || 80) - 5);
    }
    c.holdXp = (c.holdXp || 0) + 12;
    while (c.holdLv < 99 && c.holdXp >= getClubXpNeeded(c.holdLv)) {
      c.holdXp -= getClubXpNeeded(c.holdLv);
      c.holdLv++;
    }
  }

  c.energy = Math.max(5, (c.energy || 50) - 4);

  saveState();
  if (!silent) {
    if (forced) {
      deps.SFX.play("hit");
      addFloat(`⚠️ AUTO CUT -¥${Math.abs(finalPnl).toLocaleString()}`, "#fb7185");
      deps.showToast(deps.t("club.tradeLiquidatedToast", { g: `¥${Math.abs(finalPnl).toLocaleString()}` }), "⚠️");
    } else if (finalPnl >= 0) {
      deps.SFX.play("victory");
      if (finalPnl >= 3000) deps.launchConfetti(Math.min(75, 24 + Math.floor(finalPnl / 3000)));
      addFloat(`🎉 +¥${finalPnl.toLocaleString()}!`, "#34d399");
      deps.showToast(deps.t("club.tradeProfitToast", { g: finalPnl.toLocaleString() }), "📈");
    } else {
      deps.SFX.play("hit");
      addFloat(`📉 -¥${Math.abs(finalPnl).toLocaleString()}`, "#fb7185");
      deps.showToast(deps.t("club.tradeLossToast", { g: Math.abs(finalPnl).toLocaleString() }), "📉");
    }
  }

  syncTradeDomLive();
  deps.onCapitalChanged();
}

// =========================================================================
// 15-SECOND CANDLESTICK + CROSS-MARKET NEWS CATALYST TICK ENGINE
// =========================================================================
function stepMarketTick() {
  const stock = getStock();
  const cs = getClubStats();

  tradeSim.tickCounter++;
  tradeSim.candleSubTicks++;

  const isNewCandle = tradeSim.candleSubTicks >= SUB_TICKS_PER_CANDLE || tradeSim.candles.length === 0;
  let catalystChanged = false;

  if (isNewCandle) {
    tradeSim.candleSubTicks = 0;

    if (tradeSim.activeNews && tradeSim.activeNews.remaining > 0) {
      tradeSim.activeNews.remaining--;
      if (tradeSim.activeNews.remaining <= 0) {
        tradeSim.activeNews = null;
        catalystChanged = true;
      }
    }

    tradeSim.nextEventIn = Math.max(0, (tradeSim.nextEventIn || 1) - 1);
    if (tradeSim.nextEventIn <= 0) {
      triggerCatalystNews(tradeSim.upcomingNews);
      catalystChanged = true;
    }

    const o = tradeSim.price;
    tradeSim.candles.push({ o, h: o, l: o, c: o, v: 18 });
    if (tradeSim.candles.length > MAX_CANDLES) tradeSim.candles.shift();
  }

  const cur = tradeSim.candles[tradeSim.candles.length - 1];
  const active = getActiveNewsForStock(stock.id);
  const tech = calcTechnicals();

  const evId = cs.dailyEventObj?.id || "normal";
  const volEventMult = evId === "vol_storm" ? 1.35 : 1.0;
  const microVol = stock.vol * 0.24 * volEventMult;
  let directionalEdge = stock.drift * 0.08 + (evId === "bull_market" ? microVol * 0.14 : 0);

  if (active) {
    const decay = active.remaining === 1 ? 0.5 : 1.0;
    directionalEdge += active.stockBias * active.power * microVol * 0.58 * decay;
  } else {
    if (tech.rsi <= 32) directionalEdge += microVol * 0.36;
    else if (tech.rsi >= 68) directionalEdge -= microVol * 0.36;
  }

  const anchorPull = ((stock.basePrice - tradeSim.price) / stock.basePrice) * microVol * 0.14;
  const noiseScale = active ? 0.72 : 0.95;
  const noise = (Math.random() - 0.5) * 2 * microVol * noiseScale;

  const pctMove = directionalEdge + anchorPull + noise;
  const nextP = Math.max(stock.basePrice * 0.35, Math.min(stock.basePrice * 3.5, tradeSim.price * (1 + pctMove)));

  cur.c = nextP;
  cur.h = Math.max(cur.h, nextP);
  cur.l = Math.min(cur.l, nextP);
  cur.v += Math.round(4 + (Math.abs(nextP - tradeSim.price) / (microVol * tradeSim.price + 0.01)) * 10);
  tradeSim.price = nextP;

  if (tradeSim.side && tradeSim.shares > 0) {
    const { pct } = calcUnrealizedPnl();
    if (pct <= -85) {
      sellTradeStock(1.0, false, true);
      return;
    }

    if (isNewCandle && tradeSim.side === "long") {
      const divProb =
        stock.divChance +
        (cs.unlocked.has("sk_div_drop") ? 0.045 : 0) +
        (evId === "bull_market" ? 0.025 : 0);
      if (Math.random() < divProb) {
        const bonus = Math.max(500, Math.round(tradeSim.marginLocked * 0.025));
        store.state.adventure.gold = (store.state.adventure.gold || 0) + bonus;
        store.state.club.totalEarned = (store.state.club.totalEarned || 0) + bonus;
        saveState();
        deps.SFX.play("coin");
        addFloat(`💰 配当 +¥${bonus.toLocaleString()}`, "#34d399");
        deps.showToast(deps.t("club.tradeDivToast", { g: bonus.toLocaleString() }), "💰");
      }
    }
  }

  if (catalystChanged) {
    deps.onCapitalChanged();
  } else {
    syncTradeDomLive();
  }
}

export function getSecondsToNextCandle() {
  const ticksLeft = Math.max(0, SUB_TICKS_PER_CANDLE - tradeSim.candleSubTicks);
  const stepSec = tradeSim.speed === 4 ? 0.25 : tradeSim.speed === 2 ? 0.5 : 1.0;
  return Math.max(1, Math.ceil(ticksLeft * stepSec));
}

export function syncTradeDomLive() {
  const cash = store.state.adventure.gold || 0;
  const lang = store.state.lang || "ja";
  const stock = getStock();
  const { pnl, pct, equity } = calcUnrealizedPnl();
  const tech = calcTechnicals();
  const active = getActiveNewsForStock(tradeSim.stockId);
  const anyNews = tradeSim.activeNews;

  const elCap = document.getElementById("advGoldVal");
  if (elCap) elCap.textContent = `💴 ¥${cash.toLocaleString()}`;

  const elCapM = document.getElementById("advGoldValMobile");
  if (elCapM) elCapM.textContent = `💴 ¥${cash.toLocaleString()}`;

  const elDtCap = document.getElementById("dtCapitalVal");
  if (elDtCap) elDtCap.textContent = `💴 ¥${cash.toLocaleString()}`;

  const elPrice = document.getElementById("dtPriceVal");
  if (elPrice) {
    const prev = tradeSim.candles.length >= 2 ? tradeSim.candles[tradeSim.candles.length - 2].c : tradeSim.price;
    const up = tradeSim.price >= prev;
    elPrice.textContent = fmtStockPrice(tradeSim.price, stock);
    elPrice.className = `font-rpg text-xl sm:text-2xl font-bold ${up ? "text-emerald-400" : "text-rose-400"}`;
  }

  const elPos = document.getElementById("dtPosInfo");
  if (elPos) {
    if (tradeSim.side && tradeSim.shares > 0) {
      const sideBadge = tradeSim.side === "long" ? `LONG ${tradeSim.posLeverage}x` : `SHORT ${tradeSim.posLeverage}x`;
      elPos.textContent = `${sideBadge} · ${deps.t("club.tradePosInfo", {
        shares: tradeSim.shares < 1 ? tradeSim.shares.toFixed(3) : tradeSim.shares.toFixed(2),
        avg: fmtStockPrice(tradeSim.avgCost, stock),
        val: equity.toLocaleString()
      })}`;
    } else {
      elPos.textContent = deps.t("club.tradePosNone");
    }
  }

  const elUnr = document.getElementById("dtUnrealized");
  if (elUnr) {
    if (tradeSim.side && tradeSim.shares > 0) {
      const sign = pnl >= 0 ? "+" : "-";
      elUnr.textContent = `${sign}¥${Math.abs(pnl).toLocaleString()} (${pnl >= 0 ? "+" : ""}${pct.toFixed(1)}%)`;
      elUnr.className = `font-rpg text-base sm:text-lg font-bold ${pnl >= 0 ? "text-emerald-400" : "text-rose-400"}`;
    } else {
      elUnr.textContent = "—";
      elUnr.className = "font-rpg text-base font-bold text-slate-500";
    }
  }

  const elNews = document.getElementById("dtNewsBanner");
  if (elNews) {
    if (active) {
      elNews.textContent = active[lang] || active.ja;
    } else if (anyNews) {
      elNews.textContent = deps.t("club.tradeOtherStockNews", { msg: anyNews[lang] || anyNews.ja });
    } else {
      elNews.textContent = deps.t("club.tradeNewsWait");
    }
  }

  const elBadge = document.getElementById("dtNewsBadge");
  if (elBadge && active) {
    elBadge.textContent = `${active.stockBias > 0 ? "📈 LONG有利" : "📉 SHORT有利"} · ${deps.t("club.tradeNewsRem", { n: active.remaining })}`;
  }

  const elTip = document.getElementById("dtNewsTip");
  if (elTip) {
    if (active) {
      const remTxt = active.remaining <= 1 ? deps.t("club.tradeNewsFading") : deps.t("club.tradeNewsRem", { n: active.remaining });
      elTip.textContent = `${active.tip?.[lang] || active.tip?.ja || ""} · ${remTxt}`;
      elTip.className = `text-[11px] font-semibold mt-1 ${active.stockBias > 0 ? "text-emerald-400" : "text-rose-400"}`;
    } else {
      elTip.textContent = deps.t("club.tradeNextEventIn", { n: Math.max(1, tradeSim.nextEventIn) });
      elTip.className = "text-[11px] font-medium text-slate-400 mt-1";
    }
  }

  const elRsi = document.getElementById("dtRsiVal");
  if (elRsi) {
    const rsiTag =
      tech.rsi <= 32
        ? deps.t("club.rsiOversold")
        : tech.rsi >= 68
        ? deps.t("club.rsiOverbought")
        : deps.t("club.rsiNeutral");
    elRsi.textContent = `RSI ${tech.rsi} (${rsiTag})`;
    elRsi.className = `font-rpg text-xs font-bold ${
      tech.rsi <= 32 ? "text-emerald-400" : tech.rsi >= 68 ? "text-rose-400" : "text-slate-300"
    }`;
  }

  const elTimer = document.getElementById("dtCandleTimer");
  if (elTimer) {
    elTimer.textContent = deps.t("club.tradeNextCandleSec", { s: getSecondsToNextCandle() });
  }
}

// =========================================================================
// CRISP TRADINGVIEW-STYLE 15-SEC CANDLESTICK CHART CANVAS (#tradeCanvas)
// Responsive resolution: tall & legible on mobile, wide on desktop!
// =========================================================================
export function renderTradeCanvas(now) {
  const canvas = document.getElementById("tradeCanvas");
  if (!canvas) return;
  const isMobile = (canvas.clientWidth || window.innerWidth) < 520;
  const W = isMobile ? 900 : TW;
  const H = isMobile ? 562 : TH;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ensureTradeInitialized();

  const interval = tradeSim.speed === 4 ? 250 : tradeSim.speed === 2 ? 500 : 1000;
  if (tradeSim.running && now - tradeSim.lastTickAt >= interval) {
    tradeSim.lastTickAt = now;
    stepMarketTick();
  }

  const allCandles = tradeSim.candles;
  const visCount = isMobile ? 28 : MAX_CANDLES;
  const candles = allCandles.length > visCount ? allCandles.slice(-visCount) : allCandles;
  const stock = getStock();
  const lang = store.state.lang || "ja";

  ctx.fillStyle = "#0d1017";
  ctx.fillRect(0, 0, W, H);

  const padL = isMobile ? 14 : 20;
  const padR = isMobile ? 124 : 104;
  const padT = isMobile ? 54 : 46;
  const padB = isMobile ? 62 : 64;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  let minP = Infinity;
  let maxP = -Infinity;
  let maxV = 1;
  for (const c of candles) {
    if (c.l < minP) minP = c.l;
    if (c.h > maxP) maxP = c.h;
    if (c.v > maxV) maxV = c.v;
  }
  if (tradeSim.side && tradeSim.shares > 0) {
    minP = Math.min(minP, tradeSim.avgCost);
    maxP = Math.max(maxP, tradeSim.avgCost);
  }
  const margin = Math.max(stock.basePrice * 0.005, (maxP - minP) * 0.14);
  minP -= margin;
  maxP += margin;
  const pToY = (p) => padT + chartH - ((p - minP) / Math.max(0.0001, maxP - minP)) * chartH;

  // Gridlines & Right Price Scale
  ctx.font = isMobile
    ? '700 15px "Plus Jakarta Sans", monospace'
    : '600 11.5px "Plus Jakarta Sans", monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= 5; i++) {
    const gy = padT + (chartH / 5) * i;
    const gp = maxP - ((maxP - minP) / 5) * i;
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(W - padR, gy);
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.fillText(fmtStockPrice(gp, stock), W - padR + 8, gy);
  }

  // Entry Price Line, Shaded Profit/Loss Zone & On-Chart Live P&L Pill
  if (tradeSim.side && tradeSim.shares > 0) {
    const avgY = pToY(tradeSim.avgCost);
    const curY = pToY(tradeSim.price);
    const { pnl, pct } = calcUnrealizedPnl();
    const isProfit = pnl >= 0;
    ctx.fillStyle = isProfit ? "rgba(16,185,129,0.12)" : "rgba(244,63,94,0.12)";
    ctx.fillRect(padL, Math.min(avgY, curY), chartW, Math.abs(curY - avgY));

    const lineCol = tradeSim.side === "short" ? "#818cf8" : "#f59e0b";
    ctx.save();
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = isMobile ? 2.2 : 1.75;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(padL, avgY);
    ctx.lineTo(W - padR, avgY);
    ctx.stroke();

    if (tradeSim.posLeverage >= 2) {
      const cutDelta = (0.85 / tradeSim.posLeverage) * tradeSim.avgCost;
      const cutPrice = tradeSim.side === "long" ? tradeSim.avgCost - cutDelta : tradeSim.avgCost + cutDelta;
      if (cutPrice > minP && cutPrice < maxP) {
        const cutY = pToY(cutPrice);
        ctx.strokeStyle = "rgba(244,63,94,0.55)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(padL, cutY);
        ctx.lineTo(W - padR, cutY);
        ctx.stroke();
        ctx.fillStyle = "rgba(244,63,94,0.9)";
        ctx.font = isMobile ? '700 13px "Plus Jakarta Sans", monospace' : '700 10px "Plus Jakarta Sans", monospace';
        ctx.textAlign = "left";
        ctx.fillText(`AUTO CUT ${fmtStockPrice(cutPrice, stock)}`, padL + 6, cutY - 10);
      }
    }
    ctx.restore();

    const tagH = isMobile ? 26 : 20;
    ctx.fillStyle = lineCol;
    ctx.fillRect(W - padR + 2, avgY - tagH * 0.5, padR - 6, tagH);
    ctx.fillStyle = "#0a0c10";
    ctx.font = isMobile ? '800 13.5px "Plus Jakarta Sans", monospace' : '800 10.5px "Plus Jakarta Sans", monospace';
    ctx.textAlign = "left";
    ctx.fillText(`${tradeSim.side === "short" ? "S" : "L"} ${fmtStockPrice(tradeSim.avgCost, stock)}`, W - padR + 6, avgY);

    const sign = pnl >= 0 ? "+" : "-";
    const pillTxt = `${tradeSim.side === "long" ? "LONG" : "SHORT"} ${tradeSim.posLeverage}x  ${sign}¥${Math.abs(pnl).toLocaleString()} (${pnl >= 0 ? "+" : ""}${pct.toFixed(1)}%)`;
    ctx.save();
    ctx.font = isMobile ? '700 16px "Plus Jakarta Sans", monospace' : '700 12.5px "Plus Jakarta Sans", monospace';
    const pw = ctx.measureText(pillTxt).width + 24;
    const ph = isMobile ? 32 : 26;
    ctx.fillStyle = isProfit ? "rgba(16,185,129,0.22)" : "rgba(244,63,94,0.22)";
    ctx.beginPath();
    ctx.roundRect(padL + 4, padT + 4, pw, ph, 7);
    ctx.fill();
    ctx.strokeStyle = isProfit ? "rgba(16,185,129,0.6)" : "rgba(244,63,94,0.6)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = isProfit ? "#34d399" : "#fb7185";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(pillTxt, padL + 16, padT + 4 + ph * 0.5);
    ctx.restore();
  }

  // Volume Bars
  const stepX = chartW / visCount;
  const barW = Math.max(isMobile ? 10 : 6, stepX * 0.64);
  candles.forEach((cd, idx) => {
    const cx = padL + (idx + 0.5) * stepX;
    const up = cd.c >= cd.o;
    const vh = (cd.v / maxV) * (isMobile ? 48 : 44);
    ctx.fillStyle = up ? "rgba(16,185,129,0.22)" : "rgba(244,63,94,0.22)";
    ctx.fillRect(Math.round(cx - barW * 0.5), H - 12 - vh, Math.round(barW), vh);
  });

  // Candlesticks
  candles.forEach((cd, idx) => {
    const cx = Math.round(padL + (idx + 0.5) * stepX);
    const up = cd.c >= cd.o;
    const col = up ? "#10b981" : "#f43f5e";
    const hiCol = up ? "#34d399" : "#fb7185";
    const yO = pToY(cd.o);
    const yC = pToY(cd.c);
    const yH = pToY(cd.h);
    const yL = pToY(cd.l);

    ctx.strokeStyle = hiCol;
    ctx.lineWidth = isMobile ? 2.6 : 2;
    ctx.beginPath();
    ctx.moveTo(cx, yH);
    ctx.lineTo(cx, yL);
    ctx.stroke();

    const topY = Math.min(yO, yC);
    const bodyH = Math.max(isMobile ? 4 : 3, Math.abs(yC - yO));
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(cx - barW * 0.5), Math.round(topY), Math.round(barW), Math.round(bodyH));
  });

  // Moving Averages
  const drawMA = (period, strokeCol) => {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = isMobile ? 2.2 : 1.75;
    ctx.beginPath();
    let started = false;
    const offset = allCandles.length - candles.length;
    for (let i = 0; i < candles.length; i++) {
      const gi = offset + i;
      if (gi < period - 1) continue;
      let sum = 0;
      for (let j = gi - period + 1; j <= gi; j++) sum += allCandles[j].c;
      const mx = padL + (i + 0.5) * stepX;
      const my = pToY(sum / period);
      if (!started) {
        ctx.moveTo(mx, my);
        started = true;
      } else {
        ctx.lineTo(mx, my);
      }
    }
    ctx.stroke();
  };
  drawMA(5, "rgba(251,191,36,0.88)");
  drawMA(15, "rgba(56,189,248,0.8)");

  // Current Price Line & Tag
  const curY = pToY(tradeSim.price);
  const lastUp = candles.length ? candles[candles.length - 1].c >= candles[candles.length - 1].o : true;
  ctx.strokeStyle = lastUp ? "rgba(52,211,153,0.7)" : "rgba(251,113,133,0.7)";
  ctx.lineWidth = isMobile ? 1.6 : 1.25;
  ctx.beginPath();
  ctx.moveTo(padL, curY);
  ctx.lineTo(W - padR, curY);
  ctx.stroke();

  const curTagH = isMobile ? 28 : 22;
  ctx.fillStyle = lastUp ? "#10b981" : "#f43f5e";
  ctx.fillRect(W - padR + 2, curY - curTagH * 0.5, padR - 6, curTagH);
  ctx.fillStyle = "#ffffff";
  ctx.font = isMobile ? '800 15px "Plus Jakarta Sans", monospace' : '700 11.5px "Plus Jakarta Sans", monospace';
  ctx.textAlign = "left";
  ctx.fillText(fmtStockPrice(tradeSim.price, stock), W - padR + 7, curY);

  // Header Bar + 15-Second Candle Forming Progress Strip
  const hdrH = isMobile ? 42 : 36;
  ctx.fillStyle = "#11151f";
  ctx.fillRect(0, 0, W, hdrH);
  const candleProg = Math.min(1, tradeSim.candleSubTicks / SUB_TICKS_PER_CANDLE);
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  ctx.fillRect(0, hdrH - 2, W, 3);
  ctx.fillStyle = "#10b981";
  ctx.fillRect(0, hdrH - 2, Math.round(W * candleProg), 3);

  ctx.fillStyle = "#f1f5f9";
  ctx.font = isMobile
    ? '700 17px "Plus Jakarta Sans", "Noto Sans JP", sans-serif'
    : '700 13.5px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
  ctx.textAlign = "left";
  ctx.fillText(`${stock.icon} ${stock.code} ${stock.name[lang]} · 15s`, 14, hdrH * 0.5);

  ctx.textAlign = "right";
  ctx.font = isMobile ? '700 14.5px "Plus Jakarta Sans", monospace' : '700 12px "Plus Jakarta Sans", monospace';
  if (!isMobile) {
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("━ MA5", W - 255, hdrH * 0.5);
    ctx.fillStyle = "#38bdf8";
    ctx.fillText("━ MA15", W - 188, hdrH * 0.5);
  }
  ctx.fillStyle = "#94a3b8";
  ctx.fillText(`⏱ ${getSecondsToNextCandle()}s`, W - (isMobile ? 112 : 102), hdrH * 0.5);
  ctx.fillStyle = tradeSim.running ? "#10b981" : "#94a3b8";
  ctx.fillText(tradeSim.running ? "● LIVE" : "❚❚ PAUSE", W - 14, hdrH * 0.5);

  // Floating Trade Popups
  tradeSim.floats = tradeSim.floats.filter((f) => f.life > 0);
  for (const f of tradeSim.floats) {
    f.ny = (f.ny ?? 0.42) - 0.0022;
    f.life--;
    const fx = (f.nx ?? 0.5) * W;
    const fy = f.ny * H;
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life / 18);
    ctx.font = isMobile
      ? '800 26px "Plus Jakarta Sans", "Noto Sans JP", sans-serif'
      : '800 22px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(10,12,16,0.95)";
    ctx.lineWidth = 5;
    ctx.strokeText(f.text, fx, fy);
    ctx.fillStyle = f.col;
    ctx.fillText(f.text, fx, fy);
    ctx.restore();
  }
}

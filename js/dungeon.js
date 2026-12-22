// =========================================================================
// 16-BIT PIXEL-ART SIDE-SCROLLING ROGUELIKE ENGINE
// Includes: Stat Allocation (VIT/STR/AGI/INT/LUK), Dodge, Combo, Battle Log,
// Boss Hit-Stop + Flash VFX, Dramatic Death Effect & Retry Overlay, Offline Chest
// =========================================================================

import { HERO_PASSIVES, HERO_SPELLS, ROGUE_CARDS } from "./data.js";
import { store, getStats, getMonsterStats, saveState, calcOfflineChestReward } from "./state.js";
import { Audio, SFX } from "./audio.js";
import { ENEMY_SPRITES, drawMatrix, drawPixelHero, drawPixelMonster, drawChestCanvas } from "./sprites.js";

export const px = {
  floor: 1,
  wave: 1,
  hp: 100,
  maxHp: 100,
  shield: 0,
  mp: 20,
  maxMp: 100,
  atkBuff: 0,
  reviveUsed: false,
  speed: 1,
  autoSpell: true,
  cards: [],
  cardModal: null,
  scrollX: 0,
  shake: 0,
  atkCd: 0,
  enemyCd: 0,
  thunderCd: 3,
  heroLunge: 0,
  heroFlash: 0,
  bossBanner: 0,
  bossKillBanner: 0,
  hitStop: 0,
  flashAlpha: 0,
  pendingBossClear: false,
  // Death / Defeat state & VFX
  dead: false,
  deathAnimTimer: 0,
  deathRedFlash: 0,
  deathOverlayShown: false,
  deathInfo: null,
  autoRetryTimer: 0,
  souls: [],
  // Run stats & combat feel
  runKills: 0,
  runGold: 0,
  combo: 0,
  comboTimer: 0,
  logs: [],
  // Spell VFX
  lightningVfx: 0,
  beamVfx: 0,
  healVfx: 0,
  meteors: [],
  enemy: null,
  projs: [],
  sparks: [],
  rings: [],
  floats: [],
  coins: [],
  motes: [],
  lastTime: 0
};

for (let i = 0; i < 24; i++) {
  px.motes.push({
    x: Math.random() * 480,
    y: 20 + Math.random() * 170,
    s: 1 + Math.random() * 1.5,
    v: 8 + Math.random() * 18
  });
}

let deps = {
  t: (k) => k,
  evaluateTrophies: () => {},
  launchConfetti: () => {},
  showToast: () => {},
  closeModal: () => {},
  onCardModalReady: () => {},
  onDeathOverlayReady: () => {}
};

export function initDungeonDeps(callbacks) {
  deps = { ...deps, ...callbacks };
}

export function pushBattleLog(msg, tone = "slate") {
  px.logs.unshift({ msg, tone, time: Date.now() });
  if (px.logs.length > 6) px.logs.length = 6;
  renderBattleLogLive();
}

export function renderBattleLogLive() {
  const el = document.getElementById("pxBattleLog");
  if (!el) return;
  if (!px.logs.length) {
    el.innerHTML = `<div class="text-[11px] text-slate-400">${deps.t("adv.logEmpty")}</div>`;
    return;
  }
  const colors = {
    gold: "text-amber-300",
    crit: "text-yellow-300 font-bold",
    danger: "text-rose-400 font-bold",
    heal: "text-emerald-300",
    dodge: "text-sky-300",
    spell: "text-violet-300",
    slate: "text-slate-300"
  };
  el.innerHTML = px.logs
    .slice(0, 4)
    .map((l, i) => `<div class="text-[11px] truncate ${colors[l.tone] || "text-slate-300"} ${i > 0 ? "opacity-75" : ""}">▸ ${l.msg}</div>`)
    .join("");
}

export function getPartyPower() {
  const st = getStats();
  const alloc = store.state.adventure.alloc || { vit: 0, str: 0, agi: 0, int: 0, luk: 0 };
  const mons = store.state.adventure.party.map((id) => getMonsterStats(id));
  const passives = HERO_PASSIVES.filter((p) => st.totalAssets >= p.req).map((p) => p.id);

  const giantN = px.cards.filter((c) => c === "c_giant").length;
  const spdN = px.cards.filter((c) => c === "c_spd").length;
  const defN = px.cards.filter((c) => c === "c_def").length;
  const critN = px.cards.filter((c) => c === "c_crit").length;
  const mpN = px.cards.filter((c) => c === "c_mp").length;
  const thunN = px.cards.filter((c) => c === "c_thun").length;
  const vampN = px.cards.filter((c) => c === "c_vamp").length;

  const baseHp = 100 + st.lv * 8 + (alloc.vit || 0) * 18 + mons.reduce((s, m) => s + m.hp, 0);
  const baseAtk = 18 + st.lv * 2.2 + (alloc.str || 0) * 3.5 + mons.reduce((s, m) => s + m.atk, 0);

  const maxHp = Math.round(baseHp * (1 + giantN * 0.3));
  const atk = Math.round(baseAtk * (1 + giantN * 0.3));
  const spdMult = 1 + spdN * 0.25 + (passives.includes("comp_wind") ? 0.15 : 0) + (alloc.agi || 0) * 0.018;
  const dodgeChance = Math.min(0.35, (alloc.agi || 0) * 0.008);
  const vitDefMult = Math.max(0.6, 1 - (alloc.vit || 0) * 0.006);
  const dmgTakenMult = Math.pow(0.8, defN) * (passives.includes("div_ward") ? 0.85 : 1.0) * vitDefMult;
  const dmgReductionPct = Math.round((1 - dmgTakenMult) * 1000) / 10;
  const critChance = Math.min(0.85, 0.12 + critN * 0.2 + (passives.includes("upper_aura") ? 0.2 : 0) + (alloc.luk || 0) * 0.012);
  const spellMult = 1 + (alloc.int || 0) * 0.035;
  const mpMult = 1 + mpN * 0.45 + (passives.includes("fire_wings") ? 0.4 : 0) + (alloc.int || 0) * 0.02;
  const goldMult = (passives.includes("upper_aura") ? 1.25 : 1.0) * (1 + (alloc.luk || 0) * 0.02);

  return {
    st,
    alloc,
    mons,
    passives,
    maxHp,
    atk,
    spdMult,
    dodgeChance,
    dmgTakenMult,
    dmgReductionPct,
    critChance,
    spellMult,
    mpMult,
    goldMult,
    relicCounts: { giantN, spdN, defN, critN, mpN, thunN, vampN }
  };
}

export function resetPixelRun() {
  const pw = getPartyPower();
  px.floor = 1;
  px.wave = 1;
  px.cards = [];
  px.cardModal = null;
  px.hitStop = 0;
  px.flashAlpha = 0;
  px.bossKillBanner = 0;
  px.pendingBossClear = false;
  px.dead = false;
  px.deathAnimTimer = 0;
  px.deathRedFlash = 0;
  px.deathOverlayShown = false;
  px.deathInfo = null;
  px.autoRetryTimer = 0;
  px.souls = [];
  px.runKills = 0;
  px.runGold = 0;
  px.combo = 0;
  px.comboTimer = 0;
  px.logs = [];
  px.maxHp = pw.maxHp;
  px.hp = pw.maxHp;
  px.mp = 25;
  px.reviveUsed = false;
  px.atkBuff = 0;
  px.shield = pw.passives.includes("emg_shield") ? Math.round(pw.maxHp * 0.2) : 0;
  px.projs = [];
  px.meteors = [];
  px.sparks = [];
  px.rings = [];
  px.floats = [];
  px.coins = [];
  spawnPixelEnemy();
  const ov = document.getElementById("cardOverlay");
  if (ov) ov.classList.add("hidden");
  const dov = document.getElementById("deathOverlay");
  if (dov) dov.classList.add("hidden");
  pushBattleLog(deps.t("adv.logEmpty"), "slate");
  updateAdvHud();
}

export function spawnPixelEnemy() {
  const isBoss = px.floor % 5 === 0 && px.wave === 3;
  // Challenging RPG Curve: 1F requires ~Asset Lv.10 (with SP allocation & Dividend Heal) to solo!
  const scale = Math.pow(1.36, px.floor - 1);
  const mult = isBoss ? 3.4 : 1.0;
  const bossNames = [
    { ja: "物価高キング", th: "ราชาของแพง", en: "Inflation King" },
    { ja: "浪費ドラゴン", th: "มังกรฟุ่มเฟือย", en: "Spend Dragon" },
    { ja: "暴落タイタン", th: "ไททันตลาดพัง", en: "Crash Titan" },
    { ja: "インフレ魔王", th: "จอมมารเงินเฟ้อ", en: "Inflation Lord" }
  ];
  const mobTypes = [
    { shape: "slime", c1: "#a855f7", c2: "#e9d5ff", name: { ja: "浪費スライム", th: "สไลม์ฟุ่มเฟือย", en: "Spend Slime" } },
    { shape: "goblin", c1: "#22c55e", c2: "#fde047", name: { ja: "物価ゴブリン", th: "ก็อบลินของแพง", en: "Price Goblin" } },
    { shape: "skeleton", c1: "#cbd5e1", c2: "#f43f5e", name: { ja: "税金スケルトン", th: "โครงกระดูกภาษี", en: "Tax Skeleton" } },
    { shape: "bat", c1: "#6366f1", c2: "#f472b6", name: { ja: "インフレコウモリ", th: "ค้างคาวเงินเฟ้อ", en: "Inflation Bat" } }
  ];
  const mob = mobTypes[(px.floor + px.wave) % mobTypes.length];
  const bIdx = Math.floor((px.floor - 1) / 5) % bossNames.length;
  Audio.setBossMode(isBoss);
  if (isBoss) {
    px.bossBanner = 2.0;
    SFX.play("boss");
    pushBattleLog(`⚠️ BOSS ${bossNames[bIdx][store.state.lang]} (${px.floor}F)`, "danger");
  }
  px.enemy = {
    name: isBoss ? bossNames[bIdx] : mob.name,
    shape: isBoss ? "boss" : mob.shape,
    c1: isBoss ? "#dc2626" : mob.c1,
    c2: isBoss ? "#fbbf24" : mob.c2,
    isBoss,
    maxHp: Math.round(320 * scale * mult),
    hp: Math.round(320 * scale * mult),
    atk: Math.round(34 * scale * (isBoss ? 1.65 : 1.0)),
    x: 420,
    hitFlash: 0,
    knockback: 0
  };
}

function addFloat(x, y, text, color, big = false) {
  px.floats.push({ x, y, text, color, big, life: 0.95 });
}

function addSparks(x, y, color, count = 8) {
  for (let i = 0; i < count; i++) {
    px.sparks.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 180,
      vy: (Math.random() - 0.5) * 150,
      color,
      life: 0.4 + Math.random() * 0.3
    });
  }
}

function addRing(x, y, color, maxR = 28) {
  px.rings.push({ x, y, r: 4, maxR, color, life: 0.34, maxLife: 0.34 });
}

export function dealEnemyDmg(dmg, color = "#ffffff", isCrit = false) {
  if (!px.enemy || px.pendingBossClear || px.dead) return;
  px.enemy.hp = Math.max(0, px.enemy.hp - dmg);
  px.enemy.hitFlash = 0.12;
  px.enemy.knockback = isCrit ? 10 : 5;
  px.combo++;
  px.comboTimer = 2.6;
  if (isCrit) {
    px.shake = 7;
    SFX.play("crit");
    addRing(px.enemy.x + 22, 168, color === "#ffffff" ? "#fbbf24" : color, 34);
  }
  addSparks(px.enemy.x + 18, 165, color, isCrit ? 15 : 7);
  addFloat(px.enemy.x + 12 + (Math.random() * 16 - 8), 140, isCrit ? `CRIT ${dmg}!` : `${dmg}`, color, isCrit);
  if (px.cards.includes("c_vamp")) {
    const h = Math.max(1, Math.round(px.maxHp * 0.05));
    px.hp = Math.min(px.maxHp, px.hp + h);
  }
  if (px.enemy.hp <= 0) onPixelEnemyDefeated();
}

export function castPixelSpell(spId) {
  if (px.cardModal || !px.enemy || px.pendingBossClear || px.dead) return;
  const pw = getPartyPower();
  const sp = HERO_SPELLS.find((x) => x.id === spId);
  if (!sp || pw.st.totalAssets < sp.req || px.mp < sp.mp) return;
  px.mp -= sp.mp;
  SFX.play("spell");
  const atk = pw.atk * (px.atkBuff > 0 ? 1.4 : 1.0) * pw.spellMult;
  pushBattleLog(`${sp.icon} ${sp.name[store.state.lang]}!`, "spell");
  if (sp.id === "frugal_slash") {
    px.heroLunge = 18;
    dealEnemyDmg(Math.round(atk * 2.3), "#38bdf8", true);
  } else if (sp.id === "div_heal") {
    const h = Math.round(px.maxHp * 0.35 * pw.spellMult);
    px.hp = Math.min(px.maxHp, px.hp + h);
    px.healVfx = 0.7;
    addFloat(110, 135, `+${h} HP`, "#34d399", true);
  } else if (sp.id === "dca_barrier") {
    const s = Math.round(px.maxHp * 0.35 * pw.spellMult);
    px.shield += s;
    addFloat(110, 135, `SHIELD +${s}`, "#60a5fa", true);
  } else if (sp.id === "dip_meteor") {
    const m = px.hp / px.maxHp < 0.5 ? 5.2 : 3.8;
    for (let i = 0; i < 4; i++) {
      px.meteors.push({ x: px.enemy.x - 40 + i * 24, y: -20 - i * 30, vy: 340, vx: 60 });
    }
    px.shake = 9;
    dealEnemyDmg(Math.round(atk * m), "#f97316", true);
  } else if (sp.id === "compound_burst") {
    px.atkBuff = 10;
    px.lightningVfx = 0.45;
    px.shake = 8;
    dealEnemyDmg(Math.round(atk * 4.5), "#fbbf24", true);
  } else if (sp.id === "fire_ultima") {
    px.beamVfx = 0.65;
    px.shake = 12;
    dealEnemyDmg(Math.round(atk * 7.0), "#fde047", true);
    const h = Math.round(px.maxHp * 0.5 * pw.spellMult);
    px.hp = Math.min(px.maxHp, px.hp + h);
  }
  updateAdvHud();
}

function finishFloorClear() {
  if (px.floor > store.state.adventure.maxFloor) {
    store.state.adventure.maxFloor = px.floor;
    deps.evaluateTrophies(true);
    pushBattleLog(`🏆 NEW RECORD! ${px.floor}F (+2 SP!)`, "gold");
  }
  saveState();
  px.cardModal = [...ROGUE_CARDS].sort(() => Math.random() - 0.5).slice(0, 3);
  if (store.currentTab === "adventure" && store.advSubTab === "dungeon") {
    deps.onCardModalReady();
  }
  updateAdvHud();
}

function onPixelEnemyDefeated() {
  const pw = getPartyPower();
  const isBoss = Boolean(px.enemy?.isBoss);
  const dropG = Math.round((24 + px.floor * 10) * (isBoss ? 4.5 : 1) * pw.goldMult);
  store.state.adventure.gold += dropG;
  px.runKills++;
  px.runGold += dropG;

  if (isBoss) addRing(px.enemy.x + 30, 162, "#fde047", 72);

  const coinCount = isBoss ? 24 : 7;
  for (let i = 0; i < coinCount; i++) {
    px.coins.push({
      x: px.enemy.x + 20,
      y: 165,
      vx: (Math.random() - 0.5) * (isBoss ? 220 : 160),
      vy: -100 - Math.random() * 130,
      life: isBoss ? 1.5 : 1.1
    });
  }
  addSparks(px.enemy.x + 24, 160, "#fbbf24", isBoss ? 36 : 10);
  if (isBoss) {
    addSparks(px.enemy.x + 24, 150, "#f43f5e", 24);
    addSparks(px.enemy.x + 24, 155, "#ffffff", 18);
    px.hitStop = 0.85;
    px.flashAlpha = 0.95;
    px.shake = 16;
    px.bossKillBanner = 0.85;
    px.pendingBossClear = true;
    Audio.setBossMode(false);
    SFX.play("bossKill");
    deps.launchConfetti(45);
    pushBattleLog(`💥 BOSS ${px.enemy.name[store.state.lang]} 撃破! (+${dropG}G)`, "gold");
    updateAdvHud();
    return;
  }

  SFX.play("coin");
  if (px.wave < 3) {
    px.wave++;
    spawnPixelEnemy();
  } else {
    finishFloorClear();
  }
  updateAdvHud();
}

function triggerHeroDeath() {
  px.dead = true;
  px.deathAnimTimer = 1.05;
  px.deathRedFlash = 0.88;
  px.deathOverlayShown = false;
  px.shake = 18;
  px.combo = 0;
  px.autoRetryTimer = store.state.adventure.autoRetry ? 5.0 : 0;
  Audio.setBossMode(false);
  SFX.play("defeat");

  const killerName = px.enemy ? px.enemy.name[store.state.lang] : "Monster";
  px.deathInfo = {
    floor: px.floor,
    wave: px.wave,
    kills: px.runKills,
    gold: px.runGold,
    relics: px.cards.length,
    killer: killerName
  };

  // Dramatic red burst + rising soul particles from fallen hero
  addSparks(122, 174, "#f43f5e", 28);
  addSparks(122, 174, "#ffffff", 14);
  px.souls = [];
  for (let i = 0; i < 12; i++) {
    px.souls.push({
      x: 106 + Math.random() * 34,
      y: 162 + Math.random() * 20,
      vy: 28 + Math.random() * 36,
      vx: (Math.random() - 0.5) * 22,
      size: 3 + Math.random() * 4,
      life: 1.6 + Math.random() * 0.9
    });
  }
  addFloat(95, 130, "DEFEATED...", "#fb7185", true);
  pushBattleLog(`💀 ${deps.t("adv.deathSub", { enemy: killerName })} (${px.floor}F)`, "danger");
  saveState();
}

export function pickRogueCard(idx) {
  const c = px.cardModal[idx];
  if (!c) return;
  px.cards.push(c.id);
  if (c.id === "c_giant") {
    const pw = getPartyPower();
    px.maxHp = pw.maxHp;
    px.hp = Math.min(px.maxHp, px.hp + Math.round(px.maxHp * 0.3));
  }
  pushBattleLog(`🎁 ${c.icon} ${c.name[store.state.lang]}`, "gold");
  px.cardModal = null;
  px.floor++;
  px.wave = 1;
  const pw = getPartyPower();
  if (pw.passives.includes("emg_shield")) {
    px.shield = Math.max(px.shield, Math.round(px.maxHp * 0.2));
  }
  spawnPixelEnemy();
  SFX.play("coin");
  const ov = document.getElementById("cardOverlay");
  if (ov) ov.classList.add("hidden");
  updateAdvHud();
}

function stepPixelEngine(dt) {
  if (px.cardModal || !px.enemy) return;

  // Handle Dramatic Death Animation + Auto-Retry Countdown
  if (px.dead) {
    if (px.shake > 0) px.shake = Math.max(0, px.shake - 20 * dt);
    if (px.deathRedFlash > 0) px.deathRedFlash = Math.max(0, px.deathRedFlash - dt * 0.9);
    px.sparks.forEach((s) => {
      s.x += s.vx * dt * 0.35;
      s.y += s.vy * dt * 0.35;
      s.life -= dt * 0.6;
    });
    px.sparks = px.sparks.filter((s) => s.life > 0);
    px.souls.forEach((s) => {
      s.x += s.vx * dt;
      s.y -= s.vy * dt;
      s.life -= dt;
    });
    px.souls = px.souls.filter((s) => s.life > 0);
    px.floats.forEach((f) => {
      f.y -= 20 * dt;
      f.life -= dt * 0.7;
    });
    px.floats = px.floats.filter((f) => f.life > 0);

    if (px.deathAnimTimer > 0) {
      px.deathAnimTimer = Math.max(0, px.deathAnimTimer - dt);
      if (px.deathAnimTimer <= 0 && !px.deathOverlayShown) {
        px.deathOverlayShown = true;
        if (store.currentTab === "adventure" && store.advSubTab === "dungeon") {
          deps.onDeathOverlayReady();
        }
      }
    } else if (store.state.adventure.autoRetry) {
      if (px.autoRetryTimer <= 0) px.autoRetryTimer = 5.0;
      px.autoRetryTimer -= dt;
      const cdEl = document.getElementById("deathAutoRetryTxt");
      if (cdEl) {
        cdEl.textContent = deps.t("adv.autoRetryCountdown", { s: Math.max(1, Math.ceil(px.autoRetryTimer)) });
      }
      if (px.autoRetryTimer <= 0) {
        resetPixelRun();
      }
    }
    return;
  }

  // Hit-stop slow-motion timer for dramatic 5F boss defeat
  let timeScale = 1.0;
  if (px.hitStop > 0) {
    px.hitStop = Math.max(0, px.hitStop - dt);
    timeScale = 0.14;
    if (px.flashAlpha > 0) px.flashAlpha = Math.max(0, px.flashAlpha - dt * 1.45);
    if (px.bossKillBanner > 0) px.bossKillBanner = Math.max(0, px.bossKillBanner - dt);
    if (px.hitStop <= 0 && px.pendingBossClear) {
      px.pendingBossClear = false;
      px.flashAlpha = 0;
      finishFloorClear();
      return;
    }
  } else if (px.flashAlpha > 0) {
    px.flashAlpha = Math.max(0, px.flashAlpha - dt * 2.5);
  }

  const sDt = dt * px.speed * timeScale;
  const effDt = dt * timeScale;
  const pw = getPartyPower();
  px.maxHp = pw.maxHp;
  if (px.hp > px.maxHp) px.hp = px.maxHp;
  px.scrollX = (px.scrollX + 62 * sDt) % 4800;
  if (px.shake > 0) px.shake = Math.max(0, px.shake - 26 * dt);
  if (px.heroLunge > 0) px.heroLunge = Math.max(0, px.heroLunge - 65 * effDt);
  else if (px.heroLunge < 0) px.heroLunge = Math.min(0, px.heroLunge + 55 * effDt);
  if (px.heroFlash > 0) px.heroFlash = Math.max(0, px.heroFlash - effDt);
  if (px.bossBanner > 0) px.bossBanner = Math.max(0, px.bossBanner - effDt);
  if (px.lightningVfx > 0) px.lightningVfx = Math.max(0, px.lightningVfx - effDt);
  if (px.beamVfx > 0) px.beamVfx = Math.max(0, px.beamVfx - effDt);
  if (px.healVfx > 0) px.healVfx = Math.max(0, px.healVfx - effDt);
  if (px.atkBuff > 0) px.atkBuff = Math.max(0, px.atkBuff - sDt);
  if (px.comboTimer > 0) {
    px.comboTimer = Math.max(0, px.comboTimer - effDt);
    if (px.comboTimer <= 0) px.combo = 0;
  }
  if (px.enemy.hitFlash > 0) px.enemy.hitFlash = Math.max(0, px.enemy.hitFlash - effDt);
  if (px.enemy.knockback > 0) px.enemy.knockback = Math.max(0, px.enemy.knockback - 40 * effDt);

  px.motes.forEach((m) => {
    m.x -= m.v * sDt;
    if (m.x < -5) {
      m.x = 485;
      m.y = 20 + Math.random() * 170;
    }
  });

  if (!px.pendingBossClear) {
    const targetX = px.enemy.isBoss ? 300 : 320;
    if (px.enemy.x > targetX) {
      px.enemy.x = Math.max(targetX, px.enemy.x - 145 * sDt);
    } else {
      px.atkCd -= sDt * pw.spdMult;
      px.enemyCd -= sDt;
      px.mp = Math.min(px.maxMp, px.mp + 9.5 * pw.mpMult * sDt);

      if (px.atkCd <= 0) {
        px.atkCd = 0.88;
        px.heroLunge = 14;
        const isCrit = Math.random() < pw.critChance;
        const dmg = Math.round(pw.atk * (px.atkBuff > 0 ? 1.4 : 1.0) * (isCrit ? 1.65 : 1.0));
        dealEnemyDmg(dmg, isCrit ? "#fbbf24" : "#ffffff", isCrit);
        if (!isCrit) SFX.play("attack");

        pw.mons.forEach((m, i) => {
          px.projs.push({ x: 46 + i * 26, y: 175, vx: 340, type: m.proj, color: m.c2Active || m.c2 });
        });
      }

      const thN = pw.relicCounts.thunN;
      if (thN > 0 && px.enemy && px.enemy.hp > 0 && !px.pendingBossClear) {
        px.thunderCd -= sDt;
        if (px.thunderCd <= 0) {
          px.thunderCd = 3.0;
          px.lightningVfx = 0.35;
          dealEnemyDmg(Math.round(pw.atk * 1.45 * thN * pw.spellMult), "#38bdf8", true);
        }
      }

      if (px.autoSpell && px.enemy && px.enemy.hp > 0 && !px.pendingBossClear) {
        const unl = HERO_SPELLS.filter((s) => pw.st.totalAssets >= s.req && px.mp >= s.mp);
        if (unl.length) {
          const heal = unl.find((s) => s.id === "div_heal");
          if (heal && px.hp / px.maxHp < 0.55) castPixelSpell("div_heal");
          else castPixelSpell(unl[unl.length - 1].id);
        }
      }

      if (px.enemyCd <= 0 && px.enemy && px.enemy.hp > 0 && !px.pendingBossClear) {
        px.enemyCd = 1.30;
        // AGI Dodge Check!
        if (Math.random() < pw.dodgeChance) {
          px.heroLunge = -10;
          SFX.play("dodge");
          addFloat(106, 138, "DODGE!", "#38bdf8", true);
          pushBattleLog(`💨 DODGE! (${px.enemy.name[store.state.lang]})`, "dodge");
        } else {
          let ed = Math.max(1, Math.round(px.enemy.atk * pw.dmgTakenMult));
          if (px.shield > 0) {
            const ab = Math.min(px.shield, ed);
            px.shield -= ab;
            ed -= ab;
          }
          px.hp = Math.max(0, px.hp - ed);
          px.heroFlash = 0.14;
          addFloat(115, 145, `-${ed}`, "#fb7185", false);
          if (px.hp <= 0) {
            if (pw.passives.includes("fire_wings") && !px.reviveUsed) {
              px.reviveUsed = true;
              px.hp = Math.round(px.maxHp * 0.5);
              px.healVfx = 0.8;
              SFX.play("spell");
              addFloat(105, 125, "🕊️ REVIVE!", "#fde047", true);
              pushBattleLog("🕊️ FIRE Wings Auto-Revive!", "heal");
            } else {
              triggerHeroDeath();
              return;
            }
          }
        }
      }
    }
  }

  px.projs.forEach((p) => (p.x += p.vx * effDt));
  px.projs = px.projs.filter((p) => p.x < (px.enemy ? px.enemy.x + 15 : 480));
  px.meteors.forEach((m) => {
    m.x += m.vx * effDt;
    m.y += m.vy * effDt;
  });
  px.meteors = px.meteors.filter((m) => m.y < 195);
  px.sparks.forEach((s) => {
    s.x += s.vx * effDt;
    s.y += s.vy * effDt;
    s.life -= effDt;
  });
  px.sparks = px.sparks.filter((s) => s.life > 0);
  px.rings.forEach((r) => {
    r.life -= effDt;
    r.r = r.maxR * (1 - r.life / r.maxLife);
  });
  px.rings = px.rings.filter((r) => r.life > 0);
  px.floats.forEach((f) => {
    f.y -= 34 * effDt;
    f.life -= effDt;
  });
  px.floats = px.floats.filter((f) => f.life > 0);
  px.coins.forEach((c) => {
    if (c.life < 0.65) {
      c.x += (120 - c.x) * 6 * effDt;
      c.y += (170 - c.y) * 6 * effDt;
    } else {
      c.x += c.vx * effDt;
      c.y += c.vy * effDt;
      c.vy += 340 * effDt;
    }
    c.life -= effDt;
  });
  px.coins = px.coins.filter((c) => c.life > 0);
}

function drawSoftCloud(ctx, x, y, w, h, topCol, botCol) {
  ctx.fillStyle = botCol;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.55, w * 0.52, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.34, y + h * 0.38, w * 0.28, h * 0.44, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.56, y + h * 0.28, w * 0.32, h * 0.52, 0, 0, Math.PI * 2);
  ctx.ellipse(x + w * 0.74, y + h * 0.44, w * 0.24, h * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawParallaxBiome(ctx, W, H, bIdx, now) {
  const s = px.scrollX;
  if (bIdx === 0) {
    // 1F-5F SUPER HD-2D EMERALD MEADOW (Golden-Hour Sky, Soft Clouds, Alpine Peaks, Mist, Ancient Ruins & Lush Forest)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0b2d5c");
    g.addColorStop(0.32, "#1d6fa5");
    g.addColorStop(0.64, "#67c8eb");
    g.addColorStop(0.84, "#fde68a");
    g.addColorStop(1, "#fef3c7");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Radiant Sun + Multi-Ring Lens Halo
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const sunHalo = ctx.createRadialGradient(392, 42, 4, 392, 42, 128);
    sunHalo.addColorStop(0, "rgba(255,253,230,0.95)");
    sunHalo.addColorStop(0.18, "rgba(254,240,138,0.62)");
    sunHalo.addColorStop(0.45, "rgba(251,191,36,0.2)");
    sunHalo.addColorStop(1, "rgba(251,191,36,0)");
    ctx.fillStyle = sunHalo;
    ctx.fillRect(250, 0, 230, 175);

    // Volumetric Diagonal God-Rays
    for (let i = 0; i < 4; i++) {
      const rx = 340 - i * 74 + Math.sin(now * 0.0007 + i) * 10;
      const rg = ctx.createLinearGradient(rx + 60, 0, rx - 60, 192);
      rg.addColorStop(0, "rgba(255,250,210,0.16)");
      rg.addColorStop(1, "rgba(255,250,210,0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(rx + 56, 0);
      ctx.lineTo(rx + 84, 0);
      ctx.lineTo(rx - 22, 192);
      ctx.lineTo(rx - 64, 192);
      ctx.fill();
    }
    ctx.restore();

    // Soft Painted Cumulus Clouds (Far & Mid layers)
    for (let i = 0; i < 5; i++) {
      const cx = (((i * 124 - s * 0.07) % (W + 120)) + W + 120) % (W + 120) - 60;
      const cy = 22 + (i % 3) * 16;
      drawSoftCloud(ctx, cx, cy, 62 + (i % 2) * 18, 18, "rgba(255,252,240,0.88)", "rgba(147,197,253,0.52)");
    }

    // Distant Alpine Mountain Range (Atmospheric Perspective)
    for (let i = -1; i < 5; i++) {
      const mx = i * 150 - ((s * 0.14) % 150);
      const peakY = 66 + (i % 2) * 16;
      // Shaded mountain body
      const mg = ctx.createLinearGradient(mx, peakY, mx, 192);
      mg.addColorStop(0, "#1e3a8a");
      mg.addColorStop(0.65, "#3b6cb7");
      mg.addColorStop(1, "#93c5fd");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.moveTo(mx - 15, 192);
      ctx.lineTo(mx + 38, peakY + 34);
      ctx.lineTo(mx + 74, peakY);
      ctx.lineTo(mx + 114, peakY + 40);
      ctx.lineTo(mx + 165, 192);
      ctx.fill();
      // Sunlit right slope
      ctx.fillStyle = "rgba(191,219,254,0.34)";
      ctx.beginPath();
      ctx.moveTo(mx + 74, peakY);
      ctx.lineTo(mx + 114, peakY + 40);
      ctx.lineTo(mx + 150, 192);
      ctx.lineTo(mx + 92, 192);
      ctx.fill();
      // Jagged Snow Cap
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.moveTo(mx + 74, peakY);
      ctx.lineTo(mx + 92, peakY + 24);
      ctx.lineTo(mx + 80, peakY + 18);
      ctx.lineTo(mx + 72, peakY + 26);
      ctx.lineTo(mx + 58, peakY + 22);
      ctx.fill();
    }

    // Soft Valley Mist Band (Aerial Depth)
    const mist = ctx.createLinearGradient(0, 126, 0, 192);
    mist.addColorStop(0, "rgba(224,242,254,0)");
    mist.addColorStop(0.65, "rgba(224,242,254,0.34)");
    mist.addColorStop(1, "rgba(254,243,199,0.45)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, 126, W, 66);

    // Mid-Far Rolling Emerald Hills + Ancient Ruin Pillars
    for (let i = -1; i < 6; i++) {
      const hx = i * 120 - ((s * 0.3) % 120);
      const hg = ctx.createLinearGradient(0, 134, 0, 192);
      hg.addColorStop(0, "#15803d");
      hg.addColorStop(1, "#064e3b");
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.ellipse(hx + 60, 194, 78, 52, 0, Math.PI, 0);
      ctx.fill();

      // Mossy Ancient Stone Arch / Pillar every other hill
      if (i % 2 === 0) {
        ctx.fillStyle = "#64748b";
        ctx.fillRect(hx + 22, 134, 7, 36);
        ctx.fillRect(hx + 40, 140, 7, 30);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(hx + 22, 134, 2, 36);
        ctx.fillRect(hx + 20, 132, 11, 3);
        ctx.fillStyle = "#22c55e";
        ctx.fillRect(hx + 23, 135, 5, 3);
      }
    }

    // Near Forest Canopy (Rich Layered Pines)
    for (let i = -1; i < 12; i++) {
      const tx = i * 52 - ((s * 0.52) % 52);
      const th = 26 + (i % 3) * 8;
      ctx.fillStyle = "#064e3b";
      ctx.beginPath();
      ctx.moveTo(tx + 14, 192 - th - 18);
      ctx.lineTo(tx + 28, 192 - 6);
      ctx.lineTo(tx, 192 - 6);
      ctx.fill();
      // Sunlit pine edge
      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.moveTo(tx + 14, 192 - th - 18);
      ctx.lineTo(tx + 24, 192 - 8);
      ctx.lineTo(tx + 15, 192 - 8);
      ctx.fill();
      ctx.fillStyle = "#5c3317";
      ctx.fillRect(tx + 12, 184, 4, 8);
    }

    // Rich Cobblestone Road & Wildflower Meadow Ground
    const grd = ctx.createLinearGradient(0, 192, 0, H);
    grd.addColorStop(0, "#14532d");
    grd.addColorStop(0.28, "#0f3b22");
    grd.addColorStop(1, "#051910");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 192, W, 48);
    // Sunlit Grass Edge
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(0, 191, W, 5);
    ctx.fillStyle = "#bbf7d0";
    ctx.fillRect(0, 191, W, 1.4);

    // 3D Shaded Cobblestones + Swaying Grass Blades + Flowers
    for (let i = 0; i < 24; i++) {
      const gx = (((i * 24 - s) % W) + W) % W;
      ctx.fillStyle = "#334155";
      ctx.fillRect(gx, 204, 17, 9);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(gx + 1, 205, 15, 6);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(gx + 1.5, 205, 12, 1.8);
      // Swaying grass & blossoms
      const sway = Math.sin(now * 0.005 + i) * 1.5;
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(gx + 4 + sway * 0.4, 187, 1.5, 5);
      ctx.fillRect(gx + 11 + sway * 0.5, 188, 1.5, 4);
      if (i % 3 === 0) {
        ctx.fillStyle = i % 6 === 0 ? "#fde047" : "#f472b6";
        ctx.fillRect(gx + 4 + sway * 0.5, 186, 2.5, 2.5);
      }
    }
  } else if (bIdx === 1) {
    // 6F-10F SUPER HD-2D CRYSTAL CAVERN (Layered Caverns + Additive Crystal Blooms + Mirror Lake)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#020617");
    g.addColorStop(0.45, "#0f172a");
    g.addColorStop(0.85, "#1e1b4b");
    g.addColorStop(1, "#0c142e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Far Cavern Silhouettes
    ctx.fillStyle = "#0b1120";
    for (let i = 0; i < 12; i++) {
      const sx = (((i * 48 - s * 0.25) % W) + W) % W;
      const sh = 24 + (i % 3) * 18;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 26, 0);
      ctx.lineTo(sx + 13, sh);
      ctx.fill();
    }

    // Faceted Glowing Crystal Clusters with Additive Bloom
    const pulse = 0.78 + Math.sin(now * 0.004) * 0.22;
    for (let i = 0; i < 7; i++) {
      const cx = (((i * 84 - s * 0.48) % W) + W) % W;
      const isCyan = i % 2 === 0;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const cg = ctx.createRadialGradient(cx + 8, 170, 2, cx + 8, 170, 56);
      cg.addColorStop(0, isCyan ? `rgba(56,189,248,${0.48 * pulse})` : `rgba(232,121,249,${0.48 * pulse})`);
      cg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = cg;
      ctx.fillRect(cx - 48, 114, 112, 112);
      ctx.restore();

      // Faceted polygon crystal spires
      ctx.fillStyle = isCyan ? "#0284c7" : "#a21caf";
      ctx.beginPath();
      ctx.moveTo(cx, 192);
      ctx.lineTo(cx + 3, 146);
      ctx.lineTo(cx + 9, 138);
      ctx.lineTo(cx + 15, 148);
      ctx.lineTo(cx + 17, 192);
      ctx.fill();
      ctx.fillStyle = isCyan ? "#bae6fd" : "#f5d0fe";
      ctx.beginPath();
      ctx.moveTo(cx + 3, 192);
      ctx.lineTo(cx + 5, 147);
      ctx.lineTo(cx + 9, 138);
      ctx.lineTo(cx + 10, 192);
      ctx.fill();
    }

    // Mirror Underground Water Ground with Shimmering Reflections
    const wg = ctx.createLinearGradient(0, 192, 0, H);
    wg.addColorStop(0, "#0c4a6e");
    wg.addColorStop(0.35, "#0f172a");
    wg.addColorStop(1, "#020617");
    ctx.fillStyle = wg;
    ctx.fillRect(0, 192, W, 48);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(0, 191.5, W, 2.5);
    for (let i = 0; i < 18; i++) {
      const rx = (((i * 34 - s * 0.85) % W) + W) % W;
      ctx.fillStyle = i % 2 === 0 ? "rgba(125,211,252,0.28)" : "rgba(240,171,252,0.22)";
      ctx.fillRect(rx, 200 + (i % 3) * 8, 18, 2);
    }
  } else if (bIdx === 2) {
    // 11F-15F SUPER HD-2D MAGMA CALDERA
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#120305");
    g.addColorStop(0.45, "#450a0a");
    g.addColorStop(0.82, "#9a3412");
    g.addColorStop(1, "#ea580c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Rising Magma Heat Bloom
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const hg = ctx.createLinearGradient(0, 135, 0, 210);
    hg.addColorStop(0, "rgba(249,115,22,0)");
    hg.addColorStop(1, `rgba(251,146,60,${0.36 + Math.sin(now * 0.006) * 0.1})`);
    ctx.fillStyle = hg;
    ctx.fillRect(0, 135, W, 75);
    ctx.restore();

    for (let i = -1; i < 4; i++) {
      const vx = i * 170 - ((s * 0.25) % 170);
      ctx.fillStyle = "#1c1917";
      ctx.beginPath();
      ctx.moveTo(vx, 192);
      ctx.lineTo(vx + 68, 92);
      ctx.lineTo(vx + 102, 92);
      ctx.lineTo(vx + 170, 192);
      ctx.fill();
      ctx.fillStyle = "#ea580c";
      ctx.fillRect(vx + 79, 92, 12, 100);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(vx + 82, 92 + ((now * 0.09) % 26), 5, 24);
    }
    ctx.fillStyle = "#1c1917";
    ctx.fillRect(0, 192, W, 48);
    ctx.fillStyle = "#f97316";
    ctx.fillRect(0, 191, W, 4);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(0, 191, W, 1.5);
    for (let i = 0; i < 16; i++) {
      const lx = (((i * 36 - s) % W) + W) % W;
      ctx.fillStyle = "#fb923c";
      ctx.fillRect(lx, 207, 14, 3.5);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(lx + 2, 208, 6, 1.5);
    }
  } else if (bIdx === 3) {
    // 16F-20F SUPER HD-2D DEMON CITADEL (Crimson Blood Moon + Stained Glass Beams + Warm Torches)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#070312");
    g.addColorStop(0.6, "#1e0b36");
    g.addColorStop(1, "#3b0764");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const moonG = ctx.createRadialGradient(392, 44, 6, 392, 44, 88);
    moonG.addColorStop(0, "rgba(252,165,165,0.85)");
    moonG.addColorStop(0.25, "rgba(220,38,38,0.55)");
    moonG.addColorStop(1, "rgba(220,38,38,0)");
    ctx.fillStyle = moonG;
    ctx.fillRect(300, 0, 180, 140);
    ctx.restore();
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(392, 44, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(254,202,202,0.55)";
    ctx.beginPath();
    ctx.arc(387, 39, 6, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 6; i++) {
      const ax = (((i * 96 - s * 0.48) % W) + W) % W;
      // Gothic Stained Glass Window
      ctx.fillStyle = "rgba(139,92,246,0.24)";
      ctx.beginPath();
      ctx.roundRect(ax + 34, 84, 28, 76, [14, 14, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = "#4c1d95";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Stone Pillar
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(ax, 74, 20, 118);
      ctx.fillStyle = "#312e81";
      ctx.fillRect(ax + 2, 74, 4, 118);

      // Additive Torchlight Bloom
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const tg = ctx.createRadialGradient(ax + 10, 126, 2, ax + 10, 126, 42);
      tg.addColorStop(0, "rgba(254,240,138,0.55)");
      tg.addColorStop(0.45, "rgba(245,158,11,0.22)");
      tg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = tg;
      ctx.fillRect(ax - 32, 84, 84, 84);
      ctx.restore();
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(ax + 8, 126, 4, 8);
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(ax + 9, 123 + Math.sin(now * 0.02 + i) * 1.5, 2.5, 4.5);
    }
    ctx.fillStyle = "#1e1b4b";
    ctx.fillRect(0, 192, W, 48);
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(0, 191, W, 9);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(0, 191, W, 2);
    ctx.fillRect(0, 198, W, 1.5);
  } else {
    // 21F+ SUPER HD-2D ASTRAL COSMOS (Swirling Nebula + Shooting Stars + Ringed Planet + Crystal Starbridge)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#020617");
    g.addColorStop(0.48, "#1e1b4b");
    g.addColorStop(1, "#0f172a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const neb1 = ctx.createRadialGradient(160, 86, 10, 160, 86, 175);
    neb1.addColorStop(0, "rgba(139,92,246,0.34)");
    neb1.addColorStop(0.5, "rgba(56,189,248,0.16)");
    neb1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, W, H);

    const neb2 = ctx.createRadialGradient(340, 110, 8, 340, 110, 130);
    neb2.addColorStop(0, "rgba(244,114,182,0.22)");
    neb2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = neb2;
    ctx.fillRect(180, 0, 300, H);
    ctx.restore();

    // Smooth Ringed Planet
    ctx.fillStyle = "#7c3aed";
    ctx.beginPath();
    ctx.arc(378, 48, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c4b5fd";
    ctx.beginPath();
    ctx.arc(374, 43, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(378, 48, 32, 6, -0.22, 0, Math.PI * 2);
    ctx.stroke();

    // Shooting Star
    const shootT = (now * 0.14) % 720;
    if (shootT < 260) {
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(460 - shootT * 1.4, 18 + shootT * 0.32);
      ctx.lineTo(492 - shootT * 1.4, 10 + shootT * 0.32);
      ctx.stroke();
    }

    for (let i = 0; i < 48; i++) {
      const sx = (((i * 41 - s * (0.14 + (i % 3) * 0.08)) % W) + W) % W;
      const sy = 10 + ((i * 29) % 168);
      const tw = 0.45 + 0.55 * Math.sin(now * 0.005 + i);
      ctx.fillStyle = i % 4 === 0 ? `rgba(253,224,71,${tw})` : `rgba(255,255,255,${tw})`;
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2.2 : 1.3, i % 5 === 0 ? 2.2 : 1.3);
    }
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 192, W, 48);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(0, 191, W, 3.5);
    ctx.fillStyle = "rgba(253,224,71,0.22)";
    ctx.fillRect(0, 195, W, 10);
  }

  // Drifting Luminous Motes / Spores (Additive Bloom)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  px.motes.forEach((m) => {
    const col = bIdx === 2 ? "rgba(251,146,60,0.85)" : bIdx === 1 ? "rgba(103,232,249,0.85)" : "rgba(254,249,195,0.78)";
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.s * 0.85, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawDungeonScene(cv) {
  const ctx = cv.getContext("2d");
  const W = 480;
  const H = 240;
  const RW = 1280; // True 1280x640 Super HD-2D internal resolution!
  const RH = 640;
  if (cv.width !== RW) {
    cv.width = RW;
    cv.height = RH;
  }
  ctx.imageSmoothingEnabled = false;
  const now = performance.now();

  ctx.save();
  ctx.scale(RW / W, RH / H);
  if (px.shake > 0) {
    ctx.translate((Math.random() - 0.5) * px.shake, (Math.random() - 0.5) * px.shake);
  }

  const bIdx = Math.floor((px.floor - 1) / 5) % 5;
  drawParallaxBiome(ctx, W, H, bIdx, now);

  const pw = getPartyPower();
  // Companion Monsters
  pw.mons.forEach((m, i) => {
    const mx = 18 + i * 28;
    const my = (px.dead ? 172 : 166) + (px.dead ? 0 : Math.sin(now * 0.014 + i * 1.5) * 3);
    ctx.fillStyle = "rgba(0,0,0,0.44)";
    ctx.beginPath();
    ctx.ellipse(mx + 12, 191, 11, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    if (px.dead) ctx.globalAlpha = 0.55;
    drawPixelMonster(ctx, m, mx, my, 2, now, false);
    ctx.restore();
  });

  // High-Detail 32-bit Hero + Contact Shadow + Multi-Layer Additive Crescent Slash
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();
  ctx.ellipse(124 + px.heroLunge * 0.6, 192, 17, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (px.dead) {
    ctx.save();
    ctx.translate(124, 187);
    ctx.rotate(-Math.PI / 2);
    ctx.globalAlpha = px.deathAnimTimer > 0 && Math.floor(now / 70) % 2 === 0 ? 0.45 : 0.85;
    drawPixelHero(ctx, -16, -18, pw.st.stage, 1.85, 0, 0, px.deathAnimTimer > 0.65);
    ctx.restore();
  } else {
    if (px.atkBuff > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const ag = ctx.createRadialGradient(124, 188, 2, 124, 188, 30);
      ag.addColorStop(0, "rgba(253,224,71,0.62)");
      ag.addColorStop(1, "rgba(251,191,36,0)");
      ctx.fillStyle = ag;
      ctx.fillRect(94, 160, 60, 34);
      ctx.restore();
    }
    drawPixelHero(ctx, 106, 155, pw.st.stage, 1.85, now, px.heroLunge, px.heroFlash > 0);
    if (px.heroLunge > 4) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(251,191,36,0.55)";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(140 + px.heroLunge, 170, 26, -Math.PI * 0.45, Math.PI * 0.4);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(142 + px.heroLunge, 170, 26, -Math.PI * 0.4, Math.PI * 0.36);
      ctx.stroke();
      ctx.restore();
    }
    if (px.healVfx > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(52,211,153,0.85)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(124, 190, 24, 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#a7f3d0";
      for (let i = 0; i < 10; i++) {
        ctx.fillRect(104 + i * 4.5, 148 + ((now * 0.13 + i * 11) % 40), 2.5, 4.5);
      }
      ctx.restore();
    }
  }

  // Rising Soul Particles on Death
  px.souls.forEach((s) => {
    ctx.fillStyle = `rgba(186,230,253,${Math.min(1, s.life * 0.72)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, s.life * 0.9)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * 0.3, 0, Math.PI * 2);
    ctx.fill();
  });

  // Enemy / Detailed Boss with Pulsing Dark Aura
  if (px.enemy && (!px.pendingBossClear || Math.floor(now / 70) % 2 === 0)) {
    const ex = px.enemy.x + px.enemy.knockback;
    const sc = px.enemy.isBoss ? 3.5 : 2.6;
    const grid = ENEMY_SPRITES[px.enemy.shape] || ENEMY_SPRITES.slime;
    const eh = grid.length * sc;
    const ew = grid[0].length * sc;
    const ey = 192 - eh + Math.sin(now * 0.01) * 2.5;
    if (px.enemy.isBoss) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const bg = ctx.createRadialGradient(ex + ew / 2, ey + eh / 2, 8, ex + ew / 2, ey + eh / 2, ew * 0.92);
      bg.addColorStop(0, `rgba(239,68,68,${0.42 + Math.sin(now * 0.01) * 0.14})`);
      bg.addColorStop(1, "rgba(220,38,38,0)");
      ctx.fillStyle = bg;
      ctx.fillRect(ex - 28, ey - 28, ew + 56, eh + 44);
      ctx.restore();
    }
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath();
    ctx.ellipse(ex + ew / 2, 192, ew * 0.45, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    drawMatrix(
      ctx,
      grid,
      { o: "#090d1a", 1: px.enemy.c1, 2: px.enemy.c2, E: "#fef08a" },
      ex,
      ey,
      sc,
      true,
      px.enemy.hitFlash > 0 || px.pendingBossClear
    );

    if (!px.enemy.isBoss) {
      ctx.fillStyle = "rgba(9,13,26,0.9)";
      ctx.fillRect(ex - 1, ey - 11, ew + 2, 6);
      const hpG = ctx.createLinearGradient(ex, 0, ex + ew, 0);
      hpG.addColorStop(0, "#e11d48");
      hpG.addColorStop(1, "#fb7185");
      ctx.fillStyle = hpG;
      ctx.fillRect(ex, ey - 10, ew * (px.enemy.hp / px.enemy.maxHp), 4);
    }
  }

  // Additive VFX Layer (Projectiles, Shockwave Rings, Meteors, Lightning, Ultima Beam, Sparks)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  px.projs.forEach((p) => {
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(p.x - 12, p.y + 1, 12, 2);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 3, p.y, 9, 4);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(p.x + 2, p.y + 1, 3.5, 2);
  });

  px.rings.forEach((r) => {
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  px.meteors.forEach((m) => {
    ctx.fillStyle = "rgba(249,115,22,0.45)";
    ctx.fillRect(m.x - 7, m.y - 16, 15, 16);
    ctx.fillStyle = "#f97316";
    ctx.fillRect(m.x, m.y, 12, 12);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(m.x + 3, m.y + 3, 6, 6);
  });

  if (px.lightningVfx > 0 && px.enemy) {
    const lx = px.enemy.x + 18;
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx - 9, 54);
    ctx.lineTo(lx + 10, 114);
    ctx.lineTo(lx - 5, 164);
    ctx.lineTo(lx + 2, 192);
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = "rgba(186,230,253,0.9)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(lx, 191, 28, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (px.beamVfx > 0) {
    const bg = ctx.createLinearGradient(140, 130, 140, 192);
    bg.addColorStop(0, "rgba(251,191,36,0)");
    bg.addColorStop(0.22, "rgba(253,224,71,0.9)");
    bg.addColorStop(0.5, "#ffffff");
    bg.addColorStop(0.78, "rgba(253,224,71,0.9)");
    bg.addColorStop(1, "rgba(251,191,36,0)");
    ctx.fillStyle = bg;
    ctx.fillRect(136, 130, 344, 62);
  }

  px.sparks.forEach((s) => {
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x, s.y, 2.5, 2.5);
  });
  ctx.restore();

  px.coins.forEach((c) => {
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(c.x, c.y, 5, 5);
    ctx.fillStyle = "#fef9c3";
    ctx.fillRect(c.x + 1, c.y + 1, 2.5, 2.5);
  });

  // Fast-Scrolling Foreground Silhouette Layer (HD-2D Depth of Field feel!)
  ctx.fillStyle = "rgba(4, 10, 20, 0.55)";
  for (let i = 0; i < 10; i++) {
    const fx = (((i * 64 - px.scrollX * 1.45) % (W + 40)) + (W + 40)) % (W + 40) - 20;
    ctx.beginPath();
    ctx.moveTo(fx, H);
    ctx.lineTo(fx + 5, H - 14 - (i % 3) * 4);
    ctx.lineTo(fx + 10, H);
    ctx.fill();
  }

  // Subtle Cinematic Vignette
  const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.34, W / 2, H / 2, W * 0.65);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(2,6,23,0.42)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // Crisp 1280p Outlined Floating Damage Numbers
  px.floats.forEach((f) => {
    ctx.font = f.big ? "bold 13.5px 'DotGothic16', monospace" : "bold 10.5px 'DotGothic16', monospace";
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "rgba(0,0,0,0.88)";
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  });

  // Crisp Top HUD Bar
  const hudG = ctx.createLinearGradient(0, 0, 0, 24);
  hudG.addColorStop(0, "rgba(6,10,22,0.9)");
  hudG.addColorStop(1, "rgba(6,10,22,0.62)");
  ctx.fillStyle = hudG;
  ctx.fillRect(0, 0, W, 24);
  ctx.fillStyle = "rgba(245,158,11,0.4)";
  ctx.fillRect(0, 23.5, W, 0.8);

  ctx.font = "bold 10.5px 'DotGothic16', 'Noto Sans JP', monospace";
  ctx.fillStyle = "#fbbf24";
  ctx.fillText(`🏰 ${px.floor}F (${px.wave}/3) ${deps.t("adv.biomes")[bIdx]}`, 8, 15.5);
  const relIcons = px.cards.slice(-5).map((id) => ROGUE_CARDS.find((c) => c.id === id)?.icon || "").join(" ");
  ctx.fillStyle = "#e2e8f0";
  ctx.fillText(relIcons, 340, 15.5);

  if (px.combo >= 3 && !px.dead) {
    ctx.font = "bold 13px 'DotGothic16', monospace";
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#000000";
    ctx.strokeText(`🔥 ${px.combo} HIT!`, 392, 44);
    ctx.fillStyle = px.combo >= 10 ? "#fde047" : "#fb923c";
    ctx.fillText(`🔥 ${px.combo} HIT!`, 392, 44);
  }

  if (px.enemy && px.enemy.isBoss) {
    ctx.fillStyle = "rgba(9,13,26,0.92)";
    ctx.fillRect(70, 28, 340, 16);
    ctx.strokeStyle = "rgba(248,113,113,0.65)";
    ctx.lineWidth = 1;
    ctx.strokeRect(70, 28, 340, 16);
    const bHpG = ctx.createLinearGradient(72, 0, 408, 0);
    bHpG.addColorStop(0, "#b91c1c");
    bHpG.addColorStop(1, "#f97316");
    ctx.fillStyle = bHpG;
    ctx.fillRect(72, 30, 336 * (px.enemy.hp / px.enemy.maxHp), 12);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 9.5px 'DotGothic16', 'Noto Sans JP', monospace";
    ctx.fillText(`BOSS: ${px.enemy.name[store.state.lang]} (${px.enemy.hp}/${px.enemy.maxHp})`, 80, 39.5);
  }
  if (px.bossBanner > 0) {
    ctx.fillStyle = "rgba(185,28,28,0.88)";
    ctx.fillRect(0, 95, W, 32);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(0, 95, W, 1.5);
    ctx.fillRect(0, 125.5, W, 1.5);
    ctx.font = "bold 15px 'DotGothic16', monospace";
    ctx.fillText("⚠️ BOSS APPROACHING! ⚠️", 142, 116);
  }

  if (px.flashAlpha > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.92, px.flashAlpha)})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (px.bossKillBanner > 0) {
    ctx.fillStyle = "rgba(15,23,42,0.85)";
    ctx.fillRect(0, 96, W, 34);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 15.5px 'DotGothic16', monospace";
    const msg = deps.t("adv.bossDefeatedBanner");
    ctx.fillText(msg, Math.max(40, (W - ctx.measureText(msg).width) / 2), 118);
  }

  if (px.dead) {
    ctx.fillStyle = `rgba(127, 29, 29, ${0.38 + px.deathRedFlash * 0.55})`;
    ctx.fillRect(0, 0, W, H);
  }

  ctx.restore();
}

export function updateAdvHudLive() {
  const hpBar = document.getElementById("pxHpBar");
  const mpBar = document.getElementById("pxMpBar");
  const hpTxt = document.getElementById("pxHpTxt");
  const mpTxt = document.getElementById("pxMpTxt");
  if (hpBar) hpBar.style.width = `${Math.max(0, (px.hp / px.maxHp) * 100)}%`;
  if (mpBar) mpBar.style.width = `${Math.max(0, (px.mp / px.maxMp) * 100)}%`;
  if (hpTxt) hpTxt.textContent = `${px.hp}/${px.maxHp}` + (px.shield > 0 ? ` (🛡️${px.shield})` : "");
  if (mpTxt) mpTxt.textContent = `${Math.floor(px.mp)}/${px.maxMp}`;
  const tot = getStats().totalAssets;
  document.querySelectorAll(".px-sp-btn").forEach((b) => {
    b.disabled = px.dead || !(tot >= Number(b.dataset.req) && px.mp >= Number(b.dataset.mp));
  });
}

export function updateAdvHud() {
  const gEl = document.getElementById("advGoldVal");
  const fEl = document.getElementById("advFloorVal");
  if (gEl) gEl.textContent = `🪙 ${store.state.adventure.gold.toLocaleString()} G`;
  if (fEl) fEl.textContent = `🏰 ${store.state.adventure.maxFloor}F`;
}

export function startPixelLoop() {
  function loop(ts) {
    const dt = Math.min(0.05, (ts - (px.lastTime || ts)) / 1000);
    px.lastTime = ts;
    if (store.currentTab === "adventure" && store.advSubTab === "dungeon") {
      stepPixelEngine(dt);
      const cv = document.getElementById("dungeonCanvas");
      if (cv) drawDungeonScene(cv);
      updateAdvHudLive();
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

// =========================================================================
// OFFLINE TREASURE CHEST MODAL & ANIMATION
// =========================================================================
let chestAnimId = null;
let chestOpened = false;

export function openOfflineChestModal(forcePreview = false) {
  const reward = calcOfflineChestReward();
  if (!reward.ready && !forcePreview) return false;

  const goldAmt = Math.max(reward.gold, forcePreview && reward.gold === 0 ? 0 : reward.gold);
  if (goldAmt <= 0 && forcePreview) {
    deps.showToast(deps.t("adv.offlineNotReady"), "🎁");
    return false;
  }

  chestOpened = false;
  document.getElementById("chestTitle").textContent = deps.t("adv.offlineTitle");
  document.getElementById("chestDesc").textContent = deps.t("adv.offlineDesc", {
    mins: reward.elapsedMins
  });
  document.getElementById("chestRate").textContent = deps.t("adv.offlineRate", { lv: reward.lv });
  document.getElementById("chestGoldAmount").textContent = `+${goldAmt.toLocaleString()} G`;
  const btn = document.getElementById("chestClaimBtn");
  btn.textContent = deps.t("adv.offlineOpenBtn");
  btn.disabled = false;

  const cv = document.getElementById("chestCanvas");
  drawChestCanvas(cv, false, []);

  const modal = document.getElementById("chestModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  return true;
}

export function claimOfflineChest() {
  if (chestOpened) {
    deps.closeModal("chestModal");
    return;
  }
  const reward = calcOfflineChestReward();
  const gain = Math.max(10, reward.gold);
  chestOpened = true;
  store.state.adventure.gold += gain;
  store.state.adventure.lastClaimAt = Date.now();
  saveState();
  updateAdvHud();

  SFX.play("chest");
  deps.launchConfetti(55);
  deps.showToast(deps.t("adv.offlineClaimed", { g: gain.toLocaleString() }), "🪙");

  const btn = document.getElementById("chestClaimBtn");
  btn.textContent = "OK!";

  const cv = document.getElementById("chestCanvas");
  const coins = [];
  for (let i = 0; i < 18; i++) {
    coins.push({
      x: 58 + (Math.random() - 0.5) * 26,
      y: 66,
      vx: (Math.random() - 0.5) * 140,
      vy: -90 - Math.random() * 110
    });
  }
  let frames = 0;
  cancelAnimationFrame(chestAnimId);
  function animate() {
    frames++;
    coins.forEach((c) => {
      c.x += c.vx * 0.025;
      c.y += c.vy * 0.025;
      c.vy += 260 * 0.025;
    });
    drawChestCanvas(cv, true, coins);
    if (frames < 52) chestAnimId = requestAnimationFrame(animate);
  }
  chestAnimId = requestAnimationFrame(animate);
}

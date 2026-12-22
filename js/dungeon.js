// =========================================================================
// 16-BIT PIXEL-ART SIDE-SCROLLING ROGUELIKE ENGINE
// Includes: Boss Hit-Stop + Flash VFX, Evolved Monsters, Offline Chest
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
  lightningVfx: 0,
  beamVfx: 0,
  healVfx: 0,
  meteors: [],
  enemy: null,
  projs: [],
  sparks: [],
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
  onCardModalReady: () => {}
};

export function initDungeonDeps(callbacks) {
  deps = { ...deps, ...callbacks };
}

export function getPartyPower() {
  const st = getStats();
  const mons = store.state.adventure.party.map((id) => getMonsterStats(id));
  const giantN = px.cards.filter((c) => c === "c_giant").length;
  const maxHp = Math.round(
    (100 + st.lv * 8 + mons.reduce((s, m) => s + m.hp, 0)) * (1 + giantN * 0.3)
  );
  const atk = Math.round(
    (18 + st.lv * 2.2 + mons.reduce((s, m) => s + m.atk, 0)) * (1 + giantN * 0.3)
  );
  const passives = HERO_PASSIVES.filter((p) => st.totalAssets >= p.req).map((p) => p.id);
  return { st, mons, maxHp, atk, passives };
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
  px.maxHp = pw.maxHp;
  px.hp = pw.maxHp;
  px.mp = 25;
  px.reviveUsed = false;
  px.atkBuff = 0;
  px.shield = pw.passives.includes("emg_shield") ? Math.round(pw.maxHp * 0.2) : 0;
  px.projs = [];
  px.meteors = [];
  px.sparks = [];
  spawnPixelEnemy();
  const ov = document.getElementById("cardOverlay");
  if (ov) ov.classList.add("hidden");
  updateAdvHud();
}

export function spawnPixelEnemy() {
  const isBoss = px.floor % 5 === 0 && px.wave === 3;
  const scale = 1 + (px.floor - 1) * 0.28;
  const mult = isBoss ? 3.0 : 1.0;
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
  }
  px.enemy = {
    name: isBoss ? bossNames[bIdx] : mob.name,
    shape: isBoss ? "boss" : mob.shape,
    c1: isBoss ? "#dc2626" : mob.c1,
    c2: isBoss ? "#fbbf24" : mob.c2,
    isBoss,
    maxHp: Math.round(70 * scale * mult),
    hp: Math.round(70 * scale * mult),
    atk: Math.round(11 * scale * (isBoss ? 1.55 : 1.0)),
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

export function dealEnemyDmg(dmg, color = "#ffffff", isCrit = false) {
  if (!px.enemy || px.pendingBossClear) return;
  px.enemy.hp = Math.max(0, px.enemy.hp - dmg);
  px.enemy.hitFlash = 0.12;
  px.enemy.knockback = isCrit ? 10 : 5;
  if (isCrit) {
    px.shake = 7;
    SFX.play("crit");
  }
  addSparks(px.enemy.x + 18, 165, color, isCrit ? 12 : 6);
  addFloat(px.enemy.x + 12 + (Math.random() * 16 - 8), 140, isCrit ? `CRIT ${dmg}!` : `${dmg}`, color, isCrit);
  if (px.cards.includes("c_vamp")) {
    const h = Math.max(1, Math.round(px.maxHp * 0.05));
    px.hp = Math.min(px.maxHp, px.hp + h);
  }
  if (px.enemy.hp <= 0) onPixelEnemyDefeated();
}

export function castPixelSpell(spId) {
  if (px.cardModal || !px.enemy || px.pendingBossClear) return;
  const pw = getPartyPower();
  const sp = HERO_SPELLS.find((x) => x.id === spId);
  if (!sp || pw.st.totalAssets < sp.req || px.mp < sp.mp) return;
  px.mp -= sp.mp;
  SFX.play("spell");
  const atk = pw.atk * (px.atkBuff > 0 ? 1.4 : 1.0);
  if (sp.id === "frugal_slash") {
    px.heroLunge = 18;
    dealEnemyDmg(Math.round(atk * 2.3), "#38bdf8", true);
  } else if (sp.id === "div_heal") {
    const h = Math.round(px.maxHp * 0.35);
    px.hp = Math.min(px.maxHp, px.hp + h);
    px.healVfx = 0.7;
    addFloat(110, 135, `+${h} HP`, "#34d399", true);
  } else if (sp.id === "dca_barrier") {
    const s = Math.round(px.maxHp * 0.35);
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
    const h = Math.round(px.maxHp * 0.5);
    px.hp = Math.min(px.maxHp, px.hp + h);
  }
  updateAdvHud();
}

function finishFloorClear() {
  if (px.floor > store.state.adventure.maxFloor) {
    store.state.adventure.maxFloor = px.floor;
    deps.evaluateTrophies(true);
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
  const gMult = pw.passives.includes("upper_aura") ? 1.25 : 1.0;
  const isBoss = Boolean(px.enemy?.isBoss);
  const dropG = Math.round((12 + px.floor * 5) * (isBoss ? 4 : 1) * gMult);
  store.state.adventure.gold += dropG;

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
    // 5F Boss Defeat Hit-Stop Slow-Motion + Screen Flash!
    px.hitStop = 0.85;
    px.flashAlpha = 0.95;
    px.shake = 16;
    px.bossKillBanner = 0.85;
    px.pendingBossClear = true;
    Audio.setBossMode(false);
    SFX.play("bossKill");
    deps.launchConfetti(45);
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

export function pickRogueCard(idx) {
  const c = px.cardModal[idx];
  if (!c) return;
  px.cards.push(c.id);
  if (c.id === "c_giant") {
    const pw = getPartyPower();
    px.maxHp = pw.maxHp;
    px.hp = Math.min(px.maxHp, px.hp + Math.round(px.maxHp * 0.3));
  }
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
  if (px.heroFlash > 0) px.heroFlash = Math.max(0, px.heroFlash - effDt);
  if (px.bossBanner > 0) px.bossBanner = Math.max(0, px.bossBanner - effDt);
  if (px.lightningVfx > 0) px.lightningVfx = Math.max(0, px.lightningVfx - effDt);
  if (px.beamVfx > 0) px.beamVfx = Math.max(0, px.beamVfx - effDt);
  if (px.healVfx > 0) px.healVfx = Math.max(0, px.healVfx - effDt);
  if (px.atkBuff > 0) px.atkBuff = Math.max(0, px.atkBuff - sDt);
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
      const spdMult =
        1 +
        px.cards.filter((c) => c === "c_spd").length * 0.25 +
        (pw.passives.includes("comp_wind") ? 0.15 : 0);
      const mpMult =
        1 +
        px.cards.filter((c) => c === "c_mp").length * 0.45 +
        (pw.passives.includes("fire_wings") ? 0.4 : 0);
      px.atkCd -= sDt * spdMult;
      px.enemyCd -= sDt;
      px.mp = Math.min(px.maxMp, px.mp + 9.5 * mpMult * sDt);

      if (px.atkCd <= 0) {
        px.atkCd = 0.88;
        px.heroLunge = 14;
        const critP =
          0.12 +
          px.cards.filter((c) => c === "c_crit").length * 0.2 +
          (pw.passives.includes("upper_aura") ? 0.2 : 0);
        const isCrit = Math.random() < critP;
        const dmg = Math.round(pw.atk * (px.atkBuff > 0 ? 1.4 : 1.0) * (isCrit ? 1.65 : 1.0));
        dealEnemyDmg(dmg, isCrit ? "#fbbf24" : "#ffffff", isCrit);
        if (!isCrit) SFX.play("attack");

        pw.mons.forEach((m, i) => {
          px.projs.push({ x: 46 + i * 26, y: 175, vx: 340, type: m.proj, color: m.c2Active || m.c2 });
        });
      }

      const thN = px.cards.filter((c) => c === "c_thun").length;
      if (thN > 0 && px.enemy && px.enemy.hp > 0 && !px.pendingBossClear) {
        px.thunderCd -= sDt;
        if (px.thunderCd <= 0) {
          px.thunderCd = 3.0;
          px.lightningVfx = 0.35;
          dealEnemyDmg(Math.round(pw.atk * 1.45 * thN), "#38bdf8", true);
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
        px.enemyCd = 1.45;
        let ed =
          px.enemy.atk *
          Math.pow(0.8, px.cards.filter((c) => c === "c_def").length) *
          (pw.passives.includes("div_ward") ? 0.85 : 1.0);
        ed = Math.max(1, Math.round(ed));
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
            addFloat(115, 125, "REVIVE!", "#fde047", true);
          } else {
            resetPixelRun();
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

function drawParallaxBiome(ctx, W, H, bIdx, now) {
  const s = px.scrollX;
  if (bIdx === 0) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1d4ed8");
    g.addColorStop(0.55, "#38bdf8");
    g.addColorStop(1, "#bae6fd");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(390, 26, 24, 24);
    ctx.fillStyle = "rgba(254,240,138,0.3)";
    ctx.fillRect(384, 20, 36, 36);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 4; i++) {
      const cx = (((i * 140 - s * 0.12) % (W + 80)) + W + 80) % (W + 80) - 40;
      const cy = 28 + (i % 2) * 18;
      ctx.fillRect(cx, cy, 38, 10);
      ctx.fillRect(cx + 8, cy - 6, 22, 6);
    }
    ctx.fillStyle = "#1e3a8a";
    for (let i = -1; i < 5; i++) {
      const mx = i * 140 - ((s * 0.2) % 140);
      ctx.beginPath();
      ctx.moveTo(mx, 192);
      ctx.lineTo(mx + 70, 92);
      ctx.lineTo(mx + 140, 192);
      ctx.fill();
    }
    ctx.fillStyle = "#15803d";
    for (let i = -1; i < 6; i++) {
      const hx = i * 110 - ((s * 0.45) % 110);
      ctx.fillRect(hx, 152, 112, 42);
      ctx.fillRect(hx + 16, 140, 80, 12);
      ctx.fillStyle = "#064e3b";
      ctx.fillRect(hx + 48, 122, 14, 20);
      ctx.fillRect(hx + 52, 114, 6, 8);
      ctx.fillStyle = "#78350f";
      ctx.fillRect(hx + 53, 142, 4, 10);
      ctx.fillStyle = "#15803d";
    }
    ctx.fillStyle = "#14532d";
    ctx.fillRect(0, 192, W, 48);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(0, 192, W, 6);
    for (let i = 0; i < 24; i++) {
      const gx = (((i * 24 - s) % W) + W) % W;
      ctx.fillStyle = "#64748b";
      ctx.fillRect(gx, 206, 14, 8);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(gx + 2, 207, 10, 3);
      if (i % 3 === 0) {
        ctx.fillStyle = "#facc15";
        ctx.fillRect(gx + 6, 189, 3, 3);
      }
    }
  } else if (bIdx === 1) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#090d1f");
    g.addColorStop(1, "#1e1b4b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#1e293b";
    for (let i = 0; i < 12; i++) {
      const sx = (((i * 48 - s * 0.35) % W) + W) % W;
      ctx.fillRect(sx, 0, 16, 22 + (i % 3) * 12);
      ctx.fillRect(sx + 4, 22 + (i % 3) * 12, 8, 10);
    }
    const pulse = 0.65 + Math.sin(now * 0.005) * 0.35;
    for (let i = 0; i < 6; i++) {
      const cx = (((i * 95 - s * 0.5) % W) + W) % W;
      ctx.fillStyle = i % 2 === 0 ? `rgba(56,189,248,${pulse})` : `rgba(232,121,249,${pulse})`;
      ctx.fillRect(cx, 150, 10, 42);
      ctx.fillRect(cx + 10, 164, 8, 28);
      ctx.fillRect(cx - 6, 170, 6, 22);
    }
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 192, W, 48);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(0, 192, W, 4);
  } else if (bIdx === 2) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2b0909");
    g.addColorStop(0.6, "#7f1d1d");
    g.addColorStop(1, "#c2410c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = -1; i < 4; i++) {
      const vx = i * 170 - ((s * 0.25) % 170);
      ctx.fillStyle = "#1c1917";
      ctx.beginPath();
      ctx.moveTo(vx, 192);
      ctx.lineTo(vx + 70, 96);
      ctx.lineTo(vx + 100, 96);
      ctx.lineTo(vx + 170, 192);
      ctx.fill();
      ctx.fillStyle = "#f97316";
      ctx.fillRect(vx + 80, 96, 10, 96);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(vx + 83, 96 + ((now * 0.08) % 24), 4, 18);
    }
    ctx.fillStyle = "#1c1917";
    ctx.fillRect(0, 192, W, 48);
    ctx.fillStyle = "#ea580c";
    ctx.fillRect(0, 192, W, 5);
    for (let i = 0; i < 16; i++) {
      const lx = (((i * 36 - s) % W) + W) % W;
      ctx.fillStyle = "#f97316";
      ctx.fillRect(lx, 208, 12, 3);
    }
  } else if (bIdx === 3) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0f0720");
    g.addColorStop(1, "#2e1065");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(380, 28, 30, 30);
    ctx.fillStyle = "#fca5a5";
    ctx.fillRect(386, 34, 8, 8);
    for (let i = 0; i < 6; i++) {
      const ax = (((i * 96 - s * 0.5) % W) + W) % W;
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(ax, 84, 18, 108);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(ax + 7, 128, 4, 8);
      ctx.fillStyle = "rgba(251,146,60,0.35)";
      ctx.fillRect(ax + 1, 120 + Math.sin(now * 0.02 + i) * 2, 16, 16);
    }
    ctx.fillStyle = "#1e1b4b";
    ctx.fillRect(0, 192, W, 48);
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(0, 192, W, 7);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(0, 192, W, 2);
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#020617");
    g.addColorStop(0.5, "#1e1b4b");
    g.addColorStop(1, "#0f172a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#8b5cf6";
    ctx.fillRect(365, 36, 26, 26);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(353, 47, 50, 4);
    for (let i = 0; i < 36; i++) {
      const sx = (((i * 41 - s * (0.15 + (i % 3) * 0.1)) % W) + W) % W;
      const sy = 14 + ((i * 29) % 160);
      ctx.fillStyle = i % 4 === 0 ? "#fde047" : "#ffffff";
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 192, W, 48);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(0, 192, W, 4);
  }

  ctx.fillStyle = bIdx === 2 ? "#fb923c" : bIdx === 1 ? "#67e8f9" : "rgba(254,240,138,0.6)";
  px.motes.forEach((m) => ctx.fillRect(Math.round(m.x), Math.round(m.y), Math.round(m.s), Math.round(m.s)));
}

function drawDungeonScene(cv) {
  const ctx = cv.getContext("2d");
  const W = 480;
  const H = 240;
  if (cv.width !== W) {
    cv.width = W;
    cv.height = H;
  }
  ctx.imageSmoothingEnabled = false;
  const now = performance.now();

  ctx.save();
  if (px.shake > 0) {
    ctx.translate((Math.random() - 0.5) * px.shake, (Math.random() - 0.5) * px.shake);
  }

  const bIdx = Math.floor((px.floor - 1) / 5) % 5;
  drawParallaxBiome(ctx, W, H, bIdx, now);

  const pw = getPartyPower();
  // Companion Monsters (up to 3, with Evolution Aura & Parts!)
  pw.mons.forEach((m, i) => {
    const mx = 22 + i * 28;
    const my = 166 + Math.sin(now * 0.014 + i * 1.5) * 3;
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(mx + 2, 188, 20, 4);
    drawPixelMonster(ctx, m, mx, my, 2, now, false);
  });

  // Pixel Hero
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fillRect(108, 188, 32, 5);
  if (px.atkBuff > 0) {
    ctx.fillStyle = "rgba(251,191,36,0.35)";
    ctx.fillRect(104, 185, 40, 6);
  }
  drawPixelHero(ctx, 108, 158, pw.st.stage, 2, now, px.heroLunge, px.heroFlash > 0);
  if (px.heroLunge > 4) {
    ctx.fillStyle = "rgba(254,240,138,0.85)";
    ctx.fillRect(144 + px.heroLunge, 152, 8, 30);
    ctx.fillRect(150 + px.heroLunge, 158, 6, 18);
  }
  if (px.healVfx > 0) {
    ctx.fillStyle = "#34d399";
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(108 + i * 6, 155 + ((now * 0.1 + i * 9) % 30), 3, 3);
    }
  }

  // Enemy / Boss
  if (px.enemy && (!px.pendingBossClear || Math.floor(now / 70) % 2 === 0)) {
    const ex = px.enemy.x + px.enemy.knockback;
    const sc = px.enemy.isBoss ? 4 : 2.5;
    const grid = ENEMY_SPRITES[px.enemy.shape] || ENEMY_SPRITES.slime;
    const eh = grid.length * sc;
    const ew = grid[0].length * sc;
    const ey = 192 - eh + Math.sin(now * 0.01) * 2.5;
    if (px.enemy.isBoss) {
      ctx.fillStyle = `rgba(220,38,38,${0.22 + Math.sin(now * 0.01) * 0.12})`;
      ctx.fillRect(ex - 8, ey - 8, ew + 16, eh + 12);
    }
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(ex + 4, 188, ew - 8, 5);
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
      ctx.fillStyle = "#090d1a";
      ctx.fillRect(ex, ey - 10, ew, 5);
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(ex + 1, ey - 9, (ew - 2) * (px.enemy.hp / px.enemy.maxHp), 3);
    }
  }

  // VFX
  px.projs.forEach((p) => {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 8, 4);
    ctx.fillStyle = "#fff";
    ctx.fillRect(p.x + 4, p.y + 1, 3, 2);
  });
  px.meteors.forEach((m) => {
    ctx.fillStyle = "#f97316";
    ctx.fillRect(m.x, m.y, 12, 12);
    ctx.fillStyle = "#fde047";
    ctx.fillRect(m.x + 2, m.y + 2, 6, 6);
  });
  if (px.lightningVfx > 0 && px.enemy) {
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(px.enemy.x + 16, 0, 8, 192);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px.enemy.x + 18, 0, 4, 192);
  }
  if (px.beamVfx > 0) {
    ctx.fillStyle = "rgba(253,224,71,0.75)";
    ctx.fillRect(140, 142, 340, 38);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(140, 152, 340, 18);
  }
  px.sparks.forEach((s) => {
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x, s.y, 3, 3);
  });
  px.coins.forEach((c) => {
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(c.x, c.y, 5, 5);
    ctx.fillStyle = "#fef9c3";
    ctx.fillRect(c.x + 1, c.y + 1, 2, 2);
  });

  px.floats.forEach((f) => {
    ctx.font = f.big ? "bold 14px DotGothic16, monospace" : "bold 11px DotGothic16, monospace";
    ctx.fillStyle = "#000000";
    ctx.fillText(f.text, f.x + 1, f.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  });

  // Top HUD
  ctx.fillStyle = "rgba(9,13,26,0.72)";
  ctx.fillRect(0, 0, W, 24);
  ctx.font = "bold 11px DotGothic16, monospace";
  ctx.fillStyle = "#fbbf24";
  ctx.fillText(`🏰 ${px.floor}F (${px.wave}/3) ${deps.t("adv.biomes")[bIdx]}`, 8, 16);
  const relIcons = px.cards.slice(-5).map((id) => ROGUE_CARDS.find((c) => c.id === id)?.icon || "").join(" ");
  ctx.fillStyle = "#e2e8f0";
  ctx.fillText(relIcons, 340, 16);

  if (px.enemy && px.enemy.isBoss) {
    ctx.fillStyle = "rgba(9,13,26,0.85)";
    ctx.fillRect(70, 28, 340, 16);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(72, 30, 336 * (px.enemy.hp / px.enemy.maxHp), 12);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px DotGothic16, monospace";
    ctx.fillText(`BOSS: ${px.enemy.name[store.state.lang]} (${px.enemy.hp}/${px.enemy.maxHp})`, 80, 40);
  }
  if (px.bossBanner > 0) {
    ctx.fillStyle = "rgba(220,38,38,0.85)";
    ctx.fillRect(0, 95, W, 32);
    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 16px DotGothic16, monospace";
    ctx.fillText("⚠️ BOSS APPROACHING! ⚠️", 136, 117);
  }

  // Boss Defeat Flash + Banner
  if (px.flashAlpha > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.92, px.flashAlpha)})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (px.bossKillBanner > 0) {
    ctx.fillStyle = "rgba(15,23,42,0.82)";
    ctx.fillRect(0, 96, W, 34);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 16px DotGothic16, monospace";
    const msg = deps.t("adv.bossDefeatedBanner");
    ctx.fillText(msg, Math.max(40, (W - ctx.measureText(msg).width) / 2), 119);
  }

  ctx.restore();
}

export function updateAdvHudLive() {
  const hpBar = document.getElementById("pxHpBar");
  const mpBar = document.getElementById("pxMpBar");
  const hpTxt = document.getElementById("pxHpTxt");
  const mpTxt = document.getElementById("pxMpTxt");
  if (hpBar) hpBar.style.width = `${(px.hp / px.maxHp) * 100}%`;
  if (mpBar) mpBar.style.width = `${(px.mp / px.maxMp) * 100}%`;
  if (hpTxt) hpTxt.textContent = `${px.hp}/${px.maxHp}` + (px.shield > 0 ? ` (🛡️${px.shield})` : "");
  if (mpTxt) mpTxt.textContent = `${Math.floor(px.mp)}/${px.maxMp}`;
  const tot = getStats().totalAssets;
  document.querySelectorAll(".px-sp-btn").forEach((b) => {
    b.disabled = !(tot >= Number(b.dataset.req) && px.mp >= Number(b.dataset.mp));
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

  // Animate coins popping out of the opened pixel chest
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

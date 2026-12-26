// =========================================================================
// INVEST LIFE - PUNCH CLUB 2-STYLE 3-LAYER 2.5D DEPTH ENGINE
// Layer 1: Deep Perspective 426x240 Pixel Art Room (-parallax)
// Layer 2: Dynamic Y-Depth-Scaled Walking Hero & Pixel Shiba Inu
// Layer 3: Foreground Occlusion Overlay (*_fg.png, +parallax)
// =========================================================================

import { CLUB_ACTIONS, CLUB_DAILY_EVENTS, CLUB_DAILY_LIMITS, CLUB_LOCATIONS, CLUB_SKILLS, HOME_UPGRADES } from "./data.js";
import { store, getClubStats, getClubXpNeeded, saveState } from "./state.js";
import { renderTradeCanvas } from "./daytrade.js";

const CW = 1278;
const CH = 720;

// =========================================================================
// 3-LAYER PIXEL ART ASSETS (BG + FOREGROUND OVERLAYS + CRISP CHARACTERS)
// =========================================================================
const ART_SRC = {
  home0: "./assets/art/pc_home_lv1.png?v=32",
  home1: "./assets/art/pc_home_lv2.png?v=32",
  home2: "./assets/art/pc_home_lv3.png?v=32",
  home3: "./assets/art/pc_home_lv4.png?v=32",
  home4: "./assets/art/pc_home_lv5.png?v=32",
  home5: "./assets/art/pc_home_lv6.png?v=32",
  work: "./assets/art/pc_work.png?v=43",
  cafe: "./assets/art/pc_cafe.png?v=32",
  sauna: "./assets/art/room_onsen.png?v=43",
  home0_fg: "./assets/art/pc_home_lv1_fg.png?v=32",
  home1_fg: "./assets/art/pc_home_lv2_fg.png?v=32",
  home2_fg: "./assets/art/pc_home_lv3_fg.png?v=32",
  home3_fg: "./assets/art/pc_home_lv4_fg.png?v=32",
  home4_fg: "./assets/art/pc_home_lv5_fg.png?v=32",
  home5_fg: "./assets/art/pc_home_lv6_fg.png?v=32",
  work_fg: "./assets/art/pc_work_fg.png?v=43",
  cafe_fg: "./assets/art/pc_cafe_fg.png?v=32",
  sauna_fg: "./assets/art/room_onsen_fg.png?v=43",
  hero: "./assets/art/pc_hero.png?v=32",
  hero_work: "./assets/art/pc_hero_work.png?v=43",
  hero_sauna: "./assets/art/pc_hero_sauna.png?v=43",
  shiba: "./assets/art/pc_shiba.png?v=32"
};

const ART = {};
Object.entries(ART_SRC).forEach(([k, src]) => {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  ART[k] = img;
});

function isImgReady(img) {
  return !!(img && img.complete && img.naturalWidth > 0);
}

function drawSceneLayer(ctx, img, offsetX = 0, padX = 16) {
  if (!isImgReady(img)) return false;
  ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, -padX + offsetX, 0, CW + padX * 2, CH);
  return true;
}

// =========================================================================
// WALKABLE FLOOR BOUNDS & DEPTH SCALE PER SCENE (1278x720 = 3x of 426x240)
// =========================================================================
function getWalkBounds(loc, homeTier, townBg) {
  if (loc === "home") {
    if (homeTier === 0) return { minX: 390, maxX: 1125, minY: 505, maxY: 668, defX: 762, defY: 604, shibaX: 912, shibaY: 618 };
    if (homeTier === 1) return { minX: 195, maxX: 1095, minY: 478, maxY: 665, defX: 642, defY: 602, shibaX: 796, shibaY: 616 };
    if (homeTier === 2) return { minX: 190, maxX: 1105, minY: 468, maxY: 665, defX: 642, defY: 598, shibaX: 808, shibaY: 616 };
    if (homeTier === 3) return { minX: 190, maxX: 1095, minY: 492, maxY: 665, defX: 648, defY: 604, shibaX: 805, shibaY: 618 };
    if (homeTier === 4) return { minX: 185, maxX: 1095, minY: 505, maxY: 665, defX: 678, defY: 604, shibaX: 822, shibaY: 620 };
    return { minX: 185, maxX: 1085, minY: 506, maxY: 665, defX: 650, defY: 604, shibaX: 798, shibaY: 618 };
  }
  if (loc === "work") {
    return { minX: 245, maxX: 965, minY: 365, maxY: 632, defX: 575, defY: 560, shibaX: -999, shibaY: -999 };
  }
  if (loc === "sauna") {
    return { minX: 355, maxX: 930, minY: 432, maxY: 622, defX: 575, defY: 560, shibaX: -999, shibaY: -999 };
  }
  return { minX: 155, maxX: 1125, minY: 486, maxY: 665, defX: 645, defY: 598, shibaX: -999, shibaY: -999 };
}

function getDepthScale(y, bounds) {
  const span = Math.max(40, bounds.maxY - bounds.minY);
  const t = Math.max(0, Math.min(1, (y - bounds.minY) / span));
  return 0.76 + t * 0.34;
}

// =========================================================================
// INTERACTIVE FURNITURE & OBJECT HOTSPOTS (EXACT 6-STAGE 2.5D COORDINATES)
// =========================================================================
function getHomePcHotspot(homeTier) {
  if (homeTier >= 5) return { x: 108, y: 240, w: 318, h: 192, walkX: 392, walkY: 545 };
  if (homeTier === 4) return { x: 216, y: 360, w: 306, h: 192, walkX: 468, walkY: 572 };
  if (homeTier === 3) return { x: 80, y: 218, w: 318, h: 204, walkX: 365, walkY: 530 };
  if (homeTier === 2) return { x: 204, y: 246, w: 258, h: 162, walkX: 356, walkY: 492 };
  if (homeTier === 1) return { x: 912, y: 292, w: 164, h: 132, walkX: 960, walkY: 510 };
  return { x: 584, y: 376, w: 146, h: 98, walkX: 656, walkY: 522 };
}

function getSceneHotspots(loc, homeTier, townBg) {
  const bounds = getWalkBounds(loc, homeTier, townBg);
  if (loc === "home") {
    const pc = getHomePcHotspot(homeTier);
    const sx = clubSim.shibaX > 0 ? clubSim.shibaX : bounds.shibaX;
    const sy = clubSim.shibaY > 0 ? clubSim.shibaY : bounds.shibaY;
    const shibaBox = { id: "shiba", kind: "pet_shiba", x: sx - 44, y: sy - 98, w: 88, h: 102, walkX: sx - 85, walkY: sy };

    if (homeTier === 0) {
      return [
        { id: "pc", kind: "pc", ...pc },
        { id: "sleep", kind: "action", actionId: "sleep", x: 342, y: 432, w: 216, h: 96, walkX: 486, walkY: 545 },
        { id: "read", kind: "action", actionId: "read", x: 974, y: 326, w: 130, h: 148, walkX: 1018, walkY: 526 },
        shibaBox
      ];
    }
    if (homeTier === 1) {
      // Stage 2: 暖炉つき木目ロフト (PC desk right, leather sofa left, tall bookshelves)
      return [
        { id: "pc", kind: "pc", ...pc },
        { id: "sleep", kind: "action", actionId: "sleep", x: 116, y: 306, w: 340, h: 120, walkX: 305, walkY: 515 },
        { id: "read", kind: "action", actionId: "read", x: 256, y: 110, w: 186, h: 196, walkX: 370, walkY: 505 },
        shibaBox
      ];
    }
    if (homeTier === 2) {
      // Stage 3: レンガ調 夜景1LDK書斎
      return [
        { id: "pc", kind: "pc", ...pc },
        { id: "read", kind: "action", actionId: "read", x: 782, y: 212, w: 116, h: 196, walkX: 836, walkY: 486 },
        { id: "sleep", kind: "action", actionId: "sleep", x: 922, y: 302, w: 204, h: 106, walkX: 1004, walkY: 496 },
        shibaBox
      ];
    }
    if (homeTier === 3) {
      // Stage 4: タワマン高層 2LDK (PC left, tall bookshelf right, foreground sofa)
      return [
        { id: "pc", kind: "pc", ...pc },
        { id: "read", kind: "action", actionId: "read", x: 1104, y: 84, w: 168, h: 346, walkX: 1040, walkY: 520 },
        { id: "sleep", kind: "action", actionId: "sleep", x: 904, y: 586, w: 364, h: 132, walkX: 930, walkY: 618 },
        shibaBox
      ];
    }
    if (homeTier === 4) {
      // Stage 5: 最上階 FIREペントハウス
      return [
        { id: "pc", kind: "pc", ...pc },
        { id: "sleep", kind: "action", actionId: "sleep", x: 882, y: 582, w: 384, h: 136, walkX: 920, walkY: 622 },
        { id: "buy_share", kind: "action", actionId: "buy_share", x: 666, y: 262, w: 396, h: 186, walkX: 862, walkY: 520 },
        shibaBox
      ];
    }
    // Stage 6: 天空スイート・プライベートヴィラ
    return [
      { id: "pc", kind: "pc", ...pc },
      { id: "sleep", kind: "action", actionId: "sleep", x: 778, y: 328, w: 468, h: 128, walkX: 960, walkY: 530 },
      { id: "buy_share", kind: "action", actionId: "buy_share", x: 12, y: 112, w: 158, h: 286, walkX: 245, walkY: 540 },
      shibaBox
    ];
  }
  if (loc === "work") {
    // Unified Punch Club 2 Konbini: Drink Fridges & Snack Aisles (Lv.1), Checkout Counter (Lv.3), Menu/Order Boards (Lv.6)
    return [
      { id: "parttime_f", kind: "action", actionId: "parttime", x: 408, y: 80, w: 232, h: 192, walkX: 520, walkY: 392 },
      { id: "parttime_s", kind: "action", actionId: "parttime", x: 912, y: 178, w: 350, h: 365, walkX: 845, walkY: 485 },
      { id: "sidejob", kind: "action", actionId: "sidejob", x: 642, y: 138, w: 298, h: 174, walkX: 765, walkY: 388 },
      { id: "biz", kind: "action", actionId: "biz", x: 698, y: 40, w: 248, h: 82, walkX: 810, walkY: 376 }
    ];
  }
  if (loc === "town") {
    return [
      { id: "soup_meal", kind: "action", actionId: "soup_meal", x: 378, y: 264, w: 534, h: 174, walkX: 638, walkY: 506 },
      { id: "investor_coffee", kind: "action", actionId: "investor_coffee", x: 972, y: 246, w: 282, h: 186, walkX: 1018, walkY: 506 }
    ];
  }
  if (loc === "sauna") {
    // Unified Punch Club 2 Sauna: Cedar Sauna Room & Hot Bath (sauna_bath), Totonoi Chairs & Cold Plunge (sauna_cold)
    return [
      { id: "sauna_room", kind: "action", actionId: "sauna_bath", x: 16, y: 98, w: 482, h: 356, walkX: 470, walkY: 492 },
      { id: "sauna_tub", kind: "action", actionId: "sauna_bath", x: 836, y: 266, w: 424, h: 178, walkX: 790, walkY: 472 },
      { id: "sauna_cold", kind: "action", actionId: "sauna_cold", x: 706, y: 284, w: 254, h: 194, walkX: 690, walkY: 505 },
      { id: "sauna_plunge", kind: "action", actionId: "sauna_cold", x: 1044, y: 386, w: 228, h: 146, walkX: 905, walkY: 540 }
    ];
  }
  return [];
}

function getHeroAnchor(loc, homeTier, townBg) {
  const b = getWalkBounds(loc, homeTier, townBg);
  return { x: clubSim.heroX || b.defX, y: (clubSim.heroY || b.defY) - 115 };
}

// =========================================================================
// SIMULATION STATE (WITH 2.5D WALKING + CAMERA PARALLAX)
// =========================================================================
export const clubSim = {
  tick: 0,
  busyAction: null,
  townBg: "cafe",
  hoverHotspot: null,
  speech: null,
  lastShibaPetStamp: "",
  floats: [],
  sparks: [],
  sceneKey: "",
  heroX: 762,
  heroY: 604,
  targetX: 762,
  targetY: 604,
  facing: 1,
  walkPhase: 0,
  shibaX: 912,
  shibaY: 618,
  mouseNormX: 0,
  camX: 0
};

function syncHeroToScene(loc, homeTier, townBg, forceReset = false) {
  const key = `${loc}:${homeTier}:${townBg}`;
  const b = getWalkBounds(loc, homeTier, townBg);
  if (forceReset || clubSim.sceneKey !== key) {
    clubSim.sceneKey = key;
    clubSim.heroX = b.defX;
    clubSim.heroY = b.defY;
    clubSim.targetX = b.defX;
    clubSim.targetY = b.defY;
    clubSim.shibaX = b.shibaX;
    clubSim.shibaY = b.shibaY;
    clubSim.facing = 1;
  }
}

let deps = {
  t: (k) => k,
  SFX: { play: () => {} },
  showToast: () => {},
  launchConfetti: () => {},
  openConfirm: (body, cb) => {
    if (confirm(body)) cb();
  },
  onOpenDayTrade: () => {},
  onStateChanged: () => {}
};

export function initClubDeps(d) {
  deps = { ...deps, ...d };
}

function spawnSparks(x, y, cols, n = 22) {
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 1.8 + Math.random() * 5.0;
    clubSim.sparks.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 2.0,
      life: 26 + Math.floor(Math.random() * 24),
      maxLife: 50,
      col: cols[i % cols.length],
      sz: 3.5 + Math.random() * 4.0
    });
  }
}

function addFloat(x, y, text, col = "#fef08a", size = 22) {
  clubSim.floats.push({ x, y, text, col, size, life: 76, maxLife: 76 });
}

function showSpeech(text, x, y, frames = 170) {
  clubSim.speech = { text, x, y, life: frames, maxLife: frames };
}

function getAmbientQuote(loc, c, lang) {
  if (c.energy < 25) {
    return lang === "en" ? "Getting exhausted… need sleep." : lang === "th" ? "เหนื่อยแล้ว… ต้องพักผ่อน" : "そろそろ寝ないとキツいな…";
  }
  if (c.hunger < 25) {
    return lang === "en" ? "Stomach is growling…" : lang === "th" ? "หิวแล้ว… หาอะไรกินดีกว่า" : "腹減ったな…飯食うか";
  }
  const pool =
    loc === "work"
      ? {
          ja: ["いらっしゃいませ〜！種銭稼ぐぞ！", "レジ＆品出し、手際よくこなそう！", "バイト代は全部投資元本にするぞ！"],
          th: ["ยินดีต้อนรับครับ! ลุยงานเก็บทุนลงทุน!", "เติมของไวๆ เก็บเงินซื้อหุ้น!", "ค่าแรงวันนี้คือทุนเทรดพรุ่งนี้!"],
          en: ["Welcome in! Earning seed capital!", "Stock the shelves, stack the cash!", "Every yen goes straight to the portfolio!"]
        }
      : loc === "sauna"
      ? {
          ja: ["ふぅ…サウナでととのってきた！", "水風呂のあとは頭が冴えるな", "冷静なメンタルこそ投資家の武器だ"],
          th: ["ซาวน่าฟินสุดๆ สมองโล่งเลย!", "แช่น้ำเย็นแล้วใจนิ่งพร้อมเทรด!", "จิตใจสงบคืออาวุธของนักลงทุน"],
          en: ["Nothing clears the mind like a hot sauna!", "Cold plunge for diamond-hand grit!", "Calm mind, sharp trades!"]
        }
      : loc === "town"
      ? {
          ja: ["息抜きも投資のうちだな", "熱々のラーメン最高だな！", "カフェで相場情報を集めるか"],
          th: ["พักผ่อนก็สำคัญต่อการลงทุน", "กินราเมงเติมพลังกัน!", "แวะคาเฟ่เช็กข่าวตลาดกัน"],
          en: ["Rest is part of investing.", "Nothing beats hot ramen!", "Time for coffee & market talk!"]
        }
      : {
          ja: ["よし、PCでニュース確認するか", "コツコツ積み上げて成り上がるぞ", "ボロ部屋からFIRE目指すぞ！"],
          th: ["เปิด PC เช็กข่าวตลาดกัน!", "สะสมไปเรื่อยๆ สู่ FIRE!", "เริ่มจากห้องเช่าสู่ความมั่งคั่ง!"],
          en: ["Let's check market news on PC.", "Compound step by step to FIRE!", "From humble studio to freedom!"]
        };
  const arr = pool[lang] || pool.ja;
  return arr[Math.floor(Math.random() * arr.length)];
}

// =========================================================================
// CANVAS HOVER, 2.5D PARALLAX & CLICK-TO-WALK / INTERACT HANDLERS
// =========================================================================
function findHitHotspot(canvas, ev) {
  const cs = getClubStats();
  const loc = cs.club.location || "home";
  const rect = canvas.getBoundingClientRect();
  const px = ((ev.clientX - rect.left) / rect.width) * CW;
  const py = ((ev.clientY - rect.top) / rect.height) * CH;
  const list = getSceneHotspots(loc, cs.homeTier, clubSim.townBg);

  for (const hs of list) {
    const padT = hs.kind === "pc" ? 44 : 8;
    const padX = hs.kind === "pc" ? 16 : 6;
    if (px >= hs.x - padX && px <= hs.x + hs.w + padX && py >= hs.y - padT && py <= hs.y + hs.h + 10) {
      return hs;
    }
  }
  return null;
}

export function handleClubCanvasMove(ev) {
  const canvas = document.getElementById("clubCanvas");
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const nx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  clubSim.mouseNormX = Math.max(-1, Math.min(1, nx));

  if (clubSim.busyAction) {
    clubSim.hoverHotspot = null;
    return;
  }
  const hit = findHitHotspot(canvas, ev);
  clubSim.hoverHotspot = hit;
  canvas.style.cursor = hit ? "pointer" : "default";
}

export function handleClubCanvasLeave() {
  clubSim.hoverHotspot = null;
  clubSim.mouseNormX = 0;
  const canvas = document.getElementById("clubCanvas");
  if (canvas) canvas.style.cursor = "default";
}

export function handleClubCanvasTap(ev) {
  const canvas = document.getElementById("clubCanvas");
  if (!canvas || clubSim.busyAction) return;
  const cs = getClubStats();
  const loc = cs.club.location || "home";
  const rect = canvas.getBoundingClientRect();
  const px = ((ev.clientX - rect.left) / rect.width) * CW;
  const py = ((ev.clientY - rect.top) / rect.height) * CH;

  const hit = findHitHotspot(canvas, ev);
  if (hit) {
    if (hit.walkX && hit.walkY) {
      clubSim.targetX = hit.walkX;
      clubSim.targetY = hit.walkY;
    }

    if (hit.kind === "pc") {
      deps.SFX.play("coin");
      deps.onOpenDayTrade();
      return;
    }

    if (hit.kind === "pet_shiba") {
      const c = store.state.club;
      const lang = store.state.lang || "ja";
      const stamp = `${c.day}-${c.hour}`;
      deps.SFX.play("coin");
      spawnSparks(clubSim.shibaX, clubSim.shibaY - 62, ["#f43f5e", "#fb7185", "#fde047"], 14);
      const bark =
        lang === "en" ? "Woof! Keep compounding! ❤️" : lang === "th" ? "โฮ่ง! สู้ๆ นะเจ้านาย! ❤️" : "ワン！今日もコツコツ頑張ろう！❤️";
      showSpeech(bark, clubSim.shibaX, clubSim.shibaY - 102, 145);
      if (clubSim.lastShibaPetStamp !== stamp) {
        clubSim.lastShibaPetStamp = stamp;
        c.mood = Math.min(100, (c.mood || 80) + 2);
        addFloat(clubSim.shibaX, clubSim.shibaY - 96, "❤️ メンタル +2", "#fb7185", 20);
        saveState();
        deps.onStateChanged();
      }
      return;
    }

    if (hit.kind === "action" && hit.actionId) {
      runClubAction(hit.actionId);
      return;
    }
  }

  // Click anywhere on the deep walkable 2.5D floor to walk the hero there!
  const b = getWalkBounds(loc, cs.homeTier, clubSim.townBg);
  if (py >= b.minY - 40 && py <= CH) {
    clubSim.targetX = Math.max(b.minX, Math.min(b.maxX, px));
    clubSim.targetY = Math.max(b.minY, Math.min(b.maxY, py));
    spawnSparks(clubSim.targetX, clubSim.targetY, ["#38bdf8", "#e2e8f0"], 6);
  }
}

// =========================================================================
// LOCATION SWITCHING & TIME/DAY PROGRESSION
// =========================================================================
export function setClubLocation(locId) {
  if (clubSim.busyAction) return;
  if (!CLUB_LOCATIONS.some((l) => l.id === locId)) return;
  store.state.club.location = locId;
  if (locId === "town") clubSim.townBg = "cafe";
  clubSim.hoverHotspot = null;
  const cs = getClubStats();
  syncHeroToScene(locId, cs.homeTier, clubSim.townBg, true);
  showSpeech(getAmbientQuote(locId, cs.club, store.state.lang || "ja"), clubSim.heroX, clubSim.heroY - 180, 175);
  saveState();
  deps.SFX.play("click");
  deps.onStateChanged();
}

function addClubXp(statKey, amount) {
  if (amount <= 0) return false;
  const c = store.state.club;
  const lvField = `${statKey}Lv`;
  const xpField = `${statKey}Xp`;
  c[xpField] = (c[xpField] || 0) + Math.round(amount);
  let leveled = false;
  while (c[lvField] < 99) {
    const need = getClubXpNeeded(c[lvField]);
    if (c[xpField] >= need) {
      c[xpField] -= need;
      c[lvField]++;
      leveled = true;
    } else {
      break;
    }
  }
  return leveled;
}

function advanceDayMorning(exhausted = false, sleptWell = false) {
  const c = store.state.club;
  c.day = (c.day || 1) + 1;
  c.hour = 8;

  // Reset all daily action limits for the brand-new morning!
  c.daily = { meals: 0, workShifts: 0, cafes: 0, saunas: 0, trades: 0 };

  // Roll a fresh daily market / town condition (weighted so exciting events happen often!)
  const eventPool = ["normal", "normal", "bull_market", "vol_storm", "work_boom", "town_sale"];
  c.dailyEvent = eventPool[Math.floor(Math.random() * eventPool.length)];

  const cs = getClubStats();
  if (exhausted) {
    c.energy = 50;
    c.mood = Math.max(0, c.mood - 18);
    c.hunger = Math.max(15, c.hunger - 14);
    c.overworked = true;
  } else {
    c.overworked = false;
    if (sleptWell) {
      const sleepBonus = cs.homeInfo?.sleepBonus || 0;
      const moodBonus = cs.homeInfo?.moodBonus || 0;
      c.energy = Math.min(100, (c.energy || 0) + 68 + sleepBonus);
      c.hunger = Math.max(10, (c.hunger || 50) - 18);
      c.mood = Math.min(100, (c.mood || 60) + 10 + moodBonus);
    }
  }

  const util = cs.dailyUtil || 800;
  const rentCycle = CLUB_DAILY_LIMITS.rentCycleDays || 5;
  const isRentDay = (c.day - 1) % rentCycle === 0;
  const rentBill = isRentDay ? cs.cycleRent || 12000 : 0;
  const totalBill = util + rentBill;
  const div = cs.dailyPassive || 0;
  const curCash = store.state.adventure.gold || 0;
  const afterCash = curCash + div - totalBill;
  let billShort = false;

  if (div > 0) {
    c.totalEarned = (c.totalEarned || 0) + div;
  }
  if (afterCash < 0) {
    billShort = true;
    store.state.adventure.gold = 0;
    c.rentArrears = isRentDay;
    c.mood = Math.max(0, c.mood - (isRentDay ? 25 : 10));
  } else {
    store.state.adventure.gold = afterCash;
    c.rentArrears = false;
  }

  const net = div - totalBill;
  const netSign = net >= 0 ? "+" : "-";
  if (isRentDay) {
    addFloat(
      CW * 0.5,
      180,
      billShort
        ? `⚠️ DAY ${c.day} 家賃滞納! (-¥${totalBill.toLocaleString()})`
        : `🏠 DAY ${c.day} 家賃精算 -¥${totalBill.toLocaleString()}`,
      billShort ? "#fb7185" : "#fbbf24",
      24
    );
    deps.showToast(
      billShort
        ? deps.t("club.rentShortToast", { d: c.day, rent: totalBill.toLocaleString() })
        : deps.t("club.rentPaidToast", { d: c.day, rent: rentBill.toLocaleString(), util: util.toLocaleString(), div: div.toLocaleString() }),
      billShort ? "⚠️" : "🏠"
    );
  } else if (div > 0) {
    addFloat(CW * 0.5, 190, `🌅 DAY ${c.day} 配当+¥${div.toLocaleString()} / 光熱費-¥${util.toLocaleString()}`, net >= 0 ? "#6ee7b7" : "#fbbf24", 23);
    if (net >= 0) spawnSparks(CW * 0.5, 220, ["#34d399", "#fbbf24", "#fef08a"], 22);
    deps.showToast(
      deps.t("club.newDayRentDivToast", {
        d: c.day,
        div: div.toLocaleString(),
        rent: util.toLocaleString(),
        net: `${netSign}¥${Math.abs(net).toLocaleString()}`
      }),
      net >= 0 ? "🌅" : "🏠"
    );
  } else if (!exhausted) {
    addFloat(CW * 0.5, 190, `🌅 DAY ${c.day} 光熱費 -¥${util.toLocaleString()}`, billShort ? "#fb7185" : "#bae6fd", 23);
    deps.showToast(
      billShort
        ? deps.t("club.utilShortToast", { d: c.day, rent: util.toLocaleString() })
        : deps.t("club.newDayNoDivToast", { d: c.day, rent: util.toLocaleString() }),
      billShort ? "⚠️" : "🌅"
    );
  }
  if (exhausted) {
    deps.showToast(deps.t("club.exhaustedToast"), "😵");
  }
}

export function getEffectiveActionCost(act, cs = null) {
  if (!act || !act.cost) return 0;
  const stats = cs || getClubStats();
  let cost = act.cost;
  if (act.isBuyShare && stats.unlocked.has("sk_share_disc")) {
    cost = Math.round(cost * 0.8);
  }
  if (act.isLivingCost) {
    if (stats.unlocked.has("sk_frugal_life")) cost = Math.round(cost * 0.75);
    if (stats.dailyEventObj?.id === "town_sale") cost = Math.round(cost * 0.7);
  }
  return cost;
}

export function getActionDailyRemaining(act, cs = null) {
  if (!act || !act.dailyKey) return null;
  const stats = cs || getClubStats();
  const limit = stats.dailyLimits[act.dailyKey] || 1;
  const used = stats.daily[act.dailyKey] || 0;
  return { used, limit, rem: Math.max(0, limit - used) };
}

// =========================================================================
// EXECUTE LIFE / WORK ACTION (DAILY LIMITS + OVERTIME + END-OF-DAY SLEEP)
// =========================================================================
export function runClubAction(actionId, skipEndDayConfirm = false) {
  if (clubSim.busyAction) return;
  const act = CLUB_ACTIONS.find((a) => a.id === actionId);
  if (!act) return;

  const cs = getClubStats();
  const c = store.state.club;
  const lang = store.state.lang || "ja";
  const streak = cs.streak;

  // Confirm before ending the day early if the player still has meaningful actions left today!
  if (act.isEndDay && !skipEndDayConfirm) {
    const remHours = Math.max(0, 24 - (c.hour || 8));
    const hints = [];
    const remWork = Math.max(0, (cs.dailyLimits.workShifts || 2) - (cs.daily.workShifts || 0));
    if (remHours >= 4 && remWork > 0 && (c.energy || 0) >= 30 && (c.hunger || 0) >= 12) {
      hints.push(deps.t("club.earlyHintWork", { r: remWork, m: cs.dailyLimits.workShifts }));
    }
    const remTrades = Math.max(0, (cs.dailyLimits.trades || 5) - (cs.daily.trades || 0));
    if (remHours >= 1 && remTrades > 0 && !c.rentArrears && cs.cash >= 5000 && (c.energy || 0) >= 8 && (c.hour || 8) < 23) {
      hints.push(deps.t("club.earlyHintTrade", { r: remTrades, m: cs.dailyLimits.trades }));
    }
    if (remHours >= 3 && (c.energy || 0) >= 22 && (c.hunger || 0) >= 12) {
      hints.push(deps.t("club.earlyHintStudy"));
    }
    const remMeals = Math.max(0, (cs.dailyLimits.meals || 3) - (cs.daily.meals || 0));
    if (remHours >= 1 && remMeals > 0 && (c.hunger || 0) < 60 && cs.cash >= 1200) {
      hints.push(deps.t("club.earlyHintMeal", { r: remMeals, m: cs.dailyLimits.meals }));
    }

    if (hints.length > 0) {
      const billNote =
        cs.daysUntilRent <= 1
          ? deps.t("club.earlyBillRent", { rent: cs.cycleRent.toLocaleString(), util: cs.dailyUtil.toLocaleString() })
          : deps.t("club.earlyBillUtil", { util: cs.dailyUtil.toLocaleString() });
      const msg = deps.t("club.earlySleepBody", {
        d: c.day,
        nextD: (c.day || 1) + 1,
        h: `${String(c.hour || 8).padStart(2, "0")}:00`,
        en: c.energy,
        hu: c.hunger,
        list: hints.join("\n"),
        bill: billNote
      });
      deps.SFX.play("click");
      deps.openConfirm(msg, () => runClubAction(actionId, true), {
        title: deps.t("club.earlySleepTitle"),
        okLabel: deps.t("club.earlySleepOk"),
        okClass: "bg-indigo-600 hover:bg-indigo-500"
      });
      return;
    }
  }

  // 0) Never auto-advance to the next day: block any action that exceeds 24:00 with a clear warning!
  if (!act.isEndDay) {
    const curHour = c.hour || 8;
    const needHours = act.hours || 0;
    const remHours = Math.max(0, 24 - curHour);
    if (curHour >= 24 || curHour + needHours > 24) {
      deps.SFX.play("hit");
      deps.showToast(deps.t("club.notEnoughTime", { rem: remHours, need: needHours }), "⏰");
      return;
    }
  }

  // 1) Enforce daily action limit (meals 3/d, work 2/d, cafe 1/d, sauna 1/d)
  const lim = getActionDailyRemaining(act, cs);
  if (lim && lim.rem <= 0) {
    deps.showToast(deps.t("club.dailyLimitReached", { name: act.name[lang], max: lim.limit }), "⏳");
    return;
  }

  if (act.reqStat) {
    const curVal =
      act.reqStat.stat === "earn"
        ? cs.effEarn
        : act.reqStat.stat === "invest"
        ? cs.effInvest
        : cs.effHold;
    if (curVal < act.reqStat.lv) {
      const sLbl = deps.t(
        act.reqStat.stat === "earn"
          ? "club.statEarn"
          : act.reqStat.stat === "invest"
          ? "club.statInvest"
          : "club.statHold"
      );
      deps.SFX.play("hit");
      deps.showToast(deps.t("club.needStat", { stat: sLbl, lv: act.reqStat.lv }), "🔒");
      return;
    }
  }

  // Overtime penalty on 2nd work shift of the day (+20% stamina & mood drain!)
  const isOvertime = act.dailyKey === "workShifts" && (cs.daily.workShifts || 0) >= 1;
  let baseEnergy = act.energy;
  if (isOvertime && baseEnergy < 0) baseEnergy = Math.round(baseEnergy * 1.2);
  const energyDelta =
    baseEnergy < 0 && streak.activeToday ? Math.round(baseEnergy * 0.85) : baseEnergy;

  if (!act.isEndDay && energyDelta < 0 && c.energy < Math.abs(energyDelta)) {
    deps.SFX.play("hit");
    deps.showToast(deps.t("club.needEnergy"), "😴");
    return;
  }
  if (!act.isEndDay && act.hunger < 0 && c.hunger < 12) {
    deps.showToast(deps.t("club.needHunger"), "🍜");
    return;
  }
  const cashCost = getEffectiveActionCost(act, cs);
  if (cashCost > 0 && (store.state.adventure.gold || 0) < cashCost) {
    deps.showToast(deps.t("club.needCash"), "💴");
    return;
  }

  const prevLoc = c.location;
  const prevTown = clubSim.townBg;
  c.location = act.loc;
  if (act.loc === "town") {
    clubSim.townBg = "cafe";
  }
  if (prevLoc !== c.location || prevTown !== clubSim.townBg) {
    syncHeroToScene(c.location, cs.homeTier, clubSim.townBg, true);
  }

  const hs = getSceneHotspots(c.location, cs.homeTier, clubSim.townBg).find((h) => h.actionId === act.id);
  if (hs && hs.walkX && hs.walkY) {
    clubSim.targetX = hs.walkX;
    clubSim.targetY = hs.walkY;
  }

  clubSim.hoverHotspot = null;
  deps.SFX.play("click");

  clubSim.busyAction = {
    action: act,
    startedAt: performance.now(),
    durationMs: 880,
    label: `${act.icon} ${act.name[lang]}${isOvertime ? " (残業)" : ""}`,
    energyDelta,
    isOvertime,
    cashCost
  };
  deps.onStateChanged();
}

function completeBusyAction() {
  const b = clubSim.busyAction;
  clubSim.busyAction = null;
  if (!b) return;

  const act = b.action;
  const cs = getClubStats();
  const c = store.state.club;
  const unlocked = cs.unlocked;
  const streak = cs.streak;

  // End-of-day full sleep: advance straight to tomorrow morning 08:00!
  if (act.isEndDay) {
    advanceDayMorning(false, true);
    deps.SFX.play("build");
    saveState();
    deps.onStateChanged();
    return;
  }

  // Increment today's daily usage counter
  if (act.dailyKey) {
    if (!c.daily) c.daily = { meals: 0, workShifts: 0, cafes: 0, saunas: 0, trades: 0 };
    c.daily[act.dailyKey] = (c.daily[act.dailyKey] || 0) + 1;
  }

  if (b.cashCost > 0) {
    store.state.adventure.gold = Math.max(0, (store.state.adventure.gold || 0) - b.cashCost);
  }

  const overtimeMoodExtra = b.isOvertime ? -4 : 0;
  const moodHomeBonus =
    act.loc === "home" && (act.mood || 0) > 0
      ? (cs.homeInfo?.moodBonus || 0) + (unlocked.has("sk_snowball") ? 8 : 0)
      : 0;
  c.energy = Math.max(0, Math.min(100, c.energy + b.energyDelta));
  c.hunger = Math.max(0, Math.min(100, c.hunger + (act.hunger || 0)));
  c.mood = Math.max(0, Math.min(100, c.mood + (act.mood || 0) + overtimeMoodExtra + moodHomeBonus));

  let xpMult = 1.0;
  let payPenalty = 1.0;
  if (c.mood >= 80) xpMult += 0.12;
  if (c.mood < 35) {
    xpMult -= 0.4;
    payPenalty *= 0.8;
  }
  if (c.hunger < 25) {
    xpMult -= 0.35;
    payPenalty *= 0.85;
  }
  if (c.overworked) payPenalty *= 0.85;
  if (c.rentArrears) payPenalty *= 0.85;
  if (cs.dailyEventObj?.id === "work_boom") payPenalty *= 1.25;
  if (streak.activeToday) xpMult += 0.2;
  if (unlocked.has("sk_fast_learn")) xpMult += 0.35;
  xpMult = Math.max(0.25, xpMult);

  const earnLvUp = addClubXp("earn", (act.earnXp || 0) * xpMult);
  const investLvUp = addClubXp("invest", (act.investXp || 0) * xpMult);
  const holdLvUp = addClubXp("hold", (act.holdXp || 0) * xpMult);

  let earnedCash = 0;
  if (act.cashGain > 0) {
    const statScale = 1 + (cs.effEarn - 1) * 0.08;
    const skillMult = unlocked.has("sk_hustle_pay") ? 1.3 : 1.0;
    const streakMult = streak.activeToday ? streak.goldMult : 1.0;
    earnedCash = Math.round(act.cashGain * statScale * skillMult * streakMult * payPenalty);
    store.state.adventure.gold = (store.state.adventure.gold || 0) + earnedCash;
    c.totalEarned = (c.totalEarned || 0) + earnedCash;
  }

  if (act.isBuyShare) {
    c.divShares = (c.divShares || 0) + 1;
    const newPassive = getClubStats().dailyPassive;
    deps.SFX.play("chest");
    deps.launchConfetti(45);
    deps.showToast(deps.t("club.shareBoughtToast", { g: newPassive.toLocaleString() }), "🏦");
  }

  if (act.spGain > 0) {
    c.sp = (c.sp || 0) + act.spGain;
  }

  const hx = clubSim.heroX;
  const hy = clubSim.heroY - 175;
  let fy = hy;
  if (earnedCash > 0) {
    addFloat(hx, fy, `💴 +¥${earnedCash.toLocaleString()}`, "#fbbf24", 24);
    fy -= 32;
  }
  if (act.earnXp > 0) {
    addFloat(hx - 40, fy, `💪 +${Math.round(act.earnXp * xpMult)} XP`, "#fb923c", 20);
    fy -= 28;
  }
  if (act.investXp > 0) {
    addFloat(hx + 30, fy, `🧠 +${Math.round(act.investXp * xpMult)} XP`, "#38bdf8", 20);
    fy -= 28;
  }
  if (act.holdXp > 0) {
    addFloat(hx, fy, `🛡️ +${Math.round(act.holdXp * xpMult)} XP`, "#34d399", 20);
    fy -= 28;
  }
  if (act.spGain > 0) {
    addFloat(hx + 68, hy - 18, `✨ +${act.spGain} SP`, "#e879f9", 20);
  }
  if (act.energy > 0) {
    addFloat(hx - 50, hy - 10, `⚡ +${act.energy}`, "#fde047", 20);
  }
  if (act.hunger > 0) {
    addFloat(hx + 20, hy - 10, `🍜 +${act.hunger}`, "#fb923c", 20);
  }

  spawnSparks(
    hx,
    clubSim.heroY - 70,
    act.anim === "work"
      ? ["#fbbf24", "#fb923c", "#ffffff"]
      : act.anim === "study" || act.anim === "invest"
      ? ["#38bdf8", "#a855f7", "#fef08a"]
      : ["#34d399", "#fde047", "#ffffff"],
    20
  );

  if (earnLvUp || investLvUp || holdLvUp) {
    deps.SFX.play("victory");
    deps.launchConfetti(50);
    if (earnLvUp) deps.showToast(deps.t("club.lvUpToast", { stat: deps.t("club.statEarn"), lv: c.earnLv }), "💪");
    if (investLvUp) deps.showToast(deps.t("club.lvUpToast", { stat: deps.t("club.statInvest"), lv: c.investLv }), "🧠");
    if (holdLvUp) deps.showToast(deps.t("club.lvUpToast", { stat: deps.t("club.statHold"), lv: c.holdLv }), "🛡️");
  } else {
    deps.SFX.play(earnedCash > 0 ? "coin" : "build");
  }

  c.hour = Math.min(24, (c.hour || 8) + (act.hours || 0));
  if (c.hour >= 24) {
    deps.showToast(deps.t("club.reachedMidnightToast"), "🌙");
  }

  saveState();
  deps.onStateChanged();
}

// =========================================================================
// MANUAL HOME UPGRADE WITH IN-GAME EARNED CAPITAL
// =========================================================================
export function upgradeHome() {
  if (clubSim.busyAction) return;
  const cs = getClubStats();
  const next = cs.nextHomeUpgrade;
  if (!next) return;
  const cash = store.state.adventure.gold || 0;
  if (cash < next.cost) {
    deps.showToast(deps.t("club.needCash"), "💵");
    return;
  }
  store.state.adventure.gold = Math.max(0, cash - next.cost);
  store.state.club.homeLv = next.tier;
  store.state.club.location = "home";
  syncHeroToScene("home", next.tier, clubSim.townBg, true);
  saveState();
  deps.SFX.play("victory");
  deps.launchConfetti(85);
  const lang = store.state.lang || "ja";
  addFloat(CW * 0.5, 220, `🏡 ${next.name[lang]} UPGRADE!`, "#34d399", 28);
  spawnSparks(CW * 0.5, 250, ["#10b981", "#38bdf8", "#fef08a"], 36);
  deps.showToast(deps.t("club.homeUpgradedToast", { name: next.name[lang] }), "🏡");
  deps.onStateChanged();
}

// =========================================================================
// PURE PASSIVE INVESTOR SKILL TREE UNLOCK
// =========================================================================
export function unlockClubSkill(skillId) {
  const sk = CLUB_SKILLS.find((s) => s.id === skillId);
  if (!sk) return;
  const c = store.state.club;
  if (c.unlockedSkills.includes(sk.id)) return;
  if ((c.sp || 0) < sk.spCost) {
    deps.showToast(`SP不足 (${sk.spCost} SP必要)`, "✨");
    return;
  }
  c.sp -= sk.spCost;
  c.unlockedSkills.push(sk.id);
  saveState();
  deps.SFX.play("victory");
  deps.launchConfetti(42);
  const lang = store.state.lang || "ja";
  deps.showToast(deps.t("club.skillUnlockedToast", { name: sk.name[lang] }), sk.icon);
  deps.onStateChanged();
}

// =========================================================================
// LAYER 2: DYNAMIC 2.5D DEPTH-SCALED WALKING HERO & PIXEL SHIBA INU
// =========================================================================
function updateAndDrawCharacters(ctx, loc, homeTier, townBg, bounds, tick, midOffsetX) {
  // Smooth walking kinematics toward targetX / targetY
  const dx = clubSim.targetX - clubSim.heroX;
  const dy = clubSim.targetY - clubSim.heroY;
  const dist = Math.hypot(dx, dy);
  let isWalking = false;

  if (dist > 4) {
    isWalking = true;
    const spd = Math.min(dist, 5.2);
    clubSim.heroX += (dx / dist) * spd;
    clubSim.heroY += (dy / dist) * spd;
    if (Math.abs(dx) > 1.5) clubSim.facing = dx >= 0 ? 1 : -1;
    clubSim.walkPhase += 0.28;
  } else {
    clubSim.heroX = clubSim.targetX;
    clubSim.heroY = clubSim.targetY;
  }

  // Clamp cleanly inside room floor bounds
  clubSim.heroX = Math.max(bounds.minX, Math.min(bounds.maxX, clubSim.heroX));
  clubSim.heroY = Math.max(bounds.minY, Math.min(bounds.maxY, clubSim.heroY));

  const entities = [];

  // 1) Protagonist entity (normal hoodie OR yellow hard hat + safety vest at Work!)
  entities.push({
    kind: "hero",
    y: clubSim.heroY,
    draw: () => {
      const img = loc === "sauna" ? ART.hero_sauna : loc === "work" ? ART.hero_work : ART.hero;
      if (!isImgReady(img)) return;

      const dScale = getDepthScale(clubSim.heroY, bounds);
      const baseH = 184;
      const drawH = Math.round(baseH * dScale);
      const drawW = Math.round((img.naturalWidth / img.naturalHeight) * drawH);
      const bob = isWalking
        ? Math.round(Math.abs(Math.sin(clubSim.walkPhase)) * 8)
        : Math.round(Math.sin(tick * 0.06) * 1.5);
      const cx = Math.round(clubSim.heroX + midOffsetX);
      const footY = Math.round(clubSim.heroY);

      ctx.save();
      ctx.fillStyle = "rgba(8, 10, 16, 0.36)";
      ctx.beginPath();
      ctx.ellipse(cx, footY - 2, Math.round(28 * dScale), Math.round(9 * dScale), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.imageSmoothingEnabled = false;
      ctx.translate(cx, footY - bob);
      if (clubSim.facing < 0) ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, -Math.round(drawW * 0.5), -drawH, drawW, drawH);
      ctx.restore();
    }
  });

  // 2) Pixel Shiba Inu companion in all Home tiers (Y-sorted with Hero!)
  if (loc === "home" && bounds.shibaX > 0) {
    entities.push({
      kind: "shiba",
      y: clubSim.shibaY,
      draw: () => {
        const img = ART.shiba;
        if (!isImgReady(img)) return;
        const dScale = getDepthScale(clubSim.shibaY, bounds);
        const drawH = Math.round(92 * dScale);
        const drawW = Math.round((img.naturalWidth / img.naturalHeight) * drawH);
        const cx = Math.round(clubSim.shibaX + midOffsetX);
        const footY = Math.round(clubSim.shibaY);
        const breathe = Math.round(Math.sin(tick * 0.08 + 1.2) * 1.5);

        ctx.save();
        ctx.fillStyle = "rgba(8, 10, 16, 0.38)";
        ctx.beginPath();
        ctx.ellipse(cx, footY - 2, Math.round(24 * dScale), Math.round(8 * dScale), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          img,
          0,
          0,
          img.naturalWidth,
          img.naturalHeight,
          cx - Math.round(drawW * 0.5),
          footY - drawH - breathe,
          drawW,
          drawH
        );
        ctx.restore();
      }
    });
  }

  // Strict painter's algorithm Y-depth sort!
  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) e.draw();
}

// =========================================================================
// SUBTLE AMBIENT PIXEL-SCENE ATMOSPHERE (BLINKING CRANE, BULB, STEAM, GLOW)
// =========================================================================
function drawAmbientAtmosphere(ctx, bgKey, tick, bgOffsetX) {
  ctx.save();

  // Warm bare-bulb subtle pulse in Home Lv1 (ボロ1ルーム)
  if (bgKey === "home0") {
    const flicker = 0.08 + Math.sin(tick * 0.07) * 0.025 + (tick % 190 < 4 ? -0.04 : 0);
    const gx = 777 + bgOffsetX;
    const g = ctx.createRadialGradient(gx, 132, 8, gx, 132, 230);
    g.addColorStop(0, `rgba(255, 234, 160, ${Math.max(0.02, flicker).toFixed(3)})`);
    g.addColorStop(1, "rgba(255, 234, 160, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(gx - 230, 0, 460, 380);
  }

  // Soft cyan cooler glow at the 24h Konbini!
  if (bgKey === "work") {
    const glow = 0.07 + Math.sin(tick * 0.05) * 0.02;
    const fx = 505 + bgOffsetX;
    const fg = ctx.createRadialGradient(fx, 185, 10, fx, 185, 220);
    fg.addColorStop(0, `rgba(56, 189, 248, ${glow.toFixed(3)})`);
    fg.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = fg;
    ctx.fillRect(fx - 220, 0, 440, 400);
  }

  // Gentle warm dust motes in Home & Work
  if (bgKey.startsWith("home") || bgKey === "work") {
    for (let i = 0; i < 12; i++) {
      const seed = i * 97.3;
      const x = ((seed * 13.7 + tick * (0.14 + (i % 3) * 0.05)) % (CW - 120)) + 60;
      const y = ((seed * 7.1 + Math.sin(tick * 0.015 + i) * 24) % (CH - 160)) + 70;
      const alpha = 0.06 + 0.07 * Math.sin(tick * 0.03 + i * 1.7);
      ctx.fillStyle = `rgba(254, 240, 188, ${alpha.toFixed(3)})`;
      ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
    }
  }

  // Warm fireplace crackling glow in Home Lv2 (暖炉つき木目ロフト)
  if (bgKey === "home1") {
    const fire = 0.14 + Math.sin(tick * 0.15) * 0.04 + Math.cos(tick * 0.23) * 0.02;
    const gx = 639 + bgOffsetX;
    const g = ctx.createRadialGradient(gx, 355, 10, gx, 355, 240);
    g.addColorStop(0, `rgba(255, 148, 56, ${Math.max(0.06, fire).toFixed(3)})`);
    g.addColorStop(1, "rgba(255, 148, 56, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(gx - 240, 120, 480, 440);
  }

  // Soft monitor screen glow pulse on all 6 Home trading PCs
  if (bgKey.startsWith("home")) {
    const tIdx = Math.max(0, Math.min(5, Number(bgKey.slice(4)) || 0));
    const hs = getHomePcHotspot(tIdx);
    const pulse = 0.055 + Math.sin(tick * 0.045) * 0.025;
    const gx = hs.x + hs.w * 0.5 + bgOffsetX;
    const gy = hs.y + hs.h * 0.5;
    const g = ctx.createRadialGradient(gx, gy, 10, gx, gy, hs.w * 0.85);
    g.addColorStop(0, `rgba(16, 185, 129, ${pulse.toFixed(3)})`);
    g.addColorStop(1, "rgba(16, 185, 129, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(gx - hs.w, gy - hs.w, hs.w * 2, hs.w * 2);
  }

  // Rising warm steam wisps for Ramen Diner, Sauna & Home Lv1 Cup Ramen
  if (bgKey === "cafe" || bgKey === "sauna" || bgKey === "home0") {
    const steamSpots =
      bgKey === "sauna"
        ? [
            { x: 418, y: 295, w: 65, h: 120, n: 6 },
            { x: 1030, y: 315, w: 220, h: 115, n: 7 }
          ]
        : bgKey === "cafe"
        ? [
            { x: 560, y: 345, w: 70, h: 95, n: 4 },
            { x: 682, y: 335, w: 85, h: 105, n: 5 },
            { x: 125, y: 602, w: 32, h: 65, n: 3 }
          ]
        : [{ x: 686, y: 422, w: 26, h: 62, n: 3 }];

    for (const sp of steamSpots) {
      for (let i = 0; i < sp.n; i++) {
        const phase = (tick * 0.008 + i / sp.n) % 1;
        const sx = sp.x + bgOffsetX + Math.sin(i * 2.4 + phase * 5) * sp.w * 0.45;
        const sy = sp.y - phase * sp.h;
        const rad = 14 + phase * 26;
        const alpha = Math.sin(phase * Math.PI) * (bgKey === "sauna" ? 0.12 : 0.08);
        const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, rad);
        grad.addColorStop(0, `rgba(255,255,255,${alpha.toFixed(3)})`);
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

// =========================================================================
// DRAW HOVER TOOLTIP & SPEECH BUBBLE (PUNCH CLUB 2 FEEL)
// =========================================================================
function drawHotspotTooltip(ctx, hs, cs, lang) {
  if (!hs) return;
  let title = "";
  let sub = "";

  if (hs.kind === "pc") {
    title = deps.t("club.openPcCanvasHint");
    sub = lang === "en" ? "Open Live 15s Chart Terminal" : lang === "th" ? "เปิดหน้าจอเดย์เทรด 15 วิ" : "クリックで15秒足デイトレ起動";
  } else if (hs.kind === "pet_shiba") {
    title = lang === "en" ? "🐾 Pet Shiba Inu" : lang === "th" ? "🐾 ลูบหัวชิบะ" : "🐾 柴犬をなでる";
    sub = lang === "en" ? "Mood +2" : lang === "th" ? "อารมณ์ +2" : "メンタル +2（癒やし）";
  } else if (hs.actionId) {
    const act = CLUB_ACTIONS.find((a) => a.id === hs.actionId);
    if (!act) return;
    const reqLv = act.reqStat ? act.reqStat.lv : 0;
    const curStat =
      act.reqStat?.stat === "earn"
        ? cs.effEarn
        : act.reqStat?.stat === "invest"
        ? cs.effInvest
        : cs.effHold;
    if (reqLv > 0 && curStat < reqLv) {
      const sLbl = deps.t(
        act.reqStat.stat === "earn"
          ? "club.statEarn"
          : act.reqStat.stat === "invest"
          ? "club.statInvest"
          : "club.statHold"
      );
      title = `🔒 ${act.icon} ${act.name[lang]}`;
      sub = deps.t("club.needStat", { stat: sLbl, lv: reqLv });
    } else {
      title = `${act.icon} ${act.name[lang]}`;
      const effCost = getEffectiveActionCost(act, cs);
      const parts = [act.isEndDay ? deps.t("club.endDayTag") : `${act.hours}h`];
      if (effCost > 0) parts.push(`-¥${effCost.toLocaleString()}`);
      if (act.cashGain > 0) parts.push(`+¥${Math.round(act.cashGain * (1 + (cs.effEarn - 1) * 0.08)).toLocaleString()}+`);
      if (act.energy > 0) parts.push(`⚡+${act.energy + (act.isEndDay ? (cs.homeInfo?.sleepBonus || 0) : 0)}`);
      if (act.hunger > 0) parts.push(`🍙+${act.hunger}`);
      if (act.investXp > 0) parts.push(`🧠XP`);
      sub = parts.join(" · ");
    }
  }

  ctx.save();
  ctx.strokeStyle = "rgba(16, 185, 129, 0.75)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(hs.x, hs.y, hs.w, hs.h, 8);
  ctx.stroke();

  ctx.font = '700 13.5px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
  const w1 = ctx.measureText(title).width;
  ctx.font = '600 11.5px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
  const w2 = ctx.measureText(sub).width;
  const bw = Math.max(w1, w2) + 28;
  const bh = sub ? 48 : 32;
  const cx = Math.max(bw * 0.5 + 14, Math.min(CW - bw * 0.5 - 14, hs.x + hs.w * 0.5));
  const ty = Math.max(62, hs.y - bh - 10);

  ctx.fillStyle = "rgba(10, 12, 16, 0.92)";
  ctx.beginPath();
  ctx.roundRect(cx - bw * 0.5, ty, bw, bh, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(16, 185, 129, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '700 13.5px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
  ctx.fillStyle = "#ffffff";
  ctx.fillText(title, cx, ty + (sub ? 17 : 16));
  if (sub) {
    ctx.font = '600 11.5px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
    ctx.fillStyle = "#34d399";
    ctx.fillText(sub, cx, ty + 35);
  }
  ctx.restore();
}

function drawSpeechBubble(ctx) {
  const sp = clubSim.speech;
  if (!sp || sp.life <= 0) return;
  sp.life--;
  const alpha = Math.min(1, sp.life / 24);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '700 13px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
  const bw = ctx.measureText(sp.text).width + 26;
  const bh = 32;
  const cx = Math.max(bw * 0.5 + 16, Math.min(CW - bw * 0.5 - 16, sp.x));
  const ty = Math.max(66, sp.y - bh);

  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.beginPath();
  ctx.roundRect(cx - bw * 0.5, ty, bw, bh, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.beginPath();
  ctx.moveTo(cx - 6, ty + bh);
  ctx.lineTo(cx + 6, ty + bh);
  ctx.lineTo(cx, ty + bh + 7);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#f1f5f9";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(sp.text, cx, ty + bh * 0.5);
  ctx.restore();
}

// =========================================================================
// MAIN 3-LAYER 2.5D LIFE STAGE FRAME (#clubCanvas)
// =========================================================================
function renderClubFrame(now) {
  const canvas = document.getElementById("clubCanvas");
  if (!canvas) return;
  if (canvas.width !== CW || canvas.height !== CH) {
    canvas.width = CW;
    canvas.height = CH;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  clubSim.tick++;
  const tick = clubSim.tick;

  let actionProg = 0;
  if (clubSim.busyAction) {
    actionProg = Math.min(1, (now - clubSim.busyAction.startedAt) / clubSim.busyAction.durationMs);
    if (actionProg >= 1) {
      completeBusyAction();
    }
  }

  const cs = getClubStats();
  const c = cs.club;
  const lang = store.state.lang || "ja";
  const loc = c.location || "home";
  syncHeroToScene(loc, cs.homeTier, clubSim.townBg, false);

  const bgKey =
    loc === "home"
      ? `home${Math.min(5, cs.homeTier)}`
      : loc === "town"
      ? "cafe"
      : loc === "sauna"
      ? "sauna"
      : "work";
  const fgKey = `${bgKey}_fg`;
  const bounds = getWalkBounds(loc, cs.homeTier, clubSim.townBg);

  // Smooth 2.5D Mouse-Move Camera Parallax (bg moves opposite to foreground!)
  clubSim.camX += (clubSim.mouseNormX - clubSim.camX) * 0.08;
  const bgOffsetX = Math.round(-clubSim.camX * 6);
  const midOffsetX = Math.round(clubSim.camX * 1.5);
  const fgOffsetX = Math.round(clubSim.camX * 11);

  ctx.fillStyle = "#0d1017";
  ctx.fillRect(0, 0, CW, CH);

  // --- LAYER 1: DEEP 2.5D PIXEL ART ROOM BACKGROUND ---
  ctx.imageSmoothingEnabled = false;
  drawSceneLayer(ctx, ART[bgKey], bgOffsetX, 16);
  ctx.imageSmoothingEnabled = true;

  // --- LAYER 2: DYNAMIC Y-DEPTH-SCALED WALKING HERO & PIXEL SHIBA INU ---
  updateAndDrawCharacters(ctx, loc, cs.homeTier, clubSim.townBg, bounds, tick, midOffsetX);

  // --- LAYER 3: FOREGROUND OCCLUSION OVERLAY (*_fg.png) DRAWN IN FRONT OF HERO! ---
  ctx.imageSmoothingEnabled = false;
  drawSceneLayer(ctx, ART[fgKey], fgOffsetX, 16);
  ctx.imageSmoothingEnabled = true;

  // Subtle evening/night lighting grade
  const hr = c.hour || 8;
  if (hr >= 19) {
    ctx.fillStyle = "rgba(8,10,16,0.20)";
    ctx.fillRect(0, 0, CW, CH);
  } else if (hr >= 16) {
    ctx.fillStyle = "rgba(180,83,9,0.05)";
    ctx.fillRect(0, 0, CW, CH);
  }

  // Subtle bottom depth vignette
  const vig = ctx.createLinearGradient(0, CH - 110, 0, CH);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(10,12,16,0.42)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, CH - 110, CW, 110);

  // Ambient atmosphere (bulb pulse, crane beacon, steam, monitor glow)
  drawAmbientAtmosphere(ctx, bgKey, tick, bgOffsetX);

  // Interactive Hover Highlight OR Minimalist Home PC Prompt Pill
  if (!clubSim.busyAction) {
    if (clubSim.hoverHotspot) {
      drawHotspotTooltip(ctx, clubSim.hoverHotspot, cs, lang);
    } else if (loc === "home") {
      const hs = getHomePcHotspot(cs.homeTier);
      const pcCx = hs.x + hs.w * 0.5 + bgOffsetX;
      const badgeY = Math.max(76, hs.y - 18 + Math.sin(tick * 0.055) * 2.5);

      ctx.save();
      const hintTxt = deps.t("club.openPcCanvasHint");
      ctx.font = '700 13px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
      const bw = ctx.measureText(hintTxt).width + 24;
      ctx.fillStyle = "rgba(10,12,16,0.86)";
      ctx.beginPath();
      ctx.roundRect(pcCx - bw * 0.5, badgeY - 15, bw, 30, 15);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.24)";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = "#e2e8f0";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(hintTxt, pcCx, badgeY);
      ctx.restore();
    }
  }

  // Periodic ambient speech bubble positioned cleanly above the walking hero!
  if (!clubSim.busyAction && !clubSim.speech && tick % 540 === 90) {
    showSpeech(getAmbientQuote(loc, c, lang), clubSim.heroX + midOffsetX, clubSim.heroY - 182, 165);
  }
  drawSpeechBubble(ctx);

  // Active Action Progress Bar
  if (clubSim.busyAction) {
    const bw = 320;
    const bx = CW * 0.5 - bw * 0.5;
    const by = 68;
    const actAnim = clubSim.busyAction?.action?.anim || "idle";
    ctx.fillStyle = "rgba(10,12,16,0.92)";
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 52, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '700 13.5px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
    ctx.fillStyle = "#f1f5f9";
    ctx.textAlign = "center";
    ctx.fillText(clubSim.busyAction.label, CW * 0.5, by + 19);

    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.beginPath();
    ctx.roundRect(bx + 16, by + 31, bw - 32, 10, 5);
    ctx.fill();
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.roundRect(bx + 16, by + 31, Math.max(10, (bw - 32) * actionProg), 10, 5);
    ctx.fill();

    if (tick % 10 === 0) {
      const icon =
        actAnim === "sleep"
          ? "💤"
          : actAnim === "eat"
          ? "😋"
          : actAnim === "study"
          ? "💡"
          : actAnim === "work"
          ? "🏪"
          : actAnim === "rest"
          ? "🧖"
          : "📈";
      addFloat(clubSim.heroX + (Math.random() - 0.5) * 90, clubSim.heroY - 170, icon, "#e2e8f0", 20);
    }
  }

  // Top Location & Clock Minimalist Frosted Glass Pills
  const locObj = CLUB_LOCATIONS.find((l) => l.id === loc) || CLUB_LOCATIONS[0];
  const homeTiers = deps.t("club.homeTiers");
  const homeStageLabel = Array.isArray(homeTiers) ? ` · ${homeTiers[Math.min(homeTiers.length - 1, cs.homeTier)]}` : "";
  const locTxt = `${locObj.icon} ${locObj.name[lang]}${loc === "home" ? homeStageLabel : ""}`;
  ctx.font = '700 14px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
  const lw = ctx.measureText(locTxt).width + 28;
  ctx.fillStyle = "rgba(10,12,16,0.78)";
  ctx.beginPath();
  ctx.roundRect(18, 16, lw, 34, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.fillStyle = "#f1f5f9";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(locTxt, 32, 33);

  const clockIcon = hr < 11 ? "🌅" : hr < 16 ? "☀️" : hr < 19 ? "🌇" : "🌙";
  const clockTxt = `${clockIcon} DAY ${c.day} · ${String(hr).padStart(2, "0")}:00`;
  const cw = ctx.measureText(clockTxt).width + 28;
  ctx.fillStyle = "rgba(10,12,16,0.78)";
  ctx.beginPath();
  ctx.roundRect(CW - cw - 18, 16, cw, 34, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.fillStyle = "#e2e8f0";
  ctx.textAlign = "center";
  ctx.fillText(clockTxt, CW - cw * 0.5 - 18, 33);

  // Particles & Floating Numbers
  clubSim.sparks = clubSim.sparks.filter((s) => s.life > 0);
  for (const s of clubSim.sparks) {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.18;
    s.life--;
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.col;
    ctx.fillRect(Math.round(s.x), Math.round(s.y), s.sz, s.sz);
  }
  ctx.globalAlpha = 1;

  clubSim.floats = clubSim.floats.filter((f) => f.life > 0);
  for (const f of clubSim.floats) {
    f.y -= 0.85;
    f.life--;
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life / 18);
    ctx.font = `800 ${f.size}px "Plus Jakarta Sans", "Noto Sans JP", sans-serif`;
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(5,9,20,0.92)";
    ctx.lineWidth = 5;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.col;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

let loopStarted = false;
export function startClubLoop() {
  if (loopStarted) return;
  loopStarted = true;
  const loop = (now) => {
    if (store.currentTab === "adventure") {
      if (store.advSubTab === "life") {
        renderClubFrame(now);
      } else if (store.advSubTab === "trade") {
        renderTradeCanvas(now);
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

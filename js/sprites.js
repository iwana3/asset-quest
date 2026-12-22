// =========================================================================
// 32-BIT HD-2D PIXEL ART RENDERER
// High-detail shaded Hero (6 evolution tiers + walk/swing animation),
// 16 Monster Shapes + Additive-Bloom Evolution Auras, Detailed Bosses & Chest
// =========================================================================

export function drawMatrix(ctx, grid, palette, x, y, scale = 2, flipX = false, whiteFlash = false, silhouette = false) {
  const h = grid.length;
  const w = grid[0].length;
  const cell = Math.ceil(scale);
  for (let r = 0; r < h; r++) {
    const row = grid[r];
    for (let c = 0; c < w; c++) {
      const ch = row[c];
      if (ch === "." || ch === " ") continue;
      const pxX = Math.round(flipX ? x + (w - 1 - c) * scale : x + c * scale);
      const pxY = Math.round(y + r * scale);
      if (silhouette) {
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(pxX, pxY, cell, cell);
      } else if (whiteFlash) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(pxX, pxY, cell, cell);
      } else {
        ctx.fillStyle = palette[ch] || "#fff";
        ctx.fillRect(pxX, pxY, cell, cell);
        // Subtle 32-bit pixel bevel lighting
        if (ch !== "o" && ch !== "E" && scale >= 1.5) {
          ctx.fillStyle = "rgba(255,255,255,0.16)";
          ctx.fillRect(pxX, pxY, cell, Math.max(1, scale * 0.3));
          ctx.fillStyle = "rgba(0,0,0,0.14)";
          ctx.fillRect(pxX, pxY + cell - Math.max(1, scale * 0.25), cell, Math.max(1, scale * 0.25));
        }
      }
    }
  }
}

// 18x20 High-Detail Multi-Shaded Hero Sprite (2 walk frames)
export const HERO_SPRITE_A = [
  "......oooooo......",
  "....oohhhhhhoo....",
  "...ohHHhHHHhhHo...",
  "...oHHHHHHHHHHo...",
  "...oHSSSSSSSSHo...",
  "...oSSSESSSESSo...",
  "...oSSpSSSSpSSo...",
  "....ooSSSSSSoo....",
  "..oooaaAAAAaaooo..",
  ".oCCoAaGGGGaAoAAo.",
  ".oCCoAAaGGaAAoAAo.",
  ".ocCoAAAAAAAAoAAo.",
  ".ocCoAAddddAAoSSo.",
  "..oooodBBBBdoooo..",
  ".....oBBooBBo.....",
  ".....oBo..oBo.....",
  "....oBBo..oBBo....",
  "....oDDo..oDDo....",
  "....ooo....ooo...."
];

export const HERO_SPRITE_B = [
  "......oooooo......",
  "....oohhhhhhoo....",
  "...ohHHhHHHhhHo...",
  "...oHHHHHHHHHHo...",
  "...oHSSSSSSSSHo...",
  "...oSSSESSSESSo...",
  "...oSSpSSSSpSSo...",
  "....ooSSSSSSoo....",
  "..oooaaAAAAaaooo..",
  ".oCCoAaGGGGaAoAAo.",
  ".oCCoAAaGGaAAoAAo.",
  ".ocCoAAAAAAAAoAAo.",
  ".ocCoAAddddAAoSSo.",
  "..oooodBBBBdoooo..",
  "....oBBo..oBBo....",
  "....oBo....oBo....",
  "...oDDo....oBBo...",
  "...ooo.....oDDo...",
  "...........ooo...."
];

export const HERO_SPRITE = HERO_SPRITE_A;

export function getHeroPalette(stage) {
  const tiers = [
    // 0: Novice Adventurer
    { h: "#b45309", H: "#78350f", a: "#94a3b8", A: "#475569", d: "#334155", C: "#64748b", c: "#475569", G: "#cbd5e1", B: "#334155", D: "#1e293b", W: "#92400e", W2: "#d97706", WG: "#f59e0b" },
    // 1: Iron Swordsman
    { h: "#60a5fa", H: "#2563eb", a: "#cbd5e1", A: "#64748b", d: "#334155", C: "#3b82f6", c: "#1d4ed8", G: "#f1f5f9", B: "#334155", D: "#0f172a", W: "#94a3b8", W2: "#f8fafc", WG: "#fbbf24" },
    // 2: Silver Knight
    { h: "#ffffff", H: "#cbd5e1", a: "#f8fafc", A: "#94a3b8", d: "#475569", C: "#0ea5e9", c: "#0369a1", G: "#fbbf24", B: "#475569", D: "#1e293b", W: "#e2e8f0", W2: "#7dd3fc", WG: "#f59e0b" },
    // 3: Dividend Mage
    { h: "#c4b5fd", H: "#6d28d9", a: "#a78bfa", A: "#4c1d95", d: "#2e1065", C: "#8b5cf6", c: "#5b21b6", G: "#34d399", B: "#312e81", D: "#1e1b4b", W: "#10b981", W2: "#a7f3d0", WG: "#fde047" },
    // 4: Golden Paladin
    { h: "#fef08a", H: "#f59e0b", a: "#fde047", A: "#d97706", d: "#92400e", C: "#ef4444", c: "#991b1b", G: "#ffffff", B: "#b45309", D: "#78350f", W: "#f59e0b", W2: "#fef9c3", WG: "#38bdf8" },
    // 5: Legendary FIRE King
    { h: "#ffffff", H: "#fde047", a: "#fef08a", A: "#f59e0b", d: "#b45309", C: "#dc2626", c: "#7f1d1d", G: "#38bdf8", B: "#d97706", D: "#78350f", W: "#38bdf8", W2: "#ffffff", WG: "#fde047" }
  ][stage] || { h: "#b45309", H: "#78350f", a: "#94a3b8", A: "#475569", d: "#334155", C: "#64748b", c: "#475569", G: "#cbd5e1", B: "#334155", D: "#1e293b", W: "#92400e", W2: "#d97706", WG: "#f59e0b" };
  return { o: "#090d1a", S: "#fde68a", p: "#fca5a5", E: "#0f172a", ...tiers };
}

export function drawPixelHero(ctx, x, y, stage, scale = 1.8, time = 0, lunge = 0, flash = false) {
  const pal = getHeroPalette(stage);
  const walkFrame = time > 0 && Math.floor(time / 220) % 2 === 1;
  const bob = time > 0 ? Math.sin(time * 0.014) * 1.4 : 0;
  const hx = x + lunge;
  const hy = y + bob;

  // Additive HD-2D Aura Glow (stage 2+)
  if (stage >= 2 && !flash) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const cx = hx + 9 * scale;
    const cy = hy + 10 * scale;
    const r = scale * (stage >= 5 ? 18 : stage >= 4 ? 15 : 12);
    const auraCol =
      stage >= 5
        ? "rgba(253, 224, 71, 0.34)"
        : stage === 4
        ? "rgba(251, 191, 36, 0.28)"
        : stage === 3
        ? "rgba(139, 92, 246, 0.28)"
        : "rgba(56, 189, 248, 0.22)";
    const g = ctx.createRadialGradient(cx, cy, scale * 1.5, cx, cy, r);
    g.addColorStop(0, auraCol);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
  }

  // Legendary FIRE King Radiant Angelic Wings
  if (stage >= 5) {
    const flap = Math.sin(time * 0.016) * 2.8;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "rgba(56, 189, 248, 0.55)";
    ctx.fillRect(hx - 8 * scale, hy + 2 * scale + flap, 9 * scale, 4 * scale);
    ctx.fillStyle = "rgba(253, 224, 71, 0.82)";
    ctx.fillRect(hx - 6 * scale, hy + 4 * scale + flap, 7 * scale, 5 * scale);
    ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
    ctx.fillRect(hx - 4 * scale, hy + 5 * scale + flap, 4 * scale, 2.5 * scale);
    ctx.restore();
  }

  // Flowing Multi-Layered Cape
  const capeWave = Math.sin(time * 0.018) * 2.2;
  ctx.fillStyle = pal.c;
  ctx.fillRect(hx - 3.5 * scale, hy + 9.5 * scale + capeWave, 4.5 * scale, 6.5 * scale);
  ctx.fillStyle = pal.C;
  ctx.fillRect(hx - 2.5 * scale, hy + 9 * scale + capeWave * 0.7, 3.8 * scale, 5.5 * scale);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fillRect(hx - 2.5 * scale, hy + 9 * scale + capeWave * 0.7, 3.5 * scale, 1 * scale);

  // High-Detail Hero Sprite
  drawMatrix(ctx, walkFrame ? HERO_SPRITE_B : HERO_SPRITE_A, pal, hx, hy, scale, false, flash);

  // Royal Crown (stage 5)
  if (stage >= 5) {
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(hx + 5 * scale, hy - 2 * scale, 8 * scale, 2.2 * scale);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(hx + 5 * scale, hy - 3.3 * scale, 1.5 * scale, 1.6 * scale);
    ctx.fillRect(hx + 8.2 * scale, hy - 4.0 * scale, 1.6 * scale, 2.2 * scale);
    ctx.fillRect(hx + 11.5 * scale, hy - 3.3 * scale, 1.5 * scale, 1.6 * scale);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(hx + 8.4 * scale, hy - 1.4 * scale, 1.2 * scale, 1.2 * scale);
  }

  // Weapon in right hand with swing animation!
  const swinging = lunge > 2;
  const wx = hx + (swinging ? 16 : 15) * scale;
  const wy = hy + (swinging ? 7 : 5) * scale;
  ctx.save();
  ctx.translate(wx, wy + 5 * scale);
  if (swinging) ctx.rotate(Math.PI * 0.34);

  if (stage === 3) {
    // Dividend Mage Holy Staff with Additive Glowing Crystal
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-0.8 * scale, -7 * scale, 1.8 * scale, 12 * scale);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(-1.6 * scale, -8 * scale, 3.4 * scale, 1.5 * scale);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const og = ctx.createRadialGradient(0, -9.5 * scale, 0.5, 0, -9.5 * scale, 5 * scale);
    og.addColorStop(0, "rgba(167,243,208,0.95)");
    og.addColorStop(1, "rgba(16,185,129,0)");
    ctx.fillStyle = og;
    ctx.fillRect(-5 * scale, -14.5 * scale, 10 * scale, 10 * scale);
    ctx.restore();
    ctx.fillStyle = pal.W;
    ctx.fillRect(-1.8 * scale, -11.2 * scale, 3.6 * scale, 3.6 * scale);
    ctx.fillStyle = pal.W2;
    ctx.fillRect(-0.8 * scale, -10.4 * scale, 1.6 * scale, 1.6 * scale);
  } else {
    // Sword / Broadsword / Golden Greatsword / Radiant Excalibur
    const bladeLen = stage >= 4 ? 12.5 : stage >= 2 ? 11 : 9.5;
    const bladeW = stage >= 4 ? 2.6 : 2.1;
    if (stage >= 4) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const sg = ctx.createRadialGradient(0, -bladeLen * 0.5 * scale, 1, 0, -bladeLen * 0.5 * scale, 7 * scale);
      sg.addColorStop(0, stage >= 5 ? "rgba(56,189,248,0.75)" : "rgba(253,224,71,0.65)");
      sg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sg;
      ctx.fillRect(-7 * scale, -bladeLen * scale - 2 * scale, 14 * scale, bladeLen * scale + 6 * scale);
      ctx.restore();
    }
    // Blade outline + metallic edge
    ctx.fillStyle = "#090d1a";
    ctx.fillRect((-bladeW / 2 - 0.5) * scale, (-bladeLen - 0.5) * scale, (bladeW + 1) * scale, (bladeLen + 1) * scale);
    ctx.fillStyle = pal.W;
    ctx.fillRect((-bladeW / 2) * scale, -bladeLen * scale, bladeW * scale, bladeLen * scale);
    ctx.fillStyle = pal.W2;
    ctx.fillRect((-bladeW / 2) * scale, -bladeLen * scale, bladeW * 0.45 * scale, (bladeLen - 0.5) * scale);
    // Crossguard + pommel
    ctx.fillStyle = pal.WG;
    ctx.fillRect(-2.6 * scale, -0.5 * scale, 5.2 * scale, 1.6 * scale);
    ctx.fillStyle = "#78350f";
    ctx.fillRect(-0.8 * scale, 1.1 * scale, 1.6 * scale, 2.5 * scale);
  }
  ctx.restore();

  // Emblem Shield (stage 2 & 4)
  if (stage === 2 || stage === 4) {
    const sx = hx + 11 * scale;
    const sy = hy + 9 * scale;
    ctx.fillStyle = "#090d1a";
    ctx.fillRect(sx - 0.5 * scale, sy - 0.5 * scale, 5 * scale, 6.5 * scale);
    ctx.fillStyle = stage === 4 ? "#f59e0b" : "#cbd5e1";
    ctx.fillRect(sx, sy, 4 * scale, 5.5 * scale);
    ctx.fillStyle = stage === 4 ? "#fef08a" : "#ffffff";
    ctx.fillRect(sx + 0.6 * scale, sy + 0.6 * scale, 1.2 * scale, 4 * scale);
    ctx.fillStyle = stage === 4 ? "#dc2626" : "#0284c7";
    ctx.fillRect(sx + 1.5 * scale, sy + 1.8 * scale, 1.4 * scale, 2 * scale);
  }
}

export const MON_SPRITES = {
  slime: [
    "....oooo....",
    "..oo1111oo..",
    ".o11221111o.",
    ".o12211111o.",
    "o11111E11E1o",
    "o1111111111o",
    "o1111111111o",
    ".oooooooooo."
  ],
  shiba: [
    ".oo......oo.",
    "o12o....o21o",
    "o11oooooo11o",
    ".o11111111o.",
    ".o1E1221E1o.",
    ".o122EE221o.",
    "..o112211o..",
    "..oo....oo.."
  ],
  owl: [
    "..oo....oo..",
    ".o11oooo11o.",
    ".o12E11E21o.",
    ".o11122111o.",
    "o11o2222o11o",
    "o11o2222o11o",
    ".oo.o11o.oo.",
    "....o2.2o..."
  ],
  fox: [
    "oo........oo",
    "o1o......o1o",
    "o11oooooo11o",
    ".o11111111o.",
    ".o1E1111E1o.",
    "..o22EE22o..",
    "...o1221o...",
    "..oo....oo.."
  ],
  golem: [
    "...oooooo...",
    "..o111111o..",
    ".o12E11E21o.",
    "oo11111111oo",
    "o11o1221o11o",
    "o11o1111o11o",
    ".oo.o11o.oo.",
    "...oo..oo..."
  ],
  unicorn: [
    "......o2o...",
    ".....o2o....",
    "...oo111o...",
    "..o211E11o..",
    ".o22111111o.",
    "..o111111o..",
    "..o1o..o1o..",
    "..oo....oo.."
  ],
  phoenix: [
    "....o22o....",
    ".oo.o11o.oo.",
    "o21oo1Eoo12o",
    "o1211111121o",
    ".o21122112o.",
    "..oo1221oo..",
    "...o1221o...",
    "..o2o..o2o.."
  ],
  dragon: [
    "..o2o..o2o..",
    ".o11oooo11o.",
    "o211E11E112o",
    "o1111111111o",
    ".oo122221oo.",
    "..o122221o..",
    "..o1o..o1o..",
    ".oo......oo."
  ],
  bat: [
    "oo........oo",
    "o1oo....oo1o",
    "o111oooo111o",
    ".o11E11E11o.",
    "..o112211o..",
    "...oo11oo...",
    "....o..o....",
    "............"
  ],
  turtle: [
    "...oooooo...",
    "..o122221o..",
    ".o12111121o.",
    "oo11222211oo",
    "o21o1111o1Eo",
    ".oo1111111oo",
    "..o1o..o1o..",
    "..oo....oo.."
  ],
  penguin: [
    "...oooooo...",
    "..o111111o..",
    ".o12E22E21o.",
    ".o12222221o.",
    "o11o2222o11o",
    "o11o2222o11o",
    ".oo.o22o.oo.",
    "...o2..2o..."
  ],
  wolf: [
    "oo......oo..",
    "o1o....o1o..",
    "o11oooo11o..",
    ".o1E11E11oo.",
    ".o112211121o",
    "..o1111111o.",
    "..o1o..o1o..",
    "..oo....oo.."
  ],
  griffin: [
    ".oo..oo..oo.",
    "o21oo11oo12o",
    "o121E11E121o",
    ".o11122111o.",
    ".o21111112o.",
    "..o112211o..",
    "..o2o..o2o..",
    ".oo......oo."
  ],
  pegasus: [
    ".oo....ooo..",
    "o22o..o112o.",
    "o122oo1E11o.",
    ".o11111111o.",
    "..o211111o..",
    "..o111111o..",
    "..o2o..o2o..",
    "..oo....oo.."
  ]
};

export const ENEMY_SPRITES = {
  slime: MON_SPRITES.slime,
  goblin: [
    "oo..oooo..oo",
    ".o1o1111o1o.",
    "..o1E11E1o..",
    "..o112211o..",
    ".oo111111oo.",
    "o2o111111o2o",
    ".o..o11o..o.",
    "...oo..oo..."
  ],
  skeleton: [
    "...oooooo...",
    "..o111111o..",
    "..o1E11E1o..",
    "..o11EE11o..",
    "...o1221o...",
    "..oo1111oo..",
    "...o1..1o...",
    "..oo....oo.."
  ],
  bat: MON_SPRITES.bat,
  boss: [
    ".o2o........o2o.",
    "o221o......o122o",
    ".o211oooooo112o.",
    "..o1112222111o..",
    ".o111111111111o.",
    "o112EE1111EE211o",
    "o11111122111111o",
    "o11o22222222o11o",
    ".oo1111221111oo.",
    "o21111222211112o",
    "o11o11111111o11o",
    ".oo.o111111o.oo.",
    "....o11..11o....",
    "...ooo....ooo..."
  ]
};

export function drawPixelMonster(ctx, mon, x, y, scale = 2, time = 0, silhouette = false) {
  const evo = mon.evoStage || 0;
  const grid = MON_SPRITES[mon.shape] || MON_SPRITES.slime;
  const w = grid[0].length * scale;
  const h = grid.length * scale;

  // Additive HD-2D Evolution Aura behind monster
  if (!silhouette && evo >= 1) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const pulse = 0.28 + Math.sin(time * 0.008) * 0.12;
    const rad = Math.max(w, h) * (evo >= 2 ? 0.95 : 0.78);
    const ag = ctx.createRadialGradient(x + w / 2, y + h / 2, scale, x + w / 2, y + h / 2, rad);
    ag.addColorStop(0, evo >= 2 ? `rgba(251,191,36,${pulse + 0.2})` : `rgba(56,189,248,${pulse + 0.12})`);
    ag.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = ag;
    ctx.fillRect(x + w / 2 - rad, y + h / 2 - rad, rad * 2, rad * 2);

    if (evo >= 2) {
      const flap = Math.sin(time * 0.015) * scale;
      ctx.fillStyle = "rgba(244,114,182,0.85)";
      ctx.fillRect(x - scale * 2.2, y + scale + flap, scale * 2, scale * 3.5);
      ctx.fillRect(x + w + scale * 0.2, y + scale + flap, scale * 2, scale * 3.5);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(x - scale * 1.6, y + scale * 1.5 + flap, scale, scale * 2);
      ctx.fillRect(x + w + scale * 0.6, y + scale * 1.5 + flap, scale, scale * 2);
    }
    ctx.restore();
  }

  drawMatrix(
    ctx,
    grid,
    { o: "#090d1a", 1: mon.c1Active || mon.c1, 2: mon.c2Active || mon.c2, E: "#0f172a" },
    x,
    y,
    scale,
    false,
    false,
    silhouette
  );

  // Evolution top accessory (Awakened Star / Mythic Crown)
  if (!silhouette && evo === 1) {
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(x + w / 2 - scale, y - scale * 1.8, scale * 2, scale * 1.2);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(x + w / 2 - scale * 0.5, y - scale * 2.4, scale, scale * 2.2);
  } else if (!silhouette && evo >= 2) {
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(x + w / 2 - scale * 2.2, y - scale * 1.8, scale * 4.4, scale * 1.5);
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(x + w / 2 - scale * 2.2, y - scale * 2.6, scale, scale);
    ctx.fillRect(x + w / 2 - scale * 0.5, y - scale * 3.0, scale, scale * 1.4);
    ctx.fillRect(x + w / 2 + scale * 1.2, y - scale * 2.6, scale, scale);
  }
}

export function drawPortraitCanvas(cvOrId, stage) {
  const cv = typeof cvOrId === "string" ? document.getElementById(cvOrId) : cvOrId;
  if (!cv) return;
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cv.width, cv.height);
  const grad = ctx.createRadialGradient(cv.width / 2, cv.height / 2, 6, cv.width / 2, cv.height / 2, cv.width * 0.55);
  grad.addColorStop(0, "rgba(245,158,11,0.34)");
  grad.addColorStop(0.65, "rgba(30,41,59,0.92)");
  grad.addColorStop(1, "rgba(9,13,26,0.98)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cv.width, cv.height);
  const sc = (cv.width / 96) * 3.0;
  drawPixelHero(ctx, cv.width * 0.19, cv.height * 0.19, stage, sc, 0, 0, false);
}

// =========================================================================
// TREASURE CHEST PIXEL ART (CLOSED / OPEN + FLYING COINS)
// =========================================================================
const CHEST_CLOSED = [
  "..oooooooooooo..",
  ".oBBBBBBBBBBBBo.",
  "oBGGGGGGGGGGGGBo",
  "oBbbbbbbbbbbbbBo",
  "oooooooooooooooo",
  "oBbbbbGYYGbbbbBo",
  "oBbbbbGYYGbbbbBo",
  "oBGGGGGGGGGGGGBo",
  "oBbbbbbbbbbbbbBo",
  ".oooooooooooooo."
];

const CHEST_OPEN = [
  ".oooooooooooooo.",
  "oBGGGGGGGGGGGGBo",
  "oBbbbbbbbbbbbbBo",
  "oYYYYYYYYYYYYYYo",
  "oYCCCCCCCCCCCCYo",
  "oooooooooooooooo",
  "oBbbbbGYYGbbbbBo",
  "oBGGGGGGGGGGGGBo",
  "oBbbbbbbbbbbbbBo",
  ".oooooooooooooo."
];

export function drawChestCanvas(cv, opened = false, coins = []) {
  if (!cv) return;
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cv.width, cv.height);

  const grad = ctx.createRadialGradient(64, 68, 6, 64, 68, 60);
  grad.addColorStop(0, opened ? "rgba(253,224,71,0.52)" : "rgba(245,158,11,0.26)");
  grad.addColorStop(1, "rgba(11,16,32,0.95)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cv.width, cv.height);

  const pal = {
    o: "#090d1a",
    B: "#78350f",
    b: "#b45309",
    G: "#f59e0b",
    Y: "#fde047",
    C: "#fef9c3"
  };

  const grid = opened ? CHEST_OPEN : CHEST_CLOSED;
  drawMatrix(ctx, grid, pal, 16, opened ? 44 : 50, 6);

  coins.forEach((c) => {
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(Math.round(c.x), Math.round(c.y), 7, 7);
    ctx.fillStyle = "#fef9c3";
    ctx.fillRect(Math.round(c.x + 2), Math.round(c.y + 1), 3, 3);
  });
}

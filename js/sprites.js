// =========================================================================
// 16-BIT PIXEL ART MATRIX RENDERER
// Hero (6 stages), 16 Monster Shapes + Evolution Auras/Parts, Enemies,
// Bosses, Offline Treasure Chest & Guild Tavern Scene
// =========================================================================

export function drawMatrix(ctx, grid, palette, x, y, scale = 2, flipX = false, whiteFlash = false, silhouette = false) {
  const h = grid.length;
  const w = grid[0].length;
  for (let r = 0; r < h; r++) {
    const row = grid[r];
    for (let c = 0; c < w; c++) {
      const ch = row[c];
      if (ch === "." || ch === " ") continue;
      if (silhouette) {
        ctx.fillStyle = "#1e293b";
      } else {
        ctx.fillStyle = whiteFlash ? "#ffffff" : palette[ch] || "#fff";
      }
      const pxX = flipX ? x + (w - 1 - c) * scale : x + c * scale;
      ctx.fillRect(Math.round(pxX), Math.round(y + r * scale), Math.ceil(scale), Math.ceil(scale));
    }
  }
}

export const HERO_SPRITE = [
  "......oooo......",
  ".....oHHHHo.....",
  "....oHHHHHHo....",
  "....oSSSSSSo....",
  "....oSSESESo....",
  "....oSSSSSSo....",
  "...ooAAAAAAoo...",
  "..oCCoAAAAoAAo..",
  "..oCCoAAAAoAAo..",
  "..oCCoAGGGoAAo..",
  "..oCCoAAAAoSSo..",
  "...oooBBBBooo...",
  ".....oB..Bo.....",
  ".....oB..Bo.....",
  "....oDD..DDo....",
  "....ooo..ooo...."
];

export function getHeroPalette(stage) {
  const tiers = [
    { H: "#78350f", A: "#475569", C: "#64748b", G: "#94a3b8", B: "#334155", D: "#1e293b", W: "#92400e", W2: "#b45309" },
    { H: "#3b82f6", A: "#64748b", C: "#2563eb", G: "#e2e8f0", B: "#334155", D: "#1e293b", W: "#cbd5e1", W2: "#f8fafc" },
    { H: "#e2e8f0", A: "#cbd5e1", C: "#0284c7", G: "#fbbf24", B: "#475569", D: "#334155", W: "#f1f5f9", W2: "#38bdf8" },
    { H: "#6d28d9", A: "#4c1d95", C: "#8b5cf6", G: "#34d399", B: "#312e81", D: "#1e1b4b", W: "#34d399", W2: "#a7f3d0" },
    { H: "#f59e0b", A: "#fbbf24", C: "#dc2626", G: "#fef08a", B: "#b45309", D: "#78350f", W: "#fde047", W2: "#ffffff" },
    { H: "#fde047", A: "#f59e0b", C: "#ef4444", G: "#38bdf8", B: "#d97706", D: "#92400e", W: "#38bdf8", W2: "#fef08a" }
  ][stage] || { H: "#78350f", A: "#475569", C: "#64748b", G: "#94a3b8", B: "#334155", D: "#1e293b", W: "#92400e", W2: "#b45309" };
  return { o: "#090d1a", S: "#fde68a", E: "#0f172a", ...tiers };
}

export function drawPixelHero(ctx, x, y, stage, scale = 2, time = 0, lunge = 0, flash = false) {
  const pal = getHeroPalette(stage);
  const bob = Math.sin(time * 0.012) * 1.5;
  const hx = x + lunge;
  const hy = y + bob;

  // Legendary FIRE King glowing wings
  if (stage >= 5) {
    const flap = Math.sin(time * 0.015) * 3;
    ctx.fillStyle = "rgba(253, 224, 71, 0.78)";
    ctx.fillRect(hx - (10 * scale) / 2, hy + 4 + flap, 8, 12);
    ctx.fillStyle = "rgba(56, 189, 248, 0.65)";
    ctx.fillRect(hx - (13 * scale) / 2, hy + 2 + flap, 5, 8);
  }
  // Fluttering cape tail
  const capeWave = Math.sin(time * 0.018) * 2;
  ctx.fillStyle = pal.C;
  ctx.fillRect(hx - 2 * scale, hy + 8 * scale + capeWave, 3 * scale, 5 * scale);

  drawMatrix(ctx, HERO_SPRITE, pal, hx, hy, scale, false, flash);

  // Crown for stage 5
  if (stage >= 5) {
    ctx.fillStyle = "#fde047";
    ctx.fillRect(hx + 5 * scale, hy - 2 * scale, 6 * scale, 2 * scale);
    ctx.fillRect(hx + 5 * scale, hy - 3 * scale, 1 * scale, 1 * scale);
    ctx.fillRect(hx + 7.5 * scale, hy - 3.5 * scale, 1 * scale, 1.5 * scale);
    ctx.fillRect(hx + 10 * scale, hy - 3 * scale, 1 * scale, 1 * scale);
  }
  // Weapon in right hand
  const wx = hx + 13 * scale;
  const wy = hy + (lunge > 2 ? 2 : 4) * scale;
  if (stage === 3) {
    ctx.fillStyle = "#78350f";
    ctx.fillRect(wx, wy, 1.5 * scale, 9 * scale);
    ctx.fillStyle = pal.W;
    ctx.fillRect(wx - 1 * scale, wy - 2 * scale, 3.5 * scale, 3.5 * scale);
    ctx.fillStyle = pal.W2;
    ctx.fillRect(wx, wy - 1 * scale, 1.5 * scale, 1.5 * scale);
  } else {
    ctx.fillStyle = pal.W;
    ctx.fillRect(wx, wy - 3 * scale, 2 * scale, 9 * scale);
    ctx.fillStyle = pal.W2;
    ctx.fillRect(wx, wy - 3 * scale, 1 * scale, 8 * scale);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(wx - 1.5 * scale, wy + 5 * scale, 5 * scale, 1.5 * scale);
  }
  // Shield for stage 2 & 4
  if (stage === 2 || stage === 4) {
    ctx.fillStyle = stage === 4 ? "#fbbf24" : "#e2e8f0";
    ctx.fillRect(hx + 10 * scale, hy + 7 * scale, 3 * scale, 5 * scale);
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
    "..o2o....o2o..",
    ".o21o....o12o.",
    ".o11oooooo11o.",
    "o111111111111o",
    "o112E1111E211o",
    "o111112211111o",
    "o11o222222o11o",
    ".oo11111111oo.",
    "o211112211112o",
    "o11o111111o11o",
    ".oo.o1111o.oo.",
    "...oo....oo..."
  ]
};

export function drawPixelMonster(ctx, mon, x, y, scale = 2, time = 0, silhouette = false) {
  const evo = mon.evoStage || 0;
  const grid = MON_SPRITES[mon.shape] || MON_SPRITES.slime;
  const w = grid[0].length * scale;
  const h = grid.length * scale;

  // Evolution Aura behind monster
  if (!silhouette && evo >= 1) {
    const pulse = 0.22 + Math.sin(time * 0.008) * 0.1;
    ctx.fillStyle = evo >= 2 ? `rgba(251,191,36,${pulse + 0.12})` : `rgba(56,189,248,${pulse})`;
    ctx.fillRect(x - scale * 1.2, y - scale * 1.2, w + scale * 2.4, h + scale * 2.2);
    if (evo >= 2) {
      // Mythic glowing pixel wings
      const flap = Math.sin(time * 0.015) * scale;
      ctx.fillStyle = "rgba(244,114,182,0.85)";
      ctx.fillRect(x - scale * 2.2, y + scale + flap, scale * 2, scale * 3.5);
      ctx.fillRect(x + w + scale * 0.2, y + scale + flap, scale * 2, scale * 3.5);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(x - scale * 1.6, y + scale * 1.5 + flap, scale, scale * 2);
      ctx.fillRect(x + w + scale * 0.6, y + scale * 1.5 + flap, scale, scale * 2);
    }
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
  const grad = ctx.createRadialGradient(cv.width / 2, cv.height / 2, 8, cv.width / 2, cv.height / 2, cv.width / 2);
  grad.addColorStop(0, "rgba(245,158,11,0.28)");
  grad.addColorStop(1, "rgba(11,16,32,0.95)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cv.width, cv.height);
  const sc = (cv.width / 96) * 3.5;
  drawPixelHero(ctx, cv.width * 0.19, cv.height * 0.21, stage, sc, 0, 0, false);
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
  grad.addColorStop(0, opened ? "rgba(253,224,71,0.45)" : "rgba(245,158,11,0.22)");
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

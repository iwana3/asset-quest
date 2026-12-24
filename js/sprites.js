// =========================================================================
// CORE KEEPER / DELVERIUM-STYLE CRISP PIXEL-ART CHARACTER RENDERER
// Authentic Top-Down 16-bit/32-bit Indie Pixel Art + Warm Lantern Glow
// =========================================================================

export const ENEMY_SPRITES = {};
export function drawMatrix() {}
export function drawPixelMonster() {}
export function drawChestCanvas() {}

// Draws a crisp Core Keeper / Delverium-style pixel-art explorer on pixel grid
// Unit pixel size = s (integers look sharpest!)
export function drawPixelHero(ctx, x, y, stage = 0, scale = 1, now = 0, lunge = 0, flash = false) {
  const s = scale;
  const px = Math.round(x + lunge);
  const walkFrame = Math.floor(now / 190) % 2;
  const bob = Math.floor(now / 380) % 2;
  const py = Math.round(y + bob * s * 0.5);

  // Rich earthy & luminous indie pixel-art palettes (Poor Explorer -> Core Sovereign)
  const palettes = [
    { cloak: "#6b5a4e", cloakD: "#4a3e35", trim: "#a89885", hood: "#57483d", hair: "#2b211c", skin: "#f0c29b", skinD: "#d49a6e", glow: "#ff9d3b", hat: "hood" },
    { cloak: "#3a5a78", cloakD: "#253b52", trim: "#8ab4d6", hood: "#2d4a66", hair: "#241d18", skin: "#f0c29b", skinD: "#d49a6e", glow: "#ffad42", hat: "goggle" },
    { cloak: "#2c6b5e", cloakD: "#1b473e", trim: "#6fd4b5", hood: "#23574c", hair: "#3d271a", skin: "#f0c29b", skinD: "#d49a6e", glow: "#4de6c2", hat: "hood" },
    { cloak: "#7c3038", cloakD: "#521c23", trim: "#e6a84c", hood: "#61222a", hair: "#1f1d2e", skin: "#f0c29b", skinD: "#d49a6e", glow: "#ffd166", hat: "goggle" },
    { cloak: "#a86420", cloakD: "#734010", trim: "#ffe082", hood: "#854b14", hair: "#2b1d12", skin: "#f0c29b", skinD: "#d49a6e", glow: "#ffe066", hat: "helm" },
    { cloak: "#334766", cloakD: "#1e2c42", trim: "#ffd54f", hood: "#e8eef5", hair: "#1a202c", skin: "#f0c29b", skinD: "#d49a6e", glow: "#7cf5ff", hat: "crown" }
  ];
  const p = palettes[Math.min(5, Math.max(0, stage))];
  const r = (ox, oy, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(px + ox * s), Math.round(py + oy * s), Math.ceil(w * s), Math.ceil(h * s));
  };

  ctx.save();
  if (flash) ctx.filter = "brightness(2)";

  // Soft pixel shadow under boots
  r(3, 15, 10, 2, "rgba(6,8,16,0.55)");

  // Boots (animated walk stride)
  const lFoot = walkFrame === 0 ? 14 : 13;
  const rFoot = walkFrame === 0 ? 13 : 14;
  r(4, lFoot, 3, 2, "#1c1917");
  r(9, rFoot, 3, 2, "#1c1917");

  // Pixel outline + Cloak / Explorer Tunic
  r(3, 8, 10, 6, "#12151f");
  r(4, 9, 8, 5, p.cloak);
  r(9, 9, 3, 5, p.cloakD);
  // Belt & brass buckle
  r(4, 12, 8, 1, "#2a201b");
  r(7, 12, 2, 1, p.trim);
  // Shoulder trim / scarf
  r(4, 8, 8, 2, p.trim);

  // Explorer Head (classic Core Keeper chunky cute 16x16 pixel proportions!)
  r(3, 2, 10, 7, "#12151f"); // dark silhouette outline
  r(4, 3, 8, 5, p.skin);
  r(10, 4, 2, 4, p.skinD); // side shading

  // Hair / Hood / Goggles
  r(4, 2, 8, 2, p.hood);
  r(3, 3, 2, 3, p.hood);
  r(11, 3, 2, 3, p.cloakD);

  if (p.hat === "goggle") {
    r(4, 3, 8, 2, "#b57c2e");
    r(5, 3, 2, 2, "#6ee7ff");
    r(9, 3, 2, 2, "#6ee7ff");
  } else if (p.hat === "helm" || p.hat === "crown") {
    r(4, 1, 8, 2, "#ffd54f");
    r(5, 0, 2, 1, "#fff59d");
    r(9, 0, 2, 1, "#fff59d");
    if (p.hat === "crown") r(7, 1, 2, 1, "#38bdf8");
  }

  // Pixel eyes
  r(5, 5, 1, 2, "#12151f");
  r(9, 5, 1, 2, "#12151f");
  r(5, 5, 1, 1, "#ffffff");

  // Backpack peeking behind left side
  r(2, 9, 2, 4, "#5c3d24");
  r(2, 9, 2, 1, "#8c6239");

  // Glowing Hand Lantern on right side (signature Core Keeper / Delverium feel!)
  r(12, 9, 2, 3, "#2b2019");
  r(12, 10, 2, 2, p.glow);
  r(12, 10, 1, 1, "#ffffff");

  ctx.restore();
}

const PORTRAIT_IMGS = {};
["pc_hero", "pc_home_lv1", "pc_home_lv2", "pc_home_lv3", "pc_home_lv4", "pc_home_lv5", "pc_home_lv6"].forEach((k) => {
  const im = new Image();
  im.src = `./assets/art/${k}.png?v=32`;
  PORTRAIT_IMGS[k] = im;
});

export function drawPortraitCanvas(canvasId, stage) {
  const cv = document.getElementById(canvasId);
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const W = 128;
  const H = 128;
  if (cv.width !== W) {
    cv.width = W;
    cv.height = H;
  }

  const heroKey = "pc_hero";
  const bgKey = `pc_home_lv${Math.min(6, Math.max(1, (stage || 0) + 1))}`;
  const heroImg = PORTRAIT_IMGS[heroKey];
  const bgImg = PORTRAIT_IMGS[bgKey];

  const paint = () => {
    ctx.clearRect(0, 0, W, H);
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      const sH = bgImg.naturalHeight;
      const sW = sH;
      ctx.drawImage(bgImg, (bgImg.naturalWidth - sW) * 0.5, 0, sW, sH, 0, 0, W, H);
      ctx.fillStyle = "rgba(12,14,24,0.32)";
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = "#161a29";
      ctx.fillRect(0, 0, W, H);
    }

    if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
      // Crisp Punch Club bust-up portrait framing (upper 56% of character!)
      const sw = heroImg.naturalWidth;
      const sh = Math.round(heroImg.naturalHeight * 0.56);
      const dw = Math.round((sw / sh) * (H * 0.94));
      const dh = Math.round(H * 0.94);
      ctx.drawImage(heroImg, 0, 0, sw, sh, Math.round((W - dw) * 0.5), H - dh + 4, dw, dh);
    }

    // Crisp retro Punch Club inner frame highlight
    ctx.strokeStyle = stage >= 4 ? "#fbbf24" : "#f97316";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);
  };

  paint();
  if (heroImg && !heroImg.complete) heroImg.addEventListener("load", paint, { once: true });
  if (bgImg && !bgImg.complete) bgImg.addEventListener("load", paint, { once: true });
}

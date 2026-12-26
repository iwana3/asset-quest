// =========================================================================
// INVESTORS LOUNGE: PRIVACY-SAFE INVITE CODES (ZERO YEN AMOUNTS)
// Unified Punch Club Urban Skyline Penthouse Lounge Renderer
// =========================================================================

import { store, getStats, getClubStats, saveState, esc } from "./state.js";

function encodeBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeBase64Url(b64u) {
  let b64 = b64u.replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4) b64 += "=";
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

// Generate an invite code containing strictly non-monetary investor stats (100% AQ1 backward compatible!)
export function buildMyInviteCode() {
  const st = getStats();
  const cs = getClubStats();
  const payload = {
    v: 1,
    n: (store.state.heroName || "Investor").slice(0, 18),
    lv: st.lv,
    st: st.stage,
    fl: cs.investorRank?.tier || 1,
    sr: Number(st.savingsRate.toFixed(1)),
    cr: Number(st.coverRate.toFixed(1)),
    tr: store.state.unlockedTrophies.length
  };
  return "AQ1-" + encodeBase64Url(JSON.stringify(payload));
}

export function parseInviteCode(raw) {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  const match = trimmed.match(/AQ1-([A-Za-z0-9\-_]+)/);
  if (!match) return null;
  try {
    const obj = JSON.parse(decodeBase64Url(match[1]));
    if (!obj || typeof obj.n !== "string" || typeof obj.lv !== "number") return null;
    return {
      id: `${obj.n}_${obj.lv}_${obj.st}`.toLowerCase().replace(/\s+/g, "_"),
      name: obj.n.slice(0, 18),
      lv: Math.max(1, Math.floor(obj.lv)),
      stage: Math.min(5, Math.max(0, Math.floor(obj.st || 0))),
      maxFloor: Math.max(1, Math.floor(obj.fl || 1)),
      savingsRate: Math.max(0, Math.min(100, Number(obj.sr) || 0)),
      coverRate: Math.max(0, Number(obj.cr) || 0),
      trophies: Math.max(0, Math.floor(obj.tr || 0)),
      addedAt: Date.now()
    };
  } catch {
    return null;
  }
}

export function registerGuildFriend(codeStr) {
  const parsed = parseInviteCode(codeStr);
  if (!parsed) return { ok: false };
  const idx = store.state.guildFriends.findIndex(
    (f) => f.name.toLowerCase() === parsed.name.toLowerCase()
  );
  let updated = false;
  if (idx >= 0) {
    store.state.guildFriends[idx] = parsed;
    updated = true;
  } else {
    store.state.guildFriends.push(parsed);
  }
  saveState();
  return { ok: true, friend: parsed, updated };
}

export function addSampleGuildFriend() {
  const samples = [
    { name: "配当マスターKen", lv: 42, stage: 3, maxFloor: 4, savingsRate: 38.5, coverRate: 44.2, trophies: 8 },
    { name: "NISA先輩Mina", lv: 118, stage: 4, maxFloor: 6, savingsRate: 51.0, coverRate: 78.6, trophies: 10 },
    { name: "FIREオーナーSomchai", lv: 315, stage: 5, maxFloor: 8, savingsRate: 62.4, coverRate: 112.0, trophies: 12 }
  ];
  const existing = new Set(store.state.guildFriends.map((f) => f.name));
  const next = samples.find((s) => !existing.has(s.name)) || samples[0];
  const entry = { ...next, id: "sample_" + next.name, addedAt: Date.now() };
  const idx = store.state.guildFriends.findIndex((f) => f.name === entry.name);
  if (idx >= 0) store.state.guildFriends[idx] = entry;
  else store.state.guildFriends.push(entry);
  saveState();
  return entry;
}

export function removeGuildFriend(idx) {
  store.state.guildFriends.splice(idx, 1);
  saveState();
}

// =========================================================================
// UNIFIED PUNCH CLUB SKYLINE INVESTORS LOUNGE RENDERER
// =========================================================================
const LOUNGE_ART = {};
[
  ["bg", "./assets/art/pc_home_lv5.png?v=32"],
  ["h0", "./assets/art/pc_hero.png?v=32"],
  ["h1", "./assets/art/pc_hero.png?v=32"],
  ["h2", "./assets/art/pc_hero.png?v=32"],
  ["shiba", "./assets/art/pc_shiba.png?v=32"]
].forEach(([k, src]) => {
  const im = new Image();
  im.src = src;
  LOUNGE_ART[k] = im;
});

let tavernRaf = null;

export function stopTavernLoop() {
  if (tavernRaf) {
    cancelAnimationFrame(tavernRaf);
    tavernRaf = null;
  }
}

function drawLoungeScene(cv, members, now) {
  const ctx = cv.getContext("2d");
  const W = 960;
  const H = 380;
  if (cv.width !== W || cv.height !== H) {
    cv.width = W;
    cv.height = H;
  }

  // Skyline Penthouse Pixel-Art Lounge Backdrop (crisp nearest-neighbor!)
  const bg = LOUNGE_ART.bg;
  ctx.imageSmoothingEnabled = false;
  if (bg && bg.complete && bg.naturalWidth > 0) {
    const tr = W / H;
    const ir = bg.naturalWidth / bg.naturalHeight;
    let sx = 0, sy = 0, sw = bg.naturalWidth, sh = bg.naturalHeight;
    if (ir > tr) {
      sw = sh * tr;
      sx = (bg.naturalWidth - sw) * 0.5;
    } else {
      sh = sw / tr;
      sy = (bg.naturalHeight - sh) * 0.72;
    }
    ctx.drawImage(bg, sx, sy, sw, sh, 0, 0, W, H);
  } else {
    ctx.fillStyle = "#0d1017";
    ctx.fillRect(0, 0, W, H);
  }

  // Soft bottom floor vignette
  const vig = ctx.createLinearGradient(0, H - 120, 0, H);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(10,12,20,0.68)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, H - 120, W, 120);

  // Place investor friends + Shiba Inu standing naturally on the marble lounge floor
  const visible = members.slice(0, 6);
  const count = visible.length;
  const spacing = count <= 1 ? 0 : Math.min(185, Math.floor(680 / (count - 1)));
  const startX = Math.floor((W - spacing * (count - 1)) / 2);
  const floorY = H - 36;

  visible.forEach((m, idx) => {
    const cx = startX + idx * spacing;
    const breath = 1 + Math.sin(now * 0.004 + idx * 1.4) * 0.015;
    const key = m.stage >= 4 ? "h2" : m.stage >= 2 ? "h1" : "h0";
    const img = LOUNGE_ART[key];

    // Soft grounded shadow
    ctx.fillStyle = "rgba(8,10,16,0.52)";
    ctx.beginPath();
    ctx.ellipse(cx, floorY + 2, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (img && img.complete && img.naturalWidth > 0) {
      const dh = 166;
      const dw = Math.round((img.naturalWidth / img.naturalHeight) * dh);
      ctx.save();
      ctx.translate(Math.round(cx), floorY);
      ctx.scale(1 / breath, breath);
      ctx.drawImage(img, -Math.round(dw * 0.5), -dh + 4, dw, dh);
      ctx.restore();
    }

    // Crisp HiDPI Name & Asset Rank Plate above head
    ctx.font = '800 13px "Plus Jakarta Sans", "Noto Sans JP", sans-serif';
    const shortName = m.name.length > 12 ? m.name.slice(0, 12) + "…" : m.name;
    const label = `R.${m.lv} ${shortName}`;
    const tw = ctx.measureText(label).width + 20;
    const bx = Math.max(8, Math.min(W - tw - 8, cx - tw * 0.5));
    const by = count >= 4 && idx % 2 === 1 ? floorY - 206 : floorY - 182;

    ctx.fillStyle = m.isSelf ? "rgba(16,185,129,0.92)" : "rgba(10,12,16,0.88)";
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 24, 6);
    ctx.fill();
    ctx.strokeStyle = m.isSelf ? "#34d399" : "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.fillStyle = m.isSelf ? "#0a0c10" : "#f1f5f9";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, bx + tw * 0.5, by + 12.5);
  });

  // Shiba Inu mascot relaxing on the right side of the lounge
  const shiba = LOUNGE_ART.shiba;
  if (shiba && shiba.complete && shiba.naturalWidth > 0) {
    const sx = W - 88;
    const dh = 58;
    const dw = Math.round((shiba.naturalWidth / shiba.naturalHeight) * dh);
    ctx.fillStyle = "rgba(8,10,16,0.45)";
    ctx.beginPath();
    ctx.ellipse(sx, floorY + 2, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(shiba, sx - Math.round(dw * 0.5), floorY - dh + 3, dw, dh);
  }
}

export function renderGuildTavern(containerId, t) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const st = getStats();
  const cs = getClubStats();
  const myCode = buildMyInviteCode();
  const jobs = t("jobs");
  const equips = t("equips");

  const selfMember = {
    isSelf: true,
    name: store.state.heroName || "FIRE投資家",
    lv: st.lv,
    stage: st.stage,
    maxFloor: cs.investorRank?.tier || 1,
    savingsRate: st.savingsRate,
    coverRate: st.coverRate,
    trophies: store.state.unlockedTrophies.length
  };

  const allMembers = [selfMember, ...store.state.guildFriends.map((f, idx) => ({ ...f, isSelf: false, idx }))];

  el.innerHTML = `
    <div class="rpg-card-gold p-4 sm:p-5 space-y-4">
      <div>
        <h2 class="font-rpg text-base sm:text-lg font-bold text-white">${t("guild.title")}</h2>
        <p class="text-xs text-slate-400 mt-1">${t("guild.desc")}</p>
      </div>

      <!-- Urban Skyline Investors Lounge Canvas -->
      <canvas id="guildTavernCanvas" class="pixel-art w-full block rounded-xl border border-white/10" style="aspect-ratio: 960 / 380;"></canvas>

      <!-- My Invite Code -->
      <div class="rpg-sub p-3.5 space-y-2">
        <div class="text-xs font-semibold text-slate-300">${t("guild.myCodeTitle")}</div>
        <div class="flex flex-col sm:flex-row gap-2">
          <input id="myGuildCodeInput" readonly value="${esc(myCode)}" class="flex-1 rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 font-mono text-[11px] text-emerald-400 select-all" />
          <div class="flex gap-1.5 shrink-0">
            <button onclick="AQ.copyMyGuildCode(false)" class="rpg-btn px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs">${t("guild.copyCode")}</button>
            <button onclick="AQ.copyMyGuildCode(true)" class="rpg-btn px-3 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-white font-semibold text-xs">${t("guild.copyShare")}</button>
          </div>
        </div>
      </div>

      <!-- Add Friend Form -->
      <form onsubmit="AQ.submitGuildFriend(event)" class="rpg-sub p-3.5 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-semibold text-slate-300">${t("guild.addFriendTitle")}</span>
          <button type="button" onclick="AQ.addSampleFriend()" class="rpg-btn px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] text-slate-200 font-semibold">${t("guild.addSampleBtn")}</button>
        </div>
        <div class="flex flex-col sm:flex-row gap-2">
          <input id="friendGuildCodeInput" required placeholder="${t("guild.addFriendPh")}" class="flex-1 rounded-lg bg-[#0a0c10] border border-white/10 px-3 py-2 text-xs text-white" />
          <button type="submit" class="rpg-btn px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shrink-0">${t("guild.addFriendBtn")}</button>
        </div>
      </form>
    </div>

    <!-- Investor Member Comparison Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      ${allMembers
        .map(
          (m) => `
        <div class="rpg-card p-4 space-y-2.5 ${m.isSelf ? "border-emerald-500/40" : ""}">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="font-rpg text-base text-emerald-400 font-bold">Rank ${m.lv}</span>
                <span class="text-sm font-bold text-white truncate">${esc(m.name)}</span>
                ${m.isSelf ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-bold">${t("guild.youBadge")}</span>` : ""}
              </div>
              <div class="text-[11px] text-slate-400 mt-0.5">${jobs[m.stage]} ・ 🏠 ${equips[m.stage]}</div>
            </div>
            ${!m.isSelf ? `<button onclick="AQ.delGuildFriend(${m.idx})" class="tap-icon text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 text-sm shrink-0">✕</button>` : ""}
          </div>
          <div class="grid grid-cols-2 gap-2 text-center">
            <div class="rpg-sub p-2"><div class="text-[10px] text-slate-500">${t("guild.bestFloor")}</div><div class="font-rpg text-sm text-sky-400 font-bold">📈 Rank ${m.maxFloor}</div></div>
            <div class="rpg-sub p-2"><div class="text-[10px] text-slate-500">${t("guild.trophies")}</div><div class="font-rpg text-sm text-white font-bold">🏆 ${m.trophies}</div></div>
            <div class="rpg-sub p-2"><div class="text-[10px] text-slate-500">${t("guild.saveRate")}</div><div class="font-rpg text-sm text-emerald-400 font-bold">${Number(m.savingsRate).toFixed(1)}%</div></div>
            <div class="rpg-sub p-2"><div class="text-[10px] text-slate-500">${t("guild.coverRate")}</div><div class="font-rpg text-sm text-slate-200 font-bold">${Number(m.coverRate).toFixed(1)}%</div></div>
          </div>
        </div>`
        )
        .join("")}
    </div>
    ${
      store.state.guildFriends.length === 0
        ? `<p class="text-xs text-slate-400 text-center py-2">${t("guild.noFriends")}</p>`
        : ""
    }
  `;

  stopTavernLoop();
  const cv = document.getElementById("guildTavernCanvas");
  if (cv) {
    function loop(now) {
      if (store.currentTab !== "quests" || store.questsSubTab !== "tavern") {
        stopTavernLoop();
        return;
      }
      drawLoungeScene(cv, allMembers, now);
      tavernRaf = requestAnimationFrame(loop);
    }
    tavernRaf = requestAnimationFrame(loop);
  }
}

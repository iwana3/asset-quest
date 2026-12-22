// =========================================================================
// GUILD TAVERN: PRIVACY-SAFE INVITE CODES (ZERO YEN AMOUNTS) & PIXEL TAVERN
// =========================================================================

import { store, getStats, saveState, esc } from "./state.js";
import { drawPixelHero } from "./sprites.js";

// UTF-8 safe Base64URL helpers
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

// Generate an invite code containing strictly non-monetary RPG stats
export function buildMyInviteCode() {
  const st = getStats();
  const payload = {
    v: 1,
    n: (store.state.heroName || "Hero").slice(0, 18),
    lv: st.lv,
    st: st.stage,
    fl: store.state.adventure.maxFloor || 0,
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
      maxFloor: Math.max(0, Math.floor(obj.fl || 0)),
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
    { name: "配当マスターKen", lv: 42, stage: 3, maxFloor: 14, savingsRate: 38.5, coverRate: 44.2, trophies: 8 },
    { name: "NISA騎士Mina", lv: 118, stage: 4, maxFloor: 23, savingsRate: 51.0, coverRate: 78.6, trophies: 10 },
    { name: "FIRE賢者Somchai", lv: 315, stage: 5, maxFloor: 35, savingsRate: 62.4, coverRate: 112.0, trophies: 12 }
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
// PIXEL ART GUILD TAVERN CANVAS RENDERER
// =========================================================================
let tavernRaf = null;

export function stopTavernLoop() {
  if (tavernRaf) {
    cancelAnimationFrame(tavernRaf);
    tavernRaf = null;
  }
}

function drawTavernScene(cv, members, now) {
  const ctx = cv.getContext("2d");
  const W = 480;
  const H = 200;
  const DPR = 2;
  if (cv.width !== W * DPR) {
    cv.width = W * DPR;
    cv.height = H * DPR;
  }
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.scale(DPR, DPR);

  // Warm wooden tavern wall
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 145);
  wallGrad.addColorStop(0, "#160d09");
  wallGrad.addColorStop(0.6, "#2c1910");
  wallGrad.addColorStop(1, "#452819");
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, W, 145);

  // Wall timber beams + subtle horizontal planks
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  for (let y = 16; y < 145; y += 16) ctx.fillRect(0, y, W, 1);
  ctx.fillStyle = "#22130c";
  for (let x = 0; x < W; x += 64) ctx.fillRect(x, 0, 8, 145);
  ctx.fillRect(0, 30, W, 6);

  // Glowing lanterns with warm HD-2D radial light bloom
  const flicker = 0.78 + Math.sin(now * 0.008) * 0.14;
  [84, 240, 396].forEach((lx, i) => {
    const rad = ctx.createRadialGradient(lx, 55, 2, lx, 55, 58);
    rad.addColorStop(0, `rgba(253,224,71,${0.36 * flicker})`);
    rad.addColorStop(0.45, `rgba(245,158,11,${0.16 * flicker})`);
    rad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rad;
    ctx.fillRect(lx - 58, 0, 116, 118);

    ctx.fillStyle = "#78350f";
    ctx.fillRect(lx - 1, 36, 2, 14);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(lx - 4, 50, 8, 10);
    ctx.fillStyle = "#fef9c3";
    ctx.fillRect(lx - 2, 52, 4, 6);
  });

  // Guild crest banner in center
  ctx.fillStyle = "#7f1d1d";
  ctx.fillRect(216, 42, 48, 52);
  ctx.fillStyle = "#991b1b";
  ctx.fillRect(220, 46, 40, 44);
  ctx.fillStyle = "#fbbf24";
  ctx.fillRect(216, 42, 48, 3);
  ctx.fillRect(216, 91, 48, 3);
  ctx.fillRect(236, 54, 8, 22);
  ctx.fillRect(230, 62, 20, 6);

  // Wooden tavern counter & mugs
  ctx.fillStyle = "#5c3317";
  ctx.fillRect(24, 110, 432, 35);
  ctx.fillStyle = "#854d0e";
  ctx.fillRect(20, 106, 440, 6);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(20, 106, 440, 2);

  // Floorboards with warm ambient reflection
  const floorGrad = ctx.createLinearGradient(0, 145, 0, H);
  floorGrad.addColorStop(0, "#311c12");
  floorGrad.addColorStop(1, "#180d08");
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 145, W, 55);
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  for (let y = 154; y < H; y += 12) ctx.fillRect(0, y, W, 1.5);

  // Place hero + friends standing in the tavern
  const visible = members.slice(0, 6);
  const count = visible.length;
  const spacing = count <= 1 ? 0 : Math.min(130, Math.floor(390 / (count - 1)));
  const startX = Math.floor((W - spacing * (count - 1)) / 2) - 16;

  visible.forEach((m, idx) => {
    const hx = startX + idx * spacing;
    const hy = 132;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(hx + 16, hy + 32, 15, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawPixelHero(ctx, hx, hy, m.stage, 2, now + idx * 550, 0, false);

    // Crisp HiDPI Staggered Floating Name & Lv plate
    ctx.font = "bold 9.5px 'DotGothic16', 'Noto Sans JP', monospace";
    const shortName = m.name.length > 10 ? m.name.slice(0, 10) + "…" : m.name;
    const label = `Lv.${m.lv} ${shortName}`;
    const tw = ctx.measureText(label).width;
    const bx = Math.max(4, Math.min(W - tw - 12, hx + 16 - (tw + 10) / 2));
    const by = count >= 3 && idx % 2 === 1 ? hy - 38 : hy - 22;
    ctx.fillStyle = m.isSelf ? "rgba(245,158,11,0.95)" : "rgba(15,23,42,0.9)";
    ctx.fillRect(bx, by, tw + 10, 15);
    ctx.strokeStyle = m.isSelf ? "#fef08a" : "rgba(148,163,184,0.45)";
    ctx.lineWidth = 0.8;
    ctx.strokeRect(bx, by, tw + 10, 15);
    ctx.fillStyle = m.isSelf ? "#0b1020" : "#f8fafc";
    ctx.fillText(label, bx + 5, by + 11);
  });

  ctx.restore();
}

export function renderGuildTavern(containerId, t) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const st = getStats();
  const myCode = buildMyInviteCode();
  const jobs = t("jobs");
  const equips = t("equips");

  const selfMember = {
    isSelf: true,
    name: store.state.heroName || "Hero",
    lv: st.lv,
    stage: st.stage,
    maxFloor: store.state.adventure.maxFloor || 0,
    savingsRate: st.savingsRate,
    coverRate: st.coverRate,
    trophies: store.state.unlockedTrophies.length
  };

  const allMembers = [selfMember, ...store.state.guildFriends.map((f, idx) => ({ ...f, isSelf: false, idx }))];

  el.innerHTML = `
    <div class="rpg-card-gold p-4 sm:p-5 space-y-4">
      <div>
        <h2 class="font-rpg text-lg text-amber-300">${t("guild.title")}</h2>
        <p class="text-xs text-slate-300 mt-1">${t("guild.desc")}</p>
      </div>

      <!-- Pixel Tavern Canvas -->
      <canvas id="guildTavernCanvas" class="pixel-art border border-amber-500/40"></canvas>

      <!-- My Invite Code -->
      <div class="rpg-sub p-3.5 space-y-2">
        <div class="text-xs font-bold text-amber-300">${t("guild.myCodeTitle")}</div>
        <div class="flex flex-col sm:flex-row gap-2">
          <input id="myGuildCodeInput" readonly value="${esc(myCode)}" class="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 font-mono text-[11px] text-emerald-300 select-all" />
          <div class="flex gap-1.5 shrink-0">
            <button onclick="AQ.copyMyGuildCode(false)" class="rpg-btn px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs">${t("guild.copyCode")}</button>
            <button onclick="AQ.copyMyGuildCode(true)" class="rpg-btn px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs">${t("guild.copyShare")}</button>
          </div>
        </div>
      </div>

      <!-- Add Friend Form -->
      <form onsubmit="AQ.submitGuildFriend(event)" class="rpg-sub p-3.5 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-bold text-sky-300">${t("guild.addFriendTitle")}</span>
          <button type="button" onclick="AQ.addSampleFriend()" class="rpg-btn px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] text-amber-200 font-bold">${t("guild.addSampleBtn")}</button>
        </div>
        <div class="flex flex-col sm:flex-row gap-2">
          <input id="friendGuildCodeInput" required placeholder="${t("guild.addFriendPh")}" class="flex-1 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs text-white" />
          <button type="submit" class="rpg-btn px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shrink-0">${t("guild.addFriendBtn")}</button>
        </div>
      </form>
    </div>

    <!-- Guild Member Comparison Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      ${allMembers
        .map(
          (m) => `
        <div class="rpg-card p-4 space-y-2.5 ${m.isSelf ? "border-amber-400" : ""}">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="font-rpg text-base text-amber-300 font-bold">Lv.${m.lv}</span>
                <span class="text-sm font-bold text-white truncate">${esc(m.name)}</span>
                ${m.isSelf ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-bold">${t("guild.youBadge")}</span>` : ""}
              </div>
              <div class="text-[11px] text-amber-200/90 mt-0.5">${jobs[m.stage]} ・ 🗡️ ${equips[m.stage]}</div>
            </div>
            ${!m.isSelf ? `<button onclick="AQ.delGuildFriend(${m.idx})" class="text-slate-500 hover:text-rose-400 text-xs">✕</button>` : ""}
          </div>
          <div class="grid grid-cols-2 gap-2 text-center">
            <div class="rpg-sub p-2"><div class="text-[10px] text-slate-400">${t("guild.bestFloor")}</div><div class="font-rpg text-sm text-sky-300 font-bold">🏰 ${m.maxFloor}F</div></div>
            <div class="rpg-sub p-2"><div class="text-[10px] text-slate-400">${t("guild.trophies")}</div><div class="font-rpg text-sm text-amber-300 font-bold">🏆 ${m.trophies}</div></div>
            <div class="rpg-sub p-2"><div class="text-[10px] text-slate-400">${t("guild.saveRate")}</div><div class="font-rpg text-sm text-emerald-300 font-bold">${Number(m.savingsRate).toFixed(1)}%</div></div>
            <div class="rpg-sub p-2"><div class="text-[10px] text-slate-400">${t("guild.coverRate")}</div><div class="font-rpg text-sm text-violet-300 font-bold">${Number(m.coverRate).toFixed(1)}%</div></div>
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
      drawTavernScene(cv, allMembers, now);
      tavernRaf = requestAnimationFrame(loop);
    }
    tavernRaf = requestAnimationFrame(loop);
  }
}

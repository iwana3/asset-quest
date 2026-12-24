// =========================================================================
// GAME DATA (SPELLS, PASSIVES, 16 MONSTERS + EVOLUTIONS, EGGS, RELICS,
// ETF PRESETS, FALLBACK MARKET DATA, TROPHIES, CATEGORIES, QUICK PRESETS)
// =========================================================================

export const HERO_SPELLS = [
  {
    id: "frugal_slash", req: 0, mp: 20, icon: "🗡️", color: "#38bdf8",
    name: { ja: "節約スラッシュ", th: "ฟันประหยัด", en: "Frugal Slash" },
    desc: { ja: "敵に2.3倍斬撃ダメージ", th: "ดาเมจฟัน 2.3 เท่า", en: "2.3x slash damage" }
  },
  {
    id: "div_heal", req: 500000, mp: 30, icon: "💚", color: "#34d399",
    name: { ja: "配当ヒール", th: "ฮีลปันผล", en: "Dividend Heal" },
    desc: { ja: "パーティHPを35%回復", th: "ฟื้น HP ทีม 35%", en: "Heal Party HP 35%" }
  },
  {
    id: "dca_barrier", req: 2000000, mp: 35, icon: "🛡️", color: "#60a5fa",
    name: { ja: "積立バリア", th: "เกราะออมต่อเนื่อง", en: "DCA Barrier" },
    desc: { ja: "最大HP35%のシールド展開", th: "เกราะ 35% Max HP", en: "Gain 35% Max HP Shield" }
  },
  {
    id: "dip_meteor", req: 5000000, mp: 50, icon: "☄️", color: "#f97316",
    name: { ja: "暴落買いメテオ", th: "อุกกาบาตช้อนซื้อ", en: "Crash-Buy Meteor" },
    desc: { ja: "隕石落下3.8倍（ピンチ時5.2倍）", th: "อุกกาบาต 3.8x (5.2x เมื่อ HP ต่ำ)", en: "3.8x meteor (5.2x if low HP)" }
  },
  {
    id: "compound_burst", req: 10000000, mp: 65, icon: "⚡", color: "#fbbf24",
    name: { ja: "複利バースト", th: "ระเบิดดอกเบี้ยทบต้น", en: "Compound Burst" },
    desc: { ja: "4.5倍雷撃＆10秒ATK+40%", th: "สายฟ้า 4.5x & ATK+40% 10วิ", en: "4.5x burst & +40% ATK (10s)" }
  },
  {
    id: "fire_ultima", req: 20000000, mp: 85, icon: "🌟", color: "#fde047",
    name: { ja: "経済的自由・アルテマ", th: "อัลติมาอิสรภาพการเงิน", en: "FIRE Ultima" },
    desc: { ja: "黄金ビーム7倍超ダメージ＋HP50%回復", th: "ลำแสงทอง 7x + ฟื้น HP 50%", en: "7x golden beam + 50% heal" }
  }
];

export const HERO_PASSIVES = [
  {
    id: "emg_shield", req: 1000000, icon: "🔰",
    name: { ja: "防衛資金バリア", th: "เกราะเงินสำรอง", en: "Emergency Shield" },
    desc: { ja: "フロア開始時にHP20%シールド", th: "เกราะ 20% HP ทุกชั้น", en: "20% HP Shield each floor" }
  },
  {
    id: "comp_wind", req: 3000000, icon: "🌪️",
    name: { ja: "複利の追い風", th: "ลมส่งดอกเบี้ยทบต้น", en: "Compound Tailwind" },
    desc: { ja: "攻撃速度 +15%", th: "ความเร็วโจมตี +15%", en: "Attack Speed +15%" }
  },
  {
    id: "div_ward", req: 5000000, icon: "⚖️",
    name: { ja: "分散投資の加護", th: "พรกระจายความเสี่ยง", en: "Diversification Ward" },
    desc: { ja: "被ダメージ常時 -15%", th: "ลดดาเมจที่ได้รับ -15%", en: "Damage Taken -15%" }
  },
  {
    id: "upper_aura", req: 10000000, icon: "👑",
    name: { ja: "アッパーマスオーラ", th: "ออร่ามั่งคั่ง", en: "Upper Mass Aura" },
    desc: { ja: "クリティカル率 +20% / G +25%", th: "คริติคอล +20% / โกลด์ +25%", en: "Crit +20% / Gold +25%" }
  },
  {
    id: "fire_wings", req: 30000000, icon: "🕊️",
    name: { ja: "経済的自由の翼", th: "ปีกแห่งอิสรภาพ", en: "FIRE Wings" },
    desc: { ja: "1探索1回自動復活＆MP回復UP", th: "คืนชีพอัตโนมัติ 1 ครั้ง & ฟื้น MP ไว", en: "Auto-revive 1x & faster MP" }
  }
];

export const RARITY_ORDER = ["C", "R", "E", "L", "M"];

export const RARITY_META = {
  C: { label: "C", cls: "bg-slate-700 text-slate-200 border-slate-500" },
  R: { label: "R", cls: "bg-sky-900/80 text-sky-300 border-sky-400" },
  E: { label: "E", cls: "bg-violet-900/80 text-violet-300 border-violet-400" },
  L: { label: "L", cls: "bg-amber-900/80 text-amber-300 border-amber-400" },
  M: { label: "MYTH", cls: "bg-gradient-to-r from-amber-500 via-pink-500 to-cyan-400 text-slate-950 border-amber-200" }
};

export const EVO_THRESHOLDS = [3, 6];

export const MONSTERS = [
  {
    id: "m1", r: "C", shape: "slime", proj: "leaf", c1: "#22c55e", c2: "#86efac", ec1: "#10b981", ec2: "#fef08a",
    hp: 65, atk: 13,
    name: { ja: "複利スライム", th: "สไลม์ทบต้น", en: "Compound Slime" },
    lore: { ja: "毎日少しずつ膨らむ愛嬌たっぷりのスライム。時間こそ最大の武器。", th: "สไลม์ที่ค่อยๆ โตขึ้นทุกวันด้วยพลังดอกเบี้ยทบต้น", en: "A cheerful slime that grows exponentially with time." }
  },
  {
    id: "m2", r: "C", shape: "shiba", proj: "coin", c1: "#f59e0b", c2: "#fef3c7", ec1: "#fb923c", ec2: "#fde047",
    hp: 70, atk: 14,
    name: { ja: "節約シバイヌ", th: "ชิบะประหยัด", en: "Frugal Shiba" },
    lore: { ja: "ムダ遣いの匂いを嗅ぎ分けて守ってくれる忠犬。", th: "สุนัขผู้ซื่อสัตย์ที่คอยดมกลิ่นและป้องกันการใช้จ่ายฟุ่มเฟือย", en: "A loyal pup that sniffs out unnecessary expenses." }
  },
  {
    id: "m3", r: "C", shape: "slime", proj: "frost", c1: "#38bdf8", c2: "#bae6fd", ec1: "#0284c7", ec2: "#e0f2fe",
    hp: 60, atk: 15,
    name: { ja: "つみたてスライム", th: "สไลม์ออมทรัพย์", en: "DCA Slime" },
    lore: { ja: "相場が上がっても下がっても同じリズムで跳ね続ける。", th: "กระโดดเก็บออมอย่างสม่ำเสมอไม่ว่าตลาดจะขึ้นหรือลง", en: "Bounces steadily every month regardless of market swings." }
  },
  {
    id: "m11", r: "C", shape: "bat", proj: "coin", c1: "#34d399", c2: "#fef08a", ec1: "#059669", ec2: "#fde047",
    hp: 58, atk: 16,
    name: { ja: "ポイ活コウモリ", th: "ค้างคาวเก็บแต้ม", en: "Point Bat" },
    lore: { ja: "夜の街からポイントやキャッシュバックを器用に拾い集める。", th: "เก็บสะสมแต้มและแคชแบ็กอย่างคล่องแคล่วในยามค่ำคืน", en: "Swoops in to collect cashback and reward points." }
  },
  {
    id: "m12", r: "C", shape: "turtle", proj: "leaf", c1: "#14b8a6", c2: "#fde047", ec1: "#0d9488", ec2: "#fef08a",
    hp: 82, atk: 11,
    name: { ja: "小銭カメ", th: "เต่าเหรียญทอง", en: "Penny Turtle" },
    lore: { ja: "一歩は遅いが決して後退しない堅実派。甲羅は金貨でできている。", th: "เดินช้าแต่มั่นคง ไม่เคยถอยหลัง กระดองทำจากเหรียญทอง", en: "Slow and steady, carrying a shell forged from saved coins." }
  },
  {
    id: "m4", r: "R", shape: "owl", proj: "star", c1: "#a78bfa", c2: "#ede9fe", ec1: "#7c3aed", ec2: "#fde047",
    hp: 95, atk: 24,
    name: { ja: "配当フクロウ", th: "นกฮูกปันผล", en: "Dividend Owl" },
    lore: { ja: "四半期ごとに必ず黄金の羽（分配金）を届けてくれる賢者。", th: "นกฮูกนักปราชญ์ที่นำขนนกทองคำมามอบให้ทุกไตรมาส", en: "A wise owl that delivers golden feathers every quarter." }
  },
  {
    id: "m5", r: "R", shape: "fox", proj: "coin", c1: "#fb923c", c2: "#ffedd5", ec1: "#ea580c", ec2: "#fef08a",
    hp: 90, atk: 26,
    name: { ja: "黄金キツネ", th: "จิ้งจอกทองคำ", en: "Golden Fox" },
    lore: { ja: "割安な高配当銘柄を瞬時に見抜く鋭い眼を持つ。", th: "มีสายตาเฉียบคมมองหาหุ้นปันผลราคาถูกได้ทันที", en: "Possesses sharp eyes for undervalued dividend gems." }
  },
  {
    id: "m6", r: "R", shape: "golem", proj: "frost", c1: "#64748b", c2: "#38bdf8", ec1: "#334155", ec2: "#7dd3fc",
    hp: 135, atk: 20,
    name: { ja: "防衛ゴーレム", th: "โกเลมเงินสำรอง", en: "Defense Golem" },
    lore: { ja: "生活防衛資金の結晶。どんな暴落や急な出費も正面から受け止める。", th: "ผลึกแห่งเงินสำรองฉุกเฉิน รับมือทุกวิกฤตได้สบาย", en: "Forged from emergency funds to tank any financial shock." }
  },
  {
    id: "m13", r: "R", shape: "penguin", proj: "frost", c1: "#0ea5e9", c2: "#f8fafc", ec1: "#0284c7", ec2: "#fde047",
    hp: 105, atk: 23,
    name: { ja: "ふるさとペンギン", th: "เพนกวินลดภาษี", en: "Tax-Savvy Penguin" },
    lore: { ja: "返礼品の特産グルメを運びながら税金モンスターを凍らせる。", th: "ช่วยลดหย่อนภาษีพร้อมนำของอร่อยประจำถิ่นกลับมา", en: "Freezes tax monsters while carrying hometown gifts." }
  },
  {
    id: "m14", r: "R", shape: "wolf", proj: "star", c1: "#818cf8", c2: "#e0e7ff", ec1: "#4f46e5", ec2: "#38bdf8",
    hp: 100, atk: 28,
    name: { ja: "リバランスウルフ", th: "หมาป่ารีบาลานซ์", en: "Rebalance Wolf" },
    lore: { ja: "崩れたポートフォリオ比率を素早い連撃で完璧に整える孤高の狼。", th: "หมาป่าผู้ปรับสมดุลพอร์ตการลงทุนได้อย่างแม่นยำ", en: "Swiftly restores portfolio balance with razor precision." }
  },
  {
    id: "m7", r: "E", shape: "unicorn", proj: "star", c1: "#e879f9", c2: "#fdf4ff", ec1: "#c026d3", ec2: "#fde047",
    hp: 155, atk: 40,
    name: { ja: "NISAユニコーン", th: "ยูนิคอร์น NISA", en: "NISA Unicorn" },
    lore: { ja: "非課税の聖なる角で税金20.315%の呪いを完全に浄化する。", th: "เขาอันศักดิ์สิทธิ์ช่วยลบล้างคำสาปภาษี 20.315% อย่างสมบูรณ์", en: "Purifies capital gains taxes with its tax-free horn." }
  },
  {
    id: "m8", r: "E", shape: "golem", proj: "leaf", c1: "#10b981", c2: "#6ee7b7", ec1: "#047857", ec2: "#fde047",
    hp: 180, atk: 36,
    name: { ja: "インデックス巨神", th: "ยักษ์อินเด็กซ์", en: "Index Titan" },
    lore: { ja: "世界経済の成長エネルギーをその身に宿す不動の巨神。", th: "ยักษ์ใหญ่ที่รวมพลังการเติบโตของเศรษฐกิจโลกไว้ในตัว", en: "A towering titan fueled by global economic growth." }
  },
  {
    id: "m15", r: "E", shape: "griffin", proj: "fire", c1: "#f59e0b", c2: "#fed7aa", ec1: "#d97706", ec2: "#38bdf8",
    hp: 165, atk: 44,
    name: { ja: "キャッシュフローグリフォン", th: "กริฟฟินกระแสเงินสด", en: "Cashflow Griffin" },
    lore: { ja: "労働収入と配当収入の二つの翼でインフレの嵐を駆け抜ける。", th: "โบยบินฝ่าพายุเงินเฟ้อด้วยปีกแห่งรายได้และเงินปันผล", en: "Soars above inflation storms on twin wings of cashflow." }
  },
  {
    id: "m9", r: "L", shape: "phoenix", proj: "fire", c1: "#ef4444", c2: "#fde047", ec1: "#dc2626", ec2: "#ffffff",
    hp: 240, atk: 62,
    name: { ja: "増配フェニックス", th: "ฟีนิกซ์ปันผลโต", en: "Dividend Phoenix" },
    lore: { ja: "暴落の灰から何度でも蘇り、毎年の配当をさらに大きく輝かせる不死鳥。", th: "ฟื้นคืนชีพจากทุกวิกฤตตลาดพร้อมเพิ่มเงินปันผลให้สูงขึ้นทุกปี", en: "Rises from every crash with even higher dividend payouts." }
  },
  {
    id: "m10", r: "L", shape: "dragon", proj: "star", c1: "#f59e0b", c2: "#fef08a", ec1: "#b45309", ec2: "#38bdf8",
    hp: 280, atk: 58,
    name: { ja: "オルカンドラゴン", th: "มังกรกองทุนโลก", en: "All-Country Dragon" },
    lore: { ja: "全世界数千社の力を統べる黄金竜。長期保有する者に無敵の加護を授ける。", th: "มังกรทองผู้ครองพลังหุ้นทั่วโลก มอบพรแก่ผู้ถือครองระยะยาว", en: "Sovereign dragon commanding thousands of global companies." }
  },
  {
    id: "m16", r: "L", shape: "pegasus", proj: "star", c1: "#38bdf8", c2: "#fde047", ec1: "#0284c7", ec2: "#f472b6",
    hp: 255, atk: 64,
    name: { ja: "サイドFIREペガサス", th: "เปกาซัส Side FIRE", en: "Side-FIRE Pegasus" },
    lore: { ja: "好きな仕事と自由な時間を両立する者だけが騎乗できる伝説の天馬。", th: "ม้าบินในตำนานสำหรับผู้ที่สมดุลระหว่างงานที่รักและเวลาอิสระ", en: "A celestial steed ridden by masters of work-life freedom." }
  }
];

export const EGGS = [
  { id: "normal", cost: 100, icon: "🥚", rates: { C: 0.72, R: 0.28, E: 0, L: 0 }, name: { ja: "ノーマルエッグ", th: "ไข่ธรรมดา", en: "Normal Egg" } },
  { id: "rare", cost: 500, icon: "🔵", rates: { C: 0.18, R: 0.64, E: 0.18, L: 0 }, name: { ja: "レアエッグ", th: "ไข่แรร์", en: "Rare Egg" } },
  { id: "epic", cost: 1500, icon: "🟣", rates: { C: 0, R: 0.22, E: 0.65, L: 0.13 }, name: { ja: "エピックエッグ", th: "ไข่เอพิค", en: "Epic Egg" } },
  { id: "legend", cost: 5000, icon: "🌟", rates: { C: 0, R: 0, E: 0.35, L: 0.65 }, name: { ja: "伝説のFIREエッグ", th: "ไข่ FIRE ในตำนาน", en: "Legendary FIRE Egg" } }
];

export const ROGUE_CARDS = [
  { id: "c_spd", r: "R", icon: "⚔️", name: { ja: "複利の連撃", th: "โจมตีต่อเนื่อง", en: "Compound Strikes" }, desc: { ja: "攻撃速度 +25%", th: "ความเร็วโจมตี +25%", en: "Attack Speed +25%" } },
  { id: "c_thun", r: "E", icon: "⚡", name: { ja: "配当サンダー", th: "สายฟ้าปันผล", en: "Dividend Thunder" }, desc: { ja: "3秒ごとに天空から雷撃", th: "ฟ้าผ่าจากฟ้าทุก 3 วิ", en: "Sky lightning every 3s" } },
  { id: "c_def", r: "C", icon: "🛡️", name: { ja: "分散バリア", th: "เกราะกระจายเสี่ยง", en: "Diversify Barrier" }, desc: { ja: "被ダメージ -20%", th: "ลดดาเมจ -20%", en: "Damage Taken -20%" } },
  { id: "c_crit", r: "R", icon: "🔥", name: { ja: "急所の一撃", th: "คริติคอลแม่นยำ", en: "Critical Strike" }, desc: { ja: "クリティカル率 +20%", th: "คริติคอล +20%", en: "Crit Chance +20%" } },
  { id: "c_vamp", r: "E", icon: "🩸", name: { ja: "吸血の恩恵", th: "ดูดเลือด", en: "Vampiric Yield" }, desc: { ja: "攻撃ごとにHP5%回復", th: "ฟื้น HP 5% ทุกการโจมตี", en: "Heal 5% HP on hit" } },
  { id: "c_mp", r: "R", icon: "💧", name: { ja: "MP高速回復", th: "ฟื้น MP รวดเร็ว", en: "Rapid MP Flow" }, desc: { ja: "MP回復速度 +45%", th: "ฟื้น MP ไวขึ้น 45%", en: "MP Regen +45%" } },
  { id: "c_giant", r: "L", icon: "👑", name: { ja: "巨大化オーラ", th: "ออร่ามหาพลัง", en: "Titan Aura" }, desc: { ja: "ATK+30% & 最大HP+30%回復", th: "ATK+30% & Max HP+30%", en: "ATK+30% & Max HP+30%" } }
];

export const HERO_STAGE_THRESHOLDS = [0, 1000000, 5000000, 10000000, 30000000, 50000000];

// =========================================================================
// FROST FIRE SURVIVAL CITY BUILDER DATA (4 ZONES, 12 FACILITIES, 6 LAWS)
// =========================================================================
export const TOWN_AREAS = [
  {
    id: "cove",
    icon: "🔥",
    reqAssets: 0,
    reqDiv: 0,
    name: { ja: "炉心サバイバル区（第1圏）", th: "เขตเตาปฏิกรณ์ (วงใน)", en: "Core Generator Zone" },
    desc: { ja: "極寒の貧乏スタート地点。まずは炉を焚き、食料と断熱を確保しよう", th: "จุดเริ่มต้นท่ามกลางหิมะ จุดเตาให้ความร้อนและหาเสบียงก่อน!", en: "Freezing humble start. Fire up the generator & secure shelter!" }
  },
  {
    id: "hill",
    icon: "⚙️",
    reqAssets: 3000000,
    reqDiv: 10000,
    name: { ja: "スチーム居住区（第2圏）", th: "เขตที่พักไอน้ำ (วงที่ 2)", en: "Steam Living Ring" },
    desc: { ja: "総資産300万円 または 月間配当1万円で除雪・解放される居住＆研究エリア", th: "ปลดล็อกเมื่อสินทรัพย์ ≥ 3 ล้าน หรือ ปันผล ≥ 1 หมื่น/ด.", en: "Unlocks at ¥3M assets or ¥10k/mo dividends" }
  },
  {
    id: "harbor",
    icon: "🚢",
    reqAssets: 10000000,
    reqDiv: 50000,
    name: { ja: "砕氷ロジスティクス区（第3圏）", th: "เขตท่าเรือตัดน้ำแข็ง (วงที่ 3)", en: "Icebreaker Logistics Ring" },
    desc: { ja: "総資産1,000万円 または 月間配当5万円で開かれる補給＆観測拠点", th: "ปลดล็อกเมื่อสินทรัพย์ ≥ 10 ล้าน หรือ ปันผล ≥ 5 หมื่น/ด.", en: "Unlocks at ¥10M assets or ¥50k/mo dividends" }
  },
  {
    id: "cape",
    icon: "☀️",
    reqAssets: 30000000,
    reqDiv: 150000,
    name: { ja: "永遠の春・シタデル区（最外圏）", th: "เขตป้อมปราการฤดูใบไม้ผลิ", en: "Eternal Spring Citadel" },
    desc: { ja: "総資産3,000万円 または 月間配当15万円で氷河期を克服する究極エリア", th: "ปลดล็อกเมื่อสินทรัพย์ ≥ 30 ล้าน หรือ ปันผล ≥ 1.5 แสน/ด.", en: "Unlocks at ¥30M assets or ¥150k/mo dividends" }
  }
];

export const TOWN_BUILDINGS = [
  {
    id: "home", area: "cove", icon: "🔥", baseCost: 120, score: 22, pop: 2, heat: 8, hope: 5,
    name: { ja: "中央ジェネレーター（配当炉心）", th: "เตาปฏิกรณ์กลาง (แกนปันผล)", en: "Central Generator Core" },
    desc: { ja: "街の心臓部！強化するほどヒートゾーンが広がり極寒を吹き飛ばす", th: "หัวใจของเมือง! ยิ่งอัปเกรด วงความร้อนยิ่งขยายละลายหิมะได้ไกลขึ้น", en: "Heart of the city! Expands the radiant Heat Zone as it upgrades" },
    tiers: {
      ja: ["ドラム缶ストーブ", "蒸気ボイラー炉", "タービン配当炉", "プラズマ熱核炉", "太陽のコア・シタデル"],
      th: ["เตาถังน้ำมันเก่า", "เตาต้มไอน้ำ", "เตากังหันปันผล", "เตาพลาสมาความร้อนสูง", "แกนสุริยะซิทาเดล"],
      en: ["Barrel Stove", "Steam Boiler", "Turbine Core", "Plasma Reactor", "Solar Core Citadel"]
    }
  },
  {
    id: "cafe", area: "cove", icon: "🍲", baseCost: 150, score: 16, pop: 2, heat: 3, hope: 6,
    name: { ja: "ホットスープ炊き出し＆カフェ", th: "โรงครัวซุปร้อน & คาเฟ่", en: "Hot Soup Mess & Cafe" },
    desc: { ja: "温かいスープと配当コーヒーで市民の不満を抑え、希望を高める", th: "เสิร์ฟซุปร้อนและกาแฟอุ่นๆ ลดความไม่พอใจและเพิ่มความหวัง", en: "Warm soup & dividend coffee that soothe discontent and lift hope" },
    tiers: {
      ja: ["炊き出しテント", "鉄板ホットスタンド", "蒸気ダイナー", "暖炉ビストロ", "黄金グランドカフェ"],
      th: ["เต็นท์แจกซุป", "ร้านซุปเหล็ก", "ไดเนอร์ไอน้ำ", "บิสโทรเตาผิง", "แกรนด์คาเฟ่ทองคำ"],
      en: ["Soup Tent", "Steel Diner", "Steam Bistro", "Hearth Tavern", "Grand Warmth Cafe"]
    }
  },
  {
    id: "farm", area: "cove", icon: "🌿", baseCost: 160, score: 16, pop: 2, heat: 2, hope: 4,
    name: { ja: "スチーム温室ドーム", th: "โดมเรือนกระจกไอน้ำ", en: "Steam Hothouse Dome" },
    desc: { ja: "蒸気の熱で極寒でも新鮮な食料を自給自足するガラス温室", th: "ปลูกผักผลไม้สดท่ามกลางพายุหิมะด้วยระบบไอน้ำอุ่น", en: "Pressurized glass greenhouse growing fresh crops in sub-zero snow" },
    tiers: {
      ja: ["ビニール栽培小屋", "蒸気フレーム温室", "ガラスドーム農園", "水耕バイオ温室", "常春の楽園バイオーム"],
      th: ["โรงปลูกพลาสติก", "เรือนกระจกไอน้ำ", "ฟาร์มโดมแก้ว", "ไบโอไฮโดรโปนิกส์", "ไบโอมฤดูใบไม้ผลิ"],
      en: ["Tarp Plot", "Steam Frame", "Glass Hothouse", "Bio Hydroponics", "Perpetual Spring Dome"]
    }
  },
  {
    id: "park", area: "hill", icon: "⛺", baseCost: 240, score: 24, pop: 4, heat: 4, hope: 5,
    name: { ja: "断熱ドーム住宅区", th: "ย่านโดมที่พักกันหนาว", en: "Insulated Dome Housing" },
    desc: { ja: "吹雪を完全にシャットアウトするカラフルで頑丈なスチーム住宅", th: "บ้านโดมสีสันสดใสกันลมหนาว เพิ่มประชากรและความอบอุ่น", en: "Vibrant heavy-insulated modular shelters protecting citizens from blizzards" },
    tiers: {
      ja: ["防寒テント村", "断熱バンカーハウス", "スチームテラス住宅", "暖房アーチ居住区", "極楽サーマルビレッジ"],
      th: ["หมู่บ้านเต็นท์กันหนาว", "บ้านบังเกอร์", "บ้านไอน้ำ", "ย่านที่พักระบบอุ่น", "หมู่บ้านสวรรค์อุ่นสบาย"],
      en: ["Frost Tents", "Bunker Cabins", "Steam Terraces", "Thermal Arches", "Haven District"]
    }
  },
  {
    id: "onsen", area: "hill", icon: "♨️", baseCost: 320, score: 30, pop: 3, heat: 6, hope: 8,
    name: { ja: "地熱スチーム大浴場", th: "โรงอาบน้ำพุร้อนไอน้ำ", en: "Geothermal Steam Bath" },
    desc: { ja: "地下マグマの熱を汲み上げる大浴場！体感温度と希望が大幅UP", th: "ดึงความร้อนใต้พิภพมาทำออนเซ็น เพิ่มความอบอุ่นและความหวังมหาศาล!", en: "Taps volcanic heat underground—massive temperature & hope boost!" },
    tiers: {
      ja: ["露天の湯だまり", "蒸気ひのき風呂", "大浴場ボイラー館", "極上スチームスパ", "黄金インフィニティ湯殿"],
      th: ["บ่อน้ำร้อนธรรมชาติ", "บ่อไม้ไอน้ำ", "โรงอาบน้ำบอยเลอร์", "สปาไอน้ำสุดหรู", "มหาวิหารออนเซ็นทองคำ"],
      en: ["Hot Spring Pit", "Steam Tub", "Boiler Bathhouse", "Grand Steam Spa", "Golden Thermal Palace"]
    }
  },
  {
    id: "library", area: "hill", icon: "⚙️", baseCost: 280, score: 26, pop: 2, heat: 2, hope: 5,
    name: { ja: "蒸気工学＆投資研究所", th: "สถาบันวิจัยไอน้ำและการลงทุน", en: "Steam Tech & Yield Lab" },
    desc: { ja: "高効率タービンと資産運用を研究し、街の生産力を引き上げる", th: "วิจัยเทคโนโลยีไอน้ำและพอร์ตปันผล เพิ่มประสิทธิภาพทั้งเมือง", en: "Researches high-yield turbines & compounding tech for the city" },
    tiers: {
      ja: ["小さな作業小屋", "歯車ワークショップ", "スチーム工学ラボ", "配当アルゴリズム局", "未来叡智アカデミー"],
      th: ["โรงช่างเล็ก", "เวิร์กชอปเฟือง", "แล็บวิศวกรรมไอน้ำ", "ศูนย์อัลกอริทึมปันผล", "สถาบันปัญญาแห่งอนาคต"],
      en: ["Tool Shed", "Gear Workshop", "Steam Lab", "Yield Institute", "Future Academy"]
    }
  },
  {
    id: "bakery", area: "harbor", icon: "🥖", baseCost: 380, score: 32, pop: 3, heat: 4, hope: 6,
    name: { ja: "蒸気オーブン食料工場", th: "โรงอบขนมปังพลังไอน้ำ", en: "Steam Oven Bakery Works" },
    desc: { ja: "巨大な蒸気窯で焼きたてパンを量産！街中に甘い香りと活気が広がる", th: "อบขนมปังร้อนๆ ด้วยเตาไอน้ำยักษ์ สร้างรอยยิ้มและพลังงานให้ชาวเมือง", en: "Giant steam kilns baking warm loaves—filling the frost with joy" },
    tiers: {
      ja: ["小型オーブン小屋", "レンガ蒸気窯", "自動ベーカリー工場", "グルメ配給プラント", "王立スチームマルシェ"],
      th: ["เตาอบเล็ก", "เตาอิฐไอน้ำ", "โรงงานเบเกอรี่อัตโนมัติ", "โรงงานอาหารอุ่น", "ตลาดไอน้ำระดับหรู"],
      en: ["Small Kiln", "Brick Steam Oven", "Auto Bakery", "Warm Provisions Plant", "Grand Steam Market"]
    }
  },
  {
    id: "harbor", area: "harbor", icon: "🚢", baseCost: 480, score: 40, pop: 4, heat: 3, hope: 5,
    name: { ja: "砕氷貿易ドック", th: "ท่าเรือตัดน้ำแข็งการค้า", en: "Icebreaker Trade Dock" },
    desc: { ja: "ビビッドな大型砕氷船が物資と配当資源を運んでくる戦略港！", th: "เรือตัดน้ำแข็งลำยักษ์นำเข้าเสบียงและทรัพยากรปันผลสู่เมือง!", en: "Vivid heavy icebreakers hauling dividend supplies across frozen seas!" },
    tiers: {
      ja: ["氷上の小型桟橋", "蒸気タグボート港", "砕氷補給ドック", "大型貿易ターミナル", "黄金オーシャンポート"],
      th: ["ท่าไม้บนน้ำแข็ง", "ท่าเรือลากจูง", "อู่เรือตัดน้ำแข็ง", "เทอร์มินัลการค้า", "ท่าเรือทองคำระดับโลก"],
      en: ["Ice Pier", "Steam Tug Dock", "Icebreaker Bay", "Trade Terminal", "Golden Grand Port"]
    }
  },
  {
    id: "lighthouse", area: "harbor", icon: "📡", baseCost: 440, score: 36, pop: 2, heat: 3, hope: 9,
    name: { ja: "希望のサーチライト塔", th: "หอคอยไฟฉายแห่งความหวัง", en: "Beacon Watchtower" },
    desc: { ja: "猛吹雪を貫く黄金の光線で迷える人々を導き、希望を大きく高める", th: "ส่องลำแสงสีทองทะลุพายุหิมะ นำทางผู้คนและเติมความหวังเต็มเปี่ยม", en: "Pierces blizzards with a golden searchlight, rallying city hope" },
    tiers: {
      ja: ["木製見張り台", "鉄骨サーチライト", "赤白スチーム灯台", "オーロラ観測タワー", "希望のグランドビーコン"],
      th: ["หอสังเกตการณ์ไม้", "หอไฟฉายเหล็ก", "ประภาคารไอน้ำ", "หอสังเกตแสงเหนือ", "มหาหอคอยแห่งความหวัง"],
      en: ["Timber Lookout", "Steel Searchlight", "Steam Lighthouse", "Aurora Spire", "Grand Hope Beacon"]
    }
  },
  {
    id: "resort", area: "cape", icon: "🏢", baseCost: 680, score: 54, pop: 6, heat: 7, hope: 8,
    name: { ja: "温水スカイタワー居住棟", th: "ตึกสกายทาวเวอร์ระบบน้ำอุ่น", en: "Thermal Sky Tower" },
    desc: { ja: "全館セントラルヒーティング完備の超高層ビビッド・レジデンス", th: "คอนโดสูงระบบทำความร้อนทั้งอาคาร สะดวกสบายแม้นอกหน้าต่างมีพายุ", en: "High-rise vivid residence with full central thermal heating" },
    tiers: {
      ja: ["鉄骨アパートメント", "スチームマンション", "温水リゾートタワー", "スカイガラス居住棟", "極上グランドタワー"],
      th: ["อพาร์ตเมนต์เหล็ก", "แมนชั่นไอน้ำ", "รีสอร์ตทาวเวอร์", "สกายทาวเวอร์กระจก", "แกรนด์ทาวเวอร์หรู"],
      en: ["Steel Block", "Steam Flats", "Thermal Tower", "Sky Glass Residence", "Grand Oasis Tower"]
    }
  },
  {
    id: "tower", area: "cape", icon: "⚡", baseCost: 850, score: 70, pop: 4, heat: 12, hope: 10,
    name: { ja: "巨大サーマル放熱タワー", th: "หอคอยกระจายความร้อนยักษ์", en: "Mega Thermal Spire" },
    desc: { ja: "配当エネルギーを街全体へ放熱し、オーロラ夜空に祝賀花火を打ち上げる！", th: "กระจายพลังความร้อนทั่วเมือง พร้อมจุดพลุเฉลิมฉลองท่ามกลางแสงเหนือ!", en: "Radiates dividend heat city-wide & launches celebratory aurora fireworks!" },
    tiers: {
      ja: ["補助ボイラー塔", "高圧スチーム塔", "黄金サーマルタワー", "プラズマ放熱スパイア", "伝説のFIREサンタワー"],
      th: ["หอบอยเลอร์เสริม", "หอไอน้ำแรงดันสูง", "หอความร้อนทองคำ", "หอพลาสมา", "หอคอยสุริยะ FIRE"],
      en: ["Relay Boiler", "High-Pressure Spire", "Gold Thermal Tower", "Plasma Radiator", "Legendary Sun Spire"]
    }
  },
  {
    id: "villa", area: "cape", icon: "☀️", baseCost: 1100, score: 95, pop: 5, heat: 16, hope: 15,
    extraReqAssets: 50000000, extraReqDiv: 300000,
    name: { ja: "永遠の春・サンシャインドーム", th: "โดมสุริยะฤดูใบไม้ผลินิรันดร์", en: "Eternal Sunshine Dome" },
    desc: { ja: "総資産5,000万円または月間配当30万円で解放！氷河期を完全に克服する究極の楽園ドーム！", th: "ปลดล็อกเมื่อสินทรัพย์ ≥ 50 ล้าน หรือ ปันผล ≥ 3 แสน/ด. พิชิตยุคน้ำแข็งอย่างสมบูรณ์!", en: "Unlocked at ¥50M assets or ¥300k/mo dividends—conquers the eternal frost forever!" },
    tiers: {
      ja: ["試作サンシェード", "ソーラーグラスドーム", "常春パレスドーム", "天空インフィニティ庭園", "完全FIREユートピア"],
      th: ["โดมต้นแบบ", "โดมกระจกสุริยะ", "วังฤดูใบไม้ผลิ", "สวนลอยฟ้า", "ยูโทเปีย FIRE สมบูรณ์แบบ"],
      en: ["Solar Canopy", "Crystal Sun Dome", "Spring Palace Dome", "Sky Utopia Garden", "Absolute FIRE Eden"]
    }
  }
];

export const TOWN_DECOS = [
  {
    id: "path", icon: "🛤️", cost: 20, score: 3, heat: 1,
    name: { ja: "加熱スチーム舗装路", th: "ถนนไอน้ำละลายหิมะ", en: "Heated Steam Road" },
    desc: { ja: "配管が通った雪を溶かす鉄板＆石畳の道（+1℃）", th: "ถนนท่อไอน้ำละลายหิมะเชื่อมทั่วเมือง (+1℃)", en: "Pipe-heated steel walkway melting snow (+1°C)" }
  },
  {
    id: "palm", icon: "🔥", cost: 35, score: 5, heat: 3,
    name: { ja: "街角スチームヒーター", th: "ฮีตเตอร์ไอน้ำริมทาง", en: "Street Steam Hub" },
    desc: { ja: "周囲を赤々と照らし街を暖める小型ボイラー（+3℃）", th: "เตาให้ความร้อนขนาดเล็กช่วยเพิ่มอุณหภูมิเมือง (+3℃)", en: "Compact glowing brass heater warming nearby blocks (+3°C)" }
  },
  {
    id: "flower", icon: "🌲", cost: 45, score: 7, heat: 1,
    name: { ja: "雪国のモミの木＆ランタン", th: "ต้นสนหิมะ & โคมไฟอุ่น", en: "Frost Pine & Lanterns" },
    desc: { ja: "温かいランタンが灯る希望のシンボル並木（希望UP）", th: "ต้นสนประดับโคมไฟสีทอง เติมความหวังให้ชาวเมือง", en: "Snow-dusted evergreen hung with warm hopeful lanterns" }
  },
  {
    id: "pond", icon: "♨️", cost: 75, score: 12, heat: 4,
    name: { ja: "凍らない地熱湯池", th: "บ่อน้ำพุร้อนใต้พิภพ", en: "Geothermal Hot Pool" },
    desc: { ja: "エメラルドの湯気が立つ癒やしの地熱プール（+4℃）", th: "สระน้ำแร่สีมรกตมีไอน้ำลอยกรุ่น เพิ่มความอุ่น (+4℃)", en: "Steaming turquoise thermal pool (+4°C)" }
  }
];

export const TOWN_SYNERGIES = [
  {
    id: "slow_life", pair: ["home", "farm"], icon: "🌿", scoreBonus: 35, harvestPct: 15,
    name: { ja: "炉心直結・自給自足ライン", th: "สายส่งไอน้ำเรือนกระจก", en: "Core-Fed Hothouse Link" },
    desc: { ja: "中央ジェネレーター ＋ 温室ドームを隣接配置", th: "วางเตาปฏิกรณ์กลางติดกับโดมเรือนกระจก", en: "Place Central Generator next to Steam Hothouse" }
  },
  {
    id: "morning_st", pair: ["cafe", "bakery"], icon: "🥖", scoreBonus: 45, harvestPct: 20,
    name: { ja: "ポカポカ配給ストリート", th: "ถนนอาหารอุ่นใจ", en: "Warm Rations Boulevard" },
    desc: { ja: "ホットスープ＆カフェ ＋ 蒸気オーブン工場を隣接", th: "วางโรงครัวซุปร้อนติดกับโรงอบขนมปัง", en: "Place Hot Soup Cafe next to Steam Bakery" }
  },
  {
    id: "culture_park", pair: ["park", "library"], icon: "⚙️", scoreBonus: 55, harvestPct: 20,
    name: { ja: "断熱インテリジェンス区", th: "โซนที่พักและศูนย์วิจัย", en: "Insulated Tech District" },
    desc: { ja: "断熱ドーム住宅 ＋ 蒸気工学ラボを隣接", th: "วางโดมที่พักติดกับสถาบันวิจัยไอน้ำ", en: "Place Dome Housing next to Steam Tech Lab" }
  },
  {
    id: "marina_view", pair: ["harbor", "lighthouse"], icon: "🚢", scoreBonus: 75, harvestPct: 25,
    name: { ja: "極海・砕氷ロジスティクス網", th: "เครือข่ายท่าเรือตัดน้ำแข็ง", en: "Arctic Supply Lifeline" },
    desc: { ja: "砕氷貿易ドック ＋ 希望のサーチライト塔を隣接", th: "วางท่าเรือตัดน้ำแข็งติดกับหอคอยไฟฉาย", en: "Place Icebreaker Dock next to Beacon Tower" }
  },
  {
    id: "spa_resort", pair: ["onsen", "resort"], icon: "♨️", scoreBonus: 90, harvestPct: 30,
    name: { ja: "極上サーマル・レジデンス街", th: "ย่านสปาและตึกน้ำอุ่นหรู", en: "Grand Thermal Residence" },
    desc: { ja: "地熱スチーム大浴場 ＋ 温水スカイタワーを隣接", th: "วางโรงอาบน้ำพุร้อนติดกับสกายทาวเวอร์", en: "Place Geothermal Bath next to Sky Tower" }
  },
  {
    id: "fire_crown", pair: ["tower", "villa"], icon: "☀️", scoreBonus: 140, harvestPct: 40,
    name: { ja: "氷河期完全克服モニュメント", th: "อนุสรณ์พิชิตยุคน้ำแข็ง", en: "Frost-Breaker Utopia" },
    desc: { ja: "巨大サーマル塔 ＋ サンシャインドームを隣接", th: "วางหอคอยความร้อนยักษ์ติดกับโดมสุริยะ", en: "Place Mega Thermal Spire next to Sunshine Dome" }
  }
];

export const TOWN_LAWS = [
  {
    id: "law_soup", icon: "🍲", cost: 120, reqRank: 1,
    discountPct: 8, harvestPct: 0, heatBonus: 2, hopeBonus: 0, discontentMod: 0,
    name: { ja: "節約スープ配給法", th: "กฎหมายซุปประหยัดพลังงาน", en: "Frugal Soup Act" },
    desc: { ja: "ムダを削ぎ落とし全建設・開拓コスト常時 -8% ＆ +2℃", th: "ลดค่าก่อสร้างและบุกเบิกถาวร -8% และเพิ่มอุณหภูมิ +2℃", en: "Permanent -8% build & clear cost + 2°C warmth" }
  },
  {
    id: "law_shift", icon: "⚙️", cost: 200, reqRank: 2,
    discountPct: 0, harvestPct: 22, heatBonus: 0, hopeBonus: 2, discontentMod: 0,
    name: { ja: "自動積立＆高効率シフト法", th: "กฎหมายกะงานอัตโนมัติ", en: "Auto-DCA Efficiency Act" },
    desc: { ja: "蒸気タービンを最適化し、毎時の資源コイン収穫 +22%", th: "เพิ่มอัตราผลิตเหรียญทรัพยากรต่อชั่วโมง +22%", en: "Optimizes steam turbines for +22% hourly coin harvest" }
  },
  {
    id: "law_shelter", icon: "🛡️", cost: 280, reqRank: 3,
    discountPct: 0, harvestPct: 0, heatBonus: 7, hopeBonus: 4, discontentMod: -12,
    name: { ja: "生活防衛シェルター法", th: "กฎหมายหลุมหลบภัยฉุกเฉิน", en: "Emergency Buffer Law" },
    desc: { ja: "街の断熱を大幅強化！体感温度 +7℃・不満 -12%", th: "เสริมฉนวนทั้งเมือง! อุณหภูมิ +7℃ และลดความไม่พอใจ -12%", en: "Heavy city insulation: +7°C temperature & -12% discontent" }
  },
  {
    id: "law_cafe", icon: "☕", cost: 360, reqRank: 4,
    discountPct: 0, harvestPct: 12, heatBonus: 3, hopeBonus: 12, discontentMod: -8,
    name: { ja: "配当ホットドリンク配給法", th: "กฎหมายเครื่องดื่มอุ่นปันผล", en: "Dividend Warmth Decree" },
    desc: { ja: "市民へ温かい飲み物を毎日支給！希望 +12%・収穫 +12%", th: "แจกเครื่องดื่มอุ่นทุกวัน! ความหวัง +12% และผลิตเหรียญ +12%", en: "Daily warm drinks for all! +12% Hope & +12% Harvest" }
  },
  {
    id: "law_nisa", icon: "💎", cost: 480, reqRank: 5,
    discountPct: 12, harvestPct: 15, heatBonus: 2, hopeBonus: 6, discontentMod: -5,
    name: { ja: "非課税スチーム特区法", th: "กฎหมายเขตเศรษฐกิจปลอดภาษี", en: "Tax-Free Steam Zone" },
    desc: { ja: "特区認定で建設＆招待コストさらに -12%・収穫 +15%", th: "ลดค่าก่อสร้าง/เชิญเพิ่มอีก -12% และผลิตเหรียญ +15%", en: "Extra -12% build & invite cost + 15% harvest boost" }
  },
  {
    id: "law_festival", icon: "🎆", cost: 680, reqRank: 7,
    discountPct: 0, harvestPct: 30, heatBonus: 6, hopeBonus: 18, discontentMod: -15,
    name: { ja: "自由の灯火フェスティバル法", th: "กฎหมายเทศกาลแสงแห่งอิสรภาพ", en: "Beacon of Freedom Festival" },
    desc: { ja: "希望 +18%・収穫 +30%・+6℃！毎晩オーロラに花火が舞う！", th: "ความหวัง +18%・ผลิต +30%・+6℃ พร้อมจุดพลุเฉลิมฉลอง!", en: "+18% Hope, +30% Harvest, +6°C & nightly celebration fireworks!" }
  }
];

export const DAILY_ISLAND_WISHES = [
  {
    id: "daily_tx", icon: "📝", reward: 60, target: 1,
    title: { ja: "今日の家計簿を1件記帳しよう", th: "จดบัญชีรายรับ-รายจ่ายวันนี้ 1 รายการ", en: "Log 1 budget entry today" }
  },
  {
    id: "daily_greet", icon: "💬", reward: 50, target: 2,
    title: { ja: "島の住民・ペットを2回タップして交流しよう", th: "แตะคุยกับชาวเกาะหรือสัตว์เลี้ยง 2 ครั้ง", en: "Tap island residents or pets 2 times" }
  },
  {
    id: "daily_build", icon: "🏗️", reward: 80, target: 1,
    title: { ja: "施設を建設・強化、またはデコを1回配置しよう", th: "สร้าง/อัปเกรดอาคาร หรือวางของตกแต่ง 1 ครั้ง", en: "Build, upgrade, or place 1 decoration" }
  }
];

export const TOWN_RESIDENTS = [
  {
    id: "hero", icon: "🧑", cost: 0, kind: "hero", c1: "#fbbf24", c2: "#38bdf8",
    name: { ja: "あなた（島長）", th: "คุณ (เจ้าเมือง)", en: "You (Mayor)" },
    role: { ja: "FIREアイランド開拓者", th: "ผู้บุกเบิกเกาะ FIRE", en: "FIRE Island Pioneer" },
    lines: {
      ja: ["今日もコツコツ積立！理想の島に一歩近づいたね！", "配当がチャリンと増えるたび、潮風が気持ちいいなぁ〜", "自分の時間を自分で選べる暮らし、最高だ！"],
      th: ["ออมและลงทุนวันละนิด เข้าใกล้ชีวิต FIRE อีกก้าวแล้ว!", "ยิ่งเงินปันผลโต ลมทะเลก็ยิ่งเย็นสบาย!", "ชีวิตที่เลือกเวลาของตัวเองได้ ช่างวิเศษจริงๆ!"],
      en: ["Steady investing every day brings our dream island closer!", "Every dividend payout makes the ocean breeze sweeter!", "Owning your own time is the ultimate luxury!"]
    }
  },
  {
    id: "shiba", icon: "🐶", cost: 0, kind: "shiba", c1: "#f59e0b", c2: "#fef3c7",
    name: { ja: "ぽち（節約シバイヌ）", th: "โปจิ (ชิบะประหยัด)", en: "Pochi (Frugal Shiba)" },
    role: { ja: "ムダ遣い見守り犬", th: "น้องหมาเฝ้ากระเป๋าตังค์", en: "Budget Watchdog" },
    lines: {
      ja: ["ワン！今日も固定費チェックバッチリだワン！", "お散歩してたら海辺でコイン見つけたワン！🪙", "無理なく続けるのが一番長続きするワン！"],
      th: ["โฮ่ง! วันนี้คุมค่าใช้จ่ายได้เยี่ยมมากเลย!", "เดินเล่นริมหาดแล้วเจอเหรียญทองด้วยล่ะ โฮ่ง! 🪙", "ค่อยๆ ทำอย่างสม่ำเสมอคือดีที่สุด โฮ่ง!"],
      en: ["Woof! Great job keeping expenses in check today!", "Found a shiny coin while sniffing the beach! 🪙", "Slow and steady wins the FIRE race, woof!"]
    }
  },
  {
    id: "partner", icon: "💑", cost: 140, kind: "partner", c1: "#f472b6", c2: "#fde68a",
    name: { ja: "パートナー", th: "คู่ชีวิต", en: "Partner" },
    role: { ja: "一緒にFIREを目指す相棒", th: "คู่หูร่วมทางสู่ FIRE", en: "FIRE Journey Partner" },
    lines: {
      ja: ["ふたりで協力すると資産の増えるスピードが2倍だね✨", "今週末は海辺のカフェでのんびり作戦会議しよう！", "NISA枠も一緒にコツコツ埋めていこうね！"],
      th: ["พอช่วยกันสองคน สินทรัพย์โตไวขึ้นเป็นสองเท่าเลย✨", "สุดสัปดาห์นี้ไปนั่งคาเฟ่ริมทะเลวางแผนกันนะ!", "ค่อยๆ เติมโควตา NISA ไปด้วยกันนะ!"],
      en: ["Teaming up together doubles our momentum toward FIRE! ✨", "Let's plan our future over coffee at the seaside cafe!", "Step by step, we're building our dream life together!"]
    }
  },
  {
    id: "cat", icon: "🐱", cost: 160, kind: "cat", c1: "#fb923c", c2: "#ffffff",
    name: { ja: "みけ（配当三毛猫）", th: "มิเกะ (แมวสามสีปันผล)", en: "Mike (Dividend Cat)" },
    role: { ja: "ひなたぼっこ達人", th: "ผู้เชี่ยวชาญการอาบแดด", en: "Sunbathing Master" },
    lines: {
      ja: ["にゃ〜ん、寝てる間も配当が働いてくれるなんて最高にゃ…", "日向ぼっこしながら複利が育つのを待つにゃ〜", "暴落が来ても慌てず毛づくろいにゃ！"],
      th: ["เมี้ยว~ เงินปันผลทำงานให้ตอนเรานอนนี่มันฟินสุดๆ...", "นอนอาบแดดรอดอกเบี้ยทบต้นโตไปเรื่อยๆ เมี้ยว~", "ตลาดตกก็ไม่ต้องตกใจ ถือยาวสบายๆ เมี้ยว!"],
      en: ["Meow~ Earning dividends while napping in the sun is purrfect...", "Just lounging while compound interest does the heavy lifting~", "Market dip? Stay calm and groom your paws, meow!"]
    }
  },
  {
    id: "barista", icon: "☕", cost: 220, kind: "person", reqBld: "cafe", c1: "#92400e", c2: "#fef3c7",
    name: { ja: "ケンジ（バリスタ）", th: "เคนจิ (บาริสต้า)", en: "Kenji (Barista)" },
    role: { ja: "海辺カフェのマスター", th: "เจ้าของคาเฟ่ริมทะเล", en: "Seaside Cafe Master" },
    lines: {
      ja: ["挽きたての配当ブレンド、お待たせしました！☕", "月1万円の配当があれば毎日カフェが無料になりますよ！", "いい朝ですね、今日も素敵な一日を！"],
      th: ["กาแฟปันผลคั่วสดพร้อมเสิร์ฟแล้วครับ! ☕", "แค่มีปันผลเดือนละหมื่น ก็ดื่มกาแฟฟรีได้ทุกวันเลยนะ!", "เช้านี้บรรยากาศดีมาก ขอให้เป็นวันที่ยอดเยี่ยมครับ!"],
      en: ["Freshly brewed Dividend Blend, coming right up! ☕", "Just ¥10k/mo in dividends covers daily cafe visits!", "What a gorgeous morning on the island!"]
    }
  },
  {
    id: "parrot", icon: "🦜", cost: 240, kind: "bird", c1: "#10b981", c2: "#facc15",
    name: { ja: "リターン（南国オウム）", th: "รีเทิร์น (นกแก้วเมืองร้อน)", en: "Return (Island Parrot)" },
    role: { ja: "複利を叫ぶ鳥", th: "นกแก้วผู้รักดอกเบี้ยทบต้น", en: "Compound Cheerleader" },
    lines: {
      ja: ["フクリ！フクリ！長期保有ガチホだピヨ！🦜", "配当再投資で雪だるまが大きくなるピヨ〜！", "島がどんどん豪華になってきたピヨ！"],
      th: ["ทบต้น! ทบต้น! ถือยาวไม่ขาย จิ๊บๆ! 🦜", "นำปันผลไปลงทุนซ้ำให้พอร์ตโตเป็นสโนว์บอล!", "เกาะของเราสวยอลังการขึ้นทุกวันเลย!"],
      en: ["COMPOUND! HOLD LONG TERM! Squawk! 🦜", "Reinvest those dividends and watch the snowball roll!", "Our island paradise is looking brighter every day!"]
    }
  },
  {
    id: "capybara", icon: "🦫", cost: 320, kind: "capybara", reqBld: "onsen", c1: "#b45309", c2: "#fde68a",
    name: { ja: "ゆず（温泉カピバラ）", th: "ยูซุ (คาปิบาร่าออนเซ็น)", en: "Yuzu (Onsen Capybara)" },
    role: { ja: "露天風呂の主", th: "เจ้าประจำบ่อออนเซ็น", en: "Hot Spring Regular" },
    lines: {
      ja: ["ふぅ〜…ゆず湯に浸かると相場の上下なんてどうでもよくなるね♨️", "心と資産にゆとりがあると、毎日が温泉旅行だよ〜", "のんびりいこう、焦らなくてもちゃんと着くよ。"],
      th: ["ฟู่ว~ แช่น้ำร้อนส้มยูซุแล้วลืมความผันผวนของหุ้นไปเลย♨️", "พอมีเงินสำรองและใจที่สงบ ทุกวันก็เหมือนวันพักร้อน", "ค่อยเป็นค่อยไป ไม่ต้องรีบ เดี๋ยวก็ถึงเป้าหมายเอง"],
      en: ["Ahh~ Soaking in yuzu hot springs melts all market stress away ♨️", "Peace of mind is the richest dividend of all~", "Take it slow; steady steps always reach the summit."]
    }
  },
  {
    id: "baker", icon: "🥐", cost: 360, kind: "person", reqBld: "bakery", c1: "#ec4899", c2: "#fef9c3",
    name: { ja: "ハナ（パン職人）", th: "ฮานะ (ช่างทำขนมปัง)", en: "Hana (Artisan Baker)" },
    role: { ja: "マルシェの看板娘", th: "ดาวเด่นตลาดเช้า", en: "Market Star Baker" },
    lines: {
      ja: ["焼きたてクロワッサンどうぞ！家計簿おつかれさま🥐", "毎日ちょっとずつの積み重ねが、一番おいしい秘訣よ！", "マルシェも住民が増えて大にぎわいね！"],
      th: ["ครัวซองต์อบใหม่ร้อนๆ ค่ะ! เก่งมากที่จดบัญชีสม่ำเสมอ🥐", "ความสม่ำเสมอวันละนิดคือเคล็ดลับความสำเร็จเลยนะ!", "ตลาดของเราคึกคักขึ้นเยอะเลย!"],
      en: ["Fresh warm croissants for our hardworking mayor! 🥐", "A little care every day makes the sweetest recipe!", "The harbor market is thriving with happy smiles!"]
    }
  },
  {
    id: "guitarist", icon: "🎸", cost: 400, kind: "person", reqBld: "park", c1: "#6366f1", c2: "#38bdf8",
    name: { ja: "レオ（浜辺のギタリスト）", th: "เลโอ (นักกีตาร์ริมหาด)", en: "Leo (Beach Guitarist)" },
    role: { ja: "スローライフ音楽家", th: "นักดนตรีสโลว์ไลฟ์", en: "Slow-Life Musician" },
    lines: {
      ja: ["サイドFIREしたら好きな音楽を毎日弾くんだ〜♪🎸", "夕暮れの海を見ながら奏でるコードは最高さ！", "働くのも休むのも、自分で決められるってロックだよね！"],
      th: ["พอถึง Side-FIRE จะเล่นดนตรีที่รักทุกวันเลย~ ♪🎸", "ดีดกีตาร์ชมพระอาทิตย์ตกริมทะเลคือที่สุดแล้ว!", "การเลือกเวลาทำงานและพักผ่อนเองได้นี่แหละเท่สุดๆ!"],
      en: ["With Side-FIRE, every sunset calls for an acoustic jam ♪🎸", "The rhythm of ocean waves beats any alarm clock!", "Choosing how to spend your days is true freedom!"]
    }
  },
  {
    id: "captain", icon: "⛵", cost: 480, kind: "person", reqBld: "harbor", c1: "#0284c7", c2: "#f8fafc",
    name: { ja: "船長ジロウ", th: "กัปตันจิโร่", en: "Captain Jiro" },
    role: { ja: "サンセット号の船長", th: "กัปตันเรือซันเซ็ต", en: "Harbor Master" },
    lines: {
      ja: ["順風満帆！資産という名の帆がしっかり風を受けてるぞ！⛵", "荒波（暴落）の日も羅針盤（長期計画）があれば怖くない！", "次はどの島へクルーズに出かけようか！"],
      th: ["ลมส่งเต็มใบ! พอร์ตการลงทุนกำลังแล่นฉิวเลย! ⛵", "แม้เจอคลื่นลมแรง แค่มีแผนระยะยาวก็ไม่ต้องกลัว!", "รอบหน้าจะล่องเรือไปเที่ยวเกาะไหนดีล่ะ!"],
      en: ["Fair winds and smooth sailing on your FIRE voyage! ⛵", "Even in stormy markets, a steady compass keeps us on course!", "Ready to set sail from Sunset Harbor anytime!"]
    }
  },
  {
    id: "turtle", icon: "🐢", cost: 420, kind: "turtle", c1: "#14b8a6", c2: "#fde047",
    name: { ja: "カメ吉（黄金ウミガメ）", th: "คาเมะคิจิ (เต่าทะเลทอง)", en: "Kame (Golden Sea Turtle)" },
    role: { ja: "長期投資の賢者", th: "ปราชญ์แห่งการลงทุนระยะยาว", en: "Long-Term Sage" },
    lines: {
      ja: ["急がば回れ…10年、20年と続ける者が最後に笑うのじゃ🐢", "一歩は小さくても、止まらねば必ず海を渡れるぞい。", "甲羅のように堅い生活防衛資金が安心を生むのじゃ！"],
      th: ["ช้าๆ ได้พร้าเล่มงาม... ผู้ที่อดทน 10-20 ปีคือผู้ชนะตัวจริง🐢", "ก้าวเล็กๆ ที่ไม่หยุดเดิน ย่อมข้ามมหาสมุทรได้เสมอ", "เงินสำรองฉุกเฉินที่แข็งแกร่งคือเกราะคุ้มกันชีวิต!"],
      en: ["Slow and steady... 10 to 20 years of patience wins the sea 🐢", "Tiny steps taken consistently cross entire oceans.", "A strong emergency fund is your sturdiest shell!"]
    }
  },
  {
    id: "dolphin", icon: "🐬", cost: 620, kind: "dolphin", reqBld: "harbor", c1: "#38bdf8", c2: "#e0f2fe",
    name: { ja: "ルナ（幸運のイルカ）", th: "ลูน่า (โลมานำโชค)", en: "Luna (Lucky Dolphin)" },
    role: { ja: "入江を跳ねる守護神", th: "โลมาผู้พิทักษ์อ่าว", en: "Bay Guardian" },
    lines: {
      ja: ["キュイッ！島の海がキラキラ輝いてるよ！🐬✨", "FIREまであと少し！波に乗ってジャンプしよう！", "満月の夜に海辺を見に来てね！"],
      th: ["กิ๊ว! ทะเลรอบเกาะเปล่งประกายสวยงามมาก! 🐬✨", "ใกล้ถึงเป้าหมาย FIRE แล้ว กระโดดโต้คลื่นไปด้วยกัน!", "คืนพระจันทร์เต็มดวงแวะมาดูทะเลด้วยนะ!"],
      en: ["Eee! The waters around our island are sparkling bright! 🐬✨", "Ride the wave of financial freedom—splash!", "Check out the moonlight shimmering on the bay tonight!"]
    }
  }
];

export const DIVIDEND_MILESTONES = [
  { id: "dm1", monthly: 1000, icon: "☕", label: { ja: "カフェ・サブスク無料", th: "ค่ากาแฟ/สตรีมมิ่งฟรี", en: "Free Coffee & Sub" } },
  { id: "dm2", monthly: 5000, icon: "📱", label: { ja: "スマホ通信費カバー", th: "คลุมค่าเน็ตมือถือ", en: "Mobile Bill Covered" } },
  { id: "dm3", monthly: 10000, icon: "💡", label: { ja: "水道光熱費カバー", th: "คลุมค่าน้ำค่าไฟ", en: "Utilities Covered" } },
  { id: "dm4", monthly: 30000, icon: "🍚", label: { ja: "食費の半分カバー", th: "คลุมค่าอาหารครึ่งหนึ่ง", en: "Half Groceries" } },
  { id: "dm5", monthly: 50000, icon: "🛒", label: { ja: "毎月の食費カバー", th: "คลุมค่าอาหารทั้งเดือน", en: "Full Groceries" } },
  { id: "dm6", monthly: 100000, icon: "🏠", label: { ja: "サイドFIRE圏内！", th: "เข้าสู่โซน Side FIRE!", en: "Side-FIRE Zone!" } },
  { id: "dm7", monthly: 150000, icon: "✨", label: { ja: "ゆとりサイドFIRE", th: "Side FIRE สบายๆ", en: "Comfort Side-FIRE" } },
  { id: "dm8", monthly: 200000, icon: "👑", label: { ja: "完全FIRE王の領域", th: "อาณาจักร FIRE เต็มรูปแบบ", en: "Full FIRE Kingdom" } }
];

export const ETF_PRESETS = [
  { ticker: "2564.T", priceUnit: 1, name: "2564 GXスーパーディビィデンド日本株", cat: "高配当株・ETF", yld: 4.51, priceJpy: 3578, months: "2,5,8,11", divSchedule: { "2": 7, "5": 69, "8": 16, "11": 69 }, nisa: "成長枠" },
  { ticker: "518A.T", priceUnit: 1, name: "518A NF日本株高配当キャッシュフロー50", cat: "高配当株・ETF", yld: 2.62, priceJpy: 2060, months: "3,6,9,12", divSchedule: { "3": 22, "6": 5, "9": 5, "12": 22 }, nisa: "成長枠" },
  { ticker: "1489.T", priceUnit: 1, name: "1489 NF日経高配当50", cat: "高配当株・ETF", yld: 2.97, priceJpy: 3504, months: "2,5,8,11", divSchedule: { "2": 8, "5": 38, "8": 9, "11": 49 }, nisa: "成長枠" },
  { ticker: "0331418A", priceUnit: 10000, name: "eMAXIS Slim 全世界株式（オール・カントリー）", cat: "インデックス投信", yld: 0.0, priceJpy: 36564, months: "", divSchedule: null, nisa: "つみたて枠" },
  { ticker: "03311187", priceUnit: 10000, name: "eMAXIS Slim 米国株式（S&P500）", cat: "インデックス投信", yld: 0.0, priceJpy: 43584, months: "", divSchedule: null, nisa: "つみたて枠" },
  { ticker: "9I312249", priceUnit: 10000, name: "楽天・高配当株式・米国（楽天SCHD・四半期）", cat: "高配当株・ETF", yld: 3.5, priceJpy: 13913, months: "2,5,8,11", divSchedule: null, nisa: "成長枠" },
  { ticker: "VYM", priceUnit: 1, name: "VYM (米国高配当ETF)", cat: "高配当株・ETF", yld: 2.32, priceJpy: 25620, months: "3,6,9,12", divSchedule: { "3": 139, "6": 158.4, "9": 143.8, "12": 153.5 }, nisa: "成長枠" },
  { ticker: "7203.T", priceUnit: 1, name: "トヨタ自動車 (7203)", cat: "個別株・その他", yld: 2.82, priceJpy: 3573, months: "6,12", divSchedule: { "6": 50, "12": 50 }, nisa: "成長枠" },
  { ticker: "8306.T", priceUnit: 1, name: "三菱UFJフィナンシャルG (8306)", cat: "個別株・その他", yld: 3.27, priceJpy: 3032, months: "6,12", divSchedule: { "6": 51, "12": 48 }, nisa: "成長枠" },
  { ticker: "", priceUnit: 1, name: "現金・預金", cat: "現金・預金", yld: 0.1, priceJpy: 0, months: "", divSchedule: null, nisa: "特定・現金" }
];

export const TROPHIES = [
  { id: "first_tx", icon: "📝", name: { ja: "節約・資産形成の第一歩", th: "ก้าวแรกสู่ FIRE", en: "First Step" }, desc: { ja: "家計簿を1件記録", th: "บันทึกรายการแรก", en: "Record 1 entry" } },
  { id: "asset_100", icon: "🥉", name: { ja: "資産100万円（生活防衛クリア）", th: "สินทรัพย์ 1 ล้าน", en: "¥1M Emergency Buffer" }, desc: { ja: "総資産100万円到達", th: "ถึง 1 ล้านเยน", en: "Reach ¥1M assets" } },
  { id: "asset_500", icon: "🥈", name: { ja: "資産500万円（ゆとり暮らし）", th: "สินทรัพย์ 5 ล้าน", en: "¥5M Comfort Tier" }, desc: { ja: "総資産500万円到達", th: "ถึง 5 ล้านเยน", en: "Reach ¥5M assets" } },
  { id: "asset_1000", icon: "🥇", name: { ja: "大台1,000万円（自由人）", th: "สินทรัพย์ 10 ล้าน", en: "¥10M Freedom Club" }, desc: { ja: "総資産1,000万円突破", th: "ทะลุ 10 ล้านเยน", en: "Reach ¥10M assets" } },
  { id: "asset_3000", icon: "💎", name: { ja: "資産3,000万円（準富裕層）", th: "สินทรัพย์ 30 ล้าน", en: "¥30M Semi-FIRE Tier" }, desc: { ja: "総資産3,000万円突破", th: "ทะลุ 30 ล้านเยน", en: "Reach ¥30M assets" } },
  { id: "asset_5000", icon: "👑", name: { ja: "資産5,000万円（FIREオーナー）", th: "สินทรัพย์ 50 ล้าน (เจ้าของเกาะ FIRE)", en: "¥50M FIRE Owner" }, desc: { ja: "総資産5,000万円突破", th: "ทะลุ 50 ล้านเยน", en: "Reach ¥50M assets" } },
  { id: "div_10k", icon: "🌱", name: { ja: "配当 月1万円", th: "ปันผล 1 หมื่น/ด.", en: "¥10k/mo Div" }, desc: { ja: "予想月間配当1万円以上", th: "ปันผล ≥ 1 หมื่น/ด.", en: "Monthly div ≥ ¥10k" } },
  { id: "div_50k", icon: "🌳", name: { ja: "配当 月5万円", th: "ปันผล 5 หมื่น/ด.", en: "¥50k/mo Div" }, desc: { ja: "予想月間配当5万円以上", th: "ปันผล ≥ 5 หมื่น/ด.", en: "Monthly div ≥ ¥50k" } },
  { id: "town_build_1", icon: "📈", name: { ja: "デイトレ初利確", th: "ทำกำไรเดย์เทรดครั้งแรก", en: "First Winning Trade" }, desc: { ja: "自宅PCデイトレードで初利確を達成", th: "ปิดกำไรจากหน้าจอเดย์เทรด PC ที่บ้าน", en: "Close your first profitable Home PC day-trade" } },
  { id: "town_lv_10", icon: "🧠", name: { ja: "成長する投資家", th: "นักลงทุนสายพัฒนา", en: "Rising Investor" }, desc: { ja: "投資ライフの合計能力Lv（稼ぐ・投資眼・握力）が10に到達", th: "เลเวลสกิลรวม (หาเงิน/สายตา/มือเพชร) ถึง 10", en: "Reach 10 combined investor stat levels" } },
  { id: "town_residents_5", icon: "🌳", name: { ja: "投資スキル達人", th: "เซียนสกิลการลงทุน", en: "Investor Skill Master" }, desc: { ja: "投資パッシブスキルを3つ以上習得", th: "ปลดล็อกสกิลการลงทุน 3 อย่างขึ้นไป", en: "Unlock 3+ passive investor skills" } },
  { id: "guild_1", icon: "☕", name: { ja: "投資家仲間の絆", th: "มิตรภาพนักลงทุน", en: "Lounge Connection" }, desc: { ja: "投資家ラウンジに仲間を1人招待", th: "เชิญเพื่อนเข้าเลานจ์นักลงทุน 1 คน", en: "Invite 1 friend to the Investors Lounge" } },
  { id: "fire_100", icon: "🌟", name: { ja: "完全FIRE達成", th: "อิสรภาพ 100%", en: "Full FIRE" }, desc: { ja: "生活費カバー率100%", th: "ปันผลคลุม 100%", en: "100% expense cover" } }
];

export const TX_CATS = {
  income: ["給与 / Salary", "ボーナス / Bonus", "配当金 / Dividend", "副業 / Side Job"],
  expense: ["食費 / Food", "家賃 / Rent", "光熱費 / Utilities", "通信費 / Telecom", "日用品 / Daily", "趣味 / Hobby", "その他 / Other"],
  invest: ["新NISA成長枠", "新NISAつみたて枠", "特定口座 / Stocks", "高配当ETF"],
  saving: ["生活防衛資金", "旅行・イベント貯金", "教育資金", "定期預金"]
};

export const DEFAULT_QUICK_PRESETS = [
  { id: "qp1", icon: "🍱", label: "ランチ / 食費", type: "expense", category: "食費 / Food", amount: 1000, payer: "self" },
  { id: "qp2", icon: "🛒", label: "スーパー", type: "expense", category: "食費 / Food", amount: 3500, payer: "shared" },
  { id: "qp3", icon: "🧻", label: "日用品", type: "expense", category: "日用品 / Daily", amount: 1500, payer: "shared" },
  { id: "qp4", icon: "📈", label: "NISA成長枠", type: "invest", category: "新NISA成長枠", amount: 50000, payer: "shared" },
  { id: "qp5", icon: "💎", label: "NISAつみたて", type: "invest", category: "新NISAつみたて枠", amount: 30000, payer: "shared" },
  { id: "qp6", icon: "☕", label: "カフェ・趣味", type: "expense", category: "趣味 / Hobby", amount: 600, payer: "self" }
];

// =========================================================================
// INVEST LIFE (PUNCH CLUB-STYLE INVESTOR LIFE & DAY-TRADE PC SIMULATION)
// Pure Investment Rags-to-Riches — Zero Boxing / Zero Combat
// =========================================================================
export const CLUB_LOCATIONS = [
  {
    id: "home",
    icon: "🏠",
    name: { ja: "自宅", th: "บ้าน", en: "Home" },
    sub: { ja: "PCデイトレ・就寝・投資勉強・配当株購入", th: "เทรด PC・เข้านอน・อ่านหนังสือ・ซื้อหุ้นปันผล", en: "PC Day-Trade, sleep, study & dividend stocks" }
  },
  {
    id: "work",
    icon: "🏪",
    name: { ja: "コンビニバイト", th: "พาร์ทไทม์ร้านสะดวกซื้อ", en: "Konbini Shift" },
    sub: { ja: "レジ・品出し・深夜シフト・副店長で種銭を稼ぐ", th: "ทำงานร้านสะดวกซื้อเก็บเงินทุนตั้งต้น", en: "Convenience store shifts to build seed capital" }
  },
  {
    id: "town",
    icon: "🍜",
    name: { ja: "ラーメン屋", th: "ร้านราเมง", en: "Ramen Diner" },
    sub: { ja: "ラーメン定食＆食後のコーヒーで食事とメンタル回復", th: "กินราเมงและดื่มกาแฟแลกเปลี่ยนข่าวตลาด", en: "Hot ramen meals & market coffee talk" }
  },
  {
    id: "sauna",
    icon: "🧖",
    name: { ja: "サウナ", th: "ซาวน่า & ออนเซ็น", en: "Sauna & Bath" },
    sub: { ja: "サウナ・露天風呂・水風呂ととのいで体力＆メンタル全快", th: "แช่ซาวน่าและบ่อน้ำเย็นฟื้นพลังและฝึกสมาธิ", en: "Sauna, bath & cold-plunge meditation" }
  }
];

export const CLUB_DAILY_LIMITS = {
  meals: 3,
  workShifts: 2,
  cafes: 1,
  saunas: 1,
  trades: 5,
  rentCycleDays: 5
};

export const CLUB_DAILY_EVENTS = [
  {
    id: "normal",
    icon: "⚖️",
    name: { ja: "通常相場", th: "ตลาดปกติ", en: "Normal Market" },
    desc: { ja: "落ち着いた1日。仕事・勉強・押し目買いをバランスよく！", th: "วันปกติ จัดสมดุลงาน เรียน และเทรดได้เลย", en: "Balanced day for work, study & trading." }
  },
  {
    id: "bull_market",
    icon: "📈",
    name: { ja: "強気ブル相場", th: "ตลาดกระทิงขาขึ้น", en: "Bull Market Day" },
    desc: { ja: "本日のデイトレ上昇優位＆臨時配当の発生率UP！", th: "วันนี้หุ้นมีแนวโน้มขาขึ้นและโอกาสปันผลพิเศษสูง!", en: "Bullish trade tailwind & higher intraday dividend chance!" }
  },
  {
    id: "vol_storm",
    icon: "⚡",
    name: { ja: "ボラ急拡大相場", th: "ตลาดผันผวนแรง", en: "High Volatility Day" },
    desc: { ja: "本日のチャート値幅1.35倍！ハイリスク＆ハイリターン相場", th: "กราฟวันนี้เหวี่ยงแรง 1.35 เท่า! เสี่ยงสูงแต่กำไรแรง", en: "1.35x price swings today — big LONG & SHORT opportunities!" }
  },
  {
    id: "work_boom",
    icon: "🏪",
    name: { ja: "コンビニ繁忙シフト", th: "ร้านสะดวกซื้อคนแน่น (+25%)", en: "Busy Konbini Shift (+25%)" },
    desc: { ja: "人手不足につき、本日のコンビニバイト日当が +25% アップ！", th: "ร้านขาดคน! ค่าแรงพาร์ทไทม์วันนี้เพิ่มขึ้น +25%!", en: "+25% payout on all Konbini shifts today!" }
  },
  {
    id: "town_sale",
    icon: "🍜",
    name: { ja: "ラーメン＆サウナ割引デー", th: "วันลดราคาราเมง & ซาวน่า (-30%)", en: "Diner & Sauna Discount (-30%)" },
    desc: { ja: "本日のラーメン屋・カフェ・サウナの料金がすべて 30% OFF！", th: "ร้านราเมง คาเฟ่ และซาวน่าวันนี้ลดราคา 30%!", en: "30% OFF all Diner, Coffee & Sauna prices today!" }
  }
];

export const CLUB_ACTIONS = [
  // HOME
  {
    id: "sleep", loc: "home", icon: "🌙", anim: "sleep", hours: 0, cost: 0, isEndDay: true,
    energy: +68, hunger: -18, mood: +10,
    earnXp: 0, investXp: 0, holdXp: 0, cashGain: 0, spGain: 0,
    name: { ja: "就寝して翌朝へ", th: "เข้านอน (ข้ามไปเช้าวันถัดไป)", en: "Sleep Until Morning" },
    desc: { ja: "1日を終えて翌朝08:00へ。体力大幅回復＋配当＆光熱費/家賃精算", th: "จบวันและตื่นเช้า 08:00 ฟื้นพลังมาก + รับปันผล/จ่ายค่าบ้าน", en: "Ends day to 08:00 next morning: big rest + dividends & bills" }
  },
  {
    id: "read", loc: "home", icon: "📖", anim: "study", hours: 3, cost: 0,
    energy: -22, hunger: -14, mood: -6,
    earnXp: 0, investXp: 42, holdXp: 12, cashGain: 0, spGain: 1,
    name: { ja: "投資＆チャート勉強", th: "ศึกษาการลงทุนและกราฟ", en: "Study Markets" },
    desc: { ja: "🧠投資眼UP（ニュース予測精度UP）＆ +1 SP", th: "ฝึก 🧠สายตาลงทุน (คาดการณ์ข่าวแม่นขึ้น) +1 SP", en: "Trains 🧠 Invest Eye accuracy & +1 SP" }
  },
  {
    id: "buy_share", loc: "home", icon: "🏦", anim: "invest", hours: 1, cost: 100000, isBuyShare: true,
    energy: -5, hunger: -4, mood: +6,
    earnXp: 0, investXp: 18, holdXp: 35, cashGain: 0, spGain: 1,
    name: { ja: "高配当株を1単元買う", th: "ซื้อหุ้นปันผล 1 หน่วย", en: "Buy Dividend Stock" },
    desc: { ja: "毎朝の自動配当が永久に +¥2,500/日 UP（生活費＆家賃カバーの要！）", th: "เพิ่มปันผลทุกเช้า +¥2,500/วัน ถาวร!", en: "Permanently adds +¥2,500/day morning dividend" }
  },

  // WORK (24h Konbini Part-Time Job — Max 2 shifts/day! 2nd shift = overtime fatigue!)
  {
    id: "parttime", loc: "work", icon: "🏪", anim: "work", hours: 4, cost: 0, dailyKey: "workShifts",
    energy: -30, hunger: -22, mood: -12,
    earnXp: 36, investXp: 0, holdXp: 0, cashGain: 10000, spGain: 0,
    name: { ja: "レジ＆品出しシフト", th: "กะแคชเชียร์ & เติมของ", en: "Cashier & Stock Shift" },
    desc: { ja: "1日2シフトまで。日当¥10,000+（2シフト目は残業で疲労+20%）", th: "สูงสุดวันละ 2 กะ ค่าแรง ¥10,000+ (กะที่ 2 เหนื่อยเพิ่ม 20%)", en: "Max 2 shifts/day. ¥10,000+ pay (2nd shift +20% fatigue)" }
  },
  {
    id: "sidejob", loc: "work", icon: "🌙", anim: "work", hours: 4, cost: 0, dailyKey: "workShifts", reqStat: { stat: "earn", lv: 3 },
    energy: -36, hunger: -25, mood: -15,
    earnXp: 52, investXp: 0, holdXp: 0, cashGain: 19000, spGain: 1,
    name: { ja: "深夜ワンオペシフト", th: "กะดึกร้านสะดวกซื้อ", en: "Late-Night Konbini Shift" },
    desc: { ja: "💪Lv.3〜解放。深夜割増で高日当¥19,000+＆+1 SP", th: "ปลดล็อก 💪Lv.3 ค่าแรงกะดึก ¥19,000+ และ +1 SP", en: "Requires 💪Lv.3. Night shift ¥19,000+ pay & +1 SP" }
  },
  {
    id: "biz", loc: "work", icon: "📋", anim: "work", hours: 4, cost: 0, dailyKey: "workShifts", reqStat: { stat: "earn", lv: 6 },
    energy: -42, hunger: -26, mood: -16,
    earnXp: 68, investXp: 18, holdXp: 0, cashGain: 34000, spGain: 2,
    name: { ja: "副店長・発注＆売上管理", th: "ผู้ช่วยผู้จัดการร้าน", en: "Assistant Store Manager" },
    desc: { ja: "💪Lv.6〜解放。超高日当¥34,000+＆🧠XP＆+2 SP", th: "ปลดล็อก 💪Lv.6 รับ ¥34,000+ และ +2 SP", en: "Requires 💪Lv.6. ¥34,000+ pay & +2 SP" }
  },

  // RAMEN DINER (Only Meal Spot + Market Coffee!)
  {
    id: "soup_meal", loc: "town", icon: "🍜", anim: "eat", hours: 1, cost: 1200, isLivingCost: true, dailyKey: "meals",
    energy: +12, hunger: +72, mood: +16,
    earnXp: 0, investXp: 0, holdXp: 0, cashGain: 0, spGain: 0,
    name: { ja: "ラーメン定食", th: "กินราเมงร้อนๆ", en: "Diner Ramen Set" },
    desc: { ja: "食事枠1消費。¥1,200で食事+72＆メンタル+16（即回復）", th: "ใช้โควต้าอาหาร 1 มื้อ ¥1,200 อิ่ม +72 อารมณ์ +16", en: "Uses 1 meal slot: ¥1,200 (+72 Food & +16 Mood)" }
  },
  {
    id: "investor_coffee", loc: "town", icon: "☕", anim: "eat", hours: 2, cost: 2500, isLivingCost: true, dailyKey: "cafes",
    energy: +18, hunger: +18, mood: +22,
    earnXp: 0, investXp: 32, holdXp: 0, cashGain: 0, spGain: 1,
    name: { ja: "食後のコーヒー＆相場トーク", th: "กาแฟแลกเปลี่ยนข่าวตลาด", en: "Coffee & Market Talk" },
    desc: { ja: "1日1回限定。¥2,500でメンタル回復＋🧠投資眼UP＆+1 SP", th: "จำกัดวันละ 1 ครั้ง ¥2,500 ฟื้นอารมณ์ + 🧠XP +1 SP", en: "1x/day: ¥2,500 mood recovery + 🧠 Invest XP +1 SP" }
  },

  // DEDICATED SAUNA SPOT (1x/day Sauna Recovery OR Cold-Plunge Hold Grit!)
  {
    id: "sauna_bath", loc: "sauna", icon: "🧖", anim: "rest", hours: 2, cost: 3000, isLivingCost: true, dailyKey: "saunas",
    energy: +55, hunger: -8, mood: +50,
    earnXp: 0, investXp: 0, holdXp: 0, cashGain: 0, spGain: 0,
    name: { ja: "サウナ＆露天風呂", th: "ซาวน่า & บ่อน้ำร้อน", en: "Sauna & Hot Bath" },
    desc: { ja: "サウナ枠1日1回。¥3,000で体力+55＆メンタル+50を一気に回復", th: "วันละ 1 ครั้ง ¥3,000 ฟื้นพลัง +55 และอารมณ์ +50", en: "1x/day: ¥3,000 (+55 Energy & +50 Mood)" }
  },
  {
    id: "sauna_cold", loc: "sauna", icon: "🧊", anim: "rest", hours: 1, cost: 1800, isLivingCost: true, dailyKey: "saunas",
    energy: +22, hunger: -4, mood: +36,
    earnXp: 0, investXp: 0, holdXp: 32, cashGain: 0, spGain: 0,
    name: { ja: "水風呂＆ととのい瞑想", th: "แช่น้ำเย็น & ทำสมาธิ", en: "Cold Plunge Meditation" },
    desc: { ja: "サウナ枠1日1回。¥1,800でメンタル+36＆🛡️握力XP（暴落耐性UP）", th: "วันละ 1 ครั้ง ¥1,800 อารมณ์ +36 + ฝึก 🛡️มือเพชร", en: "1x/day: ¥1,800 (+36 Mood & 🛡️ Hold Grit XP)" }
  }
];

// 6 Classic Real-World Instruments for the Home PC Day-Trade Minigame!
// Japanese Blue-Chip Equities, AI Semiconductor, USD/JPY FX, Gold & WTI Crude Oil
export const TRADE_STOCKS = [
  {
    id: "jp_auto",
    code: "7203",
    icon: "🚗",
    unit: "¥",
    decimals: 0,
    basePrice: 2850,
    vol: 0.019,
    drift: 0.001,
    divChance: 0.024,
    riskLevel: 2,
    name: { ja: "トヨタ自動車", th: "Toyota Motor (7203)", en: "Toyota Motor" },
    tag: { ja: "日本個別株・輸出主力", th: "หุ้นญี่ปุ่น・ส่งออก", en: "JP Equity · Auto" }
  },
  {
    id: "jp_bank",
    code: "8306",
    icon: "🏦",
    unit: "¥",
    decimals: 0,
    basePrice: 1820,
    vol: 0.022,
    drift: 0.0012,
    divChance: 0.032,
    riskLevel: 2,
    name: { ja: "三菱UFJ (メガバンク)", th: "MUFG Bank (8306)", en: "MUFG Mega-Bank" },
    tag: { ja: "日本個別株・利上げ＆配当", th: "หุ้นธนาคาร・รับดอกเบี้ยขึ้น", en: "JP Bank · Yield" }
  },
  {
    id: "jp_semi",
    code: "8035",
    icon: "🤖",
    unit: "¥",
    decimals: 0,
    basePrice: 26400,
    vol: 0.038,
    drift: 0.0016,
    divChance: 0.008,
    riskLevel: 4,
    name: { ja: "AI・半導体 (東エレク)", th: "หุ้น AI & เซมิคอนดักเตอร์", en: "AI & Semi (8035)" },
    tag: { ja: "半導体AI・高ボラ成長", th: "ชิป AI ผันผวนแรง", en: "AI Chips · High Vol" }
  },
  {
    id: "usdjpy",
    code: "USD/JPY",
    icon: "💱",
    unit: "¥",
    decimals: 2,
    basePrice: 155.0,
    vol: 0.018,
    drift: 0.0002,
    divChance: 0.008,
    riskLevel: 3,
    name: { ja: "ドル円 FX", th: "ค่าเงิน USD/JPY", en: "USD/JPY FX" },
    tag: { ja: "為替王道・日米金利差", th: "เทรดค่าเงิน・ดอกเบี้ย", en: "FX · Rate Spread" }
  },
  {
    id: "xauusd",
    code: "GOLD",
    icon: "🥇",
    unit: "$",
    decimals: 1,
    basePrice: 2680.0,
    vol: 0.025,
    drift: 0.0012,
    divChance: 0.0,
    riskLevel: 3,
    name: { ja: "ゴールド (金先物)", th: "ทองคำโลก (XAU/USD)", en: "Gold Futures (XAU)" },
    tag: { ja: "コモディティ・安全資産", th: "ทองคำ・สินทรัพย์ปลอดภัย", en: "Commodity · Safe Haven" }
  },
  {
    id: "wti_oil",
    code: "WTI",
    icon: "🛢️",
    unit: "$",
    decimals: 2,
    basePrice: 72.5,
    vol: 0.036,
    drift: 0.0004,
    divChance: 0.0,
    riskLevel: 4,
    name: { ja: "WTI 原油先物", th: "น้ำมันดิบ WTI", en: "WTI Crude Oil" },
    tag: { ja: "コモディティ・資源相場", th: "พลังงาน・ผันผวนสูง", en: "Commodity · Energy" }
  }
];

// 3-Tier In-Game Home Upgrade Progression (Start in Shabby 1-Room, Upgrade with Earned G!)
export const HOME_UPGRADES = [
  {
    tier: 0,
    cost: 0,
    dailyUtil: 800,
    cycleRent: 12000,
    sleepBonus: 0,
    moodBonus: 0,
    tradeBonusPct: 0,
    name: { ja: "築40年 ボロ1ルーム", th: "ห้องเช่าเก่า 1 ห้อง", en: "Shabby 1-Room Studio" },
    perk: { ja: "家賃 ¥12,000/5日・光熱費 ¥800/日 · 成り上がり開始！", th: "ค่าเช่า ¥12,000/5วัน · ค่าน้ำไฟ ¥800/วัน", en: "Rent ¥12,000/5d · Util ¥800/d" }
  },
  {
    tier: 1,
    cost: 300000,
    dailyUtil: 1200,
    cycleRent: 22000,
    sleepBonus: 8,
    moodBonus: 4,
    tradeBonusPct: 3,
    name: { ja: "暖炉つき木目ロフト", th: "ห้องลอฟท์ไม้เตาผิงอุ่น", en: "Cozy Timber Fireplace Loft" },
    perk: { ja: "家賃 ¥22,000/5日・睡眠+8 / メンタル+4 / トレード益+3%", th: "ค่าเช่า ¥22,000/5วัน · นอน+8 / อารมณ์+4 / เทรด+3%", en: "Rent ¥22,000/5d · Sleep +8 / Mood +4 / Trade +3%" }
  },
  {
    tier: 2,
    cost: 1000000,
    dailyUtil: 1800,
    cycleRent: 36000,
    sleepBonus: 15,
    moodBonus: 8,
    tradeBonusPct: 6,
    name: { ja: "レンガ調 夜景1LDK書斎", th: "คอนโด 1LDK อิฐแดงวิวเมือง", en: "Brick Skyline 1LDK Study" },
    perk: { ja: "家賃 ¥36,000/5日・睡眠+15 / メンタル+8 / トレード益+6%", th: "ค่าเช่า ¥36,000/5วัน · นอน+15 / อารมณ์+8 / เทรด+6%", en: "Rent ¥36,000/5d · Sleep +15 / Mood +8 / Trade +6%" }
  },
  {
    tier: 3,
    cost: 3000000,
    dailyUtil: 2800,
    cycleRent: 60000,
    sleepBonus: 22,
    moodBonus: 12,
    tradeBonusPct: 10,
    name: { ja: "タワマン高層 2LDK", th: "คอนโดหรูชั้นสูง 2LDK", en: "High-Rise Tower 2LDK" },
    perk: { ja: "家賃 ¥60,000/5日・睡眠+22 / メンタル+12 / トレード益+10%", th: "ค่าเช่า ¥60,000/5วัน · นอน+22 / อารมณ์+12 / เทรด+10%", en: "Rent ¥60,000/5d · Sleep +22 / Mood +12 / Trade +10%" }
  },
  {
    tier: 4,
    cost: 10000000,
    dailyUtil: 4500,
    cycleRent: 100000,
    sleepBonus: 32,
    moodBonus: 16,
    tradeBonusPct: 15,
    name: { ja: "最上階 FIREペントハウス", th: "เพนท์เฮาส์ FIRE ชั้นบนสุด", en: "Top-Floor FIRE Penthouse" },
    perk: { ja: "家賃 ¥100,000/5日・睡眠+32 / メンタル+16 / トレード益+15%", th: "ค่าเช่า ¥100,000/5วัน · นอน+32 / อารมณ์+16 / เทรด+15%", en: "Rent ¥100,000/5d · Sleep +32 / Mood +16 / Trade +15%" }
  },
  {
    tier: 5,
    cost: 30000000,
    dailyUtil: 7500,
    cycleRent: 160000,
    sleepBonus: 45,
    moodBonus: 22,
    tradeBonusPct: 22,
    name: { ja: "天空スイート・プライベートヴィラ", th: "สกายวิลล่าส่วนตัวระดับมหาเศรษฐี", en: "Sky Suite Private Villa" },
    perk: { ja: "家賃 ¥160,000/5日・睡眠全回復 / メンタル+22 / トレード益+22%", th: "ค่าเช่า ¥160,000/5วัน · นอนเต็ม / อารมณ์+22 / เทรด+22%", en: "Rent ¥160,000/5d · Full Sleep / Mood +22 / Trade +22%" }
  }
];

// Cross-Market Real-World Macro & Stock Catalysts!
// `impacts` maps stockId -> +1 (Bullish / LONG) or -1 (Bearish / SHORT)
export const TRADE_NEWS = [
  // Cross-Market Macro Events (Real-World Correlations!)
  {
    impacts: { jp_bank: +1, usdjpy: -1, jp_auto: -1 },
    power: 2.2, duration: 4, kind: "policy",
    ja: "【日銀速報】追加利上げ観測が急浮上！銀行株に買い、ドル円は急激な円高へ",
    th: "[BOJ ด่วน] ลือขึ้นดอกเบี้ย! หุ้นธนาคาร 8306 พุ่งแรง ส่วน USD/JPY ดิ่งรับเยนแข็ง",
    en: "[BOJ Alert] Rate-hike signal! MUFG Bank rallies while USD/JPY & exporters drop",
    tip: { ja: "クロス攻略：8306銀行はLONG、USD/JPY・7203輸出株はSHORTが有利！", th: "กลยุทธ์: LONG 8306 หรือ SHORT USD/JPY & 7203!", en: "Macro Play: LONG 8306 Bank / SHORT USD/JPY & 7203!" }
  },
  {
    impacts: { usdjpy: +1, jp_auto: +1, xauusd: -1 },
    power: 2.1, duration: 4, kind: "policy",
    ja: "【米FRB速報】タカ派発言で米金利上昇！ドル円は円安急進、輸出株追い風・金は軟調",
    th: "[FED ด่วน] ส่งสัญญาณดอกเบี้ยสูง! USD/JPY และ 7203 พุ่ง ส่วนทองคำย่อตัว",
    en: "[Fed Hawkish] US yields jump! USD/JPY & Toyota rally while Gold pulls back",
    tip: { ja: "クロス攻略：ドル円＆7203トヨタはLONG、GOLDはSHORTが刺さりやすい！", th: "กลยุทธ์: LONG USD/JPY & 7203 / SHORT GOLD!", en: "Macro Play: LONG USD/JPY & 7203 / SHORT Gold!" }
  },
  {
    impacts: { jp_semi: +1, xauusd: +1, usdjpy: -1 },
    power: 2.1, duration: 4, kind: "macro",
    ja: "【米CPI鈍化】インフレ沈静化で利下げ期待！AI半導体＆ゴールドに強い買い資金流入",
    th: "[CPI สหรัฐชะลอ] ลุ้นลดดอกเบี้ย! หุ้น AI 8035 และทองคำ GOLD พุ่งแรง",
    en: "[Cool US CPI] Rate-cut bets surge! AI Chips & Gold rally as USD softens",
    tip: { ja: "クロス攻略：8035 AI半導体＆GOLDはLONG大本命、ドル円はSHORT有利！", th: "กลยุทธ์: LONG 8035 & GOLD / SHORT USD/JPY!", en: "Macro Play: LONG 8035 AI & Gold / SHORT USD/JPY!" }
  },
  {
    impacts: { xauusd: +1, wti_oil: +1, jp_auto: -1 },
    power: 2.2, duration: 4, kind: "breaking",
    ja: "【地政学速報】中東情勢が緊迫化！安全資産のゴールド＆原油先物が急騰",
    th: "[ข่าวด่วนโลก] ตึงเครียดตะวันออกกลาง! ทองคำ GOLD และน้ำมัน WTI พุ่งทะยาน",
    en: "[Geopolitics] Middle East tensions flare! Safe-haven Gold & WTI Oil spike",
    tip: { ja: "コモディティ急騰：GOLD＆WTI原油のLONGチャンス！自動車株は警戒", th: "สินค้าโภคภัณฑ์พุ่ง: จังหวะ LONG GOLD & WTI!", en: "Commodity Surge: Prime LONG on Gold & WTI Oil!" }
  },
  // 7203 Toyota Motor (JP Blue-Chip Equity)
  {
    impacts: { jp_auto: +1 },
    power: 2.1, duration: 4, kind: "earnings",
    ja: "【7203 トヨタ】ハイブリッド世界販売が過去最高！上方修正＆大規模自社株買い発表",
    th: "[7203 Toyota] ยอดขายไฮบริดทำสถิติสูงสุด! ปรับเป้ากำไรขึ้นพร้อมซื้อหุ้นคืน",
    en: "[7203 Toyota] Record hybrid sales! Guidance hike & massive share buyback",
    tip: { ja: "7203 強力好材料：王道の上昇トレンド、LONGで素直に乗ろう！", th: "7203 ข่าวดีแรง: เปิด LONG ตามเทรนด์ขาขึ้น!", en: "7203 Strong Bullish: Clean earnings breakout LONG!" }
  },
  {
    impacts: { jp_auto: -1 },
    power: 1.9, duration: 3, kind: "breaking",
    ja: "【7203 トヨタ】北米関税引き上げ観測＆部品供給遅延の報道で自動車株に売り圧力",
    th: "[7203 Toyota] กังวลภาษีนำเข้าสหรัฐและห่วงโซ่อุปทาน แรงขายกดดันหุ้นรถ",
    en: "[7203 Toyota] US tariff concerns & parts delay weigh on auto shares",
    tip: { ja: "7203 悪材料：下落トレンド発生、SHORTまたは押し目待ちが有効", th: "7203 ข่าวร้าย: จังหวะ SHORT ระยะสั้น", en: "7203 Bearish: Pullback phase favors SHORT" }
  },
  // 8306 MUFG Mega-Bank (JP Equity / Dividend)
  {
    impacts: { jp_bank: +1 },
    power: 2.1, duration: 4, kind: "earnings",
    ja: "【8306 三菱UFJ】国内金利上昇で利ざや急拡大！過去最高益＆大幅増配サプライズ",
    th: "[8306 MUFG] กำไรพุ่งทำนิวไฮจากดอกเบี้ยขาขึ้น พร้อมประกาศเพิ่มปันผล!",
    en: "[8306 MUFG] Record bank profit on rising margins & big dividend hike!",
    tip: { ja: "8306 強力好材料：株価上昇＋臨時配当チャンス！LONG大本命", th: "8306 ข่าวดีแรง: LONG ลุ้นทั้งราคาและปันผลพิเศษ!", en: "8306 Strong Bullish: Prime LONG & dividend upside!" }
  },
  {
    impacts: { jp_bank: -1 },
    power: 1.9, duration: 3, kind: "macro",
    ja: "【8306 三菱UFJ】海外商業用不動産の引当金増加懸念でメガバンクに利益確定売り",
    th: "[8306 MUFG] แรงขายทำกำไรกลุ่มธนาคารจากความกังวลหนี้เสียต่างประเทศ",
    en: "[8306 MUFG] Profit-taking hits banks on overseas credit-cost jitters",
    tip: { ja: "8306 悪材料：短期調整波、SHORTで値幅を狙いやすい局面", th: "8306 ข่าวร้าย: จังหวะ SHORT เก็บกำไรช่วงย่อ", en: "8306 Bearish: Short-term pullback favors SHORT" }
  },
  // 8035 AI & Semiconductors
  {
    impacts: { jp_semi: +1 },
    power: 2.4, duration: 4, kind: "earnings",
    ja: "【8035 AI半導体】米AIデータセンター向け製造装置受注が予想の2倍！買い気配急騰",
    th: "[8035 AI ชิป] ยอดสั่งซื้อเครื่องจักรผลิตชิป AI พุ่ง 2 เท่า! ราคาพุ่งกระฉูด",
    en: "[8035 AI Semi] AI data-center equipment orders DOUBLE forecasts! Surge!",
    tip: { ja: "8035 超好材料：半導体らしい大波！LONGで乗って残り1本で利確しよう", th: "8035 ข่าวดีสุดแรง: เปิด LONG แล้วล็อกกำไรช่วงท้าย!", en: "8035 Mega Bullish: Huge momentum LONG setup!" }
  },
  {
    impacts: { jp_semi: -1 },
    power: 2.3, duration: 4, kind: "breaking",
    ja: "【8035 AI半導体】先端半導体製造装置の輸出規制強化が報道！半導体セクター急落",
    th: "[8035 AI ชิป] ข่าวคุมเข้มส่งออกเทคโนโลยีชิป! แรงเทขายถล่มกลุ่มเซมิ",
    en: "[8035 AI Semi] Tighter chip-tool export curbs reported! Sharp sell-off",
    tip: { ja: "8035 超悪材料：ボラ大の急落トレンド、SHORTで大きく獲れる場面", th: "8035 ข่าวร้ายแรง: โอกาส SHORT ทำกำไรก้อนใหญ่!", en: "8035 Strong Bearish: High-momentum SHORT setup!" }
  },
  // USD/JPY FX
  {
    impacts: { usdjpy: -1 },
    power: 2.3, duration: 4, kind: "policy",
    ja: "【USD/JPY】財務省・日銀による為替介入警戒アラート！一気に円高方向へ急落",
    th: "[USD/JPY] เตือนญี่ปุ่นแทรกแซงค่าเงินเยน! USD/JPY ดิ่งลงอย่างรวดเร็ว",
    en: "[USD/JPY] Tokyo FX intervention alert! Yen spikes violently lower",
    tip: { ja: "ドル円急落材料：介入警戒の素直な下落波、SHORT大チャンス！", th: "USD/JPY ขาลงแรง: จังหวะ SHORT ทำกำไรไว!", en: "USD/JPY Bearish: Classic intervention drop — SHORT!" }
  },
  // GOLD (Commodity)
  {
    impacts: { xauusd: +1 },
    power: 2.2, duration: 4, kind: "macro",
    ja: "【GOLD】世界の中央銀行による金準備買い増しが過去最高！金価格が最高値ブレイク",
    th: "[GOLD] ธนาคารกลางทั่วโลกแห่ซื้อทองคำสะสมทำสถิติใหม่! ทองคำทะลุแนวต้าน",
    en: "[GOLD] Central banks buy record gold reserves! Bullion breaks all-time high",
    tip: { ja: "ゴールド好材料：強い上昇ブレイクアウト、LONGでじっくり伸ばそう", th: "GOLD ข่าวดีแรง: ทะลุแนวต้าน เปิด LONG ได้เปรียบ!", en: "Gold Bullish: Clean breakout trend favors LONG!" }
  },
  // WTI Crude Oil (Commodity)
  {
    impacts: { wti_oil: +1 },
    power: 2.3, duration: 4, kind: "policy",
    ja: "【WTI 原油】OPECプラスが協調減産の延長で電撃合意！原油先物が急反発",
    th: "[WTI น้ำมัน] OPEC+ ตกลงยืดเวลาลดกำลังผลิต! ราคาน้ำมันดิบพุ่งแรง",
    en: "[WTI Oil] OPEC+ surprises with extended output cuts! Crude rockets higher",
    tip: { ja: "原油好材料：減産サプライズの上昇波、LONGチャンス！", th: "WTI ข่าวดีแรง: เปิด LONG ตามแรงดีดน้ำมัน!", en: "WTI Bullish: Supply-cut rally favors LONG!" }
  },
  {
    impacts: { wti_oil: -1 },
    power: 2.2, duration: 4, kind: "macro",
    ja: "【WTI 原油】米EIA週間原油在庫が予想外の大幅増加！供給過剰懸念で原油急落",
    th: "[WTI น้ำมัน] สต็อกน้ำมันดิบสหรัฐพุ่งเกินคาดมาก! แรงเทขายกดราคาดิ่ง",
    en: "[WTI Oil] US EIA crude inventories jump far above forecast! Crude tumbles",
    tip: { ja: "原油悪材料：在庫増加の教科書的な下落相場、SHORTが有効！", th: "WTI ข่าวร้ายแรง: จังหวะ SHORT ตามตัวเลขสต็อก!", en: "WTI Bearish: Textbook inventory-build SHORT setup!" }
  }
];

// 12 Pure Investment & Life Skills (3 Styles x 4 Perks — ZERO Combat!)
export const CLUB_SKILLS = [
  // Branch 1: High-Dividend Income Style
  {
    id: "sk_morning_boost", branch: "income", icon: "🌅", spCost: 2,
    name: { ja: "増配サプライズ", th: "โบนัสปันผลเพิ่มขึ้น", en: "Dividend Hike" },
    desc: { ja: "毎朝の自動不労所得キャッシュが +40% 増量！", th: "เพิ่มรายได้ปันผลทุกเช้าอีก +40%!", en: "Boosts daily morning passive dividend by +40%" }
  },
  {
    id: "sk_div_drop", branch: "income", icon: "💰", spCost: 3,
    name: { ja: "保有中・臨時配当ボーナス", th: "โบนัสปันผลพิเศษระหว่างถือ", en: "Intraday Dividend Drop" },
    desc: { ja: "デイトレで株を保有中、高確率で臨時配当キャッシュが入る！", th: "รับโบนัสปันผลพิเศษระหว่างถือหุ้นในหน้าจอเดย์เทรด!", en: "Frequent surprise dividend cash drops while holding positions!" }
  },
  {
    id: "sk_share_disc", branch: "income", icon: "🏦", spCost: 4,
    name: { ja: "NISA優遇・配当株20%OFF", th: "ส่วนลดซื้อหุ้นปันผล -20%", en: "Tax-Free Share Discount" },
    desc: { ja: "自宅の「高配当株を1単元買う」費用が常時 ¥100,000 → ¥80,000", th: "ลดราคาซื้อหุ้นปันผลจาก ¥100,000 เหลือ ¥80,000", en: "Cuts Dividend Stock cost from ¥100,000 to ¥80,000" }
  },
  {
    id: "sk_snowball", branch: "income", icon: "❄️", spCost: 5,
    name: { ja: "複利スノーボール極意", th: "เคล็ดลับดอกเบี้ยทบต้น", en: "Compound Snowball" },
    desc: { ja: "毎朝の配当がさらに +35% ＆ 自宅でのメンタル回復UP！", th: "เพิ่มปันผลเช้าอีก +35% และฟื้นอารมณ์ที่บ้านดีขึ้น!", en: "Extra +35% morning dividends & boosted mood recovery!" }
  },

  // Branch 2: Day-Trade & Chart Analysis Style
  {
    id: "sk_signal_radar", branch: "index", icon: "📡", spCost: 2,
    name: { ja: "チャート予測レーダー", th: "เรดาร์คาดการณ์กราฟ", en: "Trend Signal Radar" },
    desc: { ja: "デイトレ画面でニュース＆トレンドの先読み精度が大幅UP！", th: "เพิ่มความแม่นยำสัญญาณคาดการณ์กราฟเดย์เทรดอย่างมาก!", en: "Major boost to Day-Trade trend & news prediction accuracy!" }
  },
  {
    id: "sk_low_spread", branch: "index", icon: "✂️", spCost: 3,
    name: { ja: "ゼロ手数料プロ口座", th: "บัญชีโปรไร้ค่าธรรมเนียม", en: "Zero-Fee Pro Account" },
    desc: { ja: "デイトレ売買時のスリッページ・手数料を完全カット！", th: "ตัดค่าธรรมเนียมและสเปรดในการซื้อขายเดย์เทรดเป็น 0!", en: "Eliminates trading slippage & commission fees completely!" }
  },
  {
    id: "sk_trend_bonus", branch: "index", icon: "📈", spCost: 4,
    name: { ja: "利確マスター (+18%利益)", th: "เซียนทำกำไร (+18%)", en: "Profit-Taking Mastery" },
    desc: { ja: "プラスで利益確定した際、トレード利益が自動で +18% 増量！", th: "เมื่อขายทำกำไรเป็นบวก รับโบนัสกำไรเพิ่มอีก +18%!", en: "+18% bonus profit every time you close a winning trade!" }
  },
  {
    id: "sk_stop_guard", branch: "index", icon: "🛡️", spCost: 5,
    name: { ja: "自動逆指値プロテクト", th: "ระบบ Stop-Loss ป้องกันพอร์ต", en: "Auto Stop-Loss Shield" },
    desc: { ja: "損切り時の損失を自動で -30% 軽減＆暴落メンタル消費ゼロ！", th: "ลดขาดทุนเมื่อคัตลอสลง -30% และไม่เสียอารมณ์!", en: "Reduces realized trade losses by 30% with zero mood drop!" }
  },

  // Branch 3: Hustle & Wealth Rising Style
  {
    id: "sk_hustle_pay", branch: "growth", icon: "💵", spCost: 2,
    name: { ja: "副業スキル単価UP", th: "อัปค่าตัวงานเสริม", en: "High-Ticket Hustle" },
    desc: { ja: "仕事＆副業で稼ぐ投資元本が常に +30% アップ！", th: "เพิ่มทุนตั้งต้นที่ได้จากงานและงานเสริม +30% ถาวร!", en: "+30% capital earned from all Work & Side Hustles!" }
  },
  {
    id: "sk_fast_learn", branch: "growth", icon: "🧠", spCost: 3,
    name: { ja: "超速インプット脳", th: "สมองเรียนรู้ความเร็วสูง", en: "Hyper-Learning Mind" },
    desc: { ja: "すべての勉強・仕事・街でのステータスXP獲得 +35%！", th: "รับค่าประสบการณ์ฝึกฝนทุกอย่างเพิ่มขึ้น +35%!", en: "+35% XP gain across all study, work & town actions!" }
  },
  {
    id: "sk_frugal_life", branch: "growth", icon: "🍜", spCost: 4,
    name: { ja: "最強の節約術 (-25%)", th: "สุดยอดวิชาประหยัด (-25%)", en: "Master Frugality (-25%)" },
    desc: { ja: "ラーメン屋・カフェ・サウナの料金がすべて常時 25% OFF！", th: "ลดค่าราเมง คาเฟ่ และซาวน่าถาวร -25%!", en: "Permanent 25% discount on all Diner, Coffee & Sauna costs!" }
  },
  {
    id: "sk_whale_lot", branch: "growth", icon: "👑", spCost: 5,
    name: { ja: "大口機関トレーダー眼", th: "สายตานักลงทุนรายใหญ่", en: "Whale Trader Instinct" },
    desc: { ja: "トレード利確益さらに +20% ＆ 勝ちトレードごとに +1 SP獲得！", th: "โบนัสกำไรเทรดเพิ่มอีก +20% และรับ +1 SP ทุกครั้งที่เทรดชนะ!", en: "Extra +20% winning trade profit & +1 SP per winning trade!" }
  }
];

// 8 Pure Mini-Game Investor Career Ranks (Realistic Japanese Yen Investment Milestones!)
export const INVESTOR_RANKS = [
  { tier: 1, reqScore: 0, icon: "🌱", name: { ja: "ボロ1ルーム見習い投資家", th: "มือใหม่ห้องเช่า", en: "Studio Rookie Investor" } },
  { tier: 2, reqScore: 200000, icon: "📒", name: { ja: "コツコツ種銭ビルダー", th: "นักสะสมทุนตั้งต้น", en: "Capital Builder" } },
  { tier: 3, reqScore: 600000, icon: "💻", name: { ja: "在宅兼業デイトレーダー", th: "เดย์เทรดเดอร์สายข้างบ้าน", en: "Home-PC Day Trader" } },
  { tier: 4, reqScore: 1500000, icon: "📊", name: { ja: "勝ち越しスイング投資家", th: "นักเทรดกำไรสม่ำเสมอ", en: "Profitable Swing Trader" } },
  { tier: 5, reqScore: 4000000, icon: "💰", name: { ja: "高配当＆デイトレ二刀流", th: "สายผสมปันผลและเทรด", en: "Dual Income & Trade Pro" } },
  { tier: 6, reqScore: 10000000, icon: "🌆", name: { ja: "夜景書斎の専業トレーダー", th: "เทรดเดอร์ฟูลไทม์", en: "Full-Time Pro Trader" } },
  { tier: 7, reqScore: 30000000, icon: "💎", name: { ja: "億り人ファンドオーナー", th: "เจ้าของพอร์ตร้อยล้าน", en: "Elite Portfolio Owner" } },
  { tier: 8, reqScore: 100000000, icon: "👑", name: { ja: "完全FIREペントハウス王", th: "ราชา FIRE เพนท์เฮาส์", en: "FIRE Penthouse Sovereign" } }
];

// Legacy empty alias to avoid any import breaks
export const CLUB_LEAGUES = INVESTOR_RANKS;

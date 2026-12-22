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
  { id: "first_tx", icon: "📝", name: { ja: "冒険の第一歩", th: "ก้าวแรก", en: "First Step" }, desc: { ja: "家計簿を1件記録", th: "บันทึกรายการแรก", en: "Record 1 entry" } },
  { id: "asset_100", icon: "🥉", name: { ja: "資産100万円", th: "สินทรัพย์ 1 ล้าน", en: "¥1M Club" }, desc: { ja: "総資産100万円到達", th: "ถึง 1 ล้านเยน", en: "Reach ¥1M assets" } },
  { id: "asset_500", icon: "🥈", name: { ja: "資産500万円", th: "สินทรัพย์ 5 ล้าน", en: "¥5M Club" }, desc: { ja: "総資産500万円到達", th: "ถึง 5 ล้านเยน", en: "Reach ¥5M assets" } },
  { id: "asset_1000", icon: "🥇", name: { ja: "大台1,000万円", th: "สินทรัพย์ 10 ล้าน", en: "¥10M Club" }, desc: { ja: "総資産1,000万円突破", th: "ทะลุ 10 ล้านเยน", en: "Reach ¥10M assets" } },
  { id: "asset_3000", icon: "💎", name: { ja: "黄金の聖騎士 (3,000万)", th: "พาลาดินทองคำ (30 ล้าน)", en: "Golden Paladin (¥30M)" }, desc: { ja: "総資産3,000万円突破", th: "ทะลุ 30 ล้านเยน", en: "Reach ¥30M assets" } },
  { id: "asset_5000", icon: "👑", name: { ja: "伝説のFIRE王 (5,000万)", th: "ราชา FIRE ในตำนาน (50 ล้าน)", en: "Legendary FIRE King (¥50M)" }, desc: { ja: "総資産5,000万円突破", th: "ทะลุ 50 ล้านเยน", en: "Reach ¥50M assets" } },
  { id: "div_10k", icon: "🌱", name: { ja: "配当 月1万円", th: "ปันผล 1 หมื่น/ด.", en: "¥10k/mo Div" }, desc: { ja: "予想月間配当1万円以上", th: "ปันผล ≥ 1 หมื่น/ด.", en: "Monthly div ≥ ¥10k" } },
  { id: "div_50k", icon: "🌳", name: { ja: "配当 月5万円", th: "ปันผล 5 หมื่น/ด.", en: "¥50k/mo Div" }, desc: { ja: "予想月間配当5万円以上", th: "ปันผล ≥ 5 หมื่น/ด.", en: "Monthly div ≥ ¥50k" } },
  { id: "hatch_1", icon: "🥚", name: { ja: "タマゴ孵化師", th: "นักฟักไข่", en: "Egg Hatcher" }, desc: { ja: "タマゴを1回孵化", th: "ฟักไข่ 1 ครั้ง", en: "Hatch 1 egg" } },
  { id: "evo_1", icon: "✨", name: { ja: "覚醒の導き手", th: "ผู้ปลุกพลังวิวัฒนาการ", en: "Evolution Master" }, desc: { ja: "仲間モンスターを進化させる", th: "วิวัฒนาการมอนสเตอร์ 1 ตัว", en: "Evolve a companion monster" } },
  { id: "boss_5f", icon: "🐉", name: { ja: "5Fボス撃破", th: "พิชิตบอส 5F", en: "5F Boss Slayer" }, desc: { ja: "ダンジョン5F突破", th: "ผ่านชั้น 5F", en: "Clear Floor 5" } },
  { id: "guild_1", icon: "🍺", name: { ja: "ギルドの絆", th: "มิตรภาพกิลด์", en: "Guild Bond" }, desc: { ja: "酒場に仲間を1人招待", th: "เชิญเพื่อนเข้าโรงเตี๊ยม 1 คน", en: "Invite 1 friend to Guild Tavern" } },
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

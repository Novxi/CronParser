const $ = (id) => document.getElementById(id);

const FIELDS = [
  { name: "dakika", min: 0, max: 59 },
  { name: "saat", min: 0, max: 23 },
  { name: "ayın günü", min: 1, max: 31 },
  { name: "ay", min: 1, max: 12 },
  { name: "haftanın günü", min: 0, max: 6 },
];
const DAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const MONTHS = ["", "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

const PRESETS = {
  "Her dakika": "* * * * *",
  "Her 15 dakikada bir": "*/15 * * * *",
  "Her saat başı": "0 * * * *",
  "Her gün 09:00": "0 9 * * *",
  "Hafta içi 09-17 arası her 15 dk": "*/15 9-17 * * 1-5",
  "Her Pazartesi 08:30": "30 8 * * 1",
  "Ayın 1'inde gece yarısı": "0 0 1 * *",
  "Her Pazar 23:00": "0 23 * * 0",
};

// Bir cron alanını izinli değerler kümesine çevirir
function parseField(expr, min, max) {
  const allowed = new Set();
  for (const part of expr.split(",")) {
    let step = 1, range = part;
    if (part.includes("/")) {
      const [r, s] = part.split("/");
      range = r; step = parseInt(s, 10);
      if (!step || step < 1) throw new Error(`geçersiz adım: ${part}`);
    }
    let lo, hi;
    if (range === "*") { lo = min; hi = max; }
    else if (range.includes("-")) {
      const [a, b] = range.split("-").map(Number);
      lo = a; hi = b;
    } else {
      lo = hi = Number(range);
    }
    if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < min || hi > max || lo > hi) {
      throw new Error(`geçersiz aralık: ${part} (${min}-${max} olmalı)`);
    }
    for (let v = lo; v <= hi; v += step) allowed.add(v);
  }
  return allowed;
}

function parseCron(expr) {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) throw new Error(`5 alan bekleniyor, ${parts.length} bulundu`);
  return parts.map((p, i) => ({
    raw: p,
    set: parseField(p, FIELDS[i].min, FIELDS[i].max),
    field: FIELDS[i],
  }));
}

// Cron, verilen tarihte çalışır mı?
function matches(fields, date) {
  const [min, hour, dom, mon, dow] = fields;
  const domStar = dom.raw === "*", dowStar = dow.raw === "*";
  const minM = min.set.has(date.getMinutes());
  const hourM = hour.set.has(date.getHours());
  const monM = mon.set.has(date.getMonth() + 1);
  const domM = dom.set.has(date.getDate());
  const dowM = dow.set.has(date.getDay());
  // Cron kuralı: dom ve dow ikisi de belirtilmişse OR, biri * ise AND
  let dayM;
  if (domStar && dowStar) dayM = true;
  else if (domStar) dayM = dowM;
  else if (dowStar) dayM = domM;
  else dayM = domM || dowM;
  return minM && hourM && monM && dayM;
}

function nextRuns(fields, count) {
  const runs = [];
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() + 1);
  const limit = 366 * 24 * 60; // en fazla ~1 yıl ara
  for (let i = 0; i < limit && runs.length < count; i++) {
    if (matches(fields, d)) runs.push(new Date(d));
    d.setMinutes(d.getMinutes() + 1);
  }
  return runs;
}

// Alanı insan diline çevir (basit)
function describeField(f, unit, names) {
  if (f.raw === "*") return null;
  if (f.raw.startsWith("*/")) return `her ${f.raw.slice(2)} ${unit}`;
  // basit aralık (a-b) — isimsiz alanlarda kısa göster
  if (/^\d+-\d+$/.test(f.raw) && !names) return `${f.raw} arası`;
  const vals = [...f.set].sort((a, b) => a - b);
  const named = names ? vals.map((v) => names[v]).join(", ") : vals.join(", ");
  return named;
}

function humanize(fields) {
  const [min, hour, dom, mon, dow] = fields;
  const parts = [];

  // saat + dakika
  if (min.raw === "*" && hour.raw === "*") parts.push("<b>her dakika</b>");
  else if (min.raw.startsWith("*/") && hour.raw === "*") parts.push(`<b>her ${min.raw.slice(2)} dakikada bir</b>`);
  else if (hour.raw === "*") parts.push(`her saatin <b>${describeField(min, "dakika")}. dakikası</b>nda`);
  else if (hour.set.size === 1 && min.set.size === 1) {
    // tek saat + tek dakika -> SS:DD biçimi
    const hh = String([...hour.set][0]).padStart(2, "0");
    const mm = String([...min.set][0]).padStart(2, "0");
    parts.push(`saat <b>${hh}:${mm}</b>'da`);
  } else {
    const hs = describeField(hour, "saat");
    let ms;
    if (min.raw === "*") ms = "her dakika";
    else if (min.raw.startsWith("*/")) ms = `her ${min.raw.slice(2)} dakikada bir`;
    else ms = `${describeField(min, "dakika")}. dakikada`;
    parts.push(`saat <b>${hs}</b>, ${ms}`);
  }

  if (dom.raw !== "*") parts.push(`ayın <b>${describeField(dom, "gün")}</b>. günü`);
  if (mon.raw !== "*") parts.push(`<b>${describeField(mon, "ay", MONTHS)}</b> aylarında`);
  if (dow.raw !== "*") parts.push(`<b>${describeField(dow, "gün", DAYS)}</b> günleri`);

  return parts.join(", ") + " çalışır.";
}

function relative(date) {
  const diff = date - new Date();
  const mins = Math.round(diff / 60000);
  if (mins < 60) return `${mins} dk sonra`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `~${hours} saat sonra`;
  const days = Math.round(hours / 24);
  return `~${days} gün sonra`;
}

function run() {
  const expr = $("cron").value;
  const errEl = $("error");
  const humanEl = $("human");
  const list = $("next-runs");
  try {
    const fields = parseCron(expr);
    errEl.textContent = "";
    humanEl.innerHTML = humanize(fields);
    const runs = nextRuns(fields, 5);
    list.innerHTML = runs.length
      ? runs.map((d) => `<li><span>${d.toLocaleString("tr-TR", { weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}</span><span class="rel">${relative(d)}</span></li>`).join("")
      : "<li>Önümüzdeki 1 yıl içinde çalışma yok</li>";
  } catch (err) {
    errEl.textContent = "✖ " + err.message;
    humanEl.innerHTML = "";
    list.innerHTML = "";
  }
}

// preset menüsü
const sel = $("presets");
Object.entries(PRESETS).forEach(([name, val]) => {
  const o = document.createElement("option");
  o.value = val; o.textContent = `${name}  (${val})`;
  sel.appendChild(o);
});
sel.addEventListener("change", () => { if (sel.value) { $("cron").value = sel.value; run(); } });
$("cron").addEventListener("input", run);
run();

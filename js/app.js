import { local, openCloud, parseConfig, newId, openRelay, newFamilySecret } from "./store.js";

const { TRIP, TEMPLES, LEGS, CAUTIONS, STOPS, DAYS, PACKING, SOS, HOTELS, SPEED, PHOTO, EXTRA_TEMPLES, SCAMS, I18N } = window;
const HAZARDS = window.HAZARDS || [];
const TOLLS = window.TOLLS || [], TOLL_INFO = window.TOLL_INFO || { all: [] }, ROAD = window.ROAD || null;
const HZ = { accident: ["💥", "#D32F2F", "Accident-prone"], traffic: ["🚦", "#DB2777", "Heavy traffic / jams"], cattle: ["🐄", "#7A8B2E", "Cattle & village road"], works: ["🚧", "#F9A825", "Road works"] };

// ---------- state ----------
const OLD_TABS = { map: "trip", plan: "trip", temples: "places", family: "money" };
const TABS = ["trip", "today", "places", "money", "more"];
const pickTab = v => { v = OLD_TABS[v] || v; return TABS.includes(v) ? v : null; };
const S = {
  lang: localStorage.getItem("lang") || "en",
  tab: pickTab(new URLSearchParams(location.search).get("tab")) || pickTab(localStorage.getItem("tab")) || "trip",
  me: localStorage.getItem("me") || "",
  device: localStorage.getItem("device") || (() => { const d = newId(); localStorage.setItem("device", d); return d; })(),
  store: local,
  data: { expenses: [], packing: [], contacts: [], members: [], picks: [], checkins: [], locs: [] },
  unsub: [],
  placesTab: "temples",
  page: null,
  planMode: "steps",
  compare: false,
  filter: "all",
  focus: null,
  map: null
};

// ---------- helpers ----------
const t = k => (I18N[S.lang] && I18N[S.lang][k]) || I18N.en[k] || k;
const L = o => o == null ? "" : typeof o === "string" ? o : (o[S.lang] || o.en || "");
const $ = s => document.querySelector(s);
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "html") e.innerHTML = v; // only our own static SVG strings
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat()) {
    if (k == null || k === false) continue;
    e.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
  return e;
}
const safeUrl = u => (typeof u === "string" && /^https:\/\//.test(u)) ? u : null;
const rupee = n => "₹" + Math.round(n).toLocaleString("en-IN");
const place = id => id === "home" ? { id: "home", ...TRIP.home, emoji: "🏠" } : TEMPLES.find(x => x.id === id) || (window.WAYPOINTS || {})[id];
const gmap = (lat, lng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
const gdir = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
const gnear = (q, lat, lng) => lat != null ? `https://www.google.com/maps/search/${encodeURIComponent(q)}/@${lat},${lng},14z` : `https://www.google.com/maps/search/${encodeURIComponent(q + " near me")}`;
const gname = (name, town) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + " " + town)}`;
const IST = 330 * 60000;
const istDate = d => new Date(d.getTime() + IST).toISOString().slice(0, 10);
const atIST = (date, hm) => new Date(`${date}T${hm}:00+05:30`);
const loc = () => S.lang === "gu" ? "gu-IN" : "en-IN";
const fmtDay = (d, o) => new Date(d + "T12:00:00+05:30").toLocaleDateString(loc(), o || { weekday: "short", day: "numeric", month: "short" });
const badge = (txt, cls = "") => h("span", { class: "badge " + cls }, txt);
const verifyBadge = on => on ? badge("⚠︎ " + t("verify")) : null;
const approxBadge = on => on ? badge("≈ approx pin", "grey") : null;
const typeIcon = { darshan: "🛕", food: "🍽️", fuel: "⛽", rest: "☕", warn: "⚠️", sight: "📸", parking: "🅿️" };
const ext = (href, label, cls = "btn sm line") => safeUrl(href) ? h("a", { class: cls, href, target: "_blank", rel: "noopener" }, label) : null;
const tel = n => String(n || "").replace(/[^0-9+]/g, "");
const km = (a, b) => { const R = 6371, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };

function toast(msg, action) {
  const el = $("#toast"); el.replaceChildren(h("span", null, msg)); el.classList.remove("hidden");
  if (action) el.append(h("button", { class: "toast-act", onclick: e => { e.stopPropagation(); el.classList.add("hidden"); action[1](); } }, action[0]));
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.add("hidden"), action ? 6000 : 2600);
}
let lockY = 0;
function lockBody(on) {
  const b = document.body;
  if (on && !b.classList.contains("lock")) { lockY = window.scrollY; b.style.top = -lockY + "px"; b.classList.add("lock"); }
  if (!on && b.classList.contains("lock")) { b.classList.remove("lock"); b.style.top = ""; window.scrollTo(0, lockY); }
}
function sheet(content) { $("#sheetBody").replaceChildren(content); $("#sheet").classList.remove("hidden"); $(".sheet-card").scrollTop = 0; lockBody(true); }
function closeSheet() { $("#sheet").classList.add("hidden"); lockBody(false); }

// Two-tap delete (no browser confirm dialogs).
function delBtn(onDel) {
  const b = h("button", { class: "btn sm line", "aria-label": t("delete") }, "✕");
  b.addEventListener("click", e => {
    e.preventDefault(); e.stopPropagation();
    if (b.dataset.arm) return onDel();
    b.dataset.arm = "1"; b.textContent = t("delete") + "?"; b.className = "btn sm red";
    setTimeout(() => { if (b.isConnected) { delete b.dataset.arm; b.textContent = "✕"; b.className = "btn sm line"; } }, 3000);
  });
  return b;
}

// ---------- Wikipedia photos (free, credited) ----------
const WK = "wiki-v1";
const wikiCache = JSON.parse(localStorage.getItem(WK) || "{}");
const wikiWait = {};
function wikiImg(title) {
  if (!title) return Promise.resolve(null);
  if (title in wikiCache) return Promise.resolve(wikiCache[title]);
  if (!wikiWait[title]) wikiWait[title] = fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`)
    .then(r => r.ok ? r.json() : null)
    .then(j => {
      let src = null;
      if (j && j.originalimage && j.originalimage.width <= 1000) src = j.originalimage.source;
      else if (j && j.thumbnail) src = j.thumbnail.source.replace(/\/\d+px-/, "/800px-");
      wikiCache[title] = src; localStorage.setItem(WK, JSON.stringify(wikiCache));
      return src;
    }).catch(() => null);
  return wikiWait[title];
}
// Fills a container with the place photo when it arrives; leaves the gradient otherwise.
function photoInto(el, title, credit) {
  wikiImg(title).then(src => {
    if (!src || !el.isConnected && !el.parentNode) return;
    const img = h("img", { src, alt: "", loading: "lazy", referrerpolicy: "no-referrer" });
    img.onerror = () => img.remove();
    el.prepend(img);
    if (credit) el.append(h("span", { class: "credit" }, "Wikipedia"));
  });
  return el;
}

// ---------- store wiring ----------
function bindStore(store) {
  S.unsub.forEach(u => u && u()); S.unsub = [];
  S.store = store;
  for (const col of Object.keys(S.data)) S.unsub.push(store.subscribe(col, rows => { S.data[col] = rows; onData(col); }));
  updateSyncLabel();
  if (S.me) store.set("members", S.device, { name: S.me, at: Date.now() }).catch(() => {});
}
let rerenderT = null;
function onData(col) {
  if (col === "locs") { if (S.map) refreshPins(); familyLive(); return; }
  if (col === "picks" || col === "checkins") { refreshHotelLayer(); refreshCheckins(); if (col === "picks") drawSides(); }
  if (S.tab === "trip") { if (col === "picks" || col === "checkins") renderSheetInner(); return; }
  // re-render data views, but not while someone is typing in a form
  clearTimeout(rerenderT);
  rerenderT = setTimeout(() => {
    const a = document.activeElement;
    if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && $("#view").contains(a)) return;
    if (["today", "money", "more", "places"].includes(S.tab)) render(true);
  }, 60);
}
function updateSyncLabel() {
  const el = $("#syncState");
  if (!el) return;
  const st = S.store.via === "relay" ? S.store.status : S.store.kind === "cloud" ? "live" : null;
  el.textContent = !st ? "14–18 Jan · " + t("syncOff")
    : st === "live" ? "● " + t("syncOn") + (S.store.pending ? ` · ${S.store.pending} to send` : "")
    : st === "offline" ? "○ Offline · saved, sends when online"
    : st === "busy" ? "○ Sync busy · retrying" : "○ Connecting family…";
}
async function tryCloud() {
  const fam = localStorage.getItem("famKey");
  if (fam) { const st = openRelay(fam, S.device); st.onStatus = () => updateSyncLabel(); bindStore(st); await st.ready; return true; }
  const cfg = localStorage.getItem("fbConfig"), code = localStorage.getItem("familyCode");
  if (!cfg || !code) return false;
  try { bindStore(await openCloud(JSON.parse(cfg), code)); return true; }
  catch (e) { console.warn(e); toast("Sync: " + (e.code || e.message || e)); return false; }
}
function memberNames() {
  const names = new Set(S.me ? [S.me] : []);
  S.data.members.map(m => m.name).filter(Boolean).forEach(n => names.add(n));
  S.data.expenses.forEach(e => e.by && names.add(e.by));
  if (S.me) names.add(S.me);
  return [...names];
}

// ---------- render ----------
function render(keepScroll) {
  const y = window.scrollY;
  document.documentElement.lang = S.lang === "gu" ? "gu" : "en";
  document.querySelectorAll("[data-i18n]").forEach(e => e.textContent = t(e.dataset.i18n));
  $("#langBtn").textContent = S.lang === "en" ? "ગુજ" : "EN";
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("active", b.dataset.tab === S.tab));
  const mapMode = S.tab === "trip" && !S.page;
  $("#top").classList.toggle("solid", !mapMode && S.tab !== "today");
  $("#top").classList.toggle("hide", S.tab === "trip" && !!S.page);
  updateSyncLabel();
  const v = $("#view");
  v.classList.toggle("full", mapMode);
  v.classList.toggle("page", S.tab === "trip" && !!S.page);
  document.body.classList.toggle("on-map", mapMode);
  if (!mapMode && S.map) { S.map.remove(); S.map = null; }
  if (mapMode && S.map && keepScroll) { refreshPins(); refreshLines(); return; }
  const views = { trip: viewTrip, today: viewToday, places: viewPlaces, money: viewMoney, more: viewMore };
  v.replaceChildren(views[S.tab]());
  if (mapMode) setTimeout(initMap, 0);
  window.scrollTo(0, keepScroll ? y : 0);
}
function go(tab, extra) {
  if (tab !== S.tab && S.page) { S.page = null; }
  S.tab = tab; Object.assign(S, extra || {}); localStorage.setItem("tab", tab); render();
}
function toggleLang() { S.lang = S.lang === "en" ? "gu" : "en"; localStorage.setItem("lang", S.lang); render(); }

// ---------- trip math ----------
function fuelFor(kmv) {
  const litres = kmv / TRIP.car.kmplHighway;
  const avg = TRIP.petrol.reduce((a, p) => a + p.price, 0) / TRIP.petrol.length;
  return { litres, cost: litres * avg };
}
const TOTAL_KM = LEGS.reduce((a, l) => a + l.km, 0);
const NIGHTS = [...new Set(HOTELS.map(x => x.night))];
function legsForDay(d) {
  const di = DAYS.indexOf(d);
  let cur = "home";
  for (let i = 0; i < di; i++) for (const it of DAYS[i].items) if (it.place) cur = it.place;
  const out = [];
  for (const it of d.items) {
    if (!it.place || it.place === cur) continue;
    const lg = LEGS.find(l => l.from === cur && l.to === it.place);
    if (lg) out.push(lg);
    cur = it.place;
  }
  return out;
}
function nightOf(id) { const n = window.NIGHT_PLAN || {}; return Object.keys(n).find(d => n[d] === id) || null; }
function dayOfPlace(id) { const d = DAYS.find(x => x.items.some(i => i.place === id && i.type === "darshan")); return d ? d.date : null; }
function nextPlace(day, now) {
  for (const it of day.items) {
    if (!it.place || (it.place === "home" && it !== day.items[day.items.length - 1])) continue;
    if (atIST(day.date, it.t) >= now - 30 * 60000) return { it, p: place(it.place) };
  }
  const last = [...day.items].reverse().find(i => i.place);
  return last ? { it: last, p: place(last.place) } : null;
}
function currentDay(now) {
  const d = DAYS.find(x => x.date === istDate(now));
  if (d) return d;
  return now < new Date(TRIP.start) ? DAYS[1] : null;
}

// ---------- money (one calculation used everywhere) ----------
const CATS = [["fuel", "⛽", "catFuel"], ["toll", "🛣️", "catToll"], ["food", "🍛", "catFood"], ["hotel", "🏨", "catHotel"], ["prasad", "🪔", "catPrasad"], ["parking", "🅿️", "catParking"], ["shopping", "🛍️", "catShopping"], ["other", "🧾", "catOther"]];
function money() {
  const rows = [...S.data.expenses].sort((a, b) => (b.at || 0) - (a.at || 0));
  const total = rows.reduce((a, r) => a + (+r.amt || 0), 0);
  const byPayer = {}, byCat = {};
  rows.forEach(r => {
    byPayer[r.by || "?"] = (byPayer[r.by || "?"] || 0) + (+r.amt || 0);
    byCat[r.cat || "other"] = (byCat[r.cat || "other"] || 0) + (+r.amt || 0);
  });
  const bal = {};
  rows.filter(r => Array.isArray(r.split) && r.split.length).forEach(r => {
    const share = (+r.amt || 0) / r.split.length;
    bal[r.by] = (bal[r.by] || 0) + (+r.amt || 0);
    r.split.forEach(n => { bal[n] = (bal[n] || 0) - share; });
  });
  const debt = Object.entries(bal).filter(([, v]) => v < -1).map(([n, v]) => [n, -v]);
  const cred = Object.entries(bal).filter(([, v]) => v > 1).map(([n, v]) => [n, v]);
  const moves = []; let i = 0, j = 0;
  while (i < debt.length && j < cred.length) {
    const x = Math.min(debt[i][1], cred[j][1]);
    moves.push([debt[i][0], cred[j][0], x]);
    debt[i][1] -= x; cred[j][1] -= x;
    if (debt[i][1] < 1) i++; if (cred[j][1] < 1) j++;
  }
  return { rows, total, byPayer, byCat, moves };
}
function syncNote() {
  return S.store.kind === "cloud"
    ? h("div", { class: "row", style: "margin-top:8px" }, badge("● " + t("synced"), "green"))
    : h("div", { style: "margin-top:10px" }, h("div", { class: "muted" }, t("onlyPhone")),
      h("button", { class: "btn sm soft", style: "margin-top:6px", onclick: settingsSheet }, "🔄 " + t("connectSync")));
}
function payerBars(m) {
  const max = Math.max(1, ...Object.values(m.byPayer));
  const ents = Object.entries(m.byPayer).sort((a, b) => b[1] - a[1]);
  if (!ents.length) return h("p", { class: "muted" }, t("noExpenses"));
  return h("div", null, ents.map(([n, v]) => h("div", { style: "margin:8px 0" },
    h("div", { class: "row" }, h("b", null, n), h("span", { class: "spacer" }), h("b", null, rupee(v)), h("span", { class: "muted" }, ` ${Math.round(v / (m.total || 1) * 100)}%`)),
    h("div", { class: "bar" }, h("i", { style: `width:${(v / max * 100).toFixed(0)}%` })))));
}

// Where the phone is right now (for the expense record). Never waits more than 4 s; no location = saved without it.
function herePos() {
  if (S.me_ll && S.me_at && Date.now() - S.me_at < 3 * 60000) return Promise.resolve(S.me_ll.map(v => +v.toFixed(5)));
  if (!navigator.geolocation) return Promise.resolve(null);
  return new Promise(res => {
    const t0 = setTimeout(() => res(null), 4000);
    navigator.geolocation.getCurrentPosition(p => { clearTimeout(t0); S.me_ll = [p.coords.latitude, p.coords.longitude]; S.me_at = Date.now(); res(S.me_ll.map(v => +v.toFixed(5))); }, () => { clearTimeout(t0); res(null); }, { enableHighAccuracy: false, maximumAge: 120000, timeout: 3800 });
  });
}
// One expense line: tap to change, 🗑 to delete (with Undo).
function expRow(r) {
  const cat = CATS.find(c => c[0] === r.cat) || CATS[7];
  return h("div", { class: "exp tap", onclick: () => expEditSheet(r) }, h("div", { class: "ico", style: `background:${CAT_COL[cat[0]]}22` }, cat[1]),
    h("div", { class: "mid" }, h("div", null, r.what || t(cat[2])),
      h("div", { class: "muted" }, `${t("paidBy")} ${r.by || "?"} · ${new Date(r.at).toLocaleString(loc(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}${Array.isArray(r.split) && r.split.length ? " · split " + r.split.length : ""}`),
      r.place ? h("div", { class: "muted exp-place" }, "📍 " + r.place) : null),
    h("div", { class: "amt" }, rupee(+r.amt || 0)),
    h("button", { class: "btn sm line exp-del", "aria-label": t("delete"), onclick: e => { e.stopPropagation(); deleteExpense(r); } }, "🗑"));
}
async function deleteExpense(r) {
  const { id, _t, _by, _del, ...rest } = r;
  await S.store.remove("expenses", id);
  closeSheet();
  toast(`Deleted ${rupee(+r.amt || 0)}${r.what ? " · " + r.what : ""}`, ["↩︎ Undo", async () => { await S.store.set("expenses", id, rest); toast("✓ Restored"); render(true); }]);
  render(true);
}
function expEditSheet(r) {
  let cat = r.cat || "other", by = r.by || "";
  const names = memberNames(); if (by && !names.includes(by)) names.push(by);
  const amt = h("input", { type: "number", inputmode: "decimal", value: r.amt, class: "amount-in", "aria-label": t("amount") });
  const what = h("input", { type: "text", value: r.what || "", placeholder: t("what") });
  const catRow = h("div", { class: "catpick" });
  const drawCats = () => catRow.replaceChildren(...CATS.map(c => h("button", { class: c[0] === cat ? "on" : "", onclick: e => { e.preventDefault(); cat = c[0]; drawCats(); } }, c[1] + " " + t(c[2]))));
  const whoRow = h("div", { class: "who swipe" });
  const drawWho = () => whoRow.replaceChildren(...names.map(n => h("button", { class: n === by ? "on" : "", onclick: e => { e.preventDefault(); by = n; drawWho(); } }, n)));
  drawCats(); drawWho();
  sheet(h("div", null,
    h("div", { class: "title-xl" }, "✏️ Change expense"),
    h("p", { class: "muted" }, `Added by ${r.author || r.by || "?"} · ${new Date(r.at).toLocaleString(loc(), { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`),
    r.lat != null ? h("div", { class: "row", style: "margin:-4px 0 10px" }, h("span", { class: "muted" }, "📍 " + (r.place || "Location saved")), h("span", { class: "spacer" }), ext(gmap(r.lat, r.lng), "Map", "btn sm line")) : null,
    amt, h("div", { style: "height:8px" }), catRow, what,
    h("div", { class: "field" }, h("span", null, t("whoPaid")), whoRow),
    h("button", { class: "btn block", style: "margin-top:12px", onclick: async () => {
      const a = parseFloat(amt.value); if (!(a > 0)) { amt.focus(); return toast(t("amount")); }
      const { id, _t, _by, _del, ...rest } = r;
      await S.store.set("expenses", id, { ...rest, amt: a, what: what.value.trim(), cat, by, edited: Date.now(), editor: S.me || "" });
      closeSheet(); toast("✓ Saved " + rupee(a)); render(true);
    } }, "✓ Save changes"),
    h("button", { class: "btn block red", style: "margin-top:10px", onclick: () => deleteExpense(r) }, "🗑 Delete this expense")));
}
function expenseForm(compact) {
  let cat = "fuel", by = S.me || "";
  const names = memberNames();
  const amt = h("input", { type: "number", inputmode: "decimal", placeholder: "₹ 0", class: "amount-in", "aria-label": t("amount") });
  const what = h("input", { type: "text", placeholder: t("what") });
  const catRow = h("div", { class: "catpick" });
  const drawCats = () => catRow.replaceChildren(...CATS.map(c => h("button", { class: c[0] === cat ? "on" : "", onclick: e => { e.preventDefault(); cat = c[0]; drawCats(); } }, c[1] + " " + t(c[2]))));
  drawCats();
  const whoRow = h("div", { class: "who swipe" });
  const newName = h("input", { type: "text", placeholder: t("newName"), style: "flex:1;min-height:38px;padding:8px 12px" });
  const drawWho = () => whoRow.replaceChildren(...names.map(n => h("button", { class: n === by ? "on" : "", onclick: e => { e.preventDefault(); by = n; newName.value = ""; drawWho(); } }, n)));
  drawWho();
  newName.addEventListener("input", () => { if (newName.value.trim()) { by = ""; drawWho(); } });
  const splitOn = h("input", { type: "checkbox" });
  const pick = h("div", { class: "who hidden", style: "margin-top:6px" });
  const splitSet = new Set(names);
  const drawSplit = () => pick.replaceChildren(...names.map(n => h("button", { class: splitSet.has(n) ? "on" : "", onclick: e => { e.preventDefault(); splitSet.has(n) ? splitSet.delete(n) : splitSet.add(n); drawSplit(); } }, n)));
  drawSplit();
  splitOn.addEventListener("change", () => pick.classList.toggle("hidden", !splitOn.checked));
  const add = h("button", { class: "btn block", style: "margin-top:10px", onclick: async () => {
    const a = parseFloat(amt.value);
    if (!(a > 0)) { amt.focus(); return toast(t("amount")); }
    const payer = newName.value.trim() || by || S.me;
    if (!payer) { newName.focus(); return toast(t("whoPaid")); }
    const split = splitOn.checked && splitSet.size ? [...splitSet] : null;
    add.disabled = true;
    try {
      const at = Date.now(), here = await herePos();
      await S.store.set("expenses", newId(), { amt: a, what: what.value.trim(), cat, by: payer, split, author: S.me || "", device: S.device, at, ...(here ? { lat: here[0], lng: here[1], place: nearestName(here[0], here[1]) } : {}) });
      if (!names.includes(payer)) await S.store.set("members", "n-" + payer.toLowerCase().replace(/\W+/g, "-"), { name: payer, at: Date.now() });
      if (!S.me) { S.me = payer; localStorage.setItem("me", payer); }
      toast("✓ " + rupee(a) + " · " + payer);
      amt.value = ""; what.value = ""; newName.value = ""; splitOn.checked = false; pick.classList.add("hidden");
    } finally { add.disabled = false; }
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
    render(true);
  } }, "＋ " + t("addExpense"));
  return h("div", { class: "card" },
    h("h2", null, "💸 " + t("addExpense")),
    amt, h("div", { style: "height:8px" }), catRow,
    compact ? null : what,
    h("div", { class: "field" }, h("span", null, t("whoPaid")), whoRow, h("div", { class: "row", style: "margin-top:6px" }, newName)),
    compact ? what : null,
    h("label", { class: "check", style: "border:0;padding:6px 0" }, splitOn, h("span", { class: "lbl" }, t("split") + " (optional)")),
    pick, add);
}

// ================= TRIP: full-screen map (MapLibre, drawn on the phone's graphics chip) =================
// The Trip tab is a full-screen map with a small trip bar. Plan, Change trip and Add stop open as normal
// pages with ordinary page scrolling (no sliding panel, no scroll-inside-scroll).
let ML = null;
const BASES = [
  ["Street", ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], 19, "© OpenStreetMap contributors"],
  ["Terrain", ["https://a.tile.opentopomap.org/{z}/{x}/{y}.png", "https://b.tile.opentopomap.org/{z}/{x}/{y}.png", "https://c.tile.opentopomap.org/{z}/{x}/{y}.png"], 17, "© OpenTopoMap (CC-BY-SA)"],
  ["Satellite", ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], 19, "© Esri"]
];
let baseIdx = +(localStorage.getItem("base2") || 0) % BASES.length;
const curOpt = () => OPTS.find(o => o.id === (window.ROUTE_OPT || "A")) || OPTS[0] || {};
const PAGES = { plan: "🗓️ Day-by-day plan", choose: "🔀 Change trip", stops: "➕ Add stops", family: "👪 Family" };

// Colour key rows: the route key, or the trip colours while comparing trips.
function legendRows() {
  const row = (style, label) => h("span", null, h("i", { style }), label);
  if (S.compare) return [...OPTS.map(o => row(`background:${o.color};height:6px`, "Trip " + o.id + (o.id === (window.ROUTE_OPT || "A") ? " ✓" : ""))),
    h("button", { class: "lg-close", onclick: e => { e.stopPropagation(); setCompare(false); } }, "✕ Close")];
  const pat = (k, lab) => h("span", null, h("b", { class: "lg-pat", html: `<svg width="26" height="8" viewBox="0 0 26 8"><line x1="3" y1="4" x2="23" y2="4" stroke="#1F1A17" stroke-width="${k === "city" ? 1.6 : 3.5}" stroke-linecap="round" ${k === "two" ? 'stroke-dasharray="6 5"' : k === "hill" ? 'stroke-dasharray="0.1 5.5"' : ""}/></svg>` }), lab);
  return [
    row(`background:${ROUTE_COL.go};height:5px`, "Going"),
    row(`background:${ROUTE_COL.back};height:5px`, "Return"),
    row(`background:${ROUTE_COL.back};height:5px;box-shadow:0 0 0 2.5px ${ROUTE_COL.go}`, "Both ways"),
    pat("hw", "4-lane"), pat("two", "2-lane"), pat("hill", "Hill / ghat ⛰️"), pat("city", "Town streets")];
}
function refreshLegend() { const b = document.querySelector(".legend .lg-body"); if (b) b.replaceChildren(...legendRows()); }

function viewTrip() {
  if (S.page) return viewTripPage();
  const wrap = h("div", { class: "map-screen" });
  wrap.append(h("div", { id: "map" }));
  const chips = [["all", "✨ " + t("all")], ["temples", "🛕 " + t("temples")], ["hotels", "🏨 " + t("hotelsOpts")], ["photo", "📸 " + t("photoSpots")],
    ["food", "🍽️ " + t("food")], ["fuel", "⛽ " + t("fuel")], ["parking", "🅿️ " + t("parkingChip")], ["hazards", "💥 Accident & traffic"], ["tolls", "₹ Tolls"], ["ghats", "⛰️ " + t("ghatsChip")], ["extra", "🛕 " + t("extraTemples")]];
  wrap.append(h("div", { class: "chips-bar" }, chips.map(([k, lab]) => h("button", { class: "chip-f" + (S.filter === k ? " on" : ""), "data-f": k, onclick: () => setFilter(k) }, lab))));
  wrap.append(h("div", { class: "legend" + (localStorage.getItem("legend2") === "0" ? " closed" : ""), onclick: e => { const el = e.currentTarget; el.classList.toggle("closed"); localStorage.setItem("legend2", el.classList.contains("closed") ? "0" : "1"); } },
    h("b", { class: "lg-h" }, "Colour key"), h("div", { class: "lg-body" }, legendRows())));
  wrap.append(h("div", { class: "map-fab" },
    h("button", { title: "Family", "aria-label": "Family on map", onclick: () => openPage("family") }, "👪"),
    h("button", { title: t("myLoc"), "aria-label": t("myLoc"), onclick: locateMe }, "📍"),
    h("button", { title: "Show / hide", "aria-label": "Show or hide things on the map", onclick: layersSheet }, "🧩"),
    h("button", { title: t("layers"), "aria-label": t("layers"), onclick: cycleBase }, "🗺️"),
    h("button", { title: t("findNear"), "aria-label": t("findNear"), onclick: nearSheet }, "🔎"),
    h("button", { title: t("checkIn"), "aria-label": t("checkIn"), onclick: checkInSheet }, "✅")));
  const o = curOpt(), st = sideTotals();
  wrap.append(h("div", { id: "peek", class: "peek-card hidden" }));
  wrap.append(h("div", { class: "trip-bar" },
    h("button", { class: "tb-main", onclick: () => openPage("plan") },
      h("div", { class: "tc-badge", style: `background:${o.color}` }, o.id),
      h("div", { style: "flex:1;min-width:0;text-align:left" },
        h("b", { class: "tb-title" }, `Trip ${o.id} · ${(TOTAL_KM + st.km).toLocaleString("en-IN")} km · ${DAYS.length - 1} days`),
        h("div", { class: "muted tb-sub" }, (st.n ? `➕ ${st.n} stop${st.n > 1 ? "s" : ""} added · ` : "") + "Tap for the day-by-day plan")),
      h("span", { class: "tb-chev" }, "›")),
    h("div", { class: "tb-btns" },
      h("button", { onclick: () => openPage("plan") }, "🗓️ Plan"),
      h("button", { onclick: () => openPage("choose") }, "🔀 Change trip"),
      h("button", { class: "accent", onclick: () => openPage("stops") }, "➕ Add stop"))));
  return wrap;
}

// ---- pages under the Trip tab (normal page scroll) ----
function openPage(p) { history.pushState({ page: p }, ""); go("trip", { page: p }); }
function backToMap(extra) { if (history.state && history.state.page) history.back(); else go("trip", { page: null, ...(extra || {}) }); if (extra) Object.assign(S, extra); }
window.addEventListener("popstate", e => { const p = (e.state || {}).page || null; if (S.tab === "trip" && S.page !== p) { S.page = p; render(); } });
function tripSwitch() {
  const cur = window.ROUTE_OPT || "A", o = curOpt();
  return h("div", { class: "card tsw-card" },
    h("div", { class: "eyebrow" }, "Your trip · tap a letter to switch"),
    h("div", { class: "tswitch" }, OPTS.map(x => h("button", { class: x.id === cur ? "on" : "", style: `--oc:${x.color}`, "aria-pressed": x.id === cur ? "true" : "false", onclick: e => switchTrip(x.id, e.currentTarget) },
      h("b", null, x.id), h("span", null, x.km.toLocaleString("en-IN") + " km")))),
    h("div", { class: "tsw-name" }, h("b", { style: `color:${o.color}` }, "Trip " + o.id + ": "), o.name),
    h("div", { class: "muted" }, `~${o.hours} h driving · home ${String(o.back || "").split(" (")[0]} · tiredness ${o.tired}/10`));
}
function switchTrip(id, btn, other) {
  if (id === (window.ROUTE_OPT || "A")) return toast("✓ Already on Trip " + id);
  if (other) other.textContent = "Switching to Trip " + id + "…";
  document.querySelectorAll(".tswitch button").forEach(b => b.classList.remove("on"));
  if (btn) { btn.classList.add("on"); btn.querySelector("span").textContent = "Switching…"; }
  localStorage.setItem("routeOpt", id); sessionStorage.setItem("switched", id); localStorage.setItem("tab", "trip");
  setTimeout(() => location.reload(), 60);
}
function viewTripPage() {
  const p = S.page;
  const head = h("div", { class: "page-head" },
    h("button", { class: "back", onclick: () => backToMap() }, "‹ Map"),
    h("div", { class: "title-xl" }, PAGES[p] || ""));
  if (p === "plan") return h("div", null, head, tripSwitch(),
    h("div", { class: "seg seg2" },
      h("button", { class: S.planMode !== "days" ? "on" : "", onclick: () => { S.planMode = "steps"; render(true); } }, "📍 " + t("steps")),
      h("button", { class: S.planMode === "days" ? "on" : "", onclick: () => { S.planMode = "days"; render(true); } }, "🗓️ Hour by hour")),
    S.planMode === "days" ? daysList() : stepsList(),
    h("button", { class: "btn block accent-soft", onclick: () => openPage("stops") }, "➕ Add a stop to this trip"));
  if (p === "choose") return h("div", null, head, tripSwitch(),
    h("button", { class: "btn block line", style: "margin-bottom:14px", onclick: () => { backToMap({ compare: true }); } }, "🗺️ See all 4 trips on the map"),
    optionsList());
  if (p === "stops") return h("div", null, head, stopsPage());
  if (p === "family") return h("div", null, head, familyPage());
  return h("div", null, head);
}

// ---- Add stops: big cards, one tap to add or remove ----
async function toggleStop(x, btn) {
  const on = !x.on; x.on = on;
  if (btn) { btn.className = "btn block " + (on ? "added" : "accent"); btn.textContent = on ? "✓ Added · tap to remove" : "＋ Add to trip"; }
  const lg = LEGS[x.det.leg], day = lg && DAYS.find(d => legsForDay(d).includes(lg));
  toast(on ? `✓ ${L(x.name).split(/[:(,]/)[0].trim()} added${day ? " to Day " + DAYS.indexOf(day) + " plan" : ""}` : "Removed " + L(x.name).split(/[:(,]/)[0].trim());
  await S.store.set("picks", "side-" + x.id, { on, by: S.me || "", at: Date.now() });
}
function stopButton(x) {
  const b = h("button", { class: "btn block " + (x.on ? "added" : "accent"), onclick: async e => { e.stopPropagation(); await toggleStop(x, b); if (S.page === "stops") render(true); } }, x.on ? "✓ Added · tap to remove" : "＋ Add to trip");
  return b;
}
// "Add to trip" button for a pin's details card (photo spots, temples off the route, palaces).
function addToTripBtn(id) { const x = sideCatalog().find(y => y.id === id); return x ? h("div", { style: "margin:6px 0 12px" }, sideLine(x), stopButton(x)) : null; }
function sideLine(x) {
  const onRoute = x.det.km <= 3;
  return h("div", { class: "row", style: "margin-bottom:8px" },
    badge(onRoute ? "On the route" : `+${x.det.km} km`, "grey"), badge(`+${(onRoute ? 0 : x.det.h) + x.visitH < 10 ? ((onRoute ? 0 : x.det.h) + x.visitH).toFixed(1) : Math.round((onRoute ? 0 : x.det.h) + x.visitH)} h`, "grey"),
    badge(`~${rupee(x.cost)} petrol`, "grey"), x.fee ? badge(x.fee, "grey") : null);
}
function stopsPage() {
  const items = sideCatalog(), st = sideTotals();
  const dayOf = x => { const lg = LEGS[x.det.leg]; return lg && DAYS.find(d => legsForDay(d).includes(lg)); };
  const days = [...new Set(items.map(x => dayOf(x)).filter(Boolean))].sort((a, b) => DAYS.indexOf(a) - DAYS.indexOf(b));
  const f = S.stopDay || "all";
  const shown = items.filter(x => f === "all" ? true : f === "added" ? x.on : dayOf(x) && DAYS.indexOf(dayOf(x)) === +f);
  return h("div", null,
    h("div", { class: "card", style: st.n ? "box-shadow:inset 0 0 0 2px var(--ok)" : "" },
      st.n ? h("b", null, `✓ ${st.n} stop${st.n > 1 ? "s" : ""} added: +${st.km} km · +${st.h.toFixed(1)} h · ~${rupee(st.cost)} petrol`)
        : h("b", null, "Pick places to add on the way."),
      h("div", { class: "muted" }, "Each card shows the extra km, time (drive + visit) and petrol from the nearest point of your route. Added stops show in that day's plan and on the map, for the whole family.")),
    h("div", { class: "seg" },
      [["all", "All"], ["added", `✓ Added (${st.n})`], ...days.map(d => [String(DAYS.indexOf(d)), `Day ${DAYS.indexOf(d)}`])].map(([k, lab]) =>
        h("button", { class: f === k ? "on" : "", onclick: () => { S.stopDay = k; render(true); } }, lab))),
    shown.length ? shown.map(x => {
      const day = dayOf(x), lg = LEGS[x.det.leg];
      return h("div", { class: "stop-card" + (x.on ? " on" : "") },
        photoInto(h("div", { class: "sc-photo" }, h("span", null, x.emoji)), x.wiki),
        h("div", { class: "sc-body" },
          h("b", { class: "sc-title" }, L(x.name)),
          h("div", { class: "muted", style: "margin:2px 0 8px" }, day ? `Day ${DAYS.indexOf(day)} · ${fmtDay(day.date, { weekday: "short", day: "numeric", month: "short" })} · ${L(place(lg.from).name).split(",")[0]} → ${L(place(lg.to).name).split(",")[0]}` : ""),
          sideLine(x),
          stopButton(x),
          h("div", { class: "row", style: "margin-top:8px" }, h("button", { class: "btn sm line", onclick: () => focusOn(x.lat, x.lng, 12) }, "📍 See on map"), ext(gdir(x.lat, x.lng), "🧭 Directions"))));
    }) : h("p", { class: "muted" }, "Nothing here yet."));
}
function sidesList() { return stopsPage(); }

// ---- map ----
// Only the map style in use is loaded (street / terrain / satellite).
const baseSrc = () => { const b = BASES[baseIdx]; return { type: "raster", tiles: b[1], tileSize: 256, maxzoom: b[2], attribution: b[3] }; };
function baseStyle() { return { version: 8, sources: { base: baseSrc() }, layers: [{ id: "base", type: "raster", source: "base" }] }; }
function cycleBase() {
  baseIdx = (baseIdx + 1) % BASES.length; localStorage.setItem("base2", baseIdx);
  const m = S.map;
  if (m && m.getLayer("base")) { m.removeLayer("base"); m.removeSource("base"); m.addSource("base", baseSrc()); m.addLayer({ id: "base", type: "raster", source: "base" }, m.getLayer("opts") ? "opts" : undefined); }
  toast("🗺️ " + BASES[baseIdx][0]);
}
// Pin and label pictures are drawn once on a canvas and handed to the map's graphics chip.
const DPR = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
const PIN_STYLE = { temples: ["#E8650A", "#fff"], home: ["#1F1A17", "#fff"], photo: ["#fff", "#C9971C"], food: ["#2E7D32", "#fff"], fuel: ["#1565C0", "#fff"], parking: ["#455A64", "#fff"], extra: ["#C9971C", "#fff"],
  hazards: ["#D32F2F", "#FFF4F2"], tolls: ["#5B3FD1", "#fff"], ghats: ["#6D3B16", "#FFF6EC"], hotels: ["#E8650A", "#fff"], hotelOn: ["#C9971C", "#F6DFA0"], family: ["#fff", "#0F766E"], side: ["#fff", "#2E7D32"], checkins: ["#fff", "#2E7D32"], me: ["#fff", "#1976D2"] };
function pinImage(map, key, text, cat, size) {
  if (map.hasImage(key)) return key;
  const [border, bg] = PIN_STYLE[cat] || PIN_STYLE.temples;
  const wide = cat === "hotels" || cat === "hotelOn";
  const ctx0 = document.createElement("canvas").getContext("2d");
  ctx0.font = `700 ${size * .45}px -apple-system, system-ui, sans-serif`;
  const w = wide ? Math.max(size, ctx0.measureText(text).width + size * .5) : size, hgt = wide ? size * .78 : size;
  const c = document.createElement("canvas"); c.width = (w + 6) * DPR; c.height = (hgt + 6) * DPR;
  const x = c.getContext("2d"); x.scale(DPR, DPR); x.translate(3, 3);
  x.shadowColor = "rgba(0,0,0,.3)"; x.shadowBlur = 3; x.shadowOffsetY = 1;
  x.fillStyle = bg; x.strokeStyle = border; x.lineWidth = size > 26 ? 2.5 : 2;
  x.beginPath(); if (wide) x.roundRect(1, 1, w - 2, hgt - 2, 7); else x.arc(w / 2, hgt / 2, size / 2 - 1.5, 0, Math.PI * 2);
  x.fill(); x.shadowColor = "transparent"; x.stroke();
  x.fillStyle = (cat === "photo" || cat === "side" || cat === "checkins" || cat === "me" || cat === "family") ? "#fff" : "#1F1A17";
  x.textAlign = "center"; x.textBaseline = "middle";
  x.font = `${/\p{Extended_Pictographic}/u.test(text) && !wide ? "" : "800 "}${wide ? size * .42 : text.length > 1 && !/\p{Extended_Pictographic}/u.test(text) ? size * .4 : size * .5}px -apple-system, "Apple Color Emoji", system-ui, sans-serif`;
  x.fillText(text, w / 2, hgt / 2 + 1);
  map.addImage(key, x.getImageData(0, 0, c.width, c.height), { pixelRatio: DPR });
  return key;
}
function labelImage(map, text, kind) {
  const key = "L|" + kind + "|" + text;
  if (map.hasImage(key)) return key;
  const fs = kind === "major" ? 12.5 : kind === "leg" ? 11 : 11.5;
  const c0 = document.createElement("canvas").getContext("2d");
  c0.font = `${kind === "minor" ? 700 : 800} ${fs}px -apple-system, system-ui, sans-serif`;
  const tw = Math.min(200, c0.measureText(text).width), w = tw + 14, hgt = fs + 9;
  const c = document.createElement("canvas"); c.width = (w + 4) * DPR; c.height = (hgt + 4) * DPR;
  const x = c.getContext("2d"); x.scale(DPR, DPR); x.translate(2, 2);
  x.shadowColor = "rgba(0,0,0,.22)"; x.shadowBlur = 3; x.shadowOffsetY = 1;
  x.fillStyle = kind === "leg-go" ? ROUTE_COL.go : kind === "leg-back" ? ROUTE_COL.back : "rgba(255,255,255,.96)";
  x.beginPath(); x.roundRect(0, 0, w, hgt, 8); x.fill(); x.shadowColor = "transparent";
  x.fillStyle = kind.startsWith("leg") ? "#fff" : kind === "major" ? "#B8430A" : "#1F1A17";
  x.font = c0.font; x.textBaseline = "middle";
  let s = text; while (x.measureText(s).width > 200 && s.length > 4) s = s.slice(0, -2);
  if (s !== text) s = s.slice(0, -1) + "…";
  x.fillText(s, 7, hgt / 2 + .5);
  map.addImage(key, x.getImageData(0, 0, c.width, c.height), { pixelRatio: DPR });
  return key;
}
const MINZ = { temples: 0, home: 0, ghats: 6, photo: 7, hazards: 7, food: 8, fuel: 8, extra: 8, parking: 9, tolls: 9, hotels: 10, checkins: 0, side: 0, me: 0, leg: 7 };
let pinFns = new Map();
// Every pin on the map, with its tap action. Rebuilt when data changes; filtered by zoom and chips.
function allPins() {
  const P = [];
  const add = (cat, lat, lng, icon, label, fn, prio, major, peek) => P.push({ cat, lat, lng, icon, label, fn, prio: prio || 5, major, peek });
  add("home", TRIP.home.lat, TRIP.home.lng, "🏠", L(TRIP.home.name).split(",").slice(-2).join(",").trim(), () => sheet(h("div", null, h("div", { class: "title-xl" }, "🏠 " + L(TRIP.home.name)), h("div", { class: "row" }, ext(gdir(TRIP.home.lat, TRIP.home.lng), "🧭 " + t("navigate"), "btn"), ext(gmap(TRIP.home.lat, TRIP.home.lng), "🗺️ Google Maps", "btn line")))), 0, true);
  TEMPLES.forEach(tp => add("temples", tp.lat, tp.lng, tp.emoji, L(tp.name), () => templeSheet(tp), 0, true, () => {
    const d = dayOfPlace(tp.id) || nightOf(tp.id), di = DAYS.findIndex(x => x.date === d), nh = HOTELS.filter(x => x.temple === tp.id).length;
    return { eyebrow: `🛕 Temple${di > 0 ? ` · Day ${di}, ${fmtDay(d, { weekday: "short", day: "numeric", month: "short" })}` : ""}`, title: L(tp.name), sub: L(tp.place),
      badges: [nh ? [`🏨 ${nh} hotels`] : null, tp.scams && tp.scams.length ? [`🚨 ${tp.scams.length} scams to know`, "red"] : null].filter(Boolean) }; }));
  PHOTO.forEach(ph => add("photo", ph.lat, ph.lng, String(ph.n), `${ph.n}. ${L(ph.name)}`, () => photoSheet(ph), 4));
  EXTRA_TEMPLES.forEach(x => add("extra", x.lat, x.lng, "🛕", L(x.name), () => extraSheet(x), 7));
  STOPS.forEach(s => { const k = s.type === "fuel" ? "fuel" : s.type === "parking" ? "parking" : "food"; add(k, s.lat, s.lng, typeIcon[s.type] || "📍", L(s.name).split(",")[0], () => stopSheet(s), 6); });
  CAUTIONS.filter(c => c.kind !== "warn").forEach(c => {
    const pts = (window.GEOMS || {})["caution-v1-" + c.km + "-" + c.line[0].join()] || c.line, mid = pts[Math.floor(pts.length / 2)];
    add("ghats", mid[0], mid[1], c.kind === "hill" ? "⛰️" : "🌫️", cautionTip(c), () => cautionSheet(c), 2, false, () => { const f = cautionFacts(c); return {
      eyebrow: c.kind === "hill" ? "⛰️ Ghat / hill section" : "🌫️ Fog area", title: L(c.name).replace(/^[^:]*:\s*/, ""), line: f.line,
      badges: [[`📏 ${c.km} km`], c.risk ? [`Risk: ${c.risk}`, /High/.test(c.risk) ? "red" : ""] : null, [`🚗 ${c.speed} km/h`], f.road ? [`🛣️ ${f.road}`] : null].filter(Boolean),
      sub: f.dirs ? "🧭 " + f.dirs : "Not on the trip you picked", nav: pts[0] }; });
  });
  HAZARDS.forEach(z => {
    const [ic] = HZ[z.kind];
    if (z.line) { const pts = (window.GEOMS || {})["hz-v1-" + z.line[0].join() + z.kind] || z.line, mid = pts[Math.floor(pts.length / 2)]; add("hazards", mid[0], mid[1], ic, `${L(z.name).split(/[:(]/)[0].trim()} · ${z.km} km`, () => hazardSheet(z), 3, false, () => ({ eyebrow: ic + " " + HZ[z.kind][2], title: L(z.name), line: pts, badges: [[`📏 ${z.km} km stretch`]], sub: L(z.t).slice(0, 140), nav: pts[0] })); }
    else add("hazards", z.lat, z.lng, ic, L(z.name).split(/[:(]/)[0].trim(), () => hazardSheet(z), 3);
  });
  TOLLS.forEach(tl => add("tolls", tl.lat, tl.lng, "₹", `${tl.name.split(/[(,]/)[0].trim()} ₹${tl.car_single}`, () => tollSheet(tl), 8));
  const picked = new Set(S.data.picks.filter(p => p.on).map(p => p.id));
  HOTELS.forEach(ho => { const on = picked.has(ho.id); P.push({ cat: "hotels", style: on ? "hotelOn" : "hotels", lat: ho.lat, lng: ho.lng, icon: `🏨 ${ho.n}${on ? " ★" : ""}`, label: ho.name, fn: () => hotelsSheet(ho.night, ho.id), prio: on ? 3 : 7,
    peek: () => ({ eyebrow: `🏨 Option ${ho.n} for ${fmtDay(ho.night, { weekday: "short", day: "numeric", month: "short" })}${on ? " · ★ shortlisted" : ""}`, title: ho.name, sub: [ho.dist, ho.parking ? "Parking: " + L(ho.parking) : ""].filter(Boolean).join(" · "),
      badges: [ho.price ? [`₹ ${L(ho.price)}`] : null, ho.rating ? [`⭐ ${ho.rating}`] : null].filter(Boolean) }) }); });
  [...S.data.checkins].forEach(r => add("checkins", r.lat, r.lng, "✓", `${r.by || ""} ${new Date(r.at).toLocaleString(loc(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`.trim(), () => sheet(h("div", null, h("h2", null, "✅ " + (r.by || t("checkIn"))), h("p", null, new Date(r.at).toLocaleString(loc())), h("p", null, r.near || ""), r.note ? h("p", null, r.note) : null)), 1));
  sideCatalog().filter(x => x.on).forEach(x => add("side", x.lat, x.lng, "✓", "➕ " + L(x.name).split(/[:(,]/)[0].trim(), () => openPage("stops"), 1, true));
  if (S.me_ll) add("me", S.me_ll[0], S.me_ll[1], "", "", () => {}, 0);
  familyRows().filter(r => r.id !== S.device && r.fresh).forEach(r => add("family", r.lat, r.lng, r.name.slice(0, 1).toUpperCase(), `${r.name} · ${r.ago}${r.dist != null ? " · " + fmtDist(r.dist) : ""}`, () => findSheet(r.id), 0, true,
    () => ({ eyebrow: "👪 Family · seen " + r.ago, title: r.name, badges: [r.dist != null ? [`📏 ${fmtDist(r.dist)} away`] : null, r.acc ? [`± ${Math.round(r.acc)} m`] : null].filter(Boolean), sub: "Full details shows an arrow that points to " + r.name })));
  return P;
}
function pinWanted(p, z) {
  const f = S.filter, hid = hiddenLayers(), cat = p.cat === "home" ? "temples" : p.cat;
  if (["temples", "checkins", "side", "me", "family"].includes(cat)) return f === "all" ? !hid.includes(cat) || cat === "me" : true;
  if (f !== "all") return cat === f;
  return !hid.includes(cat) && z >= (MINZ[cat] ?? 8);
}
function refreshPins() {
  const map = S.map; if (!map || !map.getSource("pins")) return;
  const z = map.getZoom(), names = !hiddenLayers().includes("names"), W = map.getContainer().clientWidth;
  pinFns = new Map(); const pins = [], labels = [];
  allPins().forEach((p, i) => {
    if (!pinWanted(p, z)) return;
    const id = i + 1; pinFns.set(id, p);
    const big = p.major || p.cat === "home", size = p.cat === "me" ? 18 : big ? 34 : 24;
    const icon = pinImage(map, `P|${p.style || p.cat}|${p.icon}|${size}`, p.icon, p.style || p.cat, size);
    pins.push({ type: "Feature", id, properties: { id, icon, prio: p.prio }, geometry: { type: "Point", coordinates: [p.lng, p.lat] } });
    const showName = names && p.label && (p.major || p.cat === "side" || z >= 9 || S.filter !== "all");
    // names sit right of the pin, or left of it near the buttons on the right edge
    const left = showName && map.project([p.lng, p.lat]).x > W * .55;
    if (showName) labels.push({ type: "Feature", id, properties: { id, icon: labelImage(map, p.label, p.major ? "major" : "minor"), prio: p.prio, side: left ? 1 : 0, ofs: big ? 19 : 14 }, geometry: { type: "Point", coordinates: [p.lng, p.lat] } });
  });
  if (names && z >= MINZ.leg && !S.compare && !hiddenLayers().includes("route")) (S.legTips || []).forEach(lt => {
    const id = 10000 + lt.i; pinFns.set(id, { fn: lt.fn, direct: true });
    labels.push({ type: "Feature", id, properties: { id, icon: labelImage(map, lt.text, lt.back ? "leg-back" : "leg-go"), prio: 1, ofs: 0, center: 1 }, geometry: { type: "Point", coordinates: lt.at } });
  });
  map.getSource("pins").setData({ type: "FeatureCollection", features: pins });
  map.getSource("labels").setData({ type: "FeatureCollection", features: labels });
}
function setFilter(k) {
  S.filter = k;
  document.querySelectorAll(".chip-f").forEach(b => b.classList.toggle("on", b.dataset.f === k));
  refreshPins();
  const pts = { hotels: HOTELS, photo: PHOTO, food: STOPS.filter(s => s.type === "food" || s.type === "rest"), fuel: STOPS.filter(s => s.type === "fuel"), parking: STOPS.filter(s => s.type === "parking"), extra: EXTRA_TEMPLES, tolls: TOLLS, hazards: HAZARDS.filter(z => z.lat), ghats: CAUTIONS.flatMap(c => c.line.map(p => ({ lat: p[0], lng: p[1] }))) }[k];
  if (pts && pts.length) fitAll(pts.map(p => [p.lat, p.lng])); else fitAll();
}
function applyFilter() { refreshPins(); refreshRouteVis(); }
function refreshRouteVis() {
  const map = S.map; if (!map || !map.getLayer("rt-go-hw")) return;
  const showRoute = !S.compare && !hiddenLayers().includes("route");
  ROUTE_LAYERS.forEach(id => map.setLayoutProperty(id, "visibility", showRoute ? "visible" : "none"));
  map.setLayoutProperty("opts", "visibility", S.compare ? "visible" : "none");
}
const LAYER_LIST = [["temples", "🛕", "Temples & home"], ["route", "🛣️", "Route lines"], ["hotels", "🏨", "Hotels (zoom in)"], ["photo", "📸", "Photo spots"], ["food", "🍽️", "Food stops"], ["fuel", "⛽", "Petrol stops"],
  ["parking", "🅿️", "Parking"], ["hazards", "💥", "Accident & traffic spots"], ["ghats", "⛰️", "Hills & fog"], ["tolls", "₹", "Tolls"], ["extra", "🛕", "Other temples"], ["checkins", "✅", "Check-ins"], ["side", "➕", "Your added stops"], ["family", "👪", "Family members"], ["names", "🏷️", "Place names"]];
function hiddenLayers() { try { return JSON.parse(localStorage.getItem("hideLayers") || "null") || ["parking", "tolls", "extra"]; } catch (e) { return []; } }
function layersSheet() {
  const set = hid => { localStorage.setItem("hideLayers", JSON.stringify(hid)); if (S.filter !== "all") setFilter("all"); else applyFilter(); };
  sheet(h("div", null, h("h2", null, "🧩 Show / hide on map"),
    h("p", { class: "muted", style: "margin-top:0" }, "Untick anything you don't need. Food, petrol and hotels also appear only as you zoom in, so the map stays clean."),
    h("div", null, LAYER_LIST.map(([k, ic, lab]) => h("label", { class: "check" }, h("input", { type: "checkbox", checked: hiddenLayers().includes(k) ? null : "", onchange: e => {
      const hid = new Set(hiddenLayers()); e.target.checked ? hid.delete(k) : hid.add(k); set([...hid]); } }), h("span", { class: "lbl" }, `${ic}  ${lab}`)))),
    h("div", { class: "row", style: "margin-top:10px" },
      h("button", { class: "btn line", onclick: () => { set(LAYER_LIST.map(x => x[0]).filter(k => !["temples", "route", "side"].includes(k))); closeSheet(); } }, "Only temples + route"),
      h("button", { class: "btn line", onclick: () => { set([]); closeSheet(); } }, "Show all"))));
}
function refreshHotelLayer() { refreshPins(); }
function refreshCheckins() { refreshPins(); refreshLines(); }
// Route: one line per direction laid on the real road. Colour = direction. Pattern = road type.
const ROUTE_LAYERS = ["rt-go-shared", ...["go", "back"].flatMap(d => ["hw", "two", "hill", "city"].map(k => `rt-${d}-${k}`))];
function routeWidth(mul) { return ["interpolate", ["linear"], ["zoom"], 4, 3 * mul, 7, 4.5 * mul, 10, 6 * mul, 13, 8 * mul, 16, 12 * mul]; }
async function routeFeatures() {
  const hills = hillLines(); S.hillDir = {}; S.hillRoad = {};
  const geoms = await Promise.all(LEGS.map(legGeom));
  const cell = p => Math.round(p[0] / .0012) + ":" + Math.round(p[1] / .0012), grid = new Set();
  geoms.forEach((g, i) => { if (i < RETURN_FROM) return; g.segs.forEach(sg => sg.p.forEach((p, j) => {
    const q = sg.p[j - 1] || p, n = Math.max(1, Math.ceil(km(q, p) / .1));
    for (let t = 0; t <= n; t++) grid.add(cell([q[0] + (p[0] - q[0]) * t / n, q[1] + (p[1] - q[1]) * t / n]));
  })); });
  const shared = p => { const a0 = Math.round(p[0] / .0012), b0 = Math.round(p[1] / .0012); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) if (grid.has((a0 + x) + ":" + (b0 + y))) return true; return false; };
  const feats = []; S.legTips = [];
  const line = (coords, props) => feats.push({ type: "Feature", properties: props, geometry: { type: "MultiLineString", coordinates: coords.map(r => r.map(p => [p[1], p[0]])) } });
  geoms.forEach((g, i) => {
    const lg = LEGS[i], back = i >= RETURN_FROM, dir = back ? "back" : "go";
    const date = DAYS.find(d => legsForDay(d).includes(lg));
    const legHills = hills.filter(x => g.segs.some(sg => sg.p.some((p, k) => k % 3 === 0 && nearLine(p, x.pts, 1.2))));
    legHills.forEach(x => {
      const k = x.c.km + "-" + x.c.line[0].join();
      (S.hillDir[k] ||= new Set()).add(`${back ? "Return" : "Going"}${date ? ", Day " + DAYS.indexOf(date) : ""}`);
      const mix = (S.hillRoad[k] ||= { NE: 0, NH: 0, SH: 0, CT: 0, "?": 0, legs: [] });
      mix.legs.push({ back, day: date ? DAYS.indexOf(date) : null });
      if (mix.legs.length > 1) return;
      g.segs.forEach(sg => { for (let j = 1; j < sg.p.length; j++) if (nearLine(sg.p[j], x.pts, 1.2)) mix[sg.c in mix ? sg.c : "?"] += km(sg.p[j - 1], sg.p[j]); });
    });
    const runs = { hw: [], two: [], city: [], hill: [], shared: [] };
    let cur = null, curK = null, sc = null;
    g.segs.forEach(sg => sg.p.forEach(p => {
      const k = legHills.some(x => nearLine(p, x.pts, 1.2)) ? "hill" : sg.c === "SH" ? "two" : sg.c === "CT" ? "city" : "hw";
      if (k !== curK) { const prev = cur && cur[cur.length - 1]; runs[k].push(cur = prev ? [prev, p] : [p]); curK = k; } else cur.push(p);
      if (!back && shared(p)) { if (!sc) runs.shared.push(sc = []); sc.push(p); } else sc = null;
    }));
    for (const [k, parts] of Object.entries(runs)) { const ps = parts.filter(r => r.length > 1); if (ps.length) line(ps, { leg: i, dir, kind: k }); }
    const all = g.segs.flatMap(sg => sg.p), mid = all[Math.floor(all.length / 2)];
    S.legTips.push({ i, back, at: [mid[1], mid[0]], fn: () => legSheet(lg, i), text: `${back ? "↩" : "➜"} ${date ? fmtDay(date.date, { day: "numeric", month: "short" }) + " · " : ""}${lg.km} km · ~${lg.hrs} h · ~${Math.round(lg.km / lg.hrs)} km/h` });
  });
  return feats;
}
async function optionFeatures() {
  const feats = [];
  for (const [n, o] of OPTS.entries()) for (const lg of (window.ALL_OPTION_LEGS || {})[o.id] || []) {
    const g = await legGeom(lg);
    feats.push({ type: "Feature", properties: { color: o.color, w: 1.25 - .27 * n, opt: o.id }, geometry: { type: "MultiLineString", coordinates: g.segs.map(sg => sg.p.map(p => [p[1], p[0]])) } });
  }
  return feats;
}
async function sideLineFeatures() {
  const feats = [];
  for (const x of sideCatalog().filter(y => y.on)) {
    const lg = LEGS[x.det.leg]; if (!lg || x.det.km <= 3) continue;
    const pts = (await legGeom(lg)).segs.flatMap(sg => sg.p);
    let best = pts[0], bd = 1e9; pts.forEach(p => { const d = km(p, [x.lat, x.lng]); if (d < bd) { bd = d; best = p; } });
    feats.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [[best[1], best[0]], [x.lng, x.lat]] } });
  }
  const rows = [...S.data.checkins].sort((a, b) => a.at - b.at);
  if (rows.length > 1) feats.push({ type: "Feature", properties: { ci: 1 }, geometry: { type: "LineString", coordinates: rows.map(r => [r.lng, r.lat]) } });
  return feats;
}
async function refreshLines() { if (S.map && S.map.getSource("extra-lines")) S.map.getSource("extra-lines").setData({ type: "FeatureCollection", features: await sideLineFeatures() }); }
async function drawSides() { await refreshLines(); refreshPins(); }
async function initMap() {
  if (!$("#map") || S.map) return;
  try { ML ||= await import("../vendor/maplibre/maplibre-gl.mjs"); } catch (e) { $("#map").replaceChildren(h("p", { style: "padding:120px 20px" }, "The map could not load. Check your internet and reopen the app.")); return; }
  if (!$("#map") || S.map) return;
  const map = new ML.Map({ container: "map", style: baseStyle(), center: [73.8, 24.5], zoom: 5.3, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0, fadeDuration: 0, maxZoom: 18, minZoom: 4 });
  map.touchZoomRotate.disableRotation();
  S.map = map; window.__map = map;
  map.on("load", async () => {
    if (S.map !== map) return;
    const empty = { type: "FeatureCollection", features: [] };
    ["route", "opts", "extra-lines", "pins", "labels", "hl"].forEach(id => map.addSource(id, { type: "geojson", data: empty, tolerance: .45 }));
    map.addLayer({ id: "hl-line", type: "line", source: "hl", filter: ["==", ["geometry-type"], "LineString"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#FFD400", "line-opacity": .75, "line-width": ["interpolate", ["linear"], ["zoom"], 5, 12, 10, 20, 14, 30] } });
    const dirCol = ["match", ["get", "dir"], "back", ROUTE_COL.back, ROUTE_COL.go];
    map.addLayer({ id: "opts", type: "line", source: "opts", layout: { "line-join": "round", "line-cap": "round", visibility: "none" }, paint: { "line-color": ["get", "color"], "line-width": ["interpolate", ["linear"], ["zoom"], 4, ["*", 4, ["get", "w"]], 10, ["*", 7, ["get", "w"]], 14, ["*", 10, ["get", "w"]]] } });
    map.addLayer({ id: "rt-go-shared", type: "line", source: "route", filter: ["==", ["get", "kind"], "shared"], layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": ROUTE_COL.go, "line-width": routeWidth(2.1) } });
    for (const d of ["go", "back"]) for (const k of ["hw", "two", "hill", "city"]) {
      map.addLayer({ id: `rt-${d}-${k}`, type: "line", source: "route", filter: ["all", ["==", ["get", "dir"], d], ["==", ["get", "kind"], k]],
        layout: { "line-join": "round", "line-cap": k === "two" ? "butt" : "round" },
        paint: { "line-color": dirCol, "line-width": routeWidth(k === "city" ? .5 : 1), ...(k === "two" ? { "line-dasharray": [2, 1.6] } : k === "hill" ? { "line-dasharray": [0, 1.8] } : {}) } });
    }
    map.addLayer({ id: "extra-lines", type: "line", source: "extra-lines", layout: { "line-cap": "round" }, paint: { "line-color": "#2E7D32", "line-width": 3.5, "line-dasharray": [1, 2] } });
    map.addLayer({ id: "hl-dot", type: "circle", source: "hl", filter: ["==", ["geometry-type"], "Point"], paint: { "circle-radius": 26, "circle-color": "rgba(255,212,0,.35)", "circle-stroke-color": "#FFB300", "circle-stroke-width": 3 } });
    map.addLayer({ id: "pins", type: "symbol", source: "pins", layout: { "icon-image": ["get", "icon"], "icon-allow-overlap": true, "icon-ignore-placement": false, "symbol-sort-key": ["get", "prio"], "symbol-z-order": "source" } });
    map.addLayer({ id: "labels", type: "symbol", source: "labels", layout: { "icon-image": ["get", "icon"], "icon-anchor": ["case", ["==", ["get", "center"], 1], "center", ["==", ["get", "side"], 1], "right", "left"], "icon-offset": ["case", ["==", ["get", "center"], 1], ["literal", [0, 0]], ["==", ["get", "side"], 1], ["literal", [-19, 0]], ["literal", [19, 0]]], "icon-allow-overlap": false, "icon-padding": 2, "symbol-sort-key": ["get", "prio"] } });
    const feats = await routeFeatures(); if (S.map !== map) return;
    map.getSource("route").setData({ type: "FeatureCollection", features: feats });
    refreshPins(); refreshLines(); refreshRouteVis();
    optionFeatures().then(f => map.getSource("opts") && map.getSource("opts").setData({ type: "FeatureCollection", features: f }));
    if (S.focus) { map.jumpTo({ center: [S.focus.lng, S.focus.lat], zoom: S.focus.z || 13 }); S.focus = null; } else fitAll(null, true);
  });
  map.on("moveend", () => refreshPins()); // re-place names (left/right of pins) and zoom-based pins
  map.on("click", e => {
    const b = [[e.point.x - 14, e.point.y - 14], [e.point.x + 14, e.point.y + 14]];
    // several pins under the finger: the most important one wins (temples first)
    const hits = map.queryRenderedFeatures(b, { layers: ["pins"] }).concat(map.queryRenderedFeatures(b, { layers: ["labels"] })).map(f => pinFns.get(f.properties.id)).filter(Boolean);
    if (hits.length) { showPeek(hits.reduce((a, c) => (c.prio ?? 5) < (a.prio ?? 5) ? c : a)); return; }
    if (S.compare) { const o = map.queryRenderedFeatures(b, { layers: ["opts"] })[0]; if (o) optionSheet(OPTS.find(x => x.id === o.properties.opt)); return; }
    const r = map.queryRenderedFeatures(b, { layers: ROUTE_LAYERS })[0];
    if (r) { const i = r.properties.leg, lg = LEGS[i], g = (window.GEOMS || {})["rt7-" + (lg.key || lg.from + "-" + lg.to)];
      return showPeek({ fn: () => legSheet(lg, i), peek: () => ({ eyebrow: i >= RETURN_FROM ? "↩ Return route" : "➜ Going route", title: `${L(place(lg.from).name).split(",")[0]} → ${L(place(lg.to).name)}`, line: g ? g.segs.flatMap(sg => sg.p) : null,
        badges: [[`📏 ${lg.km} km`], [`⏱ ~${lg.hrs} h`], [`🚗 ~${Math.round(lg.km / lg.hrs)} km/h`], [`⛽ ${rupee(fuelFor(lg.km).cost)}`]], sub: lg.viaNames ? "via " + L(lg.viaNames) : "" }) }); }
    closePeek();
  });
}
// Small card at the bottom for whatever you tapped; the map highlights it. "Full details" opens the rest.
function showPeek(pin) {
  if (pin.direct || !pin.peek && !pin.label) { closePeek(); return pin.fn && pin.fn(); }
  const pk = pin.peek ? pin.peek() : { eyebrow: { temples: "🛕 Temple", home: "🏠 Home", photo: "📸 Photo spot", food: "🍽️ Food stop", fuel: "⛽ Petrol", parking: "🅿️ Parking", extra: "🛕 Temple off the route", hazards: "💥 Accident / traffic spot", tolls: "₹ Toll", hotels: "🏨 Hotel option", checkins: "✅ Check-in", side: "➕ Your added stop", family: "👪 Family" }[pin.cat] || "", title: pin.label, badges: [], sub: "" };
  const nav = pk.nav || [pin.lat, pin.lng];
  const card = $("#peek"); if (!card) return;
  card.replaceChildren(...[
    h("button", { class: "pk-x", "aria-label": "Close", onclick: closePeek }, "✕"),
    h("div", { class: "eyebrow" }, pk.eyebrow || ""),
    h("b", { class: "pk-title" }, pk.title || ""),
    pk.badges && pk.badges.length ? h("div", { class: "row", style: "margin:6px 0 2px" }, pk.badges.map(b => badge(b[0], b[1] || "grey"))) : null,
    pk.sub ? h("div", { class: "muted pk-sub" }, pk.sub) : null,
    h("div", { class: "pk-btns" },
      h("button", { class: "btn", onclick: () => pin.fn && pin.fn() }, "Full details ›"),
      ext(gdir(nav[0], nav[1]), "🧭 Go", "btn line"),
      pk.line ? h("button", { class: "btn line", onclick: () => fitAll(pk.line) }, "🔍 Fit") : null)].filter(Boolean));
  card.classList.remove("hidden"); $(".trip-bar") && $(".trip-bar").classList.add("hidden");
  const m = S.map; if (!m || !m.getSource("hl")) return;
  m.getSource("hl").setData({ type: "FeatureCollection", features: [
    pk.line ? { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: pk.line.map(p => [p[1], p[0]]) } } : null,
    pin.lat != null ? { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [pin.lng, pin.lat] } } : null].filter(Boolean) });
  requestAnimationFrame(() => { if (pk.line) fitAll(pk.line); else { const q = m.project([pin.lng, pin.lat]), H = window.innerHeight - card.getBoundingClientRect().height - 80; if (q.y > H || q.y < 120) m.easeTo({ center: [pin.lng, pin.lat], offset: [0, -card.getBoundingClientRect().height / 2], duration: 500 }); } });
}
function closePeek() {
  const card = $("#peek"); if (card) card.classList.add("hidden");
  $(".trip-bar") && $(".trip-bar").classList.remove("hidden");
  if (S.map && S.map.getSource("hl")) S.map.getSource("hl").setData({ type: "FeatureCollection", features: [] });
}
function fitAll(pts, instant) {
  if (!S.map || !ML) return;
  pts = pts || [[TRIP.home.lat, TRIP.home.lng], ...TEMPLES.map(x => [x.lat, x.lng])];
  const b = new ML.LngLatBounds(); pts.forEach(p => b.extend([p[1], p[0]]));
  const pkc = $("#peek:not(.hidden)"), bar = pkc || $(".trip-bar"), legend = document.querySelector(".legend:not(.closed)");
  S.map.fitBounds(b, { padding: { top: 120, bottom: (bar ? window.innerHeight - bar.getBoundingClientRect().top : 160) + 10, left: legend ? 140 : 24, right: 64 }, maxZoom: 14, duration: instant ? 0 : 600 });
}
function focusOn(lat, lng, z) {
  closeSheet();
  if (S.tab !== "trip" || S.page || !S.map) { history.replaceState(null, ""); go("trip", { page: null, focus: { lat, lng, z: z || 13 } }); return; }
  S.map.flyTo({ center: [lng, lat], zoom: z || 13, duration: 800 });
}
function setCompare(on) { S.compare = on; refreshLegend(); refreshRouteVis(); refreshPins(); if (on) fitAll(); }
function showOptionsOnMap() { setCompare(true); }
function hideOptionsOnMap() { setCompare(false); }
function closeCompare() { setCompare(false); }
function setSheet() { /* old sliding panel removed */ }
function renderSheetInner() { if (S.tab === "trip" && S.page) render(true); }
function tripChoiceCard() {
  const o = curOpt(), st = sideTotals();
  return h("div", { class: "trip-choice", style: `--oc:${o.color}` },
    h("div", { class: "tc-top", onclick: () => { S.tab = "trip"; openPage("choose"); } },
      h("div", { class: "tc-badge" }, o.id),
      h("div", { style: "flex:1;min-width:0" },
        h("div", { class: "eyebrow" }, "Your trip · " + OPTS.length + " options"),
        h("b", { class: "tc-name" }, o.name || ""),
        h("div", { class: "muted" }, `${(o.km || 0).toLocaleString("en-IN")} km · ~${o.hours} h driving · tiredness ${o.tired}/10` + (st.n ? ` · ➕ ${st.n} added` : "")))),
    h("div", { class: "tc-btns" },
      h("button", { class: "btn", onclick: () => { S.tab = "trip"; openPage("choose"); } }, "🔀 Change trip"),
      h("button", { class: "btn line", onclick: () => { S.tab = "trip"; openPage("stops"); } }, "➕ Add stop")));
}
// ================= FAMILY ON MAP + FINDER =================
// While the app is open, each phone shares its GPS position (if that person switched it on).
// The finder shows distance and an arrow that points to a family member using GPS + the phone's compass.
const fmtDist = m => m < 1000 ? `${Math.round(m / 5) * 5} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
const bearing = (a, b) => { const r = Math.PI / 180, y = Math.sin((b[1] - a[1]) * r) * Math.cos(b[0] * r), x = Math.cos(a[0] * r) * Math.sin(b[0] * r) - Math.sin(a[0] * r) * Math.cos(b[0] * r) * Math.cos((b[1] - a[1]) * r); return (Math.atan2(y, x) / r + 360) % 360; };
const agoTxt = at => { const s = (Date.now() - at) / 1000; return s < 60 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : "over a day ago"; };
function familyRows() {
  return (S.data.locs || []).filter(r => r.lat != null).map(r => ({ ...r, name: r.name || "Family", ago: agoTxt(r.at), fresh: Date.now() - r.at < 6 * 3600e3,
    dist: S.me_ll && r.id !== S.device ? km(S.me_ll, [r.lat, r.lng]) * 1000 : null })).sort((a, b) => b.at - a.at);
}
// Everyone who joined (by the name they typed), with their last shared position if any.
function familyPeople() {
  const locs = familyRows(), out = [];
  S.data.members.filter(m => m.name && m.id !== S.device && !String(m.id).startsWith("n-")).forEach(m => { const l = locs.find(x => x.id === m.id); out.push(l ? { ...l, name: m.name } : { id: m.id, name: m.name, lat: null }); });
  locs.filter(l => l.id !== S.device && !out.some(o => o.id === l.id)).forEach(l => out.push(l));
  return out.sort((a, b) => (a.lat == null) - (b.lat == null) || a.name.localeCompare(b.name));
}
let geoWatch = null, lastSent = { at: 0, ll: null };
// Sharing is on when the person switched it on, or by default during the trip days (13-18 Jan, IST) unless they switched it off.
function tripDaysNow() { const d = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10); return d >= "2027-01-13" && d <= "2027-01-18"; }
function shareOn() { const v = localStorage.getItem("shareLoc"); return v === "1" || (v == null && tripDaysNow()); }
// Native app's own switch calls this.
window.yatraSetShare = on => {
  localStorage.setItem("shareLoc", on ? "1" : "0");
  if (on) { lastSent = { at: 0, ll: null }; startSharing(); } else { stopSharing(); S.store.remove("locs", S.device).catch(() => {}); }
  if (S.page === "family") render(true);
};
function startSharing() {
  if (!navigator.geolocation || geoWatch != null) return;
  geoWatch = navigator.geolocation.watchPosition(pos => {
    S.me_ll = [pos.coords.latitude, pos.coords.longitude]; S.me_at = Date.now(); S.me_acc = pos.coords.accuracy;
    const moved = lastSent.ll ? km(lastSent.ll, S.me_ll) * 1000 : 1e9;
    if (shareOn() && (Date.now() - lastSent.at > 5 * 60000 || (moved > 30 && Date.now() - lastSent.at > 45000))) {
      lastSent = { at: Date.now(), ll: S.me_ll };
      S.store.set("locs", S.device, { name: S.me || "Me", lat: +S.me_ll[0].toFixed(6), lng: +S.me_ll[1].toFixed(6), acc: Math.round(pos.coords.accuracy), at: Date.now() }).catch(() => {});
    }
    familyLive();
  }, () => {}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}
function stopSharing() { if (geoWatch != null) navigator.geolocation.clearWatch(geoWatch); geoWatch = null; }
function familyPage() {
  const on = shareOn();
  const name = h("input", { type: "text", value: S.me || "", placeholder: "Your name (e.g. Papa)" });
  const people = familyPeople();
  startSharing(); // reads my GPS for distances; only sends it to the family when sharing is on
  return h("div", null,
    h("div", { class: "card" },
      h("b", null, "📡 Share my location with the family"),
      h("p", { class: "muted", style: "margin:4px 0 10px" }, "On by default during the trip (13–18 Jan), and you can switch it off any time. In Safari it shares only while the app is open; the iPhone app version also shares in the background. Your phone asks for location permission once."),
      S.me ? null : h("div", { class: "field" }, name),
      h("button", { class: "btn block " + (on ? "added" : "accent"), onclick: () => {
        if (!S.me) { const v = name.value.trim(); if (!v) return toast("Type your name first"); S.me = v; localStorage.setItem("me", v); }
        localStorage.setItem("shareLoc", on ? "0" : "1");
        if (!on) { lastSent = { at: 0, ll: null }; startSharing(); toast("📡 Sharing while the app is open"); } else { S.store.remove("locs", S.device).catch(() => {}); toast("Stopped sharing"); }
        render(true);
      } }, on ? "✓ Sharing · tap to stop" : "📡 Start sharing my location"),
      S.store.kind !== "cloud" ? h("div", { style: "margin-top:10px" }, h("p", { class: "muted", style: "margin:0 0 8px" }, "⚠️ Family sync is not on yet, so phones can't see each other."), h("button", { class: "btn block line", onclick: settingsSheet }, "👪 Turn on family sync")) : null),
    h("h2", null, "👪 Family"),
    h("p", { class: "muted", style: "margin:-4px 0 8px" }, "Tap a name to track that person."),
    people.length ? people.map(r => h("div", { class: "tile" + (r.lat == null ? " off" : ""), style: "grid-template-columns:52px 1fr", onclick: () => r.lat == null ? toast(`${r.name} is not sharing location yet`) : findSheet(r.id) },
      h("div", { class: "tp", style: `width:52px;height:52px;font-size:22px;background:${r.lat == null ? "#B9B2AA" : "#0F766E"};color:#fff;font-weight:800` }, r.name.slice(0, 1).toUpperCase()),
      h("div", null, h("b", null, r.name), h("div", { class: "muted", "data-fam": r.id }, r.lat == null ? "Not sharing location yet" : `${r.dist != null ? fmtDist(r.dist) + " away · " : ""}seen ${r.ago}`),
        r.lat == null ? null : h("div", { class: "row", style: "margin-top:6px" }, h("button", { class: "btn sm", onclick: e => { e.stopPropagation(); findSheet(r.id); } }, "🧭 Track"), h("button", { class: "btn sm line", onclick: e => { e.stopPropagation(); focusOn(r.lat, r.lng, 15); } }, "📍 Map"))))) :
      h("p", { class: "muted" }, S.store.kind === "cloud" ? "Nobody else has joined yet. Send the join link from Settings." : "Turn on family sync first, then everyone joins with their name."),
    h("div", { class: "card" }, h("b", null, "🍎 Find My"), h("p", { class: "muted", style: "margin:4px 0 10px" }, "Apple's Find My also shows family on a map, even when this app is closed (turn on Share My Location there once). Its arrow-to-a-person needs iPhone 15 or newer on both phones."),
      h("a", { class: "btn block line", href: "findmy://" }, "Open Find My")));
}
// Big arrow that points to the person: GPS for both phones, the compass for which way you face.
let findState = null;
function findSheet(id) {
  startSharing();
  const arrow = h("div", { class: "find-arrow north" }, h("div", { class: "fa-needle" }));
  const dist = h("div", { class: "find-dist" }, "…"), info = h("div", { class: "muted", style: "text-align:center;margin-bottom:10px" }, "");
  const compassBtn = h("button", { class: "btn block line", onclick: async () => {
    try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== "granted") return toast("Compass not allowed"); } } catch (e) { }
    window.addEventListener("deviceorientation", onHeading, true); compassBtn.remove();
  } }, "🧭 Turn on compass arrow");
  findState = { id, arrow, dist, info };
  const r = familyRows().find(x => x.id === id);
  sheet(h("div", null, h("div", { class: "eyebrow" }, "👪 Finding"), h("div", { class: "title-xl" }, r ? r.name : "Family"), arrow, dist, info, S.heading == null ? compassBtn : null,
    h("p", { class: "muted" }, "Hold the phone flat and walk where the arrow points. GPS is good to about 5-10 m outdoors, less inside buildings and crowds."),
    h("div", { class: "row" }, r ? ext(gdir(r.lat, r.lng) + "&travelmode=walking", "🚶 Walk there in Google Maps", "btn line") : null, h("a", { class: "btn line", href: "findmy://" }, "🍎 Find My"))));
  familyLive();
}
function onHeading(e) { const hd = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null); if (hd != null) { S.heading = hd; familyLive(); } }
function familyLive() {
  if (S.page === "family") document.querySelectorAll("[data-fam]").forEach(el => { const r = familyRows().find(x => x.id === el.dataset.fam); if (r) el.textContent = `${r.dist != null ? fmtDist(r.dist) + " away · " : ""}seen ${r.ago}`; });
  if (!findState || !findState.arrow.isConnected) return;
  const r = familyRows().find(x => x.id === findState.id);
  if (!r) { findState.dist.textContent = "Not sharing"; return; }
  if (!S.me_ll) { findState.dist.textContent = "Finding you…"; return; }
  const d = km(S.me_ll, [r.lat, r.lng]) * 1000, b = bearing(S.me_ll, [r.lat, r.lng]);
  findState.dist.textContent = d < 8 ? "Very close" : fmtDist(d);
  findState.arrow.style.setProperty("--rot", ((S.heading != null ? b - S.heading : b) + 360) % 360 + "deg");
  findState.arrow.classList.toggle("north", S.heading == null);
  findState.info.textContent = `${S.heading == null ? "Arrow is drawn with north at the top until you turn on the compass. " : ""}Their location ${r.ago} · accuracy ± ${Math.round((r.acc || 10) + (S.me_acc || 10))} m`;
}
function locateMe() {
  if (!navigator.geolocation) return toast(t("locFail"));
  toast(t("locating"));
  navigator.geolocation.getCurrentPosition(pos => {
    S.me_ll = [pos.coords.latitude, pos.coords.longitude]; S.me_at = Date.now();
    if (!S.map) return;
    refreshPins(); S.map.flyTo({ center: [S.me_ll[1], S.me_ll[0]], zoom: 13, duration: 800 });
  }, () => toast(t("locFail")), { enableHighAccuracy: true, timeout: 10000 });
}



function stepsList() {
  const now = new Date();
  const order = ["home", ...LEGS.map(l => l.to)];
  const ul = h("ul", { class: "steps" });
  order.forEach((id, i) => {
    const p = place(id);
    const date = i === 0 ? DAYS[1].date : i === order.length - 1 ? DAYS[DAYS.length - 1].date : dayOfPlace(id) || nightOf(id);
    const isTemple = id !== "home";
    const done = date && atIST(date, "23:59") < now;
    const dot = h("div", { class: "dot" }, p.emoji);
    if (isTemple) wikiImg(p.wiki).then(src => { if (src) dot.replaceChildren(h("img", { src, alt: "", referrerpolicy: "no-referrer", onerror: e => e.target.remove() })); });
    const thumb = isTemple ? photoInto(h("div", { class: "thumb" }), p.wiki) : null;
    const hotelsN = HOTELS.filter(x => x.temple === id).length;
    const photos = PHOTO.filter(x => x.day === date);
    ul.append(h("li", { class: "step" + (done ? " done" : "") }, dot,
      h("div", { class: "body", onclick: () => { focusOn(p.lat, p.lng, 14); if (isTemple) templeSheet(p); } },
        h("div", { class: "eyebrow" }, (i === 0 ? "Start · " : i === order.length - 1 ? "Finish · " : `${t("day")} ${DAYS.findIndex(d => d.date === date)} · `) + (date ? fmtDay(date) : "")),
        h("b", null, L(p.name)),
        isTemple ? h("div", { class: "muted" }, L(p.place)) : null,
        thumb,
        isTemple ? h("div", { class: "row", style: "margin-top:6px" },
          hotelsN ? badge(`🏨 ${hotelsN} ${t("hotelsOpts")}`, "grey") : null,
          p.scams && p.scams.length ? badge(`🚨 ${p.scams.length} ${t("scamGuide")}`, "red") : null,
          photos.length ? badge(`📸 ${photos.length}`, "grey") : null) : null)));
    const lg = LEGS[i];
    if (lg) {
      const f = fuelFor(lg.km);
      const legPhotos = PHOTO.filter(ph => ph.day && ph.day === (i === 0 ? DAYS[1].date : dayOfPlace(lg.to)) && !photos.includes(ph));
      ul.append(h("div", { class: "leg-line" },
        h("span", null, `🚗 ${lg.km.toLocaleString("en-IN")} km`), h("span", null, `⏱ ~${lg.hrs} h`), h("span", null, `⛽ ~${rupee(f.cost)}`),
        lg.viaNames ? h("span", null, "via " + L(lg.viaNames)) : null,
        legPhotos.map(ph => h("span", { style: "cursor:pointer", onclick: () => { focusOn(ph.lat, ph.lng, 13); photoSheet(ph); } }, `📸 ${ph.n} ${L(ph.name).split(/[:(&,]/)[0].trim()}`))));
    }
  });
  return h("div", null, ul, h("p", { class: "muted" }, "Photos: Wikipedia. " + t("tapPin")));
}

function daysList() {
  const now = new Date();
  return h("div", null, DAYS.map((d, i) => dayCard(d, i, now)));
}
function dayCard(d, i, now) {
  const legs = legsForDay(d);
  const night = HOTELS.filter(x => x.night === d.date);
  const photos = PHOTO.filter(x => x.day === d.date);
  return h("div", { class: "card" },
    h("div", { class: "eyebrow" }, `${t("day")} ${i} · ${fmtDay(d.date, { weekday: "long", day: "numeric", month: "short" })}`),
    h("h2", { style: "margin:2px 0 8px" }, L(d.title)),
    legs.length ? h("div", { class: "row", style: "margin-bottom:6px" }, legs.map(lg => badge(`🚗 ${L(place(lg.from).name).split(",")[0]} → ${L(place(lg.to).name)} · ${lg.km} km · ~${lg.hrs} h · ⛽ ${rupee(fuelFor(lg.km).cost)}`, "grey"))) : null,
    timeline(d, now),
    night.length ? h("button", { class: "btn sm gold", style: "margin-top:8px", onclick: () => hotelsSheet(d.date) }, `🏨 ${t("nightStay")}: ${night.length} ${t("hotelsOpts")} · ${L(place(night[0].temple).name)}`)
      : (window.NIGHT_PLAN || {})[d.date] ? (() => { const np = place(window.NIGHT_PLAN[d.date]); return h("div", { class: "row", style: "margin-top:8px" }, badge(`🏨 Night at ${L(np.name)}: hotels not researched yet`), ext(gnear("hotel with parking", np.lat, np.lng), "🔎 Hotels on Google Maps")); })() : null,
    (() => { const sd = sidesForDay(d); return sd.length ? h("div", null, h("h3", null, "➕ Added places"), sd.map(x => h("div", { class: "row", style: "margin:4px 0" }, h("span", null, `${x.emoji} ${L(x.name)}`), h("span", { class: "spacer" }), badge(x.det.km <= 3 ? "on route" : `+${x.det.km} km · +${(x.det.h + x.visitH).toFixed(1)} h · ~${rupee(x.cost)}`, "green")))) : null; })(),
    photos.length ? h("div", null, h("h3", null, "📸 " + t("nearby")),
      h("div", { class: "row" }, photos.map(ph => h("button", { class: "btn sm line", onclick: () => photoSheet(ph) }, `${ph.n}. ${L(ph.name).split(/[(,]/)[0].trim()}`)))) : null);
}
function timeline(day, now) {
  const ul = h("ul", { class: "tl" });
  let nowIdx = -1;
  day.items.forEach((it, i) => { if (atIST(day.date, it.t) <= now) nowIdx = i; });
  const isToday = istDate(now) === day.date;
  day.items.forEach((it, i) => {
    const p = it.place ? place(it.place) : null;
    ul.append(h("li", { class: isToday ? (i < nowIdx ? "past" : i === nowIdx ? "now" : "") : "" },
      h("div", { class: "tm" }, it.t),
      h("div", { class: "ic" }, typeIcon[it.type] || (p ? p.emoji : "•")),
      h("div", null, L(it),
        it.lat ? h("div", { class: "act" }, ext(gdir(it.lat, it.lng), "🧭 " + (it.pin ? it.pin.split(",")[0] : t("navigate")), "btn sm soft"), ext(gmap(it.lat, it.lng), "🗺️", "btn sm line"))
        : p ? h("div", { class: "act" }, ext(gdir(p.lat, p.lng), "🧭 " + t("navigate"), "btn sm soft"),
          p.id !== "home" ? h("button", { class: "btn sm line", onclick: () => templeSheet(p) }, t("details")) : null) : null)));
  });
  return ul;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Snap a list of points to the real road network (OSRM), cached on the phone.
async function roadLine(pts, key) {
  if (window.GEOMS && window.GEOMS[key]) return window.GEOMS[key];
  const c = JSON.parse(localStorage.getItem(key) || "null");
  if (c) return c;
  try {
    const q = pts.map(p => `${p[1]},${p[0]}`).join(";");
    const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${q}?overview=full&geometries=geojson`);
    const j = await r.json();
    if (j.routes && j.routes[0]) { const out = j.routes[0].geometry.coordinates.map(x => [x[1], x[0]]); localStorage.setItem(key, JSON.stringify(out)); return out; }
  } catch (e) { /* offline */ }
  return pts;
}
const ROUTE_COL = { go: "#E8650A", back: "#5B3FD1" };
// after the farthest stop from home, the car is heading back
const RETURN_FROM = (() => { let bi = 0, bd = -1; LEGS.forEach((l, i) => { const p = place(l.to); const d = km([p.lat, p.lng], [TRIP.home.lat, TRIP.home.lng]); if (d > bd) { bd = d; bi = i; } }); return bi + 1; })();
function legSheet(lg, i) {
  const a = place(lg.from), b = place(lg.to), f = fuelFor(lg.km), back = i >= RETURN_FROM;
  const cs = CAUTIONS.filter(c => c.line.some(p => Math.min(...[a, b].map(x => km(p, [x.lat, x.lng]))) < lg.km));
  sheet(h("div", null,
    h("div", { class: "eyebrow", style: `color:${back ? ROUTE_COL.back : ROUTE_COL.go}` }, back ? "↩ Return route" : "➜ Going route"),
    h("div", { class: "title-xl", style: "font-size:24px" }, `${L(a.name).split(",")[0]} → ${L(b.name)}`),
    h("div", { class: "card", style: "margin-top:10px" }, kvTable([["📏 Distance", lg.km + " km"], ["⏱ Drive time", lg.realistic || "~" + lg.hrs + " h"], ["🚗 Average speed", "~" + Math.round(lg.km / lg.hrs) + " km/h"], lg.roads ? ["🛣️ Road mix", `Expressway ${lg.roads.NE} km · National highway ${lg.roads.NH} km · State / 2-lane / town ${lg.roads.SH} km`] : null, ["⛽ Petrol", `~${Math.round(f.litres)} L · ${rupee(f.cost)}`], lg.viaNames ? ["🛣️ Via", L(lg.viaNames)] : null])),
    h("div", { class: "card" }, h("h2", null, "🚦 " + t("speedLimits")), kvTable(SPEED.map(x => [L(x), x.kmh + " km/h"]))),
    (() => { const key = lg.from + "-" + lg.to, back = lg.to === "home" || lg.from === "shreenathji"; const hz = HAZARDS.filter(z => z.leg === key || (z.leg === "both" && (key === "home-salasar" || back || key === "khatu-sanwariya" || key === "sanwariya-shreenathji")) || (z.leg === "dakor-home" && key === "dakor-home"));
      return hz.length ? h("div", null, h("h2", null, "💥 Accident & traffic spots"), hz.map(hazardCard)) : null; })(),
    cs.length ? h("div", null, h("h2", null, "⛰️ " + t("ghats")), cs.map(c => h("div", { class: "card" }, h("b", null, L(c.name)), h("div", { class: "row", style: "margin:6px 0" }, badge(`📏 ${c.km} km`, "grey"), badge(`🚦 ${c.speed} km/h`)), h("div", null, L(c.t))))) : null,
    lg.alt ? h("div", { class: "card" }, h("h2", null, "↔︎ Other route"), h("p", { style: "margin:0" }, lg.alt)) : null,
    tollTable(lg.rid),
    h("div", { class: "row" }, ext(`https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lng}&destination=${b.lat},${b.lng}&waypoints=${lg.via.map(p => p[0] + "," + p[1]).join("|")}&travelmode=driving`, "🧭 Open this route in Google Maps", "btn"))));
}
// Road geometry for a leg, split by road type (from the router's step refs): NE = expressway,
// NH = national highway (mostly 4-lane divided on this trip), other = 2-lane state / town roads.
const legGeomWait = {};
function legGeom(lg) {
  const key = "rt7-" + (lg.key || lg.from + "-" + lg.to);
  if (window.GEOMS && window.GEOMS[key]) return Promise.resolve(window.GEOMS[key]);
  const c = JSON.parse(localStorage.getItem(key) || "null");
  if (c) return Promise.resolve(c);
  if (legGeomWait[key]) return legGeomWait[key];
  const a = place(lg.from), b = place(lg.to);
  const pts = [[a.lat, a.lng], ...(lg.via || []), [b.lat, b.lng]];
  return legGeomWait[key] = (async () => {
    try {
      const q = pts.map(p => `${p[1]},${p[0]}`).join(";");
      const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${q}?overview=false&steps=true&geometries=geojson`);
      const j = await r.json();
      if (!(j.routes && j.routes[0])) throw 0;
      const segs = [];
      j.routes[0].legs.forEach(L1 => L1.steps.forEach(st => {
        const ref = (st.ref || "").toUpperCase(), nm = (st.name || "").toLowerCase();
        const cls = /\bNE/.test(ref) || (!ref && /expressway/.test(nm)) ? "NE" : /\b(NH|AH)/.test(ref) || /national highway|highway|bypass|nh ?\d/.test(nm) ? "NH" : "SH";
        const raw = st.geometry.coordinates.map(x => [+x[1].toFixed(5), +x[0].toFixed(5)]);
        const thin = raw.filter((p, k) => k === 0 || k === raw.length - 1 || k % 4 === 0);
        const last = segs[segs.length - 1];
        if (last && last.c === cls) last.p.push(...thin.slice(1)); else segs.push({ c: cls, p: thin });
      }));
      const out = { segs };
      try { localStorage.setItem(key, JSON.stringify(out)); } catch (e) { /* storage full: keep in memory */ }
      return out;
    } catch (e) { return { segs: [{ c: "?", p: pts }], approx: true }; }
  })();
}
// Road type = the colour in the middle of the line. Going / return = the colour of its edge.
const ROAD_STYLE = {
  NE: { w: 6, casing: 12, dash: null, fill: "#1D4ED8", name: "Expressway" },
  NH: { w: 5, casing: 11, dash: null, fill: "#16A34A", name: "4-lane highway" },
  SH: { w: 4, casing: 10, dash: null, fill: "#FACC15", name: "2-lane / state road" },
  "?": { w: 4, casing: 10, dash: "2 8", fill: "#9CA3AF", name: "Road (unknown)" }
};
// Hills: which points of a route lie on a hill / ghat section (within ~1 km of it).
function hillLines() {
  return CAUTIONS.filter(c => c.kind === "hill").map(c => ({ c, pts: (window.GEOMS || {})["caution-v1-" + c.km + "-" + c.line[0].join()] || JSON.parse(localStorage.getItem("caution-v1-" + c.km + "-" + c.line[0].join()) || "null") || c.line }));
}
function nearLine(p, pts, maxKm) {
  const kx = 111.32 * Math.cos(p[0] * Math.PI / 180), ky = 110.57;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = (pts[i][1] - p[1]) * kx, ay = (pts[i][0] - p[0]) * ky, bx = (pts[i + 1][1] - p[1]) * kx, by = (pts[i + 1][0] - p[0]) * ky;
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    const t = L2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L2)) : 0;
    const x = ax + t * dx, y = ay + t * dy;
    if (x * x + y * y < maxKm * maxKm) return true;
  }
  return false;
}
function cautionTip(c) {
  const d = S.hillDir && S.hillDir[c.km + "-" + c.line[0].join()];
  return `${c.kind === "hill" ? "⛰️" : c.kind === "fog" ? "🌫️" : "⚠️"} ${d && d.size ? [...d].join(" · ") + " · " : ""}${c.km} km${c.risk ? " · Risk " + c.risk : " · " + c.speed + " km/h"}`;
}
function nearSheet() {
  const c = S.map ? S.map.getCenter() : null;
  const lat = c && c.lat.toFixed(4), lng = c && c.lng.toFixed(4);
  sheet(h("div", null, h("h2", null, "🔎 " + t("findNear")), h("p", { class: "muted" }, "Searches Google Maps around the centre of the map."), nearGrid(lat, lng)));
}
function nearGrid(lat, lng) {
  const qa = (icon, label, q) => h("a", { class: "qa", href: gnear(q, lat, lng), target: "_blank", rel: "noopener" }, h("span", null, icon), label);
  return h("div", null, h("div", { class: "row", style: "margin-bottom:8px" },
      h("button", { class: "btn", style: "flex:1", onclick: () => aheadSheet("fuel") }, "⛽ Petrol ahead"),
      h("button", { class: "btn", style: "flex:1", onclick: () => aheadSheet("food") }, "🍛 Food ahead")),
    h("div", { class: "muted", style: "margin-bottom:8px" }, "“Ahead” shows only places still in front of you on the route. The tiles below search Google Maps around you."),
    h("div", { class: "grid3" }, qa("⛽", t("petrol"), "petrol pump"), qa("🍛", t("veg"), "pure veg family restaurant"), qa("🅿️", t("parking"), "parking"),
    qa("🚻", t("toilet"), "clean public toilet"), qa("🏧", t("atm"), "ATM"), qa("🔧", t("mechanic"), "car mechanic"),
    qa("🏥", t("hospital"), "hospital"), qa("👮", t("police"), "police station"), qa("☕", "Tea / cafe", "cafe")));
}

// ----- detail sheets -----
const kvTable = rows => h("table", { class: "kv" }, rows.filter(Boolean).map(([k, v]) => h("tr", null, h("td", null, k), h("td", null, v))));
const list = arr => h("ul", { class: "clean" }, arr.map(x => h("li", null, L(x))));
function heroPhoto(title, eyebrow, name, sub) {
  return photoInto(h("div", { class: "photo", style: "min-height:200px" }, h("div", { class: "eyebrow" }, eyebrow), h("div", { class: "title-xl" }, name), sub ? h("div", null, sub) : null), title, true);
}
function templeSheet(tp) {
  const hotels = HOTELS.filter(x => x.temple === tp.id);
  const date = dayOfPlace(tp.id);
  const photos = PHOTO.filter(x => x.day === date);
  sheet(h("div", null,
    heroPhoto(tp.wiki, tp.emoji + " " + (date ? fmtDay(date, { weekday: "long", day: "numeric", month: "short" }) : ""), L(tp.name), L(tp.place)),
    h("div", { class: "row", style: "margin-bottom:14px" },
      ext(gdir(tp.lat, tp.lng), "🧭 " + t("navigate"), "btn"),
      ext(gname(L(tp.name), L(tp.place)), "🗺️ Google Maps", "btn line"),
      ext(gnear("parking", tp.lat, tp.lng), "🅿️ " + t("parking"), "btn line"),
      tp.contact ? h("a", { class: "btn line", href: "tel:" + tel(tp.contact) }, "📞 Temple office") : null,
      hotels.length ? h("button", { class: "btn gold", onclick: () => hotelsSheet(hotels[0].night) }, "🏨 " + hotels.length) : null),
    tp.research ? researchCards(tp.research) : null,
    !tp.research && (window.MUSTDO || {})[tp.id] ? h("div", { class: "card", style: "box-shadow:inset 0 0 0 2px var(--gold-soft)" }, h("h2", null, "⭐ Must do here"), list(window.MUSTDO[tp.id])) : null,
    h("div", { class: "card" }, h("h2", null, "🕉️ " + t("timings")),
      h("div", null, h("b", null, t("openHours") + ": "), L(tp.open), " ", verifyBadge(tp.openVerify)),
      kvTable(tp.aarti.map(a => [a[0], a[1]]))),
    (() => { const g = (window.GUIDE || {})[tp.id]; if (!g) return null; return h("div", null,
      h("div", { class: "card", style: "box-shadow:inset 0 0 0 2px #E9D9FF" }, h("h2", null, "🎟️ VIP, prices & booking"),
        kvTable(g.vip.map(x => [x.k, x.v])),
        g.vipSrc ? h("a", { class: "badge grey", href: g.vipSrc, target: "_blank", rel: "noopener" }, "Source: " + new URL(g.vipSrc).hostname) : null,
        g.phones.length ? h("div", { class: "row", style: "margin-top:10px" }, g.phones.map(([n, ph]) => h("a", { class: "btn sm", href: "tel:" + tel(ph) }, `📞 ${n}`))) : null,
        g.booking.length ? h("div", { class: "row", style: "margin-top:8px" }, g.booking.map(([n, u]) => ext(u, "🔗 " + n))) : null),
      tp.research && tp.research.where_to_do_what ? null : h("div", { class: "card" }, h("h2", null, "📍 Where to do what"),
        h("ul", { class: "clean" }, g.where.map(w => h("li", null, L(w), w.src && safeUrl(w.src) ? h("a", { href: w.src, target: "_blank", rel: "noopener", style: "font-size:12px" }, " [source]") : null))))); })(),
    h("div", { class: "card" }, h("h2", null, "🎟️ " + t("vip")), h("p", null, L(tp.vip)),
      tp.online ? h("p", null, h("b", null, t("online") + ": "), L(tp.online)) : null,
      h("h3", null, "⏰ " + t("bestTime")), h("p", null, L(tp.best)),
      h("h3", null, "⏳ " + t("wait")), h("p", null, L(tp.wait), " ", verifyBadge(tp.waitVerify))),
    tp.close && !(tp.research && tp.research.unofficial_close_darshan) ? h("div", { class: "card" }, h("h2", null, "🙏 " + t("closeDarshan")), h("p", null, L(tp.close)), badge("Unofficial · " + t("verify"))) : null,
    tp.research && tp.research.scams ? null : h("div", { class: "card", style: "box-shadow:inset 0 0 0 2px #F3C2C2" }, h("h2", null, "🚨 " + t("scams")), list(tp.scams),
      h("p", { class: "muted" }, L(SCAMS.rules[1]))),
    tp.offer && !(tp.research && tp.research.offerings) ? h("div", { class: "card" }, h("h2", null, "🥥 " + t("offerings")), h("p", null, L(tp.offer)), badge("Prices: " + t("estimate"))) : null,
    h("div", { class: "card" }, h("h2", null, "💡 " + t("tips")), list(tp.tips)),
    hotels.length ? h("div", null, h("h2", null, "🏨 " + t("hotels")), hotels.map(hotelTile)) : null,
    photos.length ? h("div", { class: "card" }, h("h2", null, "📸 " + t("nearby")), photos.map(ph => photoTile(ph))) : null,
    h("div", { class: "card" }, h("h3", { style: "margin-top:0" }, t("sources")),
      h("ul", { class: "clean" }, tp.src.map(u => safeUrl(u) ? h("li", null, h("a", { href: u, target: "_blank", rel: "noopener" }, new URL(u).hostname)) : null)))));
}
// ---- generic renderer for research records ----
const LABEL = k => ({ darshan: "Darshan", aarti: "Aarti", approx: "Approx. times", note: "Note", eight_jhankis: "8 jhankis", how_to_get_exact: "Exact times", typical_winter: "Typical winter", text: "", booking_window: "Booking window", price: "Price", tip: "Tip", shriji_card: "Shriji Card", not_vip: "Not a pass", parking: "🚗 Parking", entry: "🚪 Entry", queue_tip: "🚶 Queue", shoes: "👟 Shoes", elderly: "👵 Elders", phones: "📵 Phones", prasad: "🍮 Prasad", bhog: "🧈 Bhog", lockers: "🔐 Lockers", status: "Status" }[k] ?? k.replace(/_/g, " ").replace(/^./, c => c.toUpperCase()));
function srcLinks(v) {
  const arr = (Array.isArray(v) ? v : [v]).filter(u => safeUrl(u));
  return arr.length ? h("span", null, arr.map(u => h("a", { href: u, target: "_blank", rel: "noopener", style: "font-size:11px;margin-left:6px" }, "[" + new URL(u).hostname.replace(/^www\./, "") + "]"))) : null;
}
function rv(v) {
  if (v == null || v === "") return null;
  if (typeof v !== "object") return h("span", null, String(v));
  if (Array.isArray(v)) {
    if (v.every(x => typeof x === "string")) return h("ul", { class: "clean" }, v.map(x => h("li", null, x)));
    if (v.every(x => Array.isArray(x))) return kvTable(v.map(x => [x[0], x.slice(1).join(" ")]));
    return h("ul", { class: "clean" }, v.map(x => h("li", null,
      x.phone ? h("a", { href: "tel:" + tel(x.phone.split("(")[0]) }, "📞 " + x.phone) : null,
      x.item ? h("b", null, x.item + ": ") : null,
      x.text || x.price || x.note || x.what || "",
      x.status ? " " : null, x.status ? badge(x.status, x.status === "official" ? "green" : "grey") : null, srcLinks(x.src))));
  }
  const keys = Object.keys(v).filter(k => !/src$/.test(k) && k !== "exists");
  return h("div", null, keys.map(k => {
    const val = v[k];
    if (k === "steps") return h("div", { style: "margin:6px 0" }, h("b", null, "Steps"), h("ol", { class: "clean" }, val.map(x => h("li", null, x))));
    if (k === "status") return h("div", { style: "margin:4px 0" }, badge(val, val === "official" ? "green" : "grey"));
    const lab = LABEL(k);
    return h("div", { style: "margin:6px 0" }, lab ? h("b", null, lab + ": ") : null, rv(val), srcLinks(v[k + "_src"] || (k === "text" ? v.src : null)));
  }));
}
function researchCards(r) {
  if (!r) return null;
  const card = (title, v, style) => v == null || (Array.isArray(v) && !v.length) ? null : h("div", { class: "card", style: style || "" }, h("h2", null, title), rv(v));
  return h("div", null,
    h("div", { class: "card" }, h("h2", null, "📞 Official contacts"),
      r.official_site && safeUrl(r.official_site.split(" ")[0]) ? h("div", { style: "margin-bottom:6px" }, ext(r.official_site.split(" ")[0], "🌐 " + new URL(r.official_site.split(" ")[0]).hostname)) : null,
      r.google_rating ? h("div", { class: "muted" }, "Google rating " + r.google_rating) : null, rv(r.official_contacts)),
    card("⭐ Must do", r.must_do, "box-shadow:inset 0 0 0 2px var(--gold-soft)"),
    card("📍 Where to do what", r.where_to_do_what),
    card("🎟️ Official booking / VIP", r.vip_official, "box-shadow:inset 0 0 0 2px #E9D9FF"),
    card("🕉️ Timings (detailed)", r.timings),
    card("⏰ Best time", r.best_time), card("⏳ Waiting time", r.wait_times),
    card("🙏 Closer darshan (unofficial)", r.unofficial_close_darshan),
    card("🚨 Scams here", r.scams, "box-shadow:inset 0 0 0 2px #F3C2C2"),
    card("🥥 Offerings & prices", r.offerings),
    card("👕 Dress", r.dress_rules), card("🏛️ Facilities", r.facilities));
}
function isPicked(id) { return S.data.picks.some(p => p.id === id && p.on); }
function hotelTile(ho) {
  const tp = place(ho.temple);
  const on = isPicked(ho.id);
  const pick = S.data.picks.find(p => p.id === ho.id);
  return h("div", { class: "card", style: on ? "box-shadow:inset 0 0 0 2px var(--gold)" : "" },
    h("div", { class: "row" }, h("b", { style: "font-size:17px" }, `${ho.n}. ${ho.name}`), h("span", { class: "spacer" }), on ? badge("★ " + t("shortlisted") + (pick && pick.by ? " · " + pick.by : ""), "green") : null),
    h("div", { class: "muted" }, `${t("nightStay")} ${fmtDay(ho.night, { day: "numeric", month: "short" })} · ${L(tp.name)}`),
    kvTable([["📏 Distance", ho.dist], ["💰 Price", ho.price], ["⭐ Rating", ho.rating]]),
    ho.note ? h("p", { style: "margin:8px 0 4px" }, ho.note) : null,
    ho.check ? h("div", { class: "muted" }, "☎️ " + ho.check) : null,
    h("div", { class: "row", style: "margin-top:8px" },
      ho.phone ? h("a", { class: "btn sm", href: "tel:" + tel(ho.phone) }, "📞 " + ho.phone) : badge("Phone: not published"),
      ext(gname(ho.name, L(tp.place)), "🗺️ Google Maps"),
      ext(ho.src, "🔗 " + t("listing")),
      h("button", { class: "btn sm gold", onclick: async e => {
        e.stopPropagation();
        await S.store.set("picks", ho.id, { on: !on, by: S.me || "", at: Date.now() });
        toast(on ? "Removed" : "★ " + t("shortlisted"));
        if (!$("#sheet").classList.contains("hidden")) hotelsSheet(ho.night);
      } }, on ? "★ " + t("shortlisted") : "☆ " + t("shortlist"))));
}
function hotelsSheet(night) {
  const hs = HOTELS.filter(x => x.night === night);
  const tp = place(hs[0].temple);
  sheet(h("div", null,
    h("div", { class: "eyebrow" }, `🏨 ${hs.length} ${t("optionsFor")} ${fmtDay(night, { weekday: "short", day: "numeric", month: "short" })}`),
    h("div", { class: "title-xl", style: "font-size:26px" }, L(tp.name)),
    h("div", { class: "seg", style: "margin-top:8px" }, NIGHTS.map(n => h("button", { class: n === night ? "on" : "", onclick: () => hotelsSheet(n) }, fmtDay(n, { day: "numeric", month: "short" })))),
    hs.map(hotelTile),
    h("p", { class: "muted" }, "Most prices aren't listed online for these dates, so call. Call to confirm the family room, heater, hot water, lift and breakfast before booking. " + t("tapPin"))));
}
function photoTile(ph, onclick) {
  return h("div", { class: "tile", onclick: onclick || (() => photoSheet(ph)) },
    photoInto(h("div", { class: "tp" }, String(ph.n)), ph.wiki),
    h("div", null, h("b", null, `${ph.n}. ${L(ph.name)}`),
      h("div", { class: "muted" }, `${ph.when || ""} · ${ph.adds} · ${L(ph.light)}`),
      h("div", { class: "muted", style: "margin-top:2px" }, L(ph.note).slice(0, 90) + (L(ph.note).length > 90 ? "…" : ""))));
}
function photoSheet(ph) {
  sheet(h("div", null,
    heroPhoto(ph.wiki, `📸 ${ph.n} · ${ph.when || ""}`, L(ph.name), null),
    addToTripBtn(ph.id),
    h("div", { class: "card" }, kvTable([["⏱ Time needed", ph.adds], ["🌅 " + t("light"), L(ph.light)]]), h("p", null, L(ph.note)), approxBadge(ph.approx)),
    h("div", { class: "row" }, ext(gdir(ph.lat, ph.lng), "🧭 " + t("navigate"), "btn"), ext(gmap(ph.lat, ph.lng), "🗺️ Google Maps", "btn line"),
      S.tab !== "trip" || S.page ? h("button", { class: "btn line", onclick: () => focusOn(ph.lat, ph.lng, 13) }, "📍 Map") : null)));
}
function extraSheet(x) {
  sheet(h("div", null,
    heroPhoto(x.wiki, "🛕 " + t("extraTemples"), L(x.name), null),
    addToTripBtn(x.id),
    h("div", { class: "card" }, kvTable([["⏱ " + t("adds"), "+" + x.adds]]), approxBadge(x.approx)),
    h("div", { class: "row" }, ext(gdir(x.lat, x.lng), "🧭 " + t("navigate"), "btn"), ext(gmap(x.lat, x.lng), "🗺️ Google Maps", "btn line"))));
}
function stopSheet(s) {
  sheet(h("div", null,
    h("div", { class: "eyebrow" }, (typeIcon[s.type] || "📍") + " " + (s.type === "fuel" ? t("fuel") : s.type === "parking" ? t("parkingChip") : t("food"))),
    h("div", { class: "title-xl", style: "font-size:24px" }, L(s.name)),
    h("div", { class: "card", style: "margin-top:10px" }, h("p", { style: "margin-top:0" }, L(s.note)), h("div", { class: "row" }, verifyBadge(s.verify), approxBadge(s.approx))),
    s.washroom ? h("div", { class: "muted", style: "margin-bottom:8px" }, "🚻 " + s.washroom) : null,
    s.km != null ? h("div", { class: "muted", style: "margin-bottom:8px" }, `📍 km ${s.km} from the start of that day's drive`) : null,
    h("div", { class: "row" }, ext(gdir(s.lat, s.lng), "🧭 " + t("navigate"), "btn"), ext(gmap(s.lat, s.lng), "🗺️ Google Maps", "btn line"), s.phone ? h("a", { class: "btn line", href: "tel:" + tel(s.phone) }, "📞 " + s.phone) : null,
      ext(gnear(s.type === "fuel" ? "petrol pump" : s.type === "parking" ? "parking" : "pure veg family restaurant", s.lat, s.lng), "🔎 More nearby", "btn line"))));
}
function tollSheet(tl) {
  sheet(h("div", null, h("div", { class: "eyebrow" }, "₹ Toll plaza · " + tl.road),
    h("div", { class: "title-xl", style: "font-size:24px" }, tl.name),
    h("div", { class: "card", style: "margin-top:10px" }, kvTable([["Car, one way", "₹" + tl.car_single], tl.car_return ? ["Car, return in 24 h", "₹" + tl.car_return] : null, ["Rates from", tl.effective || "-"], ["Status", tl.status || "-"]]),
      safeUrl(tl.src) ? h("a", { class: "badge grey", href: tl.src, target: "_blank", rel: "noopener" }, "Source: " + new URL(tl.src).hostname) : null),
    h("p", { class: "muted" }, TOLL_INFO.note || ""),
    h("div", { class: "row" }, ext(gmap(tl.lat, tl.lng), "🗺️ Google Maps", "btn line"))));
}
function tollTable(rid) {
  const rows = TOLL_INFO.all.filter(x => !rid || x.leg === rid);
  if (!rows.length) return null;
  return h("div", { class: "card" }, h("h2", null, "₹ Tolls (FASTag, car)"), kvTable(rows.map(x => [x.name, "₹" + x.car_single])),
    rid && TOLL_INFO.totals && TOLL_INFO.totals[rid] != null ? h("div", { class: "row", style: "margin-top:6px" }, h("b", null, "Known total"), h("span", { class: "spacer" }), h("b", null, "₹" + TOLL_INFO.totals[rid])) : null,
    h("p", { class: "muted" }, TOLL_INFO.note || ""));
}
function hazardCard(z) {
  const [ic, col, lab] = HZ[z.kind];
  return h("div", { class: "card", style: `box-shadow:inset 4px 0 0 ${col}` },
    h("div", { class: "eyebrow", style: `color:${col}` }, ic + " " + lab + (z.km ? ` · ${z.km} km` : "")),
    h("b", null, L(z.name)), h("p", { style: "margin:6px 0" }, L(z.t)),
    h("div", { class: "row" }, z.general ? badge("General road knowledge", "grey") : null, approxBadge(z.approx || !!z.line),
      safeUrl(z.src) ? h("a", { class: "badge grey", href: z.src, target: "_blank", rel: "noopener" }, "Source: " + new URL(z.src).hostname) : null));
}
function hazardSheet(z) {
  const a = z.line ? z.line[0] : [z.lat, z.lng], b = z.line ? z.line[z.line.length - 1] : null;
  sheet(h("div", null, hazardCard(z),
    h("div", { class: "row" }, ext(gmap(a[0], a[1]), z.line ? "🗺️ Start in Google Maps" : "🗺️ Google Maps", "btn line"), b ? ext(gmap(b[0], b[1]), "🏁 End in Google Maps", "btn line") : null,
      h("button", { class: "btn line", onclick: () => { closeSheet(); roadSheet(); } }, "🛣️ " + t("roadGuide"))),
    h("h3", null, t("speedLimits")), h("div", { class: "card" }, kvTable(SPEED.map(s => [L(s), s.kmh + " km/h"])))));
}
function cautionFacts(c) {
  const k = c.km + "-" + c.line[0].join(), mix = (S.hillRoad || {})[k], dirs = (S.hillDir || {})[k];
  const tot = mix ? mix.NE + mix.NH + mix.SH + mix.CT + mix["?"] : 0;
  const road = mix && tot ? (mix.SH / tot > .5 ? "2-lane, undivided" : mix.NE / tot > .5 ? "Expressway" : "4-lane divided") : "";
  return { k, road, dirs: dirs && dirs.size ? [...dirs].join(" · ") : "", line: (window.GEOMS || {})["caution-v1-" + k] || c.line };
}
function cautionSheet(c) {
  const k = c.km + "-" + c.line[0].join(), mix = (S.hillRoad || {})[k], dirs = (S.hillDir || {})[k];
  const ends = L(c.name).replace(/^[^:]*:\s*/, "").split(/\s+-\s+/), a = c.line[0], b = c.line[c.line.length - 1];
  const hz = HAZARDS.filter(z => (z.lat && nearLine([z.lat, z.lng], c.line.length > 2 ? c.line : JSON.parse(localStorage.getItem("caution-v1-" + k) || "null") || c.line, 3)));
  const tot = mix ? mix.NE + mix.NH + mix.SH + mix.CT + mix["?"] : 0;
  const lane = mix && tot ? (mix.SH / tot > .5 ? "Mostly 2-lane / state road (undivided)" : mix.NE / tot > .5 ? "Expressway (divided)" : "Mostly 4-lane+ national highway (divided)") + ` · on your route: ${[["Expressway", mix.NE], ["4-lane+ highway", mix.NH], ["2-lane / state", mix.SH], ["Town streets", mix.CT]].filter(x => x[1] >= 1).map(x => `${x[0]} ${Math.round(x[1])} km`).join(", ")}` : "Open the map once with internet to measure";
  const riskCol = /High/.test(c.risk || "") ? "red" : "grey";
  sheet(h("div", null,
    h("div", { class: "eyebrow" }, c.kind === "hill" ? "⛰️ Ghat / hill section" : c.kind === "fog" ? "🌫️ Fog" : "⚠️ Caution"),
    h("div", { class: "title-xl", style: "font-size:22px" }, L(c.name)),
    h("div", { class: "row", style: "margin:8px 0" }, c.risk ? badge("Risk: " + c.risk, riskCol) : null, badge(`📏 ${c.km} km`, "grey"), badge(`🚗 Safe ${c.speed} km/h`)),
    h("div", { class: "card" }, kvTable([
      ["🟢 Starts", `${ends[0]} (${a[0].toFixed(3)}, ${a[1].toFixed(3)})`],
      ["🏁 Ends", `${ends[ends.length - 1]} (${b[0].toFixed(3)}, ${b[1].toFixed(3)})`],
      ["📏 Length", `about ${c.km} km`],
      ["🛣️ Road", lane],
      ["🚦 Legal limit (car)", mix && tot && mix.SH / tot > .5 ? "70 km/h (other roads, MoRTH 2018); lower where boards say" : "100 km/h on 4-lane+ divided NH (MoRTH 2018); lower where boards say"],
      ["🚗 Safe speed here", c.speed + " km/h"],
      ["🧭 On your trip", dirs && dirs.size ? [...dirs].join(" · ") : "Not on the trip you picked"],
      c.when ? ["🕒 When you pass (Trip A plan)", c.when] : null])),
    c.why ? h("div", { class: "card", style: "box-shadow:inset 0 0 0 2px #F3C2C2" }, h("h2", null, "⚠️ Why it's risky"), list(c.why.map(x => ({ en: x })))) : null,
    hz.length ? h("div", null, h("h2", null, `💥 ${hz.length} accident / traffic spot${hz.length > 1 ? "s" : ""} in this section`), hz.map(hazardCard)) : null,
    h("div", { class: "card" }, h("p", { style: "margin-top:0" }, L(c.t)), c.src ? h("div", { class: "muted" }, "Sources: ", ...[].concat(c.src).map(u => /^https?:/.test(u) ? ext(u, new URL(u).host.replace("www.", "") + " ", "") : u + " ")) : null),
    h("div", { class: "row" },
      ext(`https://www.google.com/maps/dir/?api=1&origin=${a[0]},${a[1]}&destination=${b[0]},${b[1]}&travelmode=driving`, "🗺️ Whole section in Google Maps", "btn"),
      ext(gmap(a[0], a[1]), "📍 Start", "btn line"), ext(gmap(b[0], b[1]), "🏁 End", "btn line"))));
}

// ----- check-ins (replaces photo upload) -----
function nearestName(lat, lng) {
  const all = [{ name: TRIP.home.name, lat: TRIP.home.lat, lng: TRIP.home.lng }, ...TEMPLES, ...PHOTO, ...EXTRA_TEMPLES, ...STOPS];
  let best = null, bd = 1e9;
  all.forEach(p => { const d = km([lat, lng], [p.lat, p.lng]); if (d < bd) { bd = d; best = p; } });
  return best ? (bd < 3 ? L(best.name) : `${Math.round(bd)} km from ${L(best.name)}`) : "";
}
function checkInSheet() {
  const note = h("input", { type: "text", placeholder: t("note") });
  const btn = h("button", { class: "btn block", onclick: () => {
    if (!navigator.geolocation) return toast(t("locFail"));
    btn.disabled = true; btn.textContent = t("locating");
    navigator.geolocation.getCurrentPosition(async pos => {
      const lat = +pos.coords.latitude.toFixed(5), lng = +pos.coords.longitude.toFixed(5);
      await S.store.set("checkins", newId(), { lat, lng, near: nearestName(lat, lng), note: note.value.trim(), by: S.me || "", at: Date.now() });
      toast("✅ " + t("checkIn")); closeSheet();
      if (S.map) { refreshCheckins(); S.map.flyTo({ center: [lng, lat], zoom: 12 }); }
      else render(true);
    }, () => { btn.disabled = false; btn.textContent = "✅ " + t("checkIn"); toast(t("locFail")); }, { enableHighAccuracy: true, timeout: 12000 });
  } }, "✅ " + t("checkIn"));
  sheet(h("div", null, h("h2", null, "✅ " + t("checkIn")), h("p", { class: "muted" }, t("checkinHint")), note, h("div", { style: "height:10px" }), btn,
    h("h3", null, t("checkins")), checkinList()));
}
function checkinList() {
  const rows = [...S.data.checkins].sort((a, b) => b.at - a.at);
  if (!rows.length) return h("p", { class: "muted" }, t("noCheckins"));
  return h("div", null, rows.map(r => h("div", { class: "exp" }, h("div", { class: "ico" }, "✅"),
    h("div", { class: "mid" }, h("div", null, r.near || `${r.lat}, ${r.lng}`), h("div", { class: "muted" }, `${r.by || ""} · ${new Date(r.at).toLocaleString(loc(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}${r.note ? " · " + r.note : ""}`)),
    ext(gmap(r.lat, r.lng), "📍"), delBtn(() => S.store.remove("checkins", r.id)))));
}


// ================= CHOOSE YOUR TRIP / ADD PLACES =================
const OPTS = window.ROUTE_OPTIONS || [];
function tiredBar(v) {
  const col = v >= 7 ? "var(--danger)" : v >= 6.5 ? "#F57C00" : "var(--ok)";
  return h("div", null, h("div", { class: "row" }, h("b", { style: `color:${col}` }, `${v}/10`), h("span", { class: "muted" }, v >= 7 ? "high" : v >= 6.5 ? "medium" : "lower")),
    h("div", { class: "bar" }, h("i", { style: `width:${v * 10}%;background:${col}` })));
}
function optionCard(o, full) {
  const base = OPTS[0], cur = o.id === (window.ROUTE_OPT || "A");
  const dk = o.km - base.km, dh = o.hours - base.hours;
  const st = sideTotals(o.id);
  return h("div", { class: "card", style: `box-shadow:inset 5px 0 0 ${o.color}${cur ? ",inset 0 0 0 2px " + o.color : ""}` },
    h("div", { class: "row" }, h("b", { style: `color:${o.color};font-size:13px` }, "TRIP " + o.id), cur ? badge("✓ Selected", "green") : null),
    h("div", { style: "font-weight:800;font-size:17px;margin:2px 0 6px" }, o.name),
    h("div", { class: "muted", style: "margin-bottom:6px" }, o.order.map(x => (place(x).emoji || "") + " " + L(place(x).name).split(",")[0]).join("  →  ")),
    kvTable([
      ["📏 Distance", `${o.km.toLocaleString("en-IN")} km` + (o.id !== "A" ? ` (${dk > 0 ? "+" : ""}${dk} vs A)` : "")],
      ["⏱ Driving", `~${o.hours} h` + (o.id !== "A" ? ` (${dh > 0 ? "+" : ""}${dh.toFixed(1)} h vs A)` : "")],
      ["🌙 Night driving", o.nightKm], ["🛣️ 2-lane roads", `~${o.twoLaneKm} km`], ["📅 Longest day", o.longestDay],
      ["🏠 Back home", o.back], ["🏨 Hotel nights", String(o.nights)],
      ["💰 Budget (4 people)", `${rupee(o.budget[0])} – ${rupee(o.budget[1])}`],
      st.n ? ["➕ With your added places", `+${st.km} km · +${st.h.toFixed(1)} h · +${rupee(st.cost)}`] : null]),
    h("div", { style: "margin:8px 0" }, h("b", null, "😴 Tiredness"), tiredBar(o.tired)),
    full === false ? null : h("div", null,
      h("h3", null, "👍 Pros"), h("ul", { class: "clean" }, o.pros.map(x => h("li", null, x))),
      h("h3", null, "👎 Cons"), h("ul", { class: "clean" }, o.cons.map(x => h("li", null, x)))),
    h("div", { class: "row", style: "margin-top:8px" },
      h("button", { class: "btn sm line", onclick: () => { closeSheet(); if (S.tab === "trip" && !S.page && S.map) setCompare(true); else { history.replaceState(null, ""); go("trip", { page: null, compare: true }); } } }, "🗺️ Show on map"),
      cur ? null : h("button", { class: "btn", style: `background:${o.color};flex:1`, onclick: e => switchTrip(o.id, null, e.currentTarget) }, "✓ Use Trip " + o.id)));
}
function optionSheet(o) { sheet(h("div", null, optionCard(o))); }
function optionsList() {
  return h("div", null,
    h("p", { class: "muted" }, "4 ways to do the same 5 temples. Every option keeps night driving on 4-lane highways except B. Tap “Use” to switch the whole app (map, day plan, hotels) to that trip. Your expenses and lists stay."),
    h("div", { class: "card" }, h("h2", null, "Compare"),
      h("table", { class: "kv", style: "font-size:13px" },
        h("tr", null, h("td", null, ""), OPTS.map(o => h("td", { style: `color:${o.color};text-align:center;font-weight:800` }, o.id))),
        [["km", o => o.km.toLocaleString("en-IN")], ["drive h", o => o.hours], ["longest", o => o.longestDay.split(" (")[0]], ["2-lane km", o => o.twoLaneKm], ["nights", o => o.nights], ["₹ (k)", o => `${Math.round(o.budget[0] / 1000)}-${Math.round(o.budget[1] / 1000)}`], ["tired /10", o => o.tired], ["home", o => o.back.split(" (")[0].replace(" Jan", "")]]
          .map(([k, f]) => h("tr", null, h("td", null, k), OPTS.map(o => h("td", { style: "text-align:center;font-weight:600" }, String(f(o))))))),
      h("p", { class: "muted" }, "Tiredness: our estimate from the longest day, night hours and 2-lane km. Udaipur is on the route (NH48 bypass) in every option: see ➕ Add places.")),
    OPTS.map(o => optionCard(o)));
}
// ---- side trips ----
function sideCatalog() {
  const det = window.SIDE_DETOURS || {};
  const parseH = s => { const m = String(s || "").match(/([\d.]+)(?:\s*-\s*([\d.]+))?\s*(h|min)/); if (!m) return 1; const v = m[2] ? (+m[1] + +m[2]) / 2 : +m[1]; return m[3] === "min" ? v / 60 : v; };
  const items = [
    ...PHOTO.map(p => ({ id: p.id, emoji: "📸", name: p.name, lat: p.lat, lng: p.lng, adds: p.adds, note: p.note, wiki: p.wiki, fee: (L(p.note).match(/Fee: ([^·]+)/) || [])[1] })),
    ...EXTRA_TEMPLES.filter(x => ["x-ranisati", "x-charbhuja", "x-unity"].includes(x.id)).map(x => ({ id: x.id, emoji: "🛕", name: x.name, lat: x.lat, lng: x.lng, adds: x.adds, wiki: x.wiki })),
    ...(window.SIDE_EXTRA || []).map(x => ({ ...x, emoji: "🏰" }))
  ];
  const opt = window.ROUTE_OPT || "A";
  return items.filter(x => det[x.id]).map(x => {
    const d = det[x.id][opt] || det[x.id].A;
    const visitH = parseH(x.adds);
    return { ...x, det: d, visitH, cost: d.km / TRIP.car.kmplHighway * 108, on: S.data.picks.some(p => p.id === "side-" + x.id && p.on) };
  }).sort((a, b) => a.det.km - b.det.km);
}
function sideTotals(opt) {
  const det = window.SIDE_DETOURS || {};
  const sel = sideCatalog().filter(x => x.on);
  let km = 0, hh = 0, cost = 0;
  sel.forEach(x => { const d = (det[x.id] || {})[opt || window.ROUTE_OPT || "A"] || x.det; km += d.km; hh += d.h + x.visitH; cost += d.km / TRIP.car.kmplHighway * 108; });
  return { n: sel.length, km, h: hh, cost };
}
function sidesForDay(d) {
  return sideCatalog().filter(x => x.on && LEGS[x.det.leg] && legsForDay(d).includes(LEGS[x.det.leg]));
}

// ================= AHEAD ON ROUTE (petrol / food) =================
// Uses the road route, your live location and today's direction of travel: shows only places
// still ahead of you and close to the road. Data: OpenStreetMap via Overpass, plus our planned stops.
function routeFor(legs) {
  const pts = [];
  legs.forEach(lg => {
    const a = place(lg.from), b = place(lg.to);
    const c = JSON.parse(localStorage.getItem("route-v5-" + lg.from + "-" + lg.to) || "null") || [[a.lat, a.lng], ...lg.via, [b.lat, b.lng]];
    pts.push(...c);
  });
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + km(pts[i - 1], pts[i]));
  return { pts, cum };
}
function nearestIdx(r, p, from = 0, to = r.pts.length) {
  let bi = from, bd = 1e9;
  for (let i = from; i < to; i++) { const d = km(p, r.pts[i]); if (d < bd) { bd = d; bi = i; } }
  // where the road is used both ways, take the earliest pass (the trip goes out first)
  for (let i = from; i < bi; i++) if (km(p, r.pts[i]) < bd + .5) return [i, bd];
  return [bi, bd];
}
function todaysLegs(now) {
  const d = DAYS.find(x => x.date === istDate(now));
  const l = d ? legsForDay(d) : [];
  return l.length ? l : LEGS;
}
async function aheadSheet(kind) {
  const body = h("div", null, h("p", { class: "muted" }, t("locating")));
  const label = kind === "fuel" ? "⛽ Petrol pumps ahead" : "🍛 Restaurants ahead";
  sheet(h("div", null, h("div", { class: "title-xl", style: "font-size:26px" }, label),
    h("p", { class: "muted" }, "Only places still ahead on your route and within 2 km of the road. Already-passed places and long detours are hidden."), body));
  const pos = await new Promise(res => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => res([p.coords.latitude, p.coords.longitude]), () => res(null), { enableHighAccuracy: true, timeout: 10000 }) : res(null));
  const now = new Date();
  const r = routeFor(todaysLegs(now));
  let me = pos, note = "";
  if (!me) { const np = currentDay(now) && nextPlace(currentDay(now), now); me = [TRIP.home.lat, TRIP.home.lng]; note = "Location not available, so this starts from home. "; }
  const [mi, off] = nearestIdx(r, me);
  if (off > 15) note += `You are ${Math.round(off)} km from the planned route; showing the route ahead from its nearest point. `;
  const startKm = r.cum[mi], endKm = startKm + 80;
  const ahead = []; for (let i = mi; i < r.pts.length && r.cum[i] <= endKm; i++) ahead.push(i);
  const samp = []; let last = -9;
  ahead.forEach(i => { if (r.cum[i] - last >= 2) { samp.push(r.pts[i]); last = r.cum[i]; } });
  body.replaceChildren(h("p", { class: "muted" }, "Searching OpenStreetMap along the next 80 km…"));
  let found = [];
  try {
    const line = samp.map(p => p[0].toFixed(4) + "," + p[1].toFixed(4)).join(",");
    const tag = kind === "fuel" ? '["amenity"="fuel"]' : '["amenity"~"^(restaurant|fast_food|food_court)$"]';
    const q = `[out:json][timeout:25];(node${tag}(around:2000,${line});way${tag}(around:2000,${line}););out center 120;`;
    const res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded" } });
    const j = await res.json();
    found = (j.elements || []).map(e => ({ lat: e.lat || (e.center && e.center.lat), lng: e.lon || (e.center && e.center.lon), tags: e.tags || {} })).filter(x => x.lat);
  } catch (e) { note += "Live search failed (no signal?). Showing planned stops only. "; }
  const lo = mi, hi = ahead.length ? ahead[ahead.length - 1] + 1 : mi + 1;
  const place2 = (lat, lng) => { const [i, d] = nearestIdx(r, [lat, lng], lo, hi); return { along: r.cum[i] - startKm, off: d }; };
  const rows = found.map(f => ({ ...place2(f.lat, f.lng), lat: f.lat, lng: f.lng,
    name: f.tags.name || f.tags.brand || (kind === "fuel" ? "Petrol pump" : "Restaurant"), brand: f.tags.brand || "",
    veg: /only|yes/.test(f.tags["diet:vegetarian"] || "") || /veg|thali|bhojanalaya|jain/i.test(f.tags.name || ""), cuisine: f.tags.cuisine || "", open: f.tags.opening_hours || "" }))
    .concat(STOPS.filter(s => kind === "fuel" ? s.type === "fuel" : (s.type === "food" || s.type === "rest")).map(s => ({ ...place2(s.lat, s.lng), lat: s.lat, lng: s.lng, name: L(s.name), planned: true, veg: true, note: L(s.note) })))
    .filter(x => x.along >= 0.3 && x.along <= 80 && x.off <= 2)
    .sort((a, b) => a.along - b.along);
  // drop duplicates within 150 m
  const out = []; rows.forEach(x => { if (!out.some(y => km([x.lat, x.lng], [y.lat, y.lng]) < .15)) out.push(x); });
  body.replaceChildren(...[
    note ? h("p", { class: "muted" }, note) : null,
    out.length ? h("div", null, out.slice(0, 40).map(x => h("div", { class: "exp" },
      h("div", { class: "ico", style: "flex-direction:column;width:56px;font-size:12px;font-weight:800" }, h("span", { style: "font-size:18px" }, x.along < 1 ? "<1" : Math.round(x.along)), "km"),
      h("div", { class: "mid" }, h("div", null, h("b", null, x.name)),
        h("div", { class: "muted" }, `${x.off < .1 ? "on the road" : x.off.toFixed(1) + " km off road"}${x.brand && x.brand !== x.name ? " · " + x.brand : ""}${x.cuisine ? " · " + x.cuisine : ""}${x.open ? " · " + x.open : ""}`),
        h("div", { class: "row", style: "margin-top:4px" }, x.planned ? badge("★ Planned stop", "green") : null, kind === "food" && x.veg ? badge("🟢 Veg", "green") : null)),
      ext(gdir(x.lat, x.lng), "🧭", "btn sm")))) : h("p", null, "Nothing found in the next 80 km. Try again further on."),
    h("p", { class: "muted" }, "Data: OpenStreetMap. Some pumps and dhabas may be missing; check veg-only before ordering.")].filter(Boolean));
}

// ================= TODAY =================
function viewToday() {
  const now = new Date();
  const start = new Date(TRIP.start), end = new Date(TRIP.end);
  const wrap = h("div");
  const day = currentDay(now);
  if (!day && now > end) {
    wrap.append(h("div", { class: "photo" }, h("div", { class: "title-xl" }, t("tripOver"))));
  }
  const np = day ? nextPlace(day, now) : null;
  const before = now < start;
  const tp = np && np.p.id !== "home" ? np.p : TEMPLES[0];
  const wx = h("span", null, "");
  if (np) loadWeather(np.p.lat, np.p.lng, wx);
  let eyebrow, big;
  if (before) {
    const ms = start - now, d = Math.floor(ms / 864e5), hr = Math.floor((ms % 864e5) / 36e5);
    eyebrow = t("startsIn"); big = d > 0 ? `${d} ${t("daysToGo")}` : `${hr} ${t("hoursToGo")}`;
  } else if (day) {
    eyebrow = `${t("day")} ${DAYS.indexOf(day)} · ${fmtDay(day.date, { weekday: "long", day: "numeric", month: "short" })}`; big = L(day.title);
  }
  if (day) wrap.append(photoInto(h("div", { class: "photo", onclick: () => tp && templeSheet(tp) },
    h("div", { class: "eyebrow" }, eyebrow),
    h("div", { class: "title-xl" }, big),
    np ? h("div", { class: "row" }, h("span", null, `${t("next")}: ${np.p.emoji} ${L(np.p.name)} · ${np.it.t}`), h("span", { class: "spacer" }), wx) : null), tp.wiki, true));
  if (np) wrap.append(h("div", { class: "row", style: "margin:-4px 0 14px" },
    ext(gdir(np.p.lat, np.p.lng), "🧭 " + t("navigate") + " → " + L(np.p.name).split(",")[0], "btn"),
    h("button", { class: "btn line", onclick: checkInSheet }, "✅ " + t("checkIn"))));

  wrap.append(tripChoiceCard(false));
  // money at a glance (same numbers as Money tab)
  const m = money();
  wrap.append(h("div", { class: "card", onclick: e => { if (e.target.closest("button")) return; go("money"); } },
    h("div", { class: "row" }, h("div", null, h("div", { class: "eyebrow" }, t("totalSpent")), h("div", { class: "big-total" }, rupee(m.total))), h("span", { class: "spacer" }), h("span", { class: "muted" }, `${m.rows.length} ›`)),
    Object.keys(m.byPayer).length ? payerBars(m) : null, syncNote()));
  wrap.append(expenseForm(true));
  const recent = [...S.data.expenses].sort((a, b) => b.at - a.at).slice(0, 3);
  if (recent.length) wrap.append(h("div", { class: "card" }, h("div", { class: "row" }, h("h2", { style: "margin:0" }, "🧾 Just added"), h("span", { class: "spacer" }), h("button", { class: "btn sm line", onclick: () => go("money") }, "All ›")),
    h("p", { class: "muted", style: "margin:4px 0" }, "Added by mistake? Tap it to change, or 🗑 to delete."), recent.map(expRow)));

  wrap.append(h("div", { class: "card" }, h("h2", null, "🔎 " + t("findNear")), nearGrid()));
  if (day) wrap.append(h("div", { class: "card" }, h("h2", null, "🗓️ " + L(day.title)), timeline(day, now),
    h("button", { class: "btn sm line", style: "margin-top:8px", onclick: () => { S.tab = "trip"; S.planMode = "days"; openPage("plan"); } }, t("days") + " ›")));
  return wrap;
}
async function loadWeather(lat, lng, el) {
  const key = `wx-${lat}-${lng}`;
  const c = JSON.parse(sessionStorage.getItem(key) || "null");
  if (c && Date.now() - c.at < 30 * 60000) { el.textContent = c.txt; return; }
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&daily=temperature_2m_min,temperature_2m_max&timezone=Asia%2FKolkata&forecast_days=1`);
    const j = await r.json();
    const code = j.current.weather_code;
    const ic = code >= 45 && code <= 48 ? "🌫️" : code >= 51 ? "🌧️" : code >= 2 ? "⛅" : "☀️";
    const txt = `${ic} ${Math.round(j.current.temperature_2m)}° · ${Math.round(j.daily.temperature_2m_min[0])}°/${Math.round(j.daily.temperature_2m_max[0])}°`;
    el.textContent = txt; sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), txt }));
  } catch (e) { /* offline */ }
}

// ================= PLACES =================
function viewPlaces() {
  const tabs = [["temples", "🛕 " + t("temples")], ["photo", "📸 " + t("photoSpots")], ["hotels", "🏨 " + t("hotelsOpts")], ["must", "⭐ Must do"], ["food", "🍽️ " + t("foodFuel")], ["extra", "🛕 " + t("extraTemples")], ["scams", "🚨 " + t("scamGuide")]];
  const body = {
    temples: () => TEMPLES.map(tp => {
      const date = dayOfPlace(tp.id);
      return h("div", { class: "tile", onclick: () => templeSheet(tp) }, photoInto(h("div", { class: "tp" }, tp.emoji), tp.wiki),
        h("div", null, h("b", null, L(tp.name)), h("div", { class: "muted" }, (date ? fmtDay(date) + " · " : "") + L(tp.place)),
          h("div", { class: "row", style: "margin-top:4px" }, badge(`🕉️ ${tp.aarti.length}`, "grey"), badge(`🚨 ${tp.scams.length}`, "red"), HOTELS.some(x => x.temple === tp.id) ? badge("🏨 " + HOTELS.filter(x => x.temple === tp.id).length, "grey") : null)));
    }),
    photo: () => [h("p", { class: "muted" }, "Numbers match the photo-spot list and the gold pins on the map."), ...PHOTO.map(ph => photoTile(ph))],
    hotels: () => NIGHTS.map(n => {
      const hs = HOTELS.filter(x => x.night === n), tp = place(hs[0].temple);
      const pick = hs.find(x => isPicked(x.id));
      return h("div", { class: "tile", onclick: () => hotelsSheet(n) }, photoInto(h("div", { class: "tp" }, "🏨"), tp.wiki),
        h("div", null, h("div", { class: "eyebrow" }, `${t("nightStay")} · ${fmtDay(n)}`), h("b", null, L(tp.name)),
          h("div", { class: "muted" }, hs.map(x => `${x.n}. ${x.name}`).join(" · ")),
          pick ? badge("★ " + pick.name, "green") : badge(`${hs.length} ${t("hotelsOpts")} · pick one`)));
    }),
    food: () => ["food", "rest", "fuel", "parking"].flatMap(ty => STOPS.filter(s => s.type === ty).map(s => h("div", { class: "tile", onclick: () => stopSheet(s) },
      h("div", { class: "tp", style: "font-size:34px" }, typeIcon[s.type] || "📍"),
      h("div", null, h("b", null, L(s.name)), h("div", { class: "muted" }, L(s.note)), h("div", { class: "row", style: "margin-top:4px" }, verifyBadge(s.verify), approxBadge(s.approx)))))),
    extra: () => [h("p", { class: "muted" }, "Optional. Time shown is what each adds to the day."), ...EXTRA_TEMPLES.map(x => h("div", { class: "tile", onclick: () => extraSheet(x) },
      photoInto(h("div", { class: "tp" }, "🛕"), x.wiki), h("div", null, h("b", null, L(x.name)), h("div", { class: "muted" }, "+" + x.adds), approxBadge(x.approx))))],
    scams: scamsView,
    must: () => TEMPLES.map(tp => h("div", { class: "card" }, h("div", { class: "row" }, h("h2", { style: "margin:0" }, tp.emoji + " " + L(tp.name)), h("span", { class: "spacer" }), h("button", { class: "btn sm line", onclick: () => templeSheet(tp) }, t("details"))), tp.research && tp.research.must_do ? rv(tp.research.must_do) : null, list((window.MUSTDO || {})[tp.id] || [])))
  }[S.placesTab];
  return h("div", null,
    h("div", { class: "title-xl" }, t("tabPlaces")),
    h("div", { class: "seg" }, tabs.map(([k, lab]) => h("button", { class: S.placesTab === k ? "on" : "", onclick: () => { S.placesTab = k; render(); } }, lab))),
    body());
}
function scamsView() {
  return [
    h("div", { class: "card", style: "box-shadow:inset 0 0 0 2px #F3C2C2" }, h("h2", null, "🚨 " + t("rules")), list(SCAMS.rules)),
    h("div", { class: "card" }, h("h2", null, "🚩 " + t("redFlags")), list(SCAMS.flags)),
    h("div", { class: "card" }, h("h2", null, "💰 " + t("knownPrices")), list(SCAMS.prices), badge(t("verify"))),
    h("div", { class: "card" }, h("h2", null, "🛣️ " + t("roadScams")), list(SCAMS.road)),
    h("h2", null, t("atEach")),
    ...TEMPLES.map(tp => h("div", { class: "card" },
      h("div", { class: "row" }, h("h2", { style: "margin:0" }, tp.emoji + " " + L(tp.name)), h("span", { class: "spacer" }), tp.contact ? h("a", { class: "btn sm line", href: "tel:" + tel(tp.contact) }, "📞 Office") : null),
      tp.research && tp.research.scams ? rv(tp.research.scams) : list(tp.scams),
      tp.research && tp.research.unofficial_close_darshan ? h("div", null, h("h3", null, "🙏 " + t("closeDarshan")), rv(tp.research.unofficial_close_darshan)) : tp.close ? h("div", null, h("h3", null, "🙏 " + t("closeDarshan")), h("p", { style: "margin:0" }, L(tp.close))) : null)),
null
  ];
}

// ================= MONEY =================
const CAT_COL = { fuel: "#E8650A", toll: "#5B3FD1", food: "#2E7D32", hotel: "#C9971C", prasad: "#D81B60", parking: "#455A64", shopping: "#00897B", other: "#8D6E63" };
const BUDGET_KEY = { fuel: "fuel", toll: "toll", parking: "park", hotel: "hotel", food: "food", prasad: "prasad" };
S.mf = { by: "", cat: "", day: "" };
function viewMoney() {
  const m = money();
  const plannedLo = TRIP.budget.reduce((a, b) => a + b.lo, 0), plannedHi = TRIP.budget.reduce((a, b) => a + b.hi, 0);
  const cats = Object.entries(m.byCat).sort((a, b) => b[1] - a[1]);
  // donut
  let acc = 0;
  const grad = cats.map(([k, v]) => { const a0 = acc / (m.total || 1) * 360; acc += v; return `${CAT_COL[k] || "#999"} ${a0}deg ${acc / (m.total || 1) * 360}deg`; }).join(",");
  const donut = h("div", { style: `width:150px;height:150px;border-radius:50%;flex:none;background:${m.total ? `conic-gradient(${grad})` : "var(--bg)"};display:grid;place-items:center` },
    h("div", { style: "width:96px;height:96px;border-radius:50%;background:var(--card);display:grid;place-items:center;text-align:center" }, h("div", null, h("b", { style: "font-size:17px" }, rupee(m.total)), h("div", { class: "muted", style: "font-size:11px" }, t("total")))));
  // by day
  const byDay = {};
  m.rows.forEach(r => { const d = istDate(new Date(r.at)); byDay[d] = (byDay[d] || 0) + (+r.amt || 0); });
  const days = Object.keys(byDay).sort();
  const dayMax = Math.max(1, ...Object.values(byDay));
  const nDays = Math.max(1, days.length);
  const people = Math.max(4, memberNames().length);
  const fuel = m.byCat.fuel || 0;
  const biggest = m.rows.reduce((a, r) => (+r.amt || 0) > (+(a && a.amt) || 0) ? r : a, null);
  // filters
  const f = S.mf;
  const shown = m.rows.filter(r => (!f.by || r.by === f.by) && (!f.cat || r.cat === f.cat) && (!f.day || istDate(new Date(r.at)) === f.day));
  const shownTotal = shown.reduce((a, r) => a + (+r.amt || 0), 0);
  const sel = (key, opts, lab) => h("select", { style: "flex:1;min-height:40px;padding:8px 10px;font-size:14px", onchange: e => { S.mf[key] = e.target.value; render(true); } },
    h("option", { value: "" }, lab), opts.map(([v, txt]) => h("option", { value: v, selected: f[key] === v }, txt)));
  return h("div", null,
    h("div", { class: "title-xl" }, t("tabMoney")),
    h("div", { class: "card" },
      h("div", { class: "eyebrow" }, t("totalSpent")), h("div", { class: "big-total" }, rupee(m.total)),
      h("div", { class: "muted", style: "margin-top:4px" }, `${Math.round(m.total / plannedHi * 100)}% ${t("spentOf")} ${rupee(plannedLo)}–${rupee(plannedHi)}`),
      h("div", { class: "bar" }, h("i", { style: `width:${Math.min(100, m.total / plannedHi * 100).toFixed(0)}%` })),
      h("div", { class: "stats", style: "margin-top:12px" },
        h("div", { class: "stat" }, h("b", null, rupee(m.total / people)), h("span", null, `per person (${people})`)),
        h("div", { class: "stat" }, h("b", null, rupee(m.total / nDays)), h("span", null, "per day")),
        h("div", { class: "stat" }, h("b", null, "₹" + (fuel / TOTAL_KM).toFixed(1)), h("span", null, "petrol / km")),
        h("div", { class: "stat" }, h("b", null, m.rows.length), h("span", null, "entries"))),
      syncNote()),
    expenseForm(false),
    h("div", { class: "card" }, h("h2", null, "📊 " + t("byCategory")),
      cats.length ? h("div", { class: "row", style: "gap:16px;align-items:center" }, donut,
        h("div", { style: "flex:1;min-width:140px" }, cats.map(([k, v]) => { const c = CATS.find(x => x[0] === k) || CATS[7]; return h("div", { class: "row", style: "margin:5px 0;flex-wrap:nowrap" },
          h("i", { style: `width:10px;height:10px;border-radius:3px;background:${CAT_COL[k]};flex:none` }), h("span", { style: "flex:1" }, c[1] + " " + t(c[2])), h("b", null, rupee(v)), h("span", { class: "muted" }, Math.round(v / m.total * 100) + "%")); })))
      : h("p", { class: "muted" }, t("noExpenses"))),
    h("div", { class: "card" }, h("h2", null, "🎯 Budget vs actual"),
      TRIP.budget.map(b => { const k = Object.keys(BUDGET_KEY).find(x => BUDGET_KEY[x] === b.k); const v = m.byCat[k] || 0; const over = v > b.hi;
        return h("div", { style: "margin:9px 0" }, h("div", { class: "row" }, h("span", null, L(b).split(" — ")[0]), h("span", { class: "spacer" }), h("b", { style: over ? "color:var(--danger)" : "" }, rupee(v)), h("span", { class: "muted" }, ` / ${rupee(b.hi)}`)),
          h("div", { class: "bar" }, h("i", { style: `width:${Math.min(100, v / b.hi * 100).toFixed(0)}%;${over ? "background:var(--danger)" : ""}` }))); }),
      (() => { const extra = (m.byCat.shopping || 0) + (m.byCat.other || 0); return extra ? h("div", { class: "muted" }, `Not in the plan (shopping, other): ${rupee(extra)}`) : null; })()),
    h("div", { class: "card" }, h("h2", null, "👨‍👩‍👧‍👦 " + t("perPerson")), payerBars(m)),
    days.length ? h("div", { class: "card" }, h("h2", null, "🗓️ By day"),
      h("div", { style: "display:flex;align-items:flex-end;gap:8px;height:140px;padding-top:10px" }, days.map(d => h("div", { style: "flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end", onclick: () => { S.mf.day = S.mf.day === d ? "" : d; render(true); } },
        h("span", { style: "font-size:11px;font-weight:800" }, rupee(byDay[d])),
        h("i", { style: `display:block;width:100%;max-width:44px;border-radius:8px 8px 3px 3px;height:${Math.max(4, byDay[d] / dayMax * 100)}px;background:${f.day === d ? "var(--ink)" : "linear-gradient(180deg,var(--accent),var(--gold))"}` }),
        h("span", { class: "muted", style: "font-size:11px" }, fmtDay(d, { day: "numeric", month: "short" }))))),
      biggest ? h("p", { class: "muted" }, `Biggest: ${rupee(+biggest.amt)} · ${biggest.what || t((CATS.find(c => c[0] === biggest.cat) || CATS[7])[2])} · ${biggest.by}`) : null) : null,
    h("div", { class: "card" }, h("h2", null, "🤝 " + t("settle")),
      m.moves.length ? m.moves.map(([a, b2, x]) => h("div", { class: "row", style: "margin:6px 0" }, h("b", null, a), "→", h("b", null, b2), h("span", { class: "spacer" }), h("b", null, rupee(x)))) : h("p", { class: "muted" }, t("nothingToSettle"))),
    h("div", { class: "card" }, h("div", { class: "row" }, h("h2", { style: "margin:0" }, t("allExpenses")), h("span", { class: "spacer" }),
        m.rows.length ? h("button", { class: "btn sm line", onclick: () => exportCsv(m.rows) }, "⬇︎ CSV") : null),
      h("div", { class: "row", style: "margin:10px 0" },
        sel("by", Object.keys(m.byPayer).map(n => [n, n]), "👤 All people"),
        sel("cat", CATS.filter(c => m.byCat[c[0]]).map(c => [c[0], c[1] + " " + t(c[2])]), "🏷️ All types"),
        sel("day", days.map(d => [d, fmtDay(d, { day: "numeric", month: "short" })]), "🗓️ All days")),
      (f.by || f.cat || f.day) ? h("div", { class: "row", style: "margin-bottom:6px" }, h("b", null, `${shown.length} shown · ${rupee(shownTotal)}`), h("span", { class: "spacer" }), h("button", { class: "btn sm line", onclick: () => { S.mf = { by: "", cat: "", day: "" }; render(true); } }, "Clear")) : null,
      shown.length ? h("p", { class: "muted", style: "margin:0 0 4px;font-size:12.5px" }, "Tap an expense to change it or delete it.") : null,
      shown.length ? shown.map(expRow) : h("p", { class: "muted" }, t("noExpenses"))),
    h("div", { class: "card" }, h("h2", null, "💰 " + t("planned")),
      kvTable([...TRIP.budget.map(b => [L(b), `${rupee(b.lo)} – ${rupee(b.hi)}`]), [h("b", null, t("total")), `${rupee(plannedLo)} – ${rupee(plannedHi)}`]])));
}
async function exportCsv(rows) {
  const q = v => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
  const csv = "Date,Amount,Category,What,Paid by,Split among\n" + rows.map(r => [new Date(r.at).toLocaleString("en-IN"), r.amt, r.cat, r.what, r.by, (r.split || []).join(" ")].map(q).join(",")).join("\n");
  const file = new File([csv], "yatra-expenses.csv", { type: "text/csv" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: "Yatra expenses" }); return; } catch (e) { /* cancelled */ } }
  const a = h("a", { href: URL.createObjectURL(file), download: "yatra-expenses.csv" }); document.body.append(a); a.click(); a.remove();
}

// ================= MORE =================
function viewMore() {
  const item = (icon, label, sub, fn) => h("div", { class: "tile", style: "grid-template-columns:52px 1fr", onclick: fn },
    h("div", { class: "tp", style: "width:52px;height:52px;font-size:24px" }, icon), h("div", null, h("b", null, label), sub ? h("div", { class: "muted" }, sub) : null));
  return h("div", null,
    h("div", { class: "title-xl" }, t("tabMore")),
    item("🔀", "Choose your trip", `4 route orders compared · now Trip ${window.ROUTE_OPT || "A"}`, () => { S.tab = "trip"; openPage("choose"); }),
    item("➕", "Add places", "Udaipur, Pushkar, Chittorgarh, Laxmangarh and more, with km, time and ₹", () => { S.tab = "trip"; openPage("stops"); }),
    item("🗓️", t("days"), "Hour by hour, every day", () => { S.tab = "trip"; S.planMode = "days"; openPage("plan"); }),
    item("✅", t("checkins"), `${S.data.checkins.length} · ${t("checkinHint")}`, checkInSheet),
    item("🛣️", t("roadGuide"), t("ghats") + " · " + t("speedLimits") + " · " + t("petrolPrices"), roadSheet),
    item("🆘", t("sosTitle"), "112 · 108 · hospitals · police", sosSheet),
    item("⚙︎", t("settings") + " · " + t("syncTitle"), S.store.kind === "cloud" ? t("syncOn") : t("syncOff"), settingsSheet),
    item("🌐", t("language"), S.lang === "en" ? "English → ગુજરાતી" : "ગુજરાતી → English", toggleLang),
    packingCard());
}
function packingCard() {
  const state = Object.fromEntries(S.data.packing.map(p => [p.id, p]));
  const items = PACKING.map((p, i) => ({ id: "d" + i, label: L(p) }))
    .concat(S.data.packing.filter(p => p.id.startsWith("c-") && p.label).map(p => ({ id: p.id, label: p.label, custom: true })));
  const done = items.filter(x => state[x.id] && state[x.id].done).length;
  const inp = h("input", { type: "text", placeholder: t("addItem") });
  return h("div", { class: "card" },
    h("h2", null, `🎒 ${t("packing")} · ${done}/${items.length}`),
    h("div", { class: "bar" }, h("i", { style: `width:${(done / items.length * 100).toFixed(0)}%` })),
    items.map(it => {
      const st = state[it.id] || {};
      const cb = h("input", { type: "checkbox", checked: !!st.done, onchange: () => S.store.set("packing", it.id, { ...(it.custom ? { label: it.label } : {}), done: cb.checked, by: S.me || "", at: Date.now() }) });
      return h("label", { class: "check" + (st.done ? " done" : "") }, cb, h("span", { class: "lbl" }, it.label), st.done && st.by ? h("span", { class: "by" }, st.by) : null,
        it.custom ? delBtn(() => S.store.remove("packing", it.id)) : null);
    }),
    h("div", { class: "row", style: "margin-top:10px" }, h("div", { style: "flex:1" }, inp),
      h("button", { class: "btn", onclick: () => { const v = inp.value.trim(); if (!v) return; S.store.set("packing", "c-" + newId(), { label: v, done: false, by: S.me || "", at: Date.now() }); inp.value = ""; } }, "＋")));
}
function roadSheet() {
  const kmI = h("input", { type: "number", inputmode: "decimal", value: String(TOTAL_KM) });
  const kmpl = h("input", { type: "number", inputmode: "decimal", value: String(TRIP.car.kmplHighway) });
  const price = h("input", { type: "number", inputmode: "decimal", value: "110" });
  const out = h("div", { class: "big-total", style: "font-size:28px;margin-top:6px" });
  const calc = () => { const l = (+kmI.value || 0) / (+kmpl.value || 1); out.textContent = `${l.toFixed(0)} L · ${rupee(l * (+price.value || 0))}`; };
  [kmI, kmpl, price].forEach(x => x.addEventListener("input", calc)); calc();
  sheet(h("div", null, h("div", { class: "title-xl" }, "🛣️ " + t("roadGuide")),
    h("h2", null, "⛰️ " + t("ghats")),
    CAUTIONS.map(c => h("div", { class: "card" }, h("b", null, L(c.name)), h("div", { class: "row", style: "margin:6px 0" }, badge(`📏 ${c.km} km`, "grey"), badge(`🚦 ${c.speed} km/h`)), h("div", null, L(c.t)))),
    tollTable(null),
    ROAD ? h("div", { class: "card" }, h("h2", null, "🚗 Busy times"), kvTable(ROAD.high_traffic.map(x => [x.zone, x.when + (x.note ? " · " + x.note : "")]))) : null,
    ROAD ? h("div", { class: "card" }, h("h2", null, "🚧 Road works"), h("ul", { class: "clean" }, ROAD.roadworks.map(x => h("li", null, h("b", null, x.name + ": "), x.status)))) : null,
    h("h2", null, "💥 Accident-prone & traffic spots"),
    h("p", { class: "muted" }, "Approximate. From district danger-zone lists and news reports; 'general' ones are common road knowledge."),
    HAZARDS.map(hazardCard),
    ROAD ? h("div", { class: "card" }, h("h2", null, "🚦 " + t("speedLimits")), kvTable(ROAD.speed_limits_cars.map(x => [x.road, x.limit_kmh + " km/h"]))) : null,
    h("div", { class: "card hidden" }, h("h2", null, "🚦 " + t("speedLimits")), kvTable(SPEED.map(s => [L(s), s.kmh + " km/h"])), h("p", { class: "muted" }, "MoRTH 2018 limits. Local signs can be lower.")),
    h("div", { class: "card" }, h("h2", null, "⛽ " + t("petrolPrices")), kvTable(TRIP.petrol.map(p => [h("span", null, L(p.place), h("div", { class: "muted" }, p.date)), "₹" + p.price])),
      h("p", { class: "muted" }, "Fill a full tank in Gujarat before Shamlaji, both ways (about ₹11/litre cheaper).")),
    h("div", { class: "card" }, h("h2", null, "🧮 " + t("fuelCalc")),
      h("div", { class: "row" }, h("label", { class: "field", style: "flex:1" }, h("span", null, "km"), kmI), h("label", { class: "field", style: "flex:1" }, h("span", null, "km/l"), kmpl), h("label", { class: "field", style: "flex:1" }, h("span", null, "₹/l"), price)), out),
    h("div", { class: "card" }, h("h2", null, "🗺️ Route legs"), kvTable(LEGS.map(lg => [`${L(place(lg.from).name).split(",")[0]} → ${L(place(lg.to).name)}`, `${lg.km} km · ${lg.hrs} h`])))));
}

// ----- SOS -----
function sosSheet() {
  const nm = h("input", { type: "text", placeholder: t("name") });
  const ph = h("input", { type: "tel", placeholder: t("phone") });
  sheet(h("div", null,
    h("div", { class: "title-xl", style: "color:var(--danger)" }, "🆘 " + t("sosTitle")),
    h("button", { class: "btn block red", style: "margin:10px 0 14px", onclick: shareLocation }, "📍 " + t("shareLocation")),
    SOS.numbers.map(n => h("a", { class: "sos-num", href: "tel:" + n.n }, h("b", null, n.n), h("span", null, L(n)))),
    h("h2", null, t("nearMe")), nearGrid(),
    h("h2", null, t("familyContacts")),
    S.data.contacts.map(c => h("div", { class: "row", style: "margin-bottom:6px" },
      h("a", { class: "sos-num", style: "flex:1;margin:0", href: "tel:" + tel(c.phone) }, h("b", { style: "font-size:18px;min-width:0" }, "📞"), h("span", null, `${c.name} · ${c.phone}`)),
      delBtn(async () => { await S.store.remove("contacts", c.id); sosSheet(); }))),
    h("div", { class: "row" }, h("div", { style: "flex:1" }, nm), h("div", { style: "flex:1" }, ph),
      h("button", { class: "btn", onclick: async () => { if (!nm.value.trim() || !ph.value.trim()) return; await S.store.set("contacts", newId(), { name: nm.value.trim(), phone: ph.value.trim() }); sosSheet(); } }, "＋")),
    h("h2", null, t("nearStop")),
    TEMPLES.map(tp => h("div", { class: "card" }, h("b", null, tp.emoji + " " + L(tp.name)),
      h("div", { class: "row", style: "margin-top:6px" },
        ext(gnear("hospital", tp.lat, tp.lng), "🏥 " + t("hospital"), "btn sm"), ext(gnear("police station", tp.lat, tp.lng), "👮 " + t("police")),
        tp.contact ? h("a", { class: "btn sm line", href: "tel:" + tel(tp.contact) }, "🛕 Office") : null))),
    h("p", { class: "muted" }, "National helplines. 112 works from any phone.")));
}
function shareLocation() {
  if (!navigator.geolocation) return toast(t("locFail"));
  toast(t("locating"));
  navigator.geolocation.getCurrentPosition(async pos => {
    const url = gmap(pos.coords.latitude.toFixed(5), pos.coords.longitude.toFixed(5));
    const text = `${S.me || "Yatra"}: my location`;
    if (navigator.share) { try { await navigator.share({ title: text, text, url }); } catch (e) { /* cancelled */ } }
    else { try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch (e) { toast(url); } }
  }, () => toast(t("locFail")), { enableHighAccuracy: true, timeout: 10000 });
}

// ----- Settings & sync -----
function randomCode() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = "";
  crypto.getRandomValues(new Uint8Array(12)).forEach((x, i) => { s += a[x % a.length]; if (i === 3 || i === 7) s += "-"; });
  return "YATRA-" + s;
}
function b64e(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function b64d(s) { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))))); }
const RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /families/{code}/{rest=**} {
      allow read, write: if request.auth != null
        && code.size() >= 16;
    }
  }
}`;
function settingsSheet() {
  const name = h("input", { type: "text", id: "setName", value: S.me, placeholder: "Your name (e.g. Papa)" });
  sheet(h("div", null,
    h("div", { class: "title-xl" }, "⚙︎ " + t("settings")),
    h("div", { class: "card" },
      h("label", { class: "field" }, h("span", null, t("yourName")), name),
      h("div", { class: "row" },
        h("button", { class: "btn", onclick: async () => { S.me = name.value.trim(); localStorage.setItem("me", S.me); if (S.me) await S.store.set("members", S.device, { name: S.me, at: Date.now() }); toast("✓"); render(true); } }, t("save")),
        h("button", { class: "btn line", onclick: () => { toggleLang(); settingsSheet(); } }, t("language") + ": " + (S.lang === "en" ? "English" : "ગુજરાતી")))),
    syncCard(),
    h("p", { class: "muted" }, "Install: in Safari tap Share → 'Add to Home Screen'. It then opens full screen, and the plan and temple pages work offline.")));
}
// Family sync: one tap creates the family; a link sent once on WhatsApp lets the others join.
function inviteUrl() { return location.origin + location.pathname + "#fam=" + localStorage.getItem("famKey"); }
function syncCard() {
  const on = !!localStorage.getItem("famKey");
  if (!on) return h("div", { class: "card" },
    h("h2", null, "🔄 " + t("syncTitle") + " · " + t("syncOff")),
    h("p", null, "Share expenses, journal, packing list, added stops and family locations across all 4 phones. No account, no setup."),
    h("ol", { class: "clean" },
      h("li", null, "One person taps Create family below."),
      h("li", null, "Send the join link once on WhatsApp."),
      h("li", null, "Each person opens the link in Safari and types their name. Done.")),
    h("button", { class: "btn block accent", onclick: createFamily }, "👪 Create family"));
  return h("div", { class: "card" },
    h("h2", null, "🔄 " + t("syncTitle") + " · " + t("syncOn")),
    h("p", { class: "muted" }, "Everything you add syncs to the family by itself within seconds. Nothing to send each time. If there is no network, it is saved on the phone and sent later."),
    h("button", { class: "btn block gold", onclick: shareInvite }, "📨 Send join link (WhatsApp)"),
    h("button", { class: "btn block line", style: "margin-top:8px", onclick: async () => { await shareInvite(true); } }, "📋 Copy join link"),
    h("p", { class: "muted", style: "margin:10px 0 0;font-size:12.5px" }, "🔒 Data is locked with a key that exists only inside this link, so keep the link inside the family group. It passes through a free relay (ntfy.sh) that only sees scrambled text."),
    h("details", { style: "margin-top:8px" }, h("summary", { class: "muted" }, "Leave family on this phone"),
      h("button", { class: "btn sm line", style: "margin-top:6px", onclick: () => {
        localStorage.removeItem("famKey"); bindStore(local); toast("This phone left the family. Its own copy stays."); settingsSheet(); render(true);
      } }, "Leave family")));
}
async function createFamily() {
  if (!S.me) {
    const v = ($("#setName") || {}).value || ""; if (!v.trim()) { $("#setName") && $("#setName").focus(); return toast("Type your name at the top first"); } S.me = v.trim(); localStorage.setItem("me", S.me);
  }
  localStorage.setItem("famKey", newFamilySecret());
  localStorage.removeItem("syncSnap"); localStorage.removeItem("syncLast"); localStorage.removeItem("syncSeen");
  await tryCloud();
  // Existing rows on this phone have no time stamp yet: give them one so they travel to the family.
  for (const col of Object.keys(S.data)) for (const r of S.data[col]) { const { id, ...rest } = r; await S.store.set(col, id, rest).catch(() => {}); }
  toast("✓ Family created. Now send the join link."); settingsSheet(); render(true);
}
async function shareInvite(copy) {
  const url = inviteUrl(), text = "🚩 Join our Darshan Yatra 2027 app. Open this link in Safari on your iPhone:";
  if (copy !== true) {
    if (navigator.share) { try { await navigator.share({ title: "Darshan Yatra 2027", text, url }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    location.href = "https://wa.me/?text=" + encodeURIComponent(text + "\n" + url); return;
  }
  try { await navigator.clipboard.writeText(url); toast("Join link copied"); } catch (e) { toast(url); }
}
function handleJoin() {
  const mm = location.hash.match(/#fam=([\w-]{16,})/);
  if (!mm) return;
  history.replaceState(null, "", location.pathname);
  if (localStorage.getItem("famKey") === mm[1]) { toast("✓ Already in the family"); return; }
  const name = h("input", { type: "text", value: S.me, placeholder: "Your name (e.g. Mummy)" });
  sheet(h("div", null, h("div", { class: "title-xl" }, "🚩 " + t("joinTitle")),
    h("p", { class: "muted" }, "Type your name so the family knows who added what."),
    h("label", { class: "field" }, h("span", null, t("yourName")), name),
    h("button", { class: "btn block accent", onclick: async () => {
      if (!name.value.trim()) return toast("Type your name first");
      S.me = name.value.trim(); localStorage.setItem("me", S.me);
      localStorage.setItem("famKey", mm[1]);
      localStorage.removeItem("syncSnap"); localStorage.removeItem("syncLast"); localStorage.removeItem("syncSeen");
      await tryCloud();
      for (const col of Object.keys(S.data)) for (const r of S.data[col]) { const { id, ...rest } = r; await S.store.set(col, id, rest).catch(() => {}); }
      S.store.hello(); // ask the family's phones for everything they have
      toast("✓ Joined. Family data arrives in a few seconds."); closeSheet(); render();
    } }, t("joinBtn"))));
}
// Native iPhone app hook: it can hand us a position (with battery) and we share it like any other.
window.yatraNativeLoc = p => {
  if (!p || p.lat == null || !shareOn()) return;
  S.me_ll = [p.lat, p.lng];
  S.store.set("locs", S.device, { name: S.me || "Me", lat: +(+p.lat).toFixed(6), lng: +(+p.lng).toFixed(6), acc: Math.round(p.acc || 0), at: Date.now(), ...(p.battery != null ? { battery: p.battery } : {}), ...(p.mode ? { mode: p.mode } : {}) }).catch(() => {});
  familyLive();
};

// ---------- boot ----------
document.querySelectorAll("#tabs button").forEach(b => b.addEventListener("click", () => go(b.dataset.tab, { page: null, compare: false })));
$("#langBtn").addEventListener("click", toggleLang);
$("#sosBtn").addEventListener("click", sosSheet);
// Native iPhone app (WKWebView shell) adds a precise "Find family" screen; the web app shows the button only there.
if (window.YatraNative) { const fb = $("#findBtn"); fb.classList.remove("hidden"); fb.addEventListener("click", () => { try { window.webkit.messageHandlers.yatra.postMessage({ action: "findFamily" }); } catch (e) { openPage("family"); } }); }
$("#syncState").parentElement.addEventListener("click", settingsSheet);
$("#sheetClose").addEventListener("click", closeSheet);
$("#sheet").addEventListener("click", e => { if (e.target.id === "sheet") closeSheet(); });
bindStore(local);
render();
{ const sw = sessionStorage.getItem("switched"); if (sw) { sessionStorage.removeItem("switched"); setTimeout(() => toast(`✓ Now on Trip ${sw}: ${curOpt().name || ""}`), 300); } }
tryCloud();
handleJoin();
if (shareOn()) startSharing();
document.addEventListener("visibilitychange", () => { if (document.hidden) stopSharing(); else if (shareOn()) startSharing(); });
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => { r.update(); document.addEventListener("visibilitychange", () => { if (!document.hidden) r.update(); }); }).catch(() => {});
  let reloaded = !navigator.serviceWorker.controller; // first visit: no reload needed
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (reloaded) return; reloaded = true; location.reload(); });
}
setInterval(() => { if (S.tab === "today" && !document.activeElement.matches("input,textarea,select")) render(true); }, 5 * 60000);

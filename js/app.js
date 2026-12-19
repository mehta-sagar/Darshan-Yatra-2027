import { local, openCloud, parseConfig, newId } from "./store.js";

const { TRIP, TEMPLES, LEGS, CAUTIONS, STOPS, DAYS, PACKING, SOS, HOTELS, SPEED, I18N } = window;

// ---------- state ----------
const S = {
  lang: localStorage.getItem("lang") || "en",
  tab: new URLSearchParams(location.search).get("tab") || localStorage.getItem("tab") || "today",
  me: localStorage.getItem("me") || "",
  device: localStorage.getItem("device") || (() => { const d = newId(); localStorage.setItem("device", d); return d; })(),
  store: local,
  data: { journal: [], expenses: [], packing: [], contacts: [], members: [], picks: [] },
  unsub: [],
  familyTab: "journal",
  templeId: TEMPLES[0].id,
  openDay: null,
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
    else if (k === "html") e.innerHTML = v; // only used with our own static strings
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
const place = id => id === "home" ? { ...TRIP.home, name: TRIP.home.name } : TEMPLES.find(x => x.id === id);
const gmap = (lat, lng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
const gdir = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
const gnear = (q, lat, lng) => lat != null ? `https://www.google.com/maps/search/${encodeURIComponent(q)}/@${lat},${lng},14z` : `https://www.google.com/maps/search/${encodeURIComponent(q + " near me")}`;
const gname = (name, town) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name + " " + town)}`;
const IST = 330 * 60000;
const istDate = d => new Date(d.getTime() + IST).toISOString().slice(0, 10);
const atIST = (date, hm) => new Date(`${date}T${hm}:00+05:30`);
const verifyBadge = on => on ? h("span", { class: "badge" }, "⚠︎ " + t("verify")) : null;
const typeIcon = { darshan: "🛕", food: "🍽️", fuel: "⛽", rest: "☕", warn: "⚠️", sight: "📸" };

function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.remove("hidden");
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.add("hidden"), 2600);
}
function sheet(content) {
  const body = $("#sheetBody"); body.replaceChildren(content);
  $("#sheet").classList.remove("hidden");
}
function closeSheet() { $("#sheet").classList.add("hidden"); }

function memberNames() {
  const names = new Set(S.data.members.map(m => m.name).filter(Boolean));
  if (S.me) names.add(S.me);
  return [...names];
}

// ---------- store wiring ----------
function bindStore(store) {
  S.unsub.forEach(u => u && u()); S.unsub = [];
  S.store = store;
  for (const col of Object.keys(S.data)) {
    S.unsub.push(store.subscribe(col, rows => { S.data[col] = rows; onData(col); }));
  }
  updateSyncLabel();
  if (S.me) store.set("members", S.device, { name: S.me, at: Date.now() }).catch(() => {});
}
function onData(col) {
  if (S.tab === "family" && ["journal", "expenses", "packing", "members"].includes(col)) renderFamilyBody();
  if (S.tab === "map" && col === "picks") refreshHotelLayer();
  if (S.tab === "temples" && col === "picks") render();
}
function updateSyncLabel() {
  $("#syncState").textContent = S.store.kind === "cloud" ? "● " + t("syncOn") : "○ " + t("syncOff");
}
async function tryCloud() {
  const cfg = localStorage.getItem("fbConfig"), code = localStorage.getItem("familyCode");
  if (!cfg || !code) return false;
  try {
    const store = await openCloud(JSON.parse(cfg), code);
    bindStore(store);
    return true;
  } catch (e) {
    console.warn(e); toast("Sync: " + (e.code || e.message || e));
    return false;
  }
}

// ---------- render ----------
function render() {
  document.documentElement.lang = S.lang === "gu" ? "gu" : "en";
  document.querySelectorAll("[data-i18n]").forEach(e => e.textContent = t(e.dataset.i18n));
  $("#langBtn").textContent = S.lang === "en" ? "ગુજ" : "EN";
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("active", b.dataset.tab === S.tab));
  updateSyncLabel();
  const v = $("#view");
  v.classList.toggle("full", S.tab === "map");
  if (S.tab !== "map" && S.map) { S.map.remove(); S.map = null; }
  const views = { today: viewToday, plan: viewPlan, map: viewMap, temples: viewTemples, family: viewFamily };
  v.replaceChildren(views[S.tab]());
  if (S.tab === "map") setTimeout(initMap, 0);
  window.scrollTo(0, 0);
}

// ----- Today -----
function nextPlace(day, now) {
  for (const it of day.items) {
    if (!it.place || it.t === "—" || (it.place === "home" && it !== day.items[day.items.length - 1])) continue;
    if (atIST(day.date, it.t) >= now - 30 * 60000) return { it, p: place(it.place) };
  }
  const last = [...day.items].reverse().find(i => i.place);
  return last ? { it: last, p: place(last.place) } : null;
}

function viewToday() {
  const now = new Date();
  const start = new Date(TRIP.start), end = new Date(TRIP.end);
  const wrap = h("div");
  const today = istDate(now);
  let day = DAYS.find(d => d.date === today);
  const before = now < start && !day;

  if (now > end && !day) {
    wrap.append(h("div", { class: "hero" }, h("div", { class: "title" }, t("tripOver")), h("div", { class: "om" }, "ॐ")));
    return wrap;
  }
  if (before) {
    const ms = start - now, days = Math.floor(ms / 864e5), hrs = Math.floor((ms % 864e5) / 36e5);
    wrap.append(h("div", { class: "hero" },
      h("div", { class: "label" }, t("startsIn")),
      h("div", { class: "big" }, days > 0 ? `${days} ${t("daysToGo")}` : `${hrs} ${t("hoursToGo")}`),
      h("div", { class: "title" }, L(TRIP.title)),
      h("div", { class: "label" }, "14 – 18 Jan 2027 · Salasar · Khatu · Sanwariya · Shreenathji · Dakor"),
      h("div", { class: "om" }, "ॐ")));
    day = DAYS[1];
  }
  const idx = DAYS.indexOf(day);
  const np = nextPlace(day, now);
  if (!before) {
    wrap.append(h("div", { class: "hero" },
      h("div", { class: "label" }, `${t("day")} ${idx} · ${new Date(day.date).toLocaleDateString(S.lang === "gu" ? "gu-IN" : "en-IN", { weekday: "long", day: "numeric", month: "short" })}`),
      h("div", { class: "title" }, L(day.title)),
      np ? h("div", { class: "label" }, `${t("next")}: ${L(np.p.name)}`) : null,
      h("div", { class: "om" }, "ॐ")));
  }

  if (np) {
    const wx = h("span", { class: "muted" }, "");
    loadWeather(np.p.lat, np.p.lng, wx);
    wrap.append(h("div", { class: "card" },
      h("div", { class: "row" }, h("h2", { style: "margin:0" }, (np.p.emoji || "🏠") + " " + L(np.p.name)), h("span", { class: "spacer" }), wx),
      h("div", { class: "row", style: "margin-top:10px" },
        h("a", { class: "btn", href: gdir(np.p.lat, np.p.lng), target: "_blank", rel: "noopener" }, "🧭 " + t("navigate")),
        np.p.id && np.p.id !== "home" ? h("button", { class: "btn ghost", onclick: () => { S.templeId = np.p.id; go("temples"); } }, t("details")) : null)));
  }

  // find near me
  const chip = (icon, label, q) => h("a", { class: "chip", href: gnear(q), target: "_blank", rel: "noopener" }, h("span", null, icon), label);
  wrap.append(h("div", { class: "card" }, h("h2", null, t("findNear")),
    h("div", { class: "chips" },
      chip("⛽", t("petrol"), "petrol pump"), chip("🍛", t("veg"), "pure veg family restaurant"), chip("🅿️", t("parking"), "parking"),
      chip("🚻", t("toilet"), "clean public toilet"), chip("🏧", t("atm"), "ATM"), chip("🔧", t("mechanic"), "car mechanic"))));

  // timeline
  wrap.append(h("div", { class: "card" }, h("h2", null, L(day.title)), timeline(day, now)));
  return wrap;
}

function timeline(day, now) {
  const ul = h("ul", { class: "timeline" });
  const items = day.items;
  let nowIdx = -1;
  items.forEach((it, i) => { if (it.t !== "—" && atIST(day.date, it.t) <= now) nowIdx = i; });
  items.forEach((it, i) => {
    const p = it.place ? place(it.place) : null;
    const cls = istDate(now) === day.date ? (i < nowIdx ? "past" : i === nowIdx ? "now" : "") : "";
    ul.append(h("li", { class: cls },
      h("div", { class: "tm" }, it.t),
      h("div", { class: "ic" }, typeIcon[it.type] || (p ? (p.emoji || "📍") : "•")),
      h("div", { class: "tx" }, L(it),
        p ? h("div", { class: "act" },
          h("a", { class: "btn small", href: gdir(p.lat, p.lng), target: "_blank", rel: "noopener" }, "🧭 " + t("navigate"))) : null)));
  });
  return ul;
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
    const txt = `${ic} ${Math.round(j.current.temperature_2m)}° (${Math.round(j.daily.temperature_2m_min[0])}°/${Math.round(j.daily.temperature_2m_max[0])}°)`;
    el.textContent = txt;
    sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), txt }));
  } catch (e) { /* offline */ }
}

// ----- Plan -----
function fuelFor(km) {
  const litres = km / TRIP.car.kmplHighway;
  const avg = TRIP.petrol.reduce((a, p) => a + p.price, 0) / TRIP.petrol.length;
  return { litres, cost: litres * avg };
}

function viewPlan() {
  const wrap = h("div");
  const now = new Date();
  DAYS.forEach((d, i) => {
    const open = S.openDay == null ? (d.date === istDate(now) || (i === 1 && now < new Date(TRIP.start))) : S.openDay === i;
    const legs = legsForDay(d);
    const night = HOTELS.filter(x => x.night === d.date);
    const body = h("div", { class: "day-body" + (open ? "" : " hidden") },
      legs.map(lg => {
        const f = fuelFor(lg.km);
        return h("div", { class: "leg" },
          h("b", null, `🚗 ${L(place(lg.from).name)} → ${L(place(lg.to).name)}`),
          h("div", { class: "muted" }, `${lg.km} ${t("km")} · ~${lg.hrs} ${t("hrs")} · ${t("fuelCost")} ~${Math.round(f.litres)} L ≈ ${rupee(f.cost)} (${t("estimate")})`),
          lg.viaNames ? h("div", { class: "muted" }, "via " + L(lg.viaNames)) : null);
      }),
      timeline(d, now),
      night.length ? h("div", { class: "leg" }, h("b", null, `🏨 ${t("nightStay")}: ${L(place(night[0].temple).name)}`),
        h("div", { class: "muted" }, night.map(x => `${x.n}. ${x.name}`).join(" · ")),
        h("button", { class: "btn small ghost", style: "margin-top:6px", onclick: () => go("map") }, "🗺️ " + t("tabMap"))) : null);
    const card = h("div", { class: "card" },
      h("div", { class: "day-head", onclick: () => { S.openDay = open ? -1 : i; render(); } },
        h("div", { class: "day-num" }, i === 0 ? "0" : String(i)),
        h("div", null, h("div", { class: "t" }, L(d.title)),
          h("div", { class: "muted" }, new Date(d.date).toLocaleDateString(S.lang === "gu" ? "gu-IN" : "en-IN", { weekday: "short", day: "numeric", month: "short" }))),
        h("span", { class: "spacer" }), h("span", null, open ? "▾" : "▸")),
      body);
    wrap.append(card);
  });

  // budget
  const lo = TRIP.budget.reduce((a, b) => a + b.lo, 0), hi = TRIP.budget.reduce((a, b) => a + b.hi, 0);
  wrap.append(h("div", { class: "card" }, h("h2", null, "💰 " + t("budget")),
    h("table", { class: "simple" },
      TRIP.budget.map(b => h("tr", null, h("td", null, L(b), " ", verifyBadge(b.verify)), h("td", null, `${rupee(b.lo)} – ${rupee(b.hi)}`))),
      h("tr", null, h("td", null, h("b", null, t("total"))), h("td", null, `${rupee(lo)} – ${rupee(hi)}`)))));

  // fuel calc
  const km = h("input", { type: "number", inputmode: "decimal", value: "2250" });
  const kmpl = h("input", { type: "number", inputmode: "decimal", value: String(TRIP.car.kmplHighway) });
  const price = h("input", { type: "number", inputmode: "decimal", value: "110" });
  const out = h("div", { class: "muted", style: "font-size:15px;margin-top:6px" });
  const calc = () => { const l = (+km.value || 0) / (+kmpl.value || 1); out.textContent = `${l.toFixed(0)} ${t("litres")} · ${t("cost")} ${rupee(l * (+price.value || 0))}`; };
  [km, kmpl, price].forEach(x => x.addEventListener("input", calc)); calc();
  wrap.append(h("div", { class: "card" }, h("h2", null, "⛽ " + t("fuelCalc")),
    h("div", { class: "row" },
      h("label", { class: "field", style: "flex:1" }, h("span", null, t("distance") + " km"), km),
      h("label", { class: "field", style: "flex:1" }, h("span", null, t("mileage")), kmpl),
      h("label", { class: "field", style: "flex:1" }, h("span", null, t("price")), price)),
    out,
    h("h3", null, t("petrolPrices")),
    h("table", { class: "simple" }, TRIP.petrol.map(p => h("tr", null, h("td", null, L(p.place), h("div", { class: "muted" }, p.date)), h("td", null, "₹" + p.price)))),
    h("p", { class: "muted" }, "Tip: fill a full tank in Gujarat before Shamlaji, both ways."),
    h("h3", null, "🚦 Speed limits (car)"),
    h("table", { class: "simple" }, SPEED.map(s => h("tr", null, h("td", null, L(s)), h("td", null, s.kmh + " km/h"))))));
  return wrap;
}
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

// ----- Map -----
let hotelLayer = null;
function viewMap() {
  const wrap = h("div");
  wrap.append(h("div", { id: "map" }));
  wrap.append(h("div", { class: "map-ctrl" },
    h("button", { title: t("myLoc"), onclick: locateMe }, "📍"),
    h("button", { title: t("hotels"), onclick: hotelsSheet }, "🏨"),
    h("button", { title: t("findNear"), onclick: nearSheet }, "🔎"),
    h("button", { title: "Legend", onclick: legendSheet }, "ℹ️")));
  wrap.append(h("div", { class: "map-legend" },
    h("div", null, h("i", { style: "background:#E2650B" }), "Route"),
    h("div", null, h("i", { style: "background:#8D4A1F" }), t("legendHill")),
    h("div", null, h("i", { style: "background:#C62828" }), t("legendWarn")),
    h("div", null, h("i", { style: "background:#78909C" }), t("legendFog"))));
  return wrap;
}

function initMap() {
  if (!window.L || !$("#map")) return;
  const map = window.L.map("map", { zoomControl: false, tap: true }).setView([24.5, 73.8], 6);
  S.map = map;
  const street = window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" });
  const terrain = window.L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", { maxZoom: 17, subdomains: "abc", attribution: "© OpenTopoMap (CC-BY-SA)" });
  const sat = window.L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, attribution: "© Esri" });
  street.addTo(map);
  const layers = {};
  layers["🛕 " + t("tabTemples")] = window.L.layerGroup().addTo(map);
  hotelLayer = window.L.layerGroup();
  layers["🏨 Hotels"] = hotelLayer;
  layers["🍽️⛽ Stops"] = window.L.layerGroup().addTo(map);
  layers["⛰️ Ghats"] = window.L.layerGroup().addTo(map);
  const routeLayer = window.L.layerGroup().addTo(map);
  layers["🚗 " + t("route")] = routeLayer;
  window.L.control.layers({ [t("street")]: street, [t("terrain")]: terrain, [t("satellite")]: sat }, layers, { position: "topleft", collapsed: true }).addTo(map);
  window.L.control.zoom({ position: "bottomright" }).addTo(map);

  const icon = (txt, cls = "pin") => window.L.divIcon({ className: "", html: `<div class="${cls}">${txt}</div>`, iconSize: [30, 30], iconAnchor: [15, 28], popupAnchor: [0, -24] });
  const pts = [[TRIP.home.lat, TRIP.home.lng]];
  window.L.marker([TRIP.home.lat, TRIP.home.lng], { icon: icon("🏠") }).bindPopup(popupPlace(TRIP.home)).addTo(layers["🛕 " + t("tabTemples")]);
  TEMPLES.forEach(tp => {
    pts.push([tp.lat, tp.lng]);
    window.L.marker([tp.lat, tp.lng], { icon: icon(tp.emoji) }).bindPopup(() => popupPlace(tp, true)).addTo(layers["🛕 " + t("tabTemples")]);
  });
  STOPS.forEach(s => {
    window.L.marker([s.lat, s.lng], { icon: icon(typeIcon[s.type] || "📍", "pin small") })
      .bindPopup(() => h("div", null, h("b", null, L(s.name)), h("div", null, L(s.note)), verifyBadge(s.verify), h("div", { class: "row", style: "margin-top:6px" },
        h("a", { class: "btn small", href: gdir(s.lat, s.lng), target: "_blank", rel: "noopener" }, t("navigate")))))
      .addTo(layers["🍽️⛽ Stops"]);
  });
  const colors = { hill: "#8D4A1F", warn: "#C62828", fog: "#78909C" };
  CAUTIONS.forEach(c => {
    const line = window.L.polyline(c.line, { color: colors[c.kind], weight: 9, opacity: .75, dashArray: c.kind === "fog" ? "4 10" : null, lineCap: "round" });
    line.bindTooltip(`${c.kind === "hill" ? "⛰️" : c.kind === "fog" ? "🌫️" : "⚠️"} ${c.km} km · ${c.speed} km/h`, { permanent: true, direction: "center", className: "ghat-tip" });
    line.bindPopup(() => h("div", null, h("b", null, L(c.name)), h("div", null, `${c.km} km · ${c.speed} km/h`), h("div", null, L(c.t))));
    line.addTo(layers["⛰️ Ghats"]);
  });
  refreshHotelLayer();
  drawRoute(routeLayer);
  const tips = () => {
    if (!$("#map")) return;
    $("#map").classList.toggle("hide-tips", map.getZoom() < 8);
    if (map.getZoom() >= 11) { if (!map.hasLayer(hotelLayer)) hotelLayer.addTo(map); } else if (map.hasLayer(hotelLayer)) map.removeLayer(hotelLayer);
  };
  map.on("zoomend", tips);
  map.fitBounds(window.L.latLngBounds(pts).pad(0.08));
  tips();
}

function refreshHotelLayer() {
  if (!hotelLayer || !window.L) return;
  hotelLayer.clearLayers();
  const picked = new Set(S.data.picks.filter(p => p.on).map(p => p.id));
  HOTELS.forEach(ho => {
    const on = picked.has(ho.id);
    const ic = window.L.divIcon({ className: "", html: `<div class="hpin" style="background:${on ? "#F3D27A" : "#fff"}">🏨${ho.n}${on ? "★" : ""}</div>`, iconSize: [52, 26], iconAnchor: [26, 24], popupAnchor: [0, -20] });
    window.L.marker([ho.lat, ho.lng], { icon: ic, zIndexOffset: on ? 1000 : 0 }).bindPopup(() => hotelCard(ho)).addTo(hotelLayer);
  });
}

function hotelCard(ho) {
  const tp = place(ho.temple);
  const on = S.data.picks.some(p => p.id === ho.id && p.on);
  const nightLabel = new Date(ho.night).toLocaleDateString(S.lang === "gu" ? "gu-IN" : "en-IN", { day: "numeric", month: "short" });
  return h("div", { style: "min-width:220px" },
    h("b", null, `${ho.n}. ${ho.name}`),
    h("div", { class: "muted" }, `${t("nightStay")} ${nightLabel} · ${L(tp.name)}`),
    h("table", { class: "simple" },
      h("tr", null, h("td", null, "📏"), h("td", null, ho.dist)),
      h("tr", null, h("td", null, "💰"), h("td", null, ho.price)),
      h("tr", null, h("td", null, "🅿️"), h("td", null, ho.parking)),
      h("tr", null, h("td", null, "👨‍👩‍👧"), h("td", null, ho.family)),
      h("tr", null, h("td", null, "⭐"), h("td", null, ho.rating))),
    h("div", { class: "muted" }, "Pin is approximate. Google Maps shows the exact place."),
    h("div", { class: "row", style: "margin-top:6px" },
      ho.phone ? h("a", { class: "btn small", href: "tel:" + ho.phone.replace(/[^0-9+]/g, "") }, "📞 " + ho.phone) : h("span", { class: "badge" }, "Phone: checking"),
      h("a", { class: "btn small ghost", href: gname(ho.name, L(tp.place)), target: "_blank", rel: "noopener" }, t("openMaps")),
      safeUrl(ho.src) ? h("a", { class: "btn small ghost", href: ho.src, target: "_blank", rel: "noopener" }, "Listing") : null,
      h("button", { class: "btn small gold", onclick: async e => {
        e.stopPropagation();
        await S.store.set("picks", ho.id, { on: !on, by: S.me || "", at: Date.now() });
        toast(on ? "Removed from shortlist" : "★ Shortlisted for the family");
        if (S.map) S.map.closePopup();
      } }, on ? "★ Shortlisted" : "☆ Shortlist")));
}

function popupPlace(p, isTemple) {
  return h("div", null, h("b", null, (p.emoji || "🏠") + " " + L(p.name)),
    isTemple ? h("div", { class: "muted" }, L(p.open)) : null,
    h("div", { class: "row", style: "margin-top:6px" },
      h("a", { class: "btn small", href: gdir(p.lat, p.lng), target: "_blank", rel: "noopener" }, t("navigate")),
      isTemple ? h("button", { class: "btn small ghost", onclick: () => { S.templeId = p.id; go("temples"); } }, t("details")) : null,
      isTemple && HOTELS.some(x => x.temple === p.id) ? h("button", { class: "btn small gold", onclick: () => S.map && S.map.setView([p.lat, p.lng], 15) }, "🏨 Hotels") : null));
}
function hotelsSheet() {
  const nights = [...new Set(HOTELS.map(x => x.night))];
  sheet(h("div", null, h("h2", null, "🏨 " + t("hotels")), h("p", { class: "muted" }, "Tap a night to zoom the map to its hotels. Use ☆ Shortlist so the family sees your picks."),
    nights.map(n => {
      const hs = HOTELS.filter(x => x.night === n), tp = place(hs[0].temple);
      return h("button", { class: "btn block ghost", style: "margin-bottom:8px;justify-content:flex-start", onclick: () => { closeSheet(); S.map && S.map.setView([tp.lat, tp.lng], 15); } },
        `${new Date(n).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · ${tp.emoji} ${L(tp.name)} · ${hs.length} options`);
    })));
}

async function drawRoute(layer) {
  for (let i = 0; i < LEGS.length; i++) {
    const lg = LEGS[i];
    const a = place(lg.from), b = place(lg.to);
    const pts = [[a.lat, a.lng], ...lg.via, [b.lat, b.lng]];
    const key = "route-v2-" + i;
    let coords = JSON.parse(localStorage.getItem(key) || "null");
    if (!coords) {
      try {
        const q = pts.map(p => `${p[1]},${p[0]}`).join(";");
        const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${q}?overview=simplified&geometries=geojson`);
        const j = await r.json();
        if (j.routes && j.routes[0]) {
          coords = j.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
          localStorage.setItem(key, JSON.stringify(coords));
        }
      } catch (e) { /* offline: straight lines */ }
    }
    if (!layer._map) return;
    window.L.polyline(coords || pts, { color: "#E2650B", weight: 5, opacity: .9, dashArray: coords ? null : "8 8" })
      .bindPopup(`${L(a.name)} → ${L(b.name)}: ~${lg.km} km, ~${lg.hrs} h`).addTo(layer);
  }
}

let meMarker = null;
function locateMe() {
  if (!navigator.geolocation) return toast(t("locFail"));
  toast(t("locating"));
  navigator.geolocation.getCurrentPosition(pos => {
    const ll = [pos.coords.latitude, pos.coords.longitude];
    if (!S.map) return;
    if (meMarker) meMarker.remove();
    meMarker = window.L.marker(ll, { icon: window.L.divIcon({ className: "", html: '<div class="me-dot"></div>', iconSize: [18, 18] }) }).addTo(S.map);
    S.map.setView(ll, 13);
  }, () => toast(t("locFail")), { enableHighAccuracy: true, timeout: 10000 });
}
function nearSheet() {
  const c = S.map ? S.map.getCenter() : null;
  const chip = (icon, label, q) => h("a", { class: "chip", href: gnear(q, c && c.lat.toFixed(4), c && c.lng.toFixed(4)), target: "_blank", rel: "noopener" }, h("span", null, icon), label);
  sheet(h("div", null, h("h2", null, "🔎 " + t("findNear")), h("p", { class: "muted" }, "Searches around the centre of the map."),
    h("div", { class: "chips" }, chip("⛽", t("petrol"), "petrol pump"), chip("🍛", t("veg"), "pure veg family restaurant"), chip("🅿️", t("parking"), "parking"),
      chip("🏥", t("hospital"), "hospital"), chip("👮", t("police"), "police station"), chip("🔧", t("mechanic"), "car mechanic"))));
}
function legendSheet() {
  sheet(h("div", null, h("h2", null, "⛰️ Ghats, hills & cautions"),
    CAUTIONS.map(c => h("div", { class: "card" }, h("b", null, L(c.name)), h("div", { class: "muted" }, `${c.km} km · ${c.speed} km/h`), h("div", null, L(c.t)))),
    h("h2", null, "🚦 Speed limits (car)"),
    h("table", { class: "simple" }, SPEED.map(s => h("tr", null, h("td", null, L(s)), h("td", null, s.kmh + " km/h")))),
    h("p", { class: "muted" }, "Tip: use the map layer button (top left) to switch to 'Hills / terrain' to see the Aravalli range.")));
}

// ----- Temples -----
function viewTemples() {
  const wrap = h("div");
  wrap.append(h("div", { class: "seg" }, TEMPLES.map(tp => h("button", { class: tp.id === S.templeId ? "on" : "", onclick: () => { S.templeId = tp.id; render(); } }, tp.emoji + " " + L(tp.name)))));
  const tp = TEMPLES.find(x => x.id === S.templeId);
  const list = (arr) => h("ul", { class: "clean" }, arr.map(x => h("li", null, L(x))));
  const hotels = HOTELS.filter(x => x.temple === tp.id);
  wrap.append(h("div", { class: "card" },
    h("div", { class: "temple-hero" }, h("div", { class: "em" }, tp.emoji), h("div", null, h("h2", { style: "margin:0" }, L(tp.name)), h("div", { class: "muted" }, L(tp.place)))),
    h("div", { class: "row", style: "margin-top:10px" },
      h("a", { class: "btn", href: gdir(tp.lat, tp.lng), target: "_blank", rel: "noopener" }, "🧭 " + t("navigate")),
      h("a", { class: "btn ghost", href: gnear("parking", tp.lat, tp.lng), target: "_blank", rel: "noopener" }, "🅿️ " + t("parking")),
      tp.contact ? h("a", { class: "btn ghost", href: "tel:" + tp.contact }, "📞 Temple office") : null)));
  wrap.append(h("div", { class: "card" }, h("h2", null, "🕉️ " + t("timings")),
    h("div", null, h("b", null, t("openHours") + ": "), L(tp.open), " ", verifyBadge(tp.openVerify)),
    h("table", { class: "simple", style: "margin-top:8px" }, tp.aarti.map(a => h("tr", null, h("td", null, a[0]), h("td", null, a[1]))))));
  wrap.append(h("div", { class: "card" }, h("h2", null, "🎟️ " + t("vip")), h("p", null, L(tp.vip)),
    tp.online ? h("p", null, h("b", null, t("online") + ": "), L(tp.online)) : null,
    h("h3", null, "⏰ " + t("bestTime")), h("p", null, L(tp.best)),
    h("h3", null, "⏳ " + t("wait")), h("p", null, L(tp.wait), " ", verifyBadge(tp.waitVerify))));
  if (tp.close) wrap.append(h("div", { class: "card" }, h("h2", null, "🙏 Closer darshan (unofficial)"), h("p", null, L(tp.close)), h("span", { class: "badge" }, "Unofficial · " + t("verify"))));
  if (tp.offer) wrap.append(h("div", { class: "card" }, h("h2", null, "🥥 Offerings / ભેટ"), h("p", null, L(tp.offer)), h("span", { class: "badge" }, "Prices: " + t("estimate"))));
  wrap.append(h("div", { class: "card" }, h("h2", null, "🚨 " + t("scams")), list(tp.scams),
    h("p", { class: "muted" }, "Pay only at counters that give a printed receipt. Never pay online in advance for 'VIP' entry.")));
  wrap.append(h("div", { class: "card" }, h("h2", null, "💡 " + t("tips")), list(tp.tips)));
  if (hotels.length) wrap.append(h("div", { class: "card" }, h("h2", null, "🏨 " + t("hotels")), hotels.map(ho => h("div", { class: "leg" }, hotelCard(ho)))));
  wrap.append(h("div", { class: "card" }, h("h3", null, t("sources")),
    h("ul", { class: "clean" }, tp.src.map(u => safeUrl(u) ? h("li", null, h("a", { href: u, target: "_blank", rel: "noopener" }, new URL(u).hostname)) : null))));
  return wrap;
}

// ----- Family -----
function viewFamily() {
  const wrap = h("div");
  wrap.append(h("div", { class: "seg" },
    [["journal", "📔 " + t("journal")], ["expenses", "💸 " + t("expenses")], ["packing", "🎒 " + t("packing")]]
      .map(([k, label]) => h("button", { class: S.familyTab === k ? "on" : "", onclick: () => { S.familyTab = k; render(); } }, label))));
  if (!S.me) {
    wrap.append(h("div", { class: "card" }, h("p", null, "Set your name first so the family knows who posted."),
      h("button", { class: "btn", onclick: settingsSheet }, t("settings"))));
  }
  if (S.store.kind !== "cloud") wrap.append(h("div", { class: "card" }, h("div", { class: "muted" }, "○ " + t("syncOff") + ". "), h("button", { class: "btn small ghost", onclick: settingsSheet }, t("syncTitle"))));
  wrap.append(h("div", { id: "familyBody" }));
  setTimeout(renderFamilyBody, 0);
  return wrap;
}
function renderFamilyBody() {
  const el = $("#familyBody"); if (!el) return;
  const fn = { journal: journalView, expenses: expensesView, packing: packingView }[S.familyTab];
  const active = document.activeElement;
  if (active && el.contains(active) && (active.tagName === "TEXTAREA" || active.tagName === "INPUT")) {
    // don't rebuild while typing; refresh only the list part
    const list = el.querySelector("[data-list]");
    if (list) list.replaceWith(fn(true));
    return;
  }
  el.replaceChildren(fn(false));
}

// Journal
let pendingPhotos = [];
async function compress(file, max = 1100, q = 0.7) {
  const url = URL.createObjectURL(file);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c.toDataURL("image/jpeg", q);
}
function nearestPlaceName(lat, lng) {
  const all = [...TEMPLES, ...STOPS.map(s => ({ ...s, name: s.name }))];
  let best = null, bd = 1e9;
  for (const p of all) { const d = Math.hypot(p.lat - lat, p.lng - lng); if (d < bd) { bd = d; best = p; } }
  return bd < 0.15 ? L(best.name) : "";
}
function journalView(listOnly) {
  const list = h("div", { "data-list": "1" });
  const rows = [...S.data.journal].sort((a, b) => (b.at || 0) - (a.at || 0));
  if (!rows.length) list.append(h("p", { class: "muted" }, t("noEntries")));
  rows.forEach(r => {
    const photos = Array.isArray(r.photos) ? r.photos.filter(p => typeof p === "string" && p.startsWith("data:image/")) : [];
    list.append(h("div", { class: "card entry" },
      h("div", { class: "meta" }, `${r.author || "?"} · ${new Date(r.at).toLocaleString(S.lang === "gu" ? "gu-IN" : "en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}${r.place ? " · 📍 " + r.place : ""}`),
      r.text ? h("div", { class: "text" }, r.text) : null,
      photos.length ? h("div", { class: "photos" }, photos.map(p => h("img", { src: p, alt: "", loading: "lazy", onclick: () => lightbox(p) }))) : null,
      r.device === S.device ? h("div", { class: "row", style: "margin-top:8px" }, h("span", { class: "spacer" }),
        h("button", { class: "btn small ghost", onclick: () => { if (confirm(t("deleteQ"))) S.store.remove("journal", r.id); } }, t("delete"))) : null));
  });
  if (listOnly) return list;

  const ta = h("textarea", { placeholder: t("write") });
  const thumbs = h("div", { class: "thumbs" });
  const showThumbs = () => thumbs.replaceChildren(...pendingPhotos.map(p => h("img", { src: p, alt: "" })));
  const file = h("input", { type: "file", accept: "image/*", multiple: true, class: "hidden", onchange: async e => {
    const files = [...e.target.files].slice(0, 4 - pendingPhotos.length);
    for (const f of files) { try { pendingPhotos.push(await compress(f)); } catch (err) { toast("Photo failed"); } }
    showThumbs(); e.target.value = "";
  } });
  const postBtn = h("button", { class: "btn", onclick: async () => {
    if (!ta.value.trim() && !pendingPhotos.length) return;
    postBtn.disabled = true; postBtn.textContent = t("posting");
    let where = "";
    try {
      const pos = await new Promise((res, rej) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(res, rej, { timeout: 5000, maximumAge: 600000 }) : rej());
      where = nearestPlaceName(pos.coords.latitude, pos.coords.longitude);
    } catch (e) { /* no location */ }
    const doc = { text: ta.value.trim(), photos: pendingPhotos, author: S.me || "?", device: S.device, at: Date.now(), place: where };
    try {
      await S.store.set("journal", newId(), doc);
      ta.value = ""; pendingPhotos = []; showThumbs();
    } catch (e) { toast("Not saved: " + (e.message || e)); }
    postBtn.disabled = false; postBtn.textContent = t("post");
  } }, t("post"));
  showThumbs();
  return h("div", null,
    h("div", { class: "card" }, ta, thumbs,
      h("div", { class: "row", style: "margin-top:8px" },
        h("button", { class: "btn ghost", onclick: () => file.click() }, "📷 " + t("addPhotos")), file,
        h("span", { class: "spacer" }), postBtn),
      h("div", { class: "muted", style: "margin-top:6px" }, "Up to 4 photos per post. Photos are resized to save data.")),
    list);
}
function lightbox(src) {
  const lb = h("div", { class: "lightbox", onclick: () => lb.remove() }, h("img", { src, alt: "" }));
  document.body.append(lb);
}

// Expenses
const CATS = [["fuel", "⛽", "catFuel"], ["toll", "🛣️", "catToll"], ["food", "🍛", "catFood"], ["hotel", "🏨", "catHotel"], ["prasad", "🪔", "catPrasad"], ["parking", "🅿️", "catParking"], ["shopping", "🛍️", "catShopping"], ["other", "🧾", "catOther"]];
function expensesView(listOnly) {
  const rows = [...S.data.expenses].sort((a, b) => (b.at || 0) - (a.at || 0));
  const total = rows.reduce((a, r) => a + (+r.amt || 0), 0);
  const byPayer = {};
  rows.forEach(r => { byPayer[r.by || "?"] = (byPayer[r.by || "?"] || 0) + (+r.amt || 0); });
  const max = Math.max(1, ...Object.values(byPayer));

  // settlement for split items
  const bal = {};
  rows.filter(r => Array.isArray(r.split) && r.split.length).forEach(r => {
    const share = (+r.amt || 0) / r.split.length;
    bal[r.by] = (bal[r.by] || 0) + (+r.amt || 0);
    r.split.forEach(n => { bal[n] = (bal[n] || 0) - share; });
  });
  const debt = Object.entries(bal).filter(([, v]) => v < -1).map(([n, v]) => [n, -v]);
  const cred = Object.entries(bal).filter(([, v]) => v > 1);
  const moves = [];
  let i = 0, j = 0;
  while (i < debt.length && j < cred.length) {
    const x = Math.min(debt[i][1], cred[j][1]);
    moves.push(`${debt[i][0]} → ${cred[j][0]}: ${rupee(x)}`);
    debt[i][1] -= x; cred[j][1] -= x;
    if (debt[i][1] < 1) i++; if (cred[j][1] < 1) j++;
  }

  const list = h("div", { "data-list": "1" },
    h("div", { class: "card" }, h("h2", null, `${t("total")}: ${rupee(total)}`),
      h("h3", null, t("contributions")),
      Object.keys(byPayer).length ? Object.entries(byPayer).sort((a, b) => b[1] - a[1]).map(([n, v]) => h("div", { style: "margin:6px 0" },
        h("div", { class: "row" }, h("b", null, n), h("span", { class: "spacer" }), h("span", null, rupee(v))),
        h("div", { class: "bar" }, h("i", { style: `width:${(v / max * 100).toFixed(0)}%` })))) : h("p", { class: "muted" }, t("noExpenses")),
      h("h3", null, t("settle")),
      moves.length ? h("ul", { class: "clean" }, moves.map(m => h("li", null, m))) : h("p", { class: "muted" }, t("nothingToSettle"))),
    h("div", { class: "card" }, h("h2", null, t("allExpenses")),
      rows.length ? rows.map(r => {
        const cat = CATS.find(c => c[0] === r.cat) || CATS[7];
        return h("div", { class: "exp" }, h("div", { class: "ico" }, cat[1]),
          h("div", { class: "mid" }, h("div", null, r.what || t(cat[2])),
            h("div", { class: "muted" }, `${t("paidBy")} ${r.by || "?"} · ${new Date(r.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}${Array.isArray(r.split) && r.split.length ? " · split " + r.split.length : ""}`)),
          h("div", { class: "amt" }, rupee(+r.amt || 0)),
          h("button", { class: "btn small ghost", "aria-label": t("delete"), onclick: () => { if (confirm(t("deleteQ"))) S.store.remove("expenses", r.id); } }, "✕"));
      }) : h("p", { class: "muted" }, t("noExpenses"))));
  if (listOnly) return list;

  const names = memberNames();
  const amt = h("input", { type: "number", inputmode: "decimal", placeholder: "0" });
  const what = h("input", { type: "text", placeholder: t("what") });
  const cat = h("select", null, CATS.map(c => h("option", { value: c[0] }, c[1] + " " + t(c[2]))));
  const by = h("input", { type: "text", list: "namesList", value: S.me || "", placeholder: t("paidBy") });
  const dl = h("datalist", { id: "namesList" }, names.map(n => h("option", { value: n })));
  const splitOn = h("input", { type: "checkbox" });
  const pick = h("div", { class: "who-pick hidden" }, names.map(n => h("label", null, h("input", { type: "checkbox", value: n, checked: true }), n)));
  splitOn.addEventListener("change", () => pick.classList.toggle("hidden", !splitOn.checked));
  const addBtn = h("button", { class: "btn block", onclick: async () => {
    const a = parseFloat(amt.value);
    if (!(a > 0)) return toast(t("amount"));
    const payer = by.value.trim() || S.me || "?";
    const split = splitOn.checked ? [...pick.querySelectorAll("input:checked")].map(x => x.value) : null;
    await S.store.set("expenses", newId(), { amt: a, what: what.value.trim(), cat: cat.value, by: payer, split, author: S.me || "", device: S.device, at: Date.now() });
    if (!names.includes(payer)) await S.store.set("members", "n-" + payer.toLowerCase().replace(/\W+/g, "-"), { name: payer, at: Date.now() });
    amt.value = ""; what.value = ""; splitOn.checked = false; pick.classList.add("hidden");
    toast("✓ " + rupee(a));
  } }, "＋ " + t("add"));
  return h("div", null,
    h("div", { class: "card" },
      h("div", { class: "row" }, h("label", { class: "field", style: "flex:1" }, h("span", null, t("amount")), amt), h("label", { class: "field", style: "flex:1" }, h("span", null, t("category")), cat)),
      h("label", { class: "field" }, h("span", null, t("what")), what),
      h("label", { class: "field" }, h("span", null, t("paidBy")), by, dl),
      h("label", { class: "check", style: "border:0" }, splitOn, h("span", { class: "lbl" }, t("split") + " (optional)")),
      pick, addBtn),
    list);
}

// Packing
function packingView(listOnly) {
  const state = Object.fromEntries(S.data.packing.map(p => [p.id, p]));
  const items = PACKING.map((p, i) => ({ id: "d" + i, label: L(p) }))
    .concat(S.data.packing.filter(p => p.id.startsWith("c-") && p.label).map(p => ({ id: p.id, label: p.label, custom: true })));
  const done = items.filter(x => state[x.id] && state[x.id].done).length;
  const list = h("div", { class: "card", "data-list": "1" },
    h("h2", null, `🎒 ${done}/${items.length} ${t("packed")}`),
    items.map(it => {
      const st = state[it.id] || {};
      const cb = h("input", { type: "checkbox", checked: !!st.done, onchange: () => S.store.set("packing", it.id, { ...(it.custom ? { label: it.label } : {}), done: cb.checked, by: S.me || "", at: Date.now() }) });
      return h("label", { class: "check" + (st.done ? " done" : "") }, cb, h("span", { class: "lbl" }, it.label), st.done && st.by ? h("span", { class: "who" }, st.by) : null,
        it.custom ? h("button", { class: "btn small ghost", onclick: e => { e.preventDefault(); S.store.remove("packing", it.id); } }, "✕") : null);
    }));
  if (listOnly) return list;
  const inp = h("input", { type: "text", placeholder: t("addItem") });
  return h("div", null, list, h("div", { class: "card row" }, h("div", { style: "flex:1" }, inp),
    h("button", { class: "btn", onclick: () => { const v = inp.value.trim(); if (!v) return; S.store.set("packing", "c-" + newId(), { label: v, done: false, by: S.me || "", at: Date.now() }); inp.value = ""; } }, "＋")));
}

// ----- SOS -----
function sosSheet() {
  const contacts = S.data.contacts;
  const nm = h("input", { type: "text", placeholder: t("name") });
  const ph = h("input", { type: "tel", placeholder: t("phone") });
  const near = (icon, label, q) => h("a", { class: "chip", href: gnear(q), target: "_blank", rel: "noopener" }, h("span", null, icon), label);
  sheet(h("div", null,
    h("h2", { style: "color:#C62828" }, "🆘 " + t("sosTitle")),
    h("h3", null, t("sosNumbers")),
    SOS.numbers.map(n => h("a", { class: "sos-num", href: "tel:" + n.n }, h("b", null, n.n), h("span", null, L(n)))),
    h("h3", null, t("nearMe")),
    h("div", { class: "chips" }, near("🏥", t("hospital"), "hospital"), near("👮", t("police"), "police station"), near("🔧", t("mechanic"), "car mechanic")),
    h("button", { class: "btn block danger", style: "margin-top:10px", onclick: shareLocation }, "📍 " + t("shareLocation")),
    h("h3", null, t("familyContacts")),
    contacts.map(c => h("div", { class: "row", style: "margin-bottom:6px" },
      h("a", { class: "sos-num", style: "flex:1;margin:0", href: "tel:" + String(c.phone || "").replace(/[^0-9+]/g, "") }, h("b", { style: "font-size:16px;min-width:0" }, "📞"), h("span", null, `${c.name} · ${c.phone}`)),
      h("button", { class: "btn small ghost", onclick: () => { if (confirm(t("deleteQ"))) S.store.remove("contacts", c.id); } }, "✕"))),
    h("div", { class: "row" }, h("div", { style: "flex:1" }, nm), h("div", { style: "flex:1" }, ph),
      h("button", { class: "btn", onclick: async () => { if (!nm.value.trim() || !ph.value.trim()) return; await S.store.set("contacts", newId(), { name: nm.value.trim(), phone: ph.value.trim() }); sosSheet(); } }, "＋")),
    h("h3", null, t("nearStop")),
    TEMPLES.map(tp => h("div", { class: "leg" }, h("b", null, tp.emoji + " " + L(tp.name)),
      h("div", { class: "row", style: "margin-top:6px" },
        h("a", { class: "btn small", href: gnear("hospital", tp.lat, tp.lng), target: "_blank", rel: "noopener" }, "🏥 " + t("hospital")),
        h("a", { class: "btn small ghost", href: gnear("police station", tp.lat, tp.lng), target: "_blank", rel: "noopener" }, "👮 " + t("police")),
        tp.contact ? h("a", { class: "btn small ghost", href: "tel:" + tp.contact }, "🛕 Office") : null))),
    h("p", { class: "muted" }, "Numbers are national helplines. 112 works on any phone, even without a SIM balance.")));
}
function shareLocation() {
  if (!navigator.geolocation) return toast(t("locFail"));
  toast(t("locating"));
  navigator.geolocation.getCurrentPosition(async pos => {
    const url = gmap(pos.coords.latitude.toFixed(5), pos.coords.longitude.toFixed(5));
    const text = `${S.me || "Yatra"}: my location`;
    if (navigator.share) { try { await navigator.share({ title: text, text, url }); } catch (e) { /* cancelled */ } }
    else { try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch (e) { prompt("Copy:", url); } }
  }, () => toast(t("locFail")), { enableHighAccuracy: true, timeout: 10000 });
}

// ----- Settings & sync -----
function randomCode() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = "";
  const r = crypto.getRandomValues(new Uint8Array(12));
  r.forEach((x, i) => { s += a[x % a.length]; if (i === 3 || i === 7) s += "-"; });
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
  const name = h("input", { type: "text", value: S.me, placeholder: t("yourName") });
  const cfgTa = h("textarea", { placeholder: "const firebaseConfig = { apiKey: ..., projectId: ... }" });
  const code = h("input", { type: "text", value: localStorage.getItem("familyCode") || randomCode() });
  const connected = S.store.kind === "cloud";
  sheet(h("div", null,
    h("h2", null, "⚙︎ " + t("settings")),
    h("label", { class: "field" }, h("span", null, t("yourName")), name),
    h("div", { class: "row" },
      h("button", { class: "btn", onclick: async () => {
        S.me = name.value.trim(); localStorage.setItem("me", S.me);
        if (S.me) await S.store.set("members", S.device, { name: S.me, at: Date.now() });
        toast("✓"); render();
      } }, t("save")),
      h("button", { class: "btn ghost", onclick: () => { toggleLang(); settingsSheet(); } }, t("language") + ": " + (S.lang === "en" ? "English" : "ગુજરાતી"))),
    h("div", { class: "divider" }),
    h("h2", null, "🔄 " + t("syncTitle") + " · " + (connected ? t("syncOn") : t("syncOff"))),
    connected ? h("div", null,
      h("p", { class: "muted" }, t("familyCode") + ": " + localStorage.getItem("familyCode")),
      h("div", { class: "row" },
        h("button", { class: "btn gold", onclick: shareInvite }, "📨 " + t("invite")),
        h("button", { class: "btn ghost", onclick: () => { localStorage.removeItem("fbConfig"); localStorage.removeItem("familyCode"); bindStore(local); settingsSheet(); render(); } }, t("disconnect"))))
    : h("div", null,
      h("p", null, t("syncHelp")),
      h("details", null, h("summary", null, h("b", null, t("setupGuide"))),
        h("ol", { class: "clean" },
          h("li", null, "Open console.firebase.google.com and sign in with any Google account. Tap 'Create a project', name it 'yatra', turn Google Analytics off."),
          h("li", null, "Build → Authentication → Get started → Sign-in method → enable 'Anonymous'."),
          h("li", null, "Build → Firestore Database → Create database → choose a location (asia-south1, Mumbai) → start in production mode."),
          h("li", null, "Firestore → Rules → replace everything with the rules below → Publish."),
          h("li", null, "Project settings (⚙︎) → Your apps → Web (</>) → register app 'yatra' (no hosting). Copy the firebaseConfig block and paste it here."),
          h("li", null, "Tap Connect, then 'Share invite link' and send it to the family on WhatsApp.")),
        h("code", { class: "block" }, RULES),
        h("button", { class: "btn small ghost", onclick: async () => { try { await navigator.clipboard.writeText(RULES); toast("Rules copied"); } catch (e) { /* ignore */ } } }, "Copy rules")),
      h("label", { class: "field" }, h("span", null, t("firebaseConfig")), cfgTa),
      h("label", { class: "field" }, h("span", null, t("familyCode")), code),
      h("button", { class: "btn block", onclick: async () => {
        const cfg = parseConfig(cfgTa.value);
        if (!cfg) return toast("Config not recognised. Paste the whole firebaseConfig block.");
        if (code.value.trim().length < 16) return toast("Family code too short");
        localStorage.setItem("fbConfig", JSON.stringify(cfg)); localStorage.setItem("familyCode", code.value.trim());
        const before = await local.dumpAll();
        if (await tryCloud()) {
          // copy anything saved on this phone before sync into the family space
          for (const [col, rows] of Object.entries(before)) for (const r of rows) { const { id, ...rest } = r; await S.store.set(col, id, rest).catch(() => {}); }
          toast("✓ " + t("syncOn")); settingsSheet(); render();
        }
      } }, t("connect"))),
    h("div", { class: "divider" }),
    h("p", { class: "muted" }, "Install: in Safari tap Share → 'Add to Home Screen'. The app then opens full screen and works offline for the plan and temple pages.")));
}
async function shareInvite() {
  const url = location.origin + location.pathname + "#join=" + b64e({ c: JSON.parse(localStorage.getItem("fbConfig")), f: localStorage.getItem("familyCode") });
  const text = "Join our family yatra app 🚩";
  if (navigator.share) { try { await navigator.share({ title: text, text, url }); } catch (e) { /* cancelled */ } }
  else { try { await navigator.clipboard.writeText(url); toast("Invite link copied"); } catch (e) { prompt("Copy:", url); } }
}
function handleJoin() {
  const m = location.hash.match(/#join=([\w-]+)/);
  if (!m) return;
  let inv; try { inv = b64d(m[1]); } catch (e) { return; }
  history.replaceState(null, "", location.pathname);
  if (!inv || !inv.c || !inv.f) return;
  const name = h("input", { type: "text", value: S.me, placeholder: t("yourName") });
  sheet(h("div", null, h("h2", null, "🚩 " + t("joinTitle")),
    h("label", { class: "field" }, h("span", null, t("yourName")), name),
    h("button", { class: "btn block", onclick: async () => {
      if (!name.value.trim()) return toast(t("yourName"));
      S.me = name.value.trim(); localStorage.setItem("me", S.me);
      localStorage.setItem("fbConfig", JSON.stringify(inv.c)); localStorage.setItem("familyCode", inv.f);
      if (await tryCloud()) { toast("✓ " + t("syncOn")); closeSheet(); render(); }
    } }, t("joinBtn"))));
}

// ---------- nav ----------
function go(tab) { S.tab = tab; localStorage.setItem("tab", tab); render(); }
function toggleLang() { S.lang = S.lang === "en" ? "gu" : "en"; localStorage.setItem("lang", S.lang); render(); }

document.querySelectorAll("#tabs button").forEach(b => b.addEventListener("click", () => go(b.dataset.tab)));
$("#langBtn").addEventListener("click", toggleLang);
$("#sosBtn").addEventListener("click", sosSheet);
$("#settingsBtn").addEventListener("click", settingsSheet);
$("#sheetClose").addEventListener("click", closeSheet);
$("#sheet").addEventListener("click", e => { if (e.target.id === "sheet") closeSheet(); });
window.addEventListener("offline", () => toast(t("offline")));

bindStore(local);
render();
handleJoin();
tryCloud();
setInterval(() => { if (S.tab === "today" && !document.querySelector("#view :focus")) render(); }, 60000);

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

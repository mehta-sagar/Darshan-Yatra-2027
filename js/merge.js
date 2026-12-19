// Applies the research dataset (js/research.js) on top of js/data.js. Loaded after both.
(function () {
  const R = window.RESEARCH; if (!R) return;
  const W = window;
  // pin fixes
  const T = id => W.TEMPLES.find(t => t.id === id);
  Object.assign(T("sanwariya"), { lat: 24.66125, lng: 74.40161, place: { en: "Mandphiya, Chittorgarh district, Rajasthan", gu: "મંડફિયા, ચિત્તોડગઢ જિલ્લો, રાજસ્થાન" } });
  const jm = W.EXTRA_TEMPLES.find(x => x.id === "x-jeenmata"); if (jm) Object.assign(jm, { lat: 27.44419, lng: 75.19431, approx: false });
  W.TEMPLES.forEach(t => { const r = R.temples[t.id]; if (r) { t.research = r; if (r.lat && t.id !== "sanwariya") { t.lat = r.lat; t.lng = r.lng; } } });

  // legs: night-safe Day 1 route via NH48 + NE-1 + NH58 (Bhim, Beawar), research distances
  const via = {
    "home-salasar": [[22.3072, 73.1812], [23.2500, 72.7000], [23.5990, 72.9660], [23.7303, 73.4071], [24.5607, 73.6928], [24.9400, 73.8300], [25.0850, 73.8670], [25.5662, 73.8898], [25.7200, 74.0700], [26.1000, 74.3200], [26.5318, 74.7401], [27.1487, 74.8600], [27.4192, 74.5700]],
    "salasar-khatu": [[27.8200, 75.0250], [27.6100, 75.1400]],
    "khatu-sanwariya": [[27.3600, 75.5700], [26.6357, 75.2500], [26.5318, 74.7401], [26.2904, 74.7400], [25.1534, 74.6100], [24.8900, 74.6300]],
    "sanwariya-shreenathji": [[24.7900, 73.9900]],
    "shreenathji-dakor": [[24.5674, 73.7000], [24.0666, 73.6900], [23.7303, 73.4071], [23.4767, 73.2990], [23.2200, 73.2200]],
    "dakor-home": [[22.3072, 73.1812], [22.1250, 73.1890]]
  };
  const names = {
    "home-salasar": "NH48 Bharuch, NE-1 Vadodara–Ahmedabad, Himmatnagar, Shamlaji, Udaipur bypass, Nathdwara bypass, Deogarh, Bhim, Beawar, Kishangarh, Kuchaman, Didwana",
    "salasar-khatu": "SH20 Laxmangarh, Sikar, Ringas side",
    "khatu-sanwariya": "Ringas, Jaipur–Ajmer NH48, Kishangarh, Nasirabad, Bhilwara, Chittorgarh",
    "sanwariya-shreenathji": "NH162 Mavli",
    "shreenathji-dakor": "Udaipur, Kherwara ghat, Shamlaji, Modasa, Bayad, Kapadvanj (daylight)",
    "dakor-home": "Vadodara, NE-4 expressway or NH48"
  };
  const rl = { "home-salasar": "d1_out", "salasar-khatu": "d2_a", "khatu-sanwariya": "d2_b", "sanwariya-shreenathji": "d3", "shreenathji-dakor": "d4", "dakor-home": "d5" };
  const hrs = { d1_out: 16, d2_a: 2, d2_b: 6.75, d3: 2, d4: 5.75, d5: 3.75 };
  W.LEGS.forEach(lg => {
    const k = lg.from + "-" + lg.to, r = R.legs.find(x => x.id === rl[k]);
    lg.via = via[k] || lg.via; lg.viaNames = { en: names[k] || "" };
    if (r) { lg.km = r.km; lg.hrs = hrs[r.id]; lg.realistic = r.drive_h_realistic; lg.alt = r.alt; lg.rid = r.id; }
  });

  // plan, hotels, stops, photo spots, tolls, budget
  W.DAYS = [W.DAYS[0], ...R.days];
  W.HOTELS = R.hotels;
  W.STOPS = [...R.stops, ...W.STOPS.filter(s => s.type === "parking")];
  W.PHOTO = R.photos;
  W.TOLLS = R.tolls.filter(t => t.lat);
  W.TOLL_INFO = { all: R.tolls, totals: R.tollTotals, note: R.tollNote };
  W.TRIP.budget = R.costs.items.map((c, i) => ({ k: ["fuel", "toll", "hotel", "food", "darshan", "prasad", "sight", "park"][i] || "x" + i, en: c.item + (c.calc ? " — " + c.calc : ""), lo: c.inr[0], hi: c.inr[1] }));
  W.ROAD = R.road;

  // Dakor Day 4 timing (official live timings) and Khatu monthly closure
  const dk = T("dakor");
  dk.best = { en: "Day 4: reach by about 6:30 PM. In Dhanurmas the temple closes at 7 PM (Sakadi bhog & Shayan 6:45-7:00, official live timings). Day 5 Mangla ~6:45 AM.", gu: "દિવસ 4: સાંજે 6:30 સુધી પહોંચો. ધનુર્માસમાં મંદિર 7 વાગ્યે બંધ (સખડી ભોગ અને શયન 6:45-7:00). દિવસ 5 મંગળા ~6:45." };
  const kh = T("khatu");
  kh.tips = [...kh.tips, { en: "Monthly seva closure: the temple shuts from about 10 PM the night before until 5 PM on one day each month (12 Nov and 11 Dec 2026 seen). Next likely ~9-10 Jan, clear of 15 Jan, but check shrishyammandir.com notices.", gu: "માસિક સેવા: મહિનામાં એક દિવસ આગલી રાત 10 થી સાંજે 5 સુધી બંધ. આગામી ~9-10 જાન્યુ.; shrishyammandir.com ચકાસો." }];
  const nt = T("shreenathji");
  const g = W.GUIDE.shreenathji;
  g.vip = [{ k: "Official online booking", v: "Mangla / Rajbhog / Aarti, 1-6 people" }, { k: "Booking opens", v: "~15 days ahead (for 16-17 Jan: ~1-2 Jan)" }, { k: "Reported price", v: "~₹350 / person (Dec 2026, verify)" }, { k: "Ask for", v: "'Sanmukh' (in front), not the Aarti line" }, { k: "Regular darshan", v: "Free" }];
  g.booking = [["Book darshan (official)", "https://www.nathdwaratemple.org/add-details"], ["Temple site", "https://www.nathdwaratemple.org/"]];
  nt.bookSteps = (R.temples.shreenathji.vip_official || {}).steps || [];
})();
(function () {
  const R = window.RESEARCH; if (!R) return;
  const W = window, rd = R.road;
  const kmOf = s => +(String(s).match(/\d+/) || [0])[0];
  // Risk notes per hill section (same order as the research file). Judgement from the sources listed with each section.
  const HILL_RISK = [
    { risk: "Medium-High", safe: "60-70 (40 in diversions)", why: ["Long climbs where heavy trucks crawl uphill: overtake only on clear straight stretches", "Diversions where the road widening was unfinished", "Accident blackspot belt at Kherwara, Khandi Obri and Rishabhdev"] },
    { risk: "Medium", safe: "40-50", why: ["Curves and the Chirwa tunnel: headlights on, no overtaking inside", "Cattle on the road and slow trucks"] },
    { risk: "High", safe: "50-60", why: ["Long descents: use a lower gear and don't ride the brakes", "A trailer overturned and caught fire at Bhim on 24 Nov 2026", "Heavy truck traffic"] }
  ];
  W.CAUTIONS = [
    ...rd.ghats_hilly.map((g, i) => ({ kind: "hill", km: kmOf(g.km), speed: (HILL_RISK[i] || {}).safe || "40-60", line: [g.start, g.end], name: { en: g.name }, t: { en: `${g.grade} When: ${g.when}.` }, src: g.src, grade: g.grade, when: g.when, ...(HILL_RISK[i] || {}) })),
    ...W.CAUTIONS.filter(c => c.kind === "fog").map(c => ({ ...c, t: { en: rd.fog[0].advice + " Evidence: " + rd.fog[0].evidence } }))
  ];
  rd.blackspots.filter(b => b.lat && !/^No/.test(b.on_route || "")).forEach(b => {
    if (W.HAZARDS.some(z => z.lat && Math.abs(z.lat - b.lat) < .03 && Math.abs(z.lng - b.lng) < .03)) return;
    W.HAZARDS.push({ kind: "accident", lat: b.lat, lng: b.lng, approx: b.approx, leg: "both", name: { en: b.name }, t: { en: b.what + (b.on_route ? ` (On route: ${b.on_route})` : "") }, src: Array.isArray(b.src) ? b.src[0] : b.src, general: b.status === "general" });
  });
})();
// Apply the chosen route option (Choose your trip). A = researched plan (default).
(function () {
  const W = window; if (!W.ROUTE_OPTIONS) return;
  let id = localStorage.getItem("routeOpt") || "A";
  if (!W.ROUTE_OPTIONS.some(o => o.id === id)) id = "A";
  W.ROUTE_OPT = id;
  const roadsA = { "home-salasar": { NE: 54, NH: 670, SH: 255 }, "salasar-khatu": { NE: 0, NH: 42, SH: 60 }, "khatu-sanwariya": { NE: 0, NH: 266, SH: 110 }, "sanwariya-shreenathji": { NE: 0, NH: 84, SH: 12 }, "shreenathji-dakor": { NE: 0, NH: 250, SH: 43 }, "dakor-home": { NE: 120, NH: 24, SH: 59 } };
  W.LEGS.forEach(l => { l.roads = roadsA[l.from + "-" + l.to]; l.key = "a-" + l.from + "-" + l.to; });
  const sn = W.LEGS.find(l => l.from === "sanwariya" && l.to === "shreenathji");
  if (sn) Object.assign(sn, { km: 190, hrs: 3.5, key: "a-san-chittor-nath", via: [[24.88397, 74.64735], [24.6135, 74.2317], [24.60, 73.795]], viaNames: { en: "Chittorgarh Fort (9:30-11:30), Chittorgarh–Udaipur NH48 (Narayanpura toll ₹150), Nathdwara" }, roads: { NE: 0, NH: 170, SH: 20 }, realistic: "~3.5 h driving + 2 h at the fort" });
  const B0 = { km: 893, hrs: 15, key: "b-home-salasar", via: [[22.3072, 73.1812], [22.56, 73.20], [23.03, 73.07], [23.4767, 73.299], [23.7303, 73.4071], [24.5607, 73.6928], [24.94, 73.83], [25.72, 74.07], [26.5318, 74.7401], [27.1487, 74.86]], viaNames: { en: "NE-4 Kim–Vadodara, Savli, Kapadvanj, Modasa (2-lane state roads at night), Shamlaji, then same as A" }, roads: { NE: 118, NH: 627, SH: 153 }, realistic: "~15 h with breaks" };
  const cp = x => JSON.parse(JSON.stringify(x));
  W.ALL_OPTION_LEGS = { A: cp(W.LEGS), B: cp(W.LEGS).map((l, i) => i === 0 ? Object.assign(l, cp(B0)) : l), C: W.ROUTE_OPTION_LEGS.C, D: W.ROUTE_OPTION_LEGS.D };
  if (id === "B") {
    Object.assign(W.LEGS[0], cp(B0));
    W.DAYS[1] = JSON.parse(JSON.stringify(W.DAYS[1]));
    W.DAYS[1].title = { en: "Surat to Salasar (shortest route, state roads at night)" };
    W.DAYS[1].items.forEach(i => { if (/NE-1 expressway/.test(i.en)) i.en = "Take NE-4 to Vadodara, then 2-lane state roads Savli–Kapadvanj–Modasa to Shamlaji (dark, trucks and cattle: slow, no overtaking)."; });
  }
  if (id === "C" || id === "D") {
    W.LEGS.length = 0; W.ROUTE_OPTION_LEGS[id].forEach(l => W.LEGS.push(l));
    W.DAYS = [W.DAYS[0], ...W.ROUTE_OPTION_DAYS[id]];
    const nights = W.ROUTE_OPTION_NIGHTS[id];
    W.HOTELS = W.HOTELS.filter(hh => Object.values(nights).includes(hh.temple)).map(hh => ({ ...hh, night: Object.keys(nights).find(d => nights[d] === hh.temple) }));
    W.STOPS = W.STOPS.filter(s => s.type === "parking" || ["d2_a", "d2_b"].includes(s.leg) || true);
    W.PHOTO.forEach(p => { p.day = null; });
    W.TRIP.end = id === "C" ? "2027-01-17T20:00:00+05:30" : "2027-01-17T12:30:00+05:30";
  }
  W.NIGHT_PLAN = W.ROUTE_OPTION_NIGHTS[id];
})();

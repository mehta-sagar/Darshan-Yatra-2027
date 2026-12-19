// Route-order options for "Choose your trip". Distances and road mix from the OSRM router (19 Dec 2026),
// realistic hours = router time x ~1.3 plus breaks. Budget: petrol at 14 km/l x ~₹108, hotels 2 rooms x ₹2,500-3,500, food ~₹3,000/day.
window.WAYPOINTS = { udaipur: { id: "udaipur", name: { en: "Udaipur", gu: "ઉદયપુર" }, place: { en: "Udaipur, Rajasthan" }, lat: 24.5764, lng: 73.6835, emoji: "🏰", wiki: "Udaipur" } };
const SAFE_D1 = [[22.3072, 73.1812], [23.25, 72.70], [23.599, 72.966], [23.7303, 73.4071], [24.5607, 73.6928], [24.94, 73.83], [25.085, 73.867], [25.5662, 73.8898], [25.72, 74.07], [26.10, 74.32], [26.5318, 74.7401], [27.1487, 74.86], [27.4192, 74.57]];
window.ROUTE_OPTIONS = [
  { id: "A", color: "#E8650A", name: "Farthest first, night-safe highways (current plan)",
    order: ["home", "salasar", "khatu", "sanwariya", "shreenathji", "dakor", "home"],
    km: 2133, hours: 37.75, longestDay: "16 h (Day 1, overnight)", nightKm: "~450 km at night, all on NH48 / NE-1 expressway (4-lane+)", twoLaneKm: 420,
    back: "Mon 18 Jan ~1:30 PM", nights: 4, tired: 7, budget: [55200, 76500],
    pros: ["Longest drive done first while everyone is fresh", "Night driving only on 4-lane highways and the NE-1 expressway", "Fully researched: hour-by-hour plan, 25 hotels, 53 stops", "Chittorgarh Fort fits on Day 3", "Ends with short, easy days (Dakor 203 km home)"],
    cons: ["Day 1 is 970 km / ~16 h straight", "Nathdwara on Saturday evening and Sunday morning: weekend crowds", "Dakor is tight on Day 4: must reach by ~6:30 PM"] },
  { id: "B", color: "#8E24AA", name: "Same order, shortest Day 1 (state roads at night)",
    order: ["home", "salasar", "khatu", "sanwariya", "shreenathji", "dakor", "home"],
    km: 2056, hours: 36.75, longestDay: "~15 h (Day 1, overnight)", nightKm: "~150 km of 2-lane state road (Savli–Kapadvanj–Modasa) at 3-6 AM", twoLaneKm: 500,
    back: "Mon 18 Jan ~1:30 PM", nights: 4, tired: 7.5, budget: [54300, 75600],
    pros: ["77 km and about 1 hour shorter than A", "Same researched plan from Day 2 on"],
    cons: ["Dark 2-lane state roads with trucks, cattle and few 24 h stops at 3-6 AM", "Forum advice is to cross the Godhra–Modasa side in daylight", "Saves only about an hour"] },
  { id: "C", color: "#1E88E5", name: "Dakor first, return via Udaipur (back a day early)",
    order: ["home", "dakor", "shreenathji", "sanwariya", "khatu", "salasar", "udaipur", "home"],
    km: 2071, hours: 35.25, longestDay: "~8.5 h (Day 3 and Day 4)", nightKm: "~200 km at night (Surat → Dakor, NE-4/NH48)", twoLaneKm: 560,
    back: "Sun 17 Jan ~8 PM (a day early)", nights: 3, tired: 6, budget: [46700, 63500],
    pros: ["No 16-hour day: longest drive ~8.5 h", "Nathdwara on Thursday-Friday: weekday, smaller crowds", "Udaipur sightseeing (Fateh Sagar, City Palace) on the way home", "Home a day early, one less hotel night"],
    cons: ["Salasar on Saturday: its busiest day", "Khatu on Friday night / Saturday morning: weekend crowd", "Dakor on 14 Jan (Makar Sankranti / Uttarayan): may be crowded", "Khatu and Udaipur hotels not researched yet", "Tired legs at the end: two 8.5 h days back to back"] },
  { id: "D", color: "#43A047", name: "Nathdwara first, Dakor on the way home (back a day early)",
    order: ["home", "shreenathji", "sanwariya", "khatu", "salasar", "dakor", "home"],
    km: 2072, hours: 35.5, longestDay: "~12 h (Day 3, Salasar → Dakor 717 km)", nightKm: "~250 km at night (Surat → Himmatnagar on NH48 / NE-1)", twoLaneKm: 560,
    back: "Sun 17 Jan ~12:30 PM (a day early)", nights: 3, tired: 6.5, budget: [46000, 63000],
    pros: ["Nathdwara on a Thursday: weekday darshans (Utthapan to Shayan), Friday Mangla", "Shorter first day (569 km, ~9.5 h)", "Home by Sunday lunch"],
    cons: ["Day 3 is 717 km / ~12 h, arriving Dakor ~11 PM", "Khatu and Salasar on Friday night / Saturday: crowded", "Khatu hotel not researched yet"] }
];
window.ROUTE_OPTION_LEGS = {
  C: [
    { from: "home", to: "dakor", km: 198, hrs: 3, key: "c-home-dakor", via: [[22.3072, 73.1812]], viaNames: { en: "NE-4 / NH48 to Vadodara, Dakor road" }, roads: { NE: 118, NH: 21, SH: 59 } },
    { from: "dakor", to: "shreenathji", km: 293, hrs: 5, key: "c-dakor-nath", via: [[23.4767, 73.299], [23.7303, 73.4071], [24.5607, 73.6928]], viaNames: { en: "Kapadvanj, Modasa, Shamlaji, Udaipur bypass" }, roads: { NE: 0, NH: 250, SH: 42 } },
    { from: "shreenathji", to: "sanwariya", km: 102, hrs: 1.75, key: "c-nath-san", via: [], viaNames: { en: "NH162 Mavli" }, roads: { NE: 0, NH: 89, SH: 13 } },
    { from: "sanwariya", to: "khatu", km: 379, hrs: 6.5, key: "c-san-khatu", via: [[24.89, 74.63], [25.1534, 74.61], [26.5318, 74.7401], [26.6357, 75.25]], viaNames: { en: "Chittorgarh, Bhilwara, Kishangarh, Jaipur–Ajmer NH48, Ringas" }, roads: { NE: 0, NH: 296, SH: 83 } },
    { from: "khatu", to: "salasar", km: 102, hrs: 2, key: "c-khatu-sal", via: [], viaNames: { en: "Sikar, Laxmangarh" }, roads: { NE: 0, NH: 42, SH: 60 } },
    { from: "salasar", to: "udaipur", km: 477, hrs: 8.5, key: "c-sal-udr", via: SAFE_D1.slice().reverse().slice(0, 9), viaNames: { en: "Didwana, Kuchaman, Kishangarh, Beawar, Bhim, Rajsamand, Nathdwara bypass" }, roads: { NE: 0, NH: 288, SH: 189 } },
    { from: "udaipur", to: "home", km: 520, hrs: 8.5, key: "c-udr-home", via: SAFE_D1.slice().reverse().slice(9), viaNames: { en: "NH48 Shamlaji, Himmatnagar, NE-1 Ahmedabad–Vadodara, NH48" }, roads: { NE: 176, NH: 277, SH: 67 } }
  ],
  D: [
    { from: "home", to: "shreenathji", km: 569, hrs: 9.5, key: "d-home-nath", via: SAFE_D1.slice(0, 6), viaNames: { en: "NH48, NE-1 Vadodara–Ahmedabad, Himmatnagar, Shamlaji, Udaipur bypass" }, roads: { NE: 54, NH: 431, SH: 83 } },
    { from: "shreenathji", to: "sanwariya", km: 102, hrs: 1.75, key: "d-nath-san", via: [], viaNames: { en: "NH162 Mavli" }, roads: { NE: 0, NH: 89, SH: 13 } },
    { from: "sanwariya", to: "khatu", km: 379, hrs: 6.5, key: "d-san-khatu", via: [[24.89, 74.63], [25.1534, 74.61], [26.5318, 74.7401], [26.6357, 75.25]], viaNames: { en: "Chittorgarh, Bhilwara, Kishangarh, Jaipur–Ajmer NH48, Ringas" }, roads: { NE: 0, NH: 296, SH: 83 } },
    { from: "khatu", to: "salasar", km: 102, hrs: 2, key: "d-khatu-sal", via: [], viaNames: { en: "Sikar, Laxmangarh" }, roads: { NE: 0, NH: 42, SH: 60 } },
    { from: "salasar", to: "dakor", km: 717, hrs: 12, key: "d-sal-dakor", via: [...SAFE_D1.slice().reverse().slice(0, 9), [23.4767, 73.299]], viaNames: { en: "Kishangarh, Beawar, Bhim, Rajsamand, Udaipur, Shamlaji, Modasa" }, roads: { NE: 0, NH: 483, SH: 234 } },
    { from: "dakor", to: "home", km: 203, hrs: 3.75, key: "d-dakor-home", via: [[22.3072, 73.1812]], viaNames: { en: "Vadodara, NE-4 or NH48" }, roads: { NE: 120, NH: 24, SH: 59 } }
  ]
};
const it = (t, en, extra) => Object.assign({ t, en }, extra || {});
window.ROUTE_OPTION_DAYS = {
  C: [
    { date: "2027-01-14", title: { en: "Surat → Dakor (Mangla) → Shreenathji" }, items: [
      it("02:30", "Leave Adajan. NE-4 / NH48 to Vadodara, then Dakor road.", { place: "home" }),
      it("05:45", "Reach Dakor. Freshen up, park near Gomti lake.", { place: "dakor" }),
      it("06:45", "Mangla darshan, Ranchhodraiji. 14 Jan is Uttarayan: expect a crowd.", { place: "dakor", type: "darshan" }),
      it("07:45", "Dakor gota and tea for breakfast. Fill petrol in Gujarat.", { type: "food" }),
      it("08:30", "Leave for Nathdwara (293 km, ~5 h) via Kapadvanj, Modasa, Shamlaji, Udaipur bypass.", { type: "warn" }),
      it("11:00", "Break near Shamlaji / Ratanpur; full tank before the Rajasthan border.", { type: "fuel" }),
      it("13:30", "Reach Nathdwara, check in, lunch, rest.", { place: "shreenathji" }),
      it("15:45", "Utthapan, Bhog and Aarti darshans (check tomorrow's times on nathdwaratemple.org).", { place: "shreenathji", type: "darshan" }),
      it("17:30", "Statue of Belief at sunset.", { type: "sight" }),
      it("20:00", "Dinner, early sleep.") ] },
    { date: "2027-01-15", title: { en: "Shreenathji → Sanwariya Seth → Khatu Shyam" }, items: [
      it("05:15", "Mangla darshan (book online ~1 Jan), then Shringar ~7:30.", { place: "shreenathji", type: "darshan" }),
      it("08:30", "Breakfast, prasad from the temple counter, leave (102 km).", { type: "food" }),
      it("10:30", "Sanwariya Seth darshan.", { place: "sanwariya", type: "darshan" }),
      it("12:00", "Lunch near Chittorgarh; leave for Khatu (379 km, ~6.5 h).", { type: "food" }),
      it("15:30", "Tea break Bhilwara / Kishangarh. Swap drivers.", { type: "food" }),
      it("19:00", "Reach Khatu, check in (hotel to pick).", { place: "khatu" }),
      it("21:00", "Shayan aarti, Khatu Shyam.", { place: "khatu", type: "darshan" }) ] },
    { date: "2027-01-16", title: { en: "Khatu Mangla → Salasar → Udaipur" }, items: [
      it("05:30", "Mangla aarti Khatu, Shyam Kund. Offer nishan.", { place: "khatu", type: "darshan" }),
      it("07:30", "Leave for Salasar (102 km). Fog likely: go slow.", { type: "warn" }),
      it("09:30", "Salasar Balaji darshan (Saturday: long queue). Coconut on the Khejdi tree.", { place: "salasar", type: "darshan" }),
      it("11:30", "Lunch, leave for Udaipur (477 km, ~8.5 h).", { type: "food" }),
      it("15:00", "Tea Kishangarh; marble dumping yard photo stop if on time.", { type: "sight" }),
      it("20:00", "Reach Udaipur, check in (hotel to pick).", { place: "udaipur" }) ] },
    { date: "2027-01-17", title: { en: "Udaipur sightseeing → Home" }, items: [
      it("08:00", "Fateh Sagar lake walk, then City Palace (opens 9:30).", { type: "sight" }),
      it("11:30", "Leave for Surat (520 km, ~8.5 h). Eklingji / Shamlaji en route if wanted.", { type: "warn" }),
      it("14:00", "Lunch near Shamlaji; fill petrol in Gujarat.", { type: "food" }),
      it("20:00", "Home, Adajan. Jai Shree Krishna!", { place: "home" }) ] }
  ],
  D: [
    { date: "2027-01-14", title: { en: "Surat → Shreenathji (evening darshans)" }, items: [
      it("02:00", "Leave Adajan. NH48 + NE-1 expressway to Ahmedabad, NH48 Himmatnagar.", { place: "home" }),
      it("05:30", "Tea and breakfast near Himmatnagar (Gallops / Prantij).", { type: "food" }),
      it("07:00", "Full tank at Shamlaji (last Gujarat price). Aravalli ghat to Udaipur: go slow.", { type: "fuel" }),
      it("11:30", "Reach Nathdwara, check in, lunch, rest.", { place: "shreenathji" }),
      it("15:45", "Utthapan, Bhog, Aarti and Shayan darshans (weekday: lighter crowd).", { place: "shreenathji", type: "darshan" }),
      it("17:30", "Statue of Belief at sunset.", { type: "sight" }) ] },
    { date: "2027-01-15", title: { en: "Shreenathji → Sanwariya Seth → Khatu Shyam" }, items: [
      it("05:15", "Mangla darshan, then Shringar ~7:30.", { place: "shreenathji", type: "darshan" }),
      it("08:30", "Leave for Sanwariya (102 km).", { type: "warn" }),
      it("10:30", "Sanwariya Seth darshan.", { place: "sanwariya", type: "darshan" }),
      it("12:00", "Lunch, leave for Khatu (379 km, ~6.5 h).", { type: "food" }),
      it("19:00", "Reach Khatu, check in (hotel to pick).", { place: "khatu" }),
      it("21:00", "Shayan aarti, Khatu Shyam.", { place: "khatu", type: "darshan" }) ] },
    { date: "2027-01-16", title: { en: "Khatu → Salasar → Dakor (long day)" }, items: [
      it("05:30", "Mangla aarti Khatu, Shyam Kund.", { place: "khatu", type: "darshan" }),
      it("07:30", "Leave for Salasar (102 km). Fog likely.", { type: "warn" }),
      it("09:30", "Salasar Balaji darshan (Saturday crowd).", { place: "salasar", type: "darshan" }),
      it("11:00", "Leave for Dakor (717 km, ~12 h). Lunch Kishangarh, tea Rajsamand, dinner Shamlaji.", { type: "food" }),
      it("23:00", "Reach Dakor, check in.", { place: "dakor" }) ] },
    { date: "2027-01-17", title: { en: "Dakor Mangla → Home" }, items: [
      it("06:45", "Mangla darshan, Ranchhodraiji. Gomti lake, Dakor gota.", { place: "dakor", type: "darshan" }),
      it("09:00", "Leave for Surat (203 km).", { type: "warn" }),
      it("12:30", "Home, Adajan. Jai Shree Krishna!", { place: "home" }) ] }
  ]
};
window.ROUTE_OPTION_NIGHTS = { A: { "2027-01-14": "salasar", "2027-01-15": "sanwariya", "2027-01-16": "shreenathji", "2027-01-17": "dakor" }, B: { "2027-01-14": "salasar", "2027-01-15": "sanwariya", "2027-01-16": "shreenathji", "2027-01-17": "dakor" },
  C: { "2027-01-14": "shreenathji", "2027-01-15": "khatu", "2027-01-16": "udaipur" }, D: { "2027-01-14": "shreenathji", "2027-01-15": "khatu", "2027-01-16": "dakor" } };
window.SIDE_DETOURS = {"ph0": {"A": {"leg": 2, "km": 37, "h": 0.68}, "B": {"leg": 2, "km": 37, "h": 0.68}, "C": {"leg": 3, "km": 35, "h": 0.65}, "D": {"leg": 2, "km": 35, "h": 0.65}}, "ph1": {"A": {"leg": 0, "km": 3, "h": 0.1}, "B": {"leg": 0, "km": 3, "h": 0.1}, "C": {"leg": 4, "km": 3, "h": 0.1}, "D": {"leg": 3, "km": 3, "h": 0.1}}, "ph2": {"A": {"leg": 1, "km": 62, "h": 0.83}, "B": {"leg": 1, "km": 62, "h": 0.83}, "C": {"leg": 4, "km": 62, "h": 0.83}, "D": {"leg": 3, "km": 62, "h": 0.83}}, "ph3": {"A": {"leg": 1, "km": 0, "h": 0}, "B": {"leg": 1, "km": 0, "h": 0}, "C": {"leg": 3, "km": 0, "h": 0}, "D": {"leg": 2, "km": 0, "h": 0}}, "ph4": {"A": {"leg": 2, "km": 28, "h": 0.64}, "B": {"leg": 2, "km": 28, "h": 0.64}, "C": {"leg": 3, "km": 28, "h": 0.64}, "D": {"leg": 2, "km": 28, "h": 0.64}}, "ph5": {"A": {"leg": 3, "km": 5, "h": 0.12}, "B": {"leg": 3, "km": 5, "h": 0.12}, "C": {"leg": 2, "km": 5, "h": 0.12}, "D": {"leg": 1, "km": 5, "h": 0.12}}, "ph6": {"A": {"leg": 3, "km": 2, "h": 0.07}, "B": {"leg": 3, "km": 2, "h": 0.07}, "C": {"leg": 1, "km": 2, "h": 0.07}, "D": {"leg": 0, "km": 2, "h": 0.07}}, "ph7": {"A": {"leg": 0, "km": 14, "h": 0.22}, "B": {"leg": 0, "km": 14, "h": 0.2}, "C": {"leg": 5, "km": 14, "h": 0.22}, "D": {"leg": 4, "km": 14, "h": 0.2}}, "ph8": {"A": {"leg": 0, "km": 19, "h": 0.31}, "B": {"leg": 0, "km": 19, "h": 0.3}, "C": {"leg": 5, "km": 19, "h": 0.31}, "D": {"leg": 4, "km": 19, "h": 0.3}}, "ph9": {"A": {"leg": 4, "km": 36, "h": 0.87}, "B": {"leg": 4, "km": 36, "h": 0.87}, "C": {"leg": 1, "km": 36, "h": 0.87}, "D": {"leg": 0, "km": 48, "h": 0.95}}, "ph10": {"A": {"leg": 4, "km": 15, "h": 0.24}, "B": {"leg": 4, "km": 15, "h": 0.24}, "C": {"leg": 1, "km": 15, "h": 0.24}, "D": {"leg": 4, "km": 21, "h": 0.31}}, "ph11": {"A": {"leg": 4, "km": 15, "h": 0.29}, "B": {"leg": 4, "km": 15, "h": 0.29}, "C": {"leg": 1, "km": 14, "h": 0.28}, "D": {"leg": 0, "km": 14, "h": 0.28}}, "ph12": {"A": {"leg": 0, "km": 27, "h": 0.48}, "B": {"leg": 4, "km": 29, "h": 0.54}, "C": {"leg": 5, "km": 27, "h": 0.48}, "D": {"leg": 0, "km": 29, "h": 0.53}}, "ph13": {"A": {"leg": 0, "km": 23, "h": 0.39}, "B": {"leg": 4, "km": 30, "h": 0.47}, "C": {"leg": 5, "km": 23, "h": 0.39}, "D": {"leg": 4, "km": 30, "h": 0.47}}, "ph14": {"A": {"leg": 4, "km": 2, "h": 0.08}, "B": {"leg": 4, "km": 2, "h": 0.08}, "C": {"leg": 0, "km": 2, "h": 0.08}, "D": {"leg": 4, "km": 2, "h": 0.08}}, "ph15": {"A": {"leg": 1, "km": 46, "h": 0.73}, "B": {"leg": 1, "km": 46, "h": 0.73}, "C": {"leg": 4, "km": 46, "h": 0.73}, "D": {"leg": 3, "km": 46, "h": 0.73}}, "ph16": {"A": {"leg": 2, "km": 156, "h": 2.37}, "B": {"leg": 2, "km": 156, "h": 2.37}, "C": {"leg": 3, "km": 155, "h": 2.36}, "D": {"leg": 2, "km": 155, "h": 2.36}}, "x-ranisati": {"A": {"leg": 1, "km": 172, "h": 2.3}, "B": {"leg": 1, "km": 172, "h": 2.3}, "C": {"leg": 4, "km": 172, "h": 2.3}, "D": {"leg": 3, "km": 172, "h": 2.3}}, "x-charbhuja": {"A": {"leg": 0, "km": 42, "h": 0.96}, "B": {"leg": 0, "km": 51, "h": 1.07}, "C": {"leg": 5, "km": 42, "h": 0.96}, "D": {"leg": 4, "km": 39, "h": 0.93}}, "x-unity": {"A": {"leg": 5, "km": 226, "h": 3.41}, "B": {"leg": 5, "km": 226, "h": 3.41}, "C": {"leg": 0, "km": 226, "h": 3.41}, "D": {"leg": 5, "km": 226, "h": 3.41}}, "u-palace": {"A": {"leg": 0, "km": 6, "h": 0.19}, "B": {"leg": 4, "km": 15, "h": 0.29}, "C": {"leg": 5, "km": 6, "h": 0.19}, "D": {"leg": 0, "km": 15, "h": 0.29}}, "pushkar": {"A": {"leg": 0, "km": 51, "h": 0.73}, "B": {"leg": 2, "km": 62, "h": 0.87}, "C": {"leg": 5, "km": 51, "h": 0.73}, "D": {"leg": 2, "km": 64, "h": 0.9}}, "ajmer": {"A": {"leg": 0, "km": 30, "h": 0.48}, "B": {"leg": 2, "km": 38, "h": 0.56}, "C": {"leg": 5, "km": 30, "h": 0.48}, "D": {"leg": 2, "km": 40, "h": 0.59}}};
window.SIDE_EXTRA = [
  { id: "u-palace", name: { en: "Udaipur City Palace & old city" }, lat: 24.5764, lng: 73.6835, adds: "2-3 h", fee: "City Palace ticket (check)", note: { en: "On the NH48 bypass: Udaipur is not far — it's on your route on Day 1 and Day 4 (or Day 4 in option C)." }, wiki: "City_Palace,_Udaipur" },
  { id: "pushkar", name: { en: "Pushkar Lake & Brahma temple" }, lat: 26.48763, lng: 74.55405, adds: "2-2.5 h", fee: "Free; watch for ghat 'puja' touts", note: { en: "Near Ajmer, off the Kishangarh–Beawar stretch." }, wiki: "Pushkar_Lake" },
  { id: "ajmer", name: { en: "Ajmer Sharif Dargah" }, lat: 26.4561, lng: 74.6283, adds: "1.5-2 h", fee: "Free", note: { en: "Ajmer city centre; heavy traffic around the dargah." }, wiki: "Ajmer_Sharif_Dargah" }
];

// Trip data. Every timing and price here was researched on 19 Dec 2026.
// "verify: true" means a source could not confirm it; the app shows a badge.
// Text fields are {en, gu}.

window.SOS = {
  numbers: [
    { n: "112", en: "All emergencies (police, fire, ambulance)", gu: "તમામ ઇમરજન્સી (પોલીસ, ફાયર, એમ્બ્યુલન્સ)" },
    { n: "108", en: "Ambulance (Gujarat and Rajasthan)", gu: "એમ્બ્યુલન્સ (ગુજરાત અને રાજસ્થાન)" },
    { n: "100", en: "Police", gu: "પોલીસ" },
    { n: "1033", en: "NHAI highway helpline (breakdown, accident on national highway)", gu: "NHAI હાઇવે હેલ્પલાઇન (બ્રેકડાઉન, અકસ્માત)" },
    { n: "1363", en: "Tourist helpline (India)", gu: "પ્રવાસી હેલ્પલાઇન" },
    { n: "1091", en: "Women helpline", gu: "મહિલા હેલ્પલાઇન" }
  ],
  verify: true
};

window.TRIP = {
  title: { en: "Darshan Yatra 2027", gu: "દર્શન યાત્રા 2027" },
  start: "2027-01-14T01:30:00+05:30",
  end: "2027-01-18T14:00:00+05:30",
  home: { name: { en: "Home, Adajan, Surat", gu: "ઘર, અડાજણ, સુરત" }, lat: 21.1959, lng: 72.7933 },
  car: { kmplCity: 10, kmplHighway: 14.5, fuel: "petrol" },
  petrol: [
    { place: { en: "Surat (Gujarat)", gu: "સુરત (ગુજરાત)" }, price: 101.82, date: "14 Dec 2026", src: "https://www.businesstoday.in/fuel-price/petrol-price-in-surat-today" },
    { place: { en: "Sikar (Rajasthan)", gu: "સીકર (રાજસ્થાન)" }, price: 113.57, date: "19 Dec 2026", src: "https://www.businesstoday.in/fuel-price/petrol-price-in-sikar-today" },
    { place: { en: "Udaipur (Rajasthan)", gu: "ઉદયપુર (રાજસ્થાન)" }, price: 113.37, date: "17 Dec 2026", src: "https://www.businesstoday.in/fuel-price/petrol-price-in-udaipur-today" }
  ],
  budget: [
    { k: "fuel", en: "Petrol, about 2,250 km", gu: "પેટ્રોલ, આશરે 2,250 કિમી", lo: 17000, hi: 18500 },
    { k: "toll", en: "FASTag tolls (estimate)", gu: "ફાસ્ટેગ ટોલ (અંદાજ)", lo: 2500, hi: 3500, verify: true },
    { k: "park", en: "Temple parking", gu: "મંદિર પાર્કિંગ", lo: 500, hi: 800, verify: true },
    { k: "hotel", en: "Hotels, 2 rooms x 3-4 nights", gu: "હોટેલ, 2 રૂમ x 3-4 રાત", lo: 12000, hi: 28000 },
    { k: "food", en: "Food, 4 people, pure veg", gu: "જમવાનું, 4 લોકો, શુદ્ધ શાકાહારી", lo: 8000, hi: 12000, verify: true }
  ]
};

// Temples, in visiting order.
window.TEMPLES = [
  {
    id: "salasar",
    close: { en: "No first-hand reports found of paid close darshan at Salasar. If someone offers it, settle the amount first and pay cash only after darshan.", gu: "સાલાસરમાં પેઇડ નજીકના દર્શનના પ્રત્યક્ષ અહેવાલ મળ્યા નથી. કોઈ ઓફર કરે તો રકમ પહેલાં નક્કી કરો અને દર્શન પછી જ રોકડ ચૂકવો." },
    offer: { en: "Coconut wrapped in red cloth with mauli (about ₹50-150, shops on the temple lane). Tie it on the old Khejdi tree for a wish. Savamani/churma bhog: ask at the temple counter for a receipt.", gu: "લાલ કપડામાં નાળિયેર અને મૌલી (આશરે ₹50-150, મંદિરની ગલીની દુકાનો). મનોકામના માટે જૂના ખેજડીના ઝાડ પર બાંધો. સવામણી/ચૂરમા ભોગ: મંદિર કાઉન્ટર પર રસીદ સાથે." },
    contact: "",
    name: { en: "Salasar Balaji", gu: "સાલાસર બાલાજી" },
    place: { en: "Salasar, Churu district, Rajasthan", gu: "સાલાસર, ચુરુ જિલ્લો, રાજસ્થાન" },
    lat: 27.72585, lng: 74.72426, wiki: "Salasar_Balaji",
    emoji: "🚩",
    open: { en: "Winter (Oct-Mar): 6:00 AM - 9:00 PM", gu: "શિયાળો (ઓક્ટો-માર્ચ): સવારે 6:00 - રાત્રે 9:00" },
    aarti: [
      ["Mangla", "5:30 AM"], ["Mohandas ji", "6:00 AM"], ["Rajbhog", "10:15 AM"],
      ["Dhoop Gwal", "5:00 PM"], ["Mohandas ji", "5:30 PM"], ["Sandhya", "6:00 PM"],
      ["Bal Bhog Stuti", "7:00 PM"], ["Shayan", "9:00 PM"]
    ],
    vip: { en: "No official paid VIP darshan found. Darshan is free. Prasad (savamani, churma) can be offered at the counter.", gu: "સત્તાવાર પેઇડ VIP દર્શન મળ્યા નથી. દર્શન મફત છે. પ્રસાદ (સવામણી, ચૂરમા) કાઉન્ટર પર ધરાવી શકાય." },
    best: { en: "Mangla aarti (5:30 AM) or after 8 PM. Avoid Tuesday and Saturday. 14 Jan is Makar Sankranti, so expect more people.", gu: "મંગળા આરતી (સવારે 5:30) અથવા રાત્રે 8 પછી. મંગળવાર અને શનિવાર ટાળો. 14 જાન્યુ. મકરસંક્રાંતિ છે, ભીડ વધુ હશે." },
    wait: { en: "Normal weekday: about 30-60 min. Tuesday/Saturday: 2-3 hours.", gu: "સામાન્ય દિવસ: 30-60 મિનિટ. મંગળ/શનિ: 2-3 કલાક." },
    waitVerify: true,
    scams: [
      { en: "People at the gate who say they can take you 'direct' to the idol for money. Ignore them.", gu: "ગેટ પર પૈસા લઈને 'સીધા' દર્શન કરાવવાની વાત કરનારાને અવગણો." },
      { en: "Shops that offer 'free parking' only if you buy their prasad at high prices. Use the paid public parking.", gu: "'મફત પાર્કિંગ' માટે મોંઘો પ્રસાદ ખરીદાવતી દુકાનો. જાહેર પેઇડ પાર્કિંગ વાપરો." },
      { en: "Fake dharamshala or hotel booking websites. Pay only on known apps or at the hotel.", gu: "નકલી ધર્મશાળા/હોટેલ બુકિંગ વેબસાઇટ. જાણીતી એપ અથવા હોટેલ પર જ ચુકવણી કરો." }
    ],
    tips: [
      { en: "Also visit Mohandas ji's dhuni and Anjani Mata temple (about 2 km).", gu: "મોહનદાસજીની ધૂણી અને અંજની માતા મંદિર (આશરે 2 કિમી) પણ જોવું." },
      { en: "January nights in Churu district can drop near 0°C. Carry shawls and caps for the early aarti.", gu: "જાન્યુઆરીમાં ચુરુમાં રાત્રે 0°C સુધી ઠંડી. વહેલી આરતી માટે શાલ અને ટોપી રાખો." }
    ],
    hotels: [
      { name: "Hotel Parmeshwari", note: { en: "About 7 min walk to temple, free parking (trip.com)", gu: "મંદિરથી 7 મિનિટ ચાલતા, મફત પાર્કિંગ" } },
      { name: "Narayan Guest House", note: { en: "Free parking", gu: "મફત પાર્કિંગ" } },
      { name: "Anand Bagh Resort & Spa", note: { en: "Resort in Lachhmangarh, 15 min drive. Better rooms for families.", gu: "લક્ષ્મણગઢમાં રિસોર્ટ, 15 મિનિટ ડ્રાઇવ. પરિવાર માટે સારા રૂમ." } }
    ],
    src: ["https://blog.yatradham.org/salasar-balaji-temple-darshan-booking/", "https://in.trip.com/hotels/city/in/salasar.html"]
  },
  {
    id: "khatu",
    close: { en: "No paid pass exists. A July 2026 review says a hotel manager (Hotel Shakuntalam) personally helped arrange darshan; no fee was mentioned. Asking your hotel is the most reliable unofficial route. Never pay online in advance.", gu: "પેઇડ પાસ નથી. જુલાઈ 2026ની સમીક્ષા મુજબ હોટેલ મેનેજરે (હોટેલ શકુંતલમ) દર્શનમાં મદદ કરી; ફીનો ઉલ્લેખ નથી. તમારી હોટેલને પૂછવું સૌથી ભરોસાપાત્ર. ઓનલાઇન અગાઉથી ક્યારેય ચૂકવશો નહીં." },
    offer: { en: "Nishan (flag) from shops near Toran Dwar: about ₹100 small to ₹2,000+ large. Walk the last ~1 km to the temple with it. Also gulab (rose) and prasad.", gu: "તોરણ દ્વાર પાસેની દુકાનોથી નિશાન: નાનું ₹100 થી મોટું ₹2,000+. છેલ્લો ~1 કિમી હાથમાં લઈ ચાલો. ગુલાબ અને પ્રસાદ પણ." },
    contact: "01576231182",
    name: { en: "Khatu Shyam Ji", gu: "ખાટુ શ્યામજી" },
    place: { en: "Khatu, Sikar district, Rajasthan", gu: "ખાટુ, સીકર જિલ્લો, રાજસ્થાન" },
    lat: 27.3633, lng: 75.4026, approx: true, wiki: "Khatu_Shyam_Temple",
    emoji: "🪷",
    open: { en: "Opens 5:30 AM, closes about 10 PM. Closed about 2-4 PM (check).", gu: "સવારે 5:30 ખુલે, રાત્રે આશરે 10 બંધ. બપોરે આશરે 2-4 બંધ (ચકાસો)." },
    aarti: [["Mangla", "5:30 AM"], ["Shringar", "8:00 AM"], ["Bhog", "12:30 PM"], ["Sandhya", "6:15-6:30 PM"], ["Shayan", "9:00 PM"]],
    vip: { en: "There is NO paid VIP pass. Only protocol darshan for officials, recommended in writing by Raj Bhavan, a Union minister's office or the Secretariat. Anyone selling a ₹100-500 'VIP pass' is a scam.", gu: "કોઈ પેઇડ VIP પાસ નથી. માત્ર રાજભવન/કેન્દ્રીય મંત્રી/સચિવાલયની લેખિત ભલામણથી પ્રોટોકોલ દર્શન. ₹100-500ના 'VIP પાસ' વેચનાર છેતરપિંડી છે." },
    best: { en: "Weekday mornings near Mangla, or Shayan aarti at night. 15 Jan (Friday) is not an Ekadashi. Avoid 18 Jan (Pausha Putrada Ekadashi) and weekends.", gu: "અઠવાડિયાના દિવસે મંગળા સમયે અથવા રાત્રે શયન આરતી. 15 જાન્યુ. (શુક્રવાર) એકાદશી નથી. 18 જાન્યુ. (પોષ પુત્રદા એકાદશી) અને શનિ-રવિ ટાળો." },
    wait: { en: "The committee publishes no wait times. Plan 1-2 hours for the full visit, including Shyam Kund.", gu: "કમિટી રાહ જોવાનો સમય જાહેર કરતી નથી. શ્યામ કુંડ સહિત 1-2 કલાક રાખો." },
    online: { en: "Free darshan slot booking has existed on shrishyamdarshan.in. Check a few days before whether it's required.", gu: "shrishyamdarshan.in પર મફત સ્લોટ બુકિંગ હતું. થોડા દિવસ પહેલાં ચકાસો કે જરૂરી છે કે નહીં." },
    scams: [
      { en: "Fake 'VIP darshan' agents and websites. Official word: don't pay anyone for VIP darshan.", gu: "નકલી 'VIP દર્શન' એજન્ટ અને વેબસાઇટ. કોઈને પૈસા ન આપો." },
      { en: "People in the line offering to take you ahead. Keep bags and phones close; pickpockets work the crowd.", gu: "લાઇનમાં આગળ લઈ જવાની ઓફર કરનાર. બેગ અને ફોન સંભાળો; ભીડમાં ખિસ્સાકાતરુ હોય છે." },
      { en: "Report fraud to on-site police or the temple committee office.", gu: "છેતરપિંડી થાય તો સ્થળ પરની પોલીસ અથવા મંદિર કમિટીને જાણ કરો." }
    ],
    tips: [
      { en: "Take a dip or touch water at Shyam Kund. Offer nishan (flag) if you have a mannat.", gu: "શ્યામ કુંડમાં સ્નાન/આચમન. માનતા હોય તો નિશાન ચઢાવો." },
      { en: "Live darshan is streamed on khatu.in if anyone at home wants to watch.", gu: "ઘરના લોકો khatu.in પર લાઇવ દર્શન જોઈ શકે." }
    ],
    hotels: [],
    src: ["https://khatuwalebaba.in/vip-darshan/", "https://www.khatu.in/en", "https://www.timesbull.com/khatu-shyam-ji-darshan-update-new-shringar-and-sandhya-aarti-timings-announced-for-winter-season-check-new-schedule-for-darshan/"]
  },
  {
    id: "sanwariya",
    close: { en: "No reports found. Crowds are usually manageable outside Amavasya, so normal darshan is close enough.", gu: "અહેવાલ મળ્યા નથી. અમાસ સિવાય ભીડ સામાન્ય, સામાન્ય દર્શન પૂરતા નજીક." },
    offer: { en: "Prasad from the temple counter. Donation into the bhandar (main donation box).", gu: "મંદિર કાઉન્ટરથી પ્રસાદ. ભંડારમાં દાન." },
    contact: "",
    name: { en: "Sanwariya Seth", gu: "સાંવરિયા શેઠ" },
    place: { en: "Mandaphia (Bhadsora), Chittorgarh district, Rajasthan", gu: "મંડફિયા (ભાદસોરા), ચિત્તોડગઢ જિલ્લો, રાજસ્થાન" },
    lat: 24.71816, lng: 74.38020, wiki: "Sanwariaji_Temple",
    emoji: "💰",
    open: { en: "About 5:30 AM - 11:00 PM (sources differ)", gu: "આશરે સવારે 5:30 - રાત્રે 11:00 (સ્રોતો અલગ)" },
    openVerify: true,
    aarti: [["Mangla", "~5:30 AM"], ["Evening aarti", "check locally"]],
    vip: { en: "No VIP darshan found. Entry is free. Shoe stand, drinking water and parking are on site.", gu: "VIP દર્શન મળ્યા નથી. પ્રવેશ મફત. જૂતાઘર, પાણી અને પાર્કિંગ ઉપલબ્ધ." },
    best: { en: "Night darshan on 15 Jan when you arrive, and again early on 16 Jan.", gu: "15 જાન્યુ. રાત્રે પહોંચીને દર્શન, અને ફરી 16 જાન્યુ. વહેલી સવારે." },
    wait: { en: "Usually short on a normal Friday/Saturday. Very crowded on Amavasya and the monthly 'bhandar' opening day.", gu: "સામાન્ય દિવસે ઓછી રાહ. અમાસ અને માસિક ભંડાર ખોલવાના દિવસે ખૂબ ભીડ." },
    waitVerify: true,
    scams: [
      { en: "Pujaris or touts asking for large 'dakshina' for special puja. Agree the amount first or politely decline.", gu: "ખાસ પૂજા માટે મોટી 'દક્ષિણા' માંગનાર. પહેલાં રકમ નક્કી કરો અથવા વિનમ્રતાથી ના પાડો." }
    ],
    tips: [
      { en: "Many business families make Sanwariya Seth a 'partner'. Donations go into the bhandar.", gu: "ઘણા વેપારી પરિવારો સાંવરિયા શેઠને 'ભાગીદાર' બનાવે છે. દાન ભંડારમાં." }
    ],
    hotels: [
      { name: { en: "Stay in Mandaphia or Chittorgarh (40 km)", gu: "મંડફિયા અથવા ચિત્તોડગઢ (40 કિમી) માં રોકાણ" }, note: { en: "To choose once timings are final", gu: "સમય નક્કી થયા પછી પસંદ કરીશું" } }
    ],
    src: ["https://www.bhaktibharat.com/en/mandir/sanwaliya-ji-mandir"]
  },
  {
    id: "shreenathji",
    close: { en: "UNOFFICIAL: pujaris have offered darshan \"through another gate\" for ₹300-500 (2012) and ₹500-1,500 (2016), with no guarantee; no 2023-2026 reports found online. OFFICIAL and closer: book a bhog/manorath with the temple board (Mangal bhog ~₹2,080, Shayan bhog ~₹1,680, per a third-party list). Manorathi devotees get a separate queue (2016 review). Ask at the board office opposite Risala Chowk, 02953-233484.", gu: "બિનસત્તાવાર: પુજારીઓએ \"બીજા દ્વાર\" દર્શન માટે ₹300-500 (2012) અને ₹500-1,500 (2016) માંગ્યા, ગેરંટી નહીં; 2023-2026ના અહેવાલ મળ્યા નથી. સત્તાવાર અને નજીક: મંદિર મંડળમાં ભોગ/મનોરથ બુક કરો (મંગળ ભોગ ~₹2,080, શયન ભોગ ~₹1,680). મનોરથી ભક્તો માટે અલગ લાઇન. રિસાલા ચોક સામે મંડળ કાર્યાલય, 02953-233484." },
    offer: { en: "Thor and other prasad from the temple's own prasad counter (ask for a receipt). Registration-based Mukh darshan ₹50 / Sanmukh darshan ₹350 existed in 2020 on nathdwaratemple.org; check if still running.", gu: "મંદિરના પોતાના પ્રસાદ કાઉન્ટરથી ઠોર અને પ્રસાદ (રસીદ લો). 2020માં nathdwaratemple.org પર મુખ દર્શન ₹50 / સન્મુખ દર્શન ₹350 હતા; હજુ ચાલુ છે કે ચકાસો." },
    name: { en: "Shreenathji", gu: "શ્રીનાથજી" },
    place: { en: "Nathdwara, Rajsamand district, Rajasthan", gu: "નાથદ્વારા, રાજસમંદ જિલ્લો, રાજસ્થાન" },
    lat: 24.92826, lng: 73.81600, wiki: "Shrinathji_Temple",
    emoji: "🦚",
    open: { en: "About 5:30 AM - 12:30 PM and 4:00 - 8:30 PM. Timings shift daily with the temple calendar. Confirm a day before.", gu: "આશરે સવારે 5:30 - 12:30 અને સાંજે 4:00 - 8:30. મંદિરના પંચાંગ મુજબ રોજ બદલાય. એક દિવસ પહેલાં ચકાસો." },
    openVerify: true,
    aarti: [
      ["Mangla", "5:45-6:30 AM"], ["Shringar", "7:30-8:00 AM"], ["Gwal", "9:15-9:30 AM"],
      ["Rajbhog", "11:15-11:55 AM"], ["Utthapan", "3:45-4:00 PM"], ["Bhog", "5:10-6:15 PM"],
      ["Sandhya Aarti", "~6:30 PM"], ["Shayan", "7:30-7:45 PM"]
    ],
    vip: { en: "Regular darshan is free. Official online booking on nathdwaratemple.org (Darshan Booking): about ₹350 for Mangla / Rajbhog / Bhog aarti, 'VIP' ₹300-500 per person, special entry ₹1,100 for 5 (third-party listing, confirm). Unofficial: pujaris offering another gate charged ₹500-1,500 (2016 reviews), no guarantee. Board 02953-233484 / 02953-232482.", gu: "સામાન્ય દર્શન મફત. nathdwaratemple.org પર સત્તાવાર બુકિંગ: મંગળા/રાજભોગ/ભોગ આરતી આશરે ₹350, 'VIP' ₹300-500 વ્યક્તિ દીઠ, 5 લોકો માટે ખાસ પ્રવેશ ₹1,100 (ચકાસો). બિનસત્તાવાર: બીજા દ્વારથી ₹500-1,500 (2016), ગેરંટી નહીં. મંડળ 02953-233484." },
    contact: "02953233484",
    best: { en: "Plan: evening darshans on 16 Jan (Utthapan, Bhog, Shayan), then Mangla and Shringar on 17 Jan. Mangla is the most crowded and pushy. Shringar and Gwal are calmer.", gu: "યોજના: 16 જાન્યુ. સાંજના દર્શન (ઉત્થાપન, ભોગ, શયન), પછી 17 જાન્યુ. મંગળા અને શ્રૃંગાર. મંગળામાં સૌથી વધુ ધક્કામુક્કી; શ્રૃંગાર અને ગ્વાલ શાંત." },
    wait: { en: "Doors open only for each jhanki (15-45 min). Queue 20-30 min before. Darshan itself is 1-2 minutes.", gu: "દરેક ઝાંખી માટે જ દ્વાર ખુલે (15-45 મિનિટ). 20-30 મિનિટ પહેલાં લાઇનમાં. દર્શન 1-2 મિનિટ." },
    waitVerify: true,
    scams: [
      { en: "Guides at the gate offering 'quick darshan'. There isn't any. Everyone goes in the same rush.", gu: "ગેટ પર 'ઝડપી દર્શન'ની ઓફર કરનાર ગાઇડ. એવું કંઈ નથી." },
      { en: "Heavy pushing at Mangla. Keep elders between younger members and hold hands. Wallets in front pockets.", gu: "મંગળામાં ભારે ધક્કામુક્કી. વડીલોને વચ્ચે રાખો, હાથ પકડો. પાકીટ આગળના ખિસ્સામાં." }
    ],
    tips: [
      { en: "Mobiles, cameras and leather items are not allowed inside. Leave them in the car or hotel.", gu: "મોબાઇલ, કેમેરા અને ચામડાની વસ્તુઓ અંદર મનાઈ. ગાડી/હોટેલમાં મૂકો." },
      { en: "Buy thor and the famous Nathdwara prasad (mathdi, thor) from the temple's own counter.", gu: "મંદિરના પોતાના કાઉન્ટરથી ઠોર અને પ્રસાદ લો." },
      { en: "Nearby: Ganesh Tekri, Statue of Belief (Vishwas Swaroopam), Kankroli Dwarkadhish (17 km).", gu: "નજીક: ગણેશ ટેકરી, વિશ્વાસ સ્વરૂપમ, કાંકરોલી દ્વારકાધીશ (17 કિમી)." }
    ],
    hotels: [
      { name: "Shree Vallabh Vilas Lords Plaza", note: { en: "Pure veg hotel (Expedia listing). Check family room and parking.", gu: "શુદ્ધ શાકાહારી હોટેલ. ફેમિલી રૂમ અને પાર્કિંગ ચકાસો." } },
      { name: "Hotel Shrinathinn", note: { en: "Listed 3-star. Check price for 16 Jan.", gu: "3-સ્ટાર. 16 જાન્યુ.નો ભાવ ચકાસો." } },
      { name: "Hotel Shri Naman (Maruti Group)", note: { en: "Check family suite.", gu: "ફેમિલી સ્યુટ ચકાસો." } }
    ],
    src: ["https://blog.yatradham.org/nathdwara-temple-darshan-timings/", "https://inditales.com/?p=10195"]
  },
  {
    id: "dakor",
    close: { en: "No reports found. Booking a bhog seva at the temple office is the official way to be part of the seva.", gu: "અહેવાલ મળ્યા નથી. મંદિર કાર્યાલયમાં ભોગ સેવા બુક કરવી એ સત્તાવાર રસ્તો." },
    offer: { en: "Makhan-mishri bhog. Single bhog seva at the temple office (a full day's bhog is ₹38,500; single items are much less).", gu: "માખણ-મિશ્રી ભોગ. મંદિર કાર્યાલયમાં એક ભોગ સેવા (આખા દિવસનો ભોગ ₹38,500; એક ભોગ ઘણો ઓછો)." },
    contact: "",
    name: { en: "Dakor Ranchhodraiji", gu: "ડાકોર રણછોડરાયજી" },
    place: { en: "Dakor, Kheda district, Gujarat", gu: "ડાકોર, ખેડા જિલ્લો, ગુજરાત" },
    lat: 22.75441, lng: 73.14903, wiki: "Dakor",
    emoji: "🐚",
    open: { en: "Closed 12:00 - 4:00 PM. Morning and evening darshans below.", gu: "બપોરે 12:00 - 4:00 બંધ. સવાર-સાંજના દર્શન નીચે." },
    aarti: [
      ["Mangla", "6:45-8:30 AM"], ["Balbhog / Shringar / Gwal", "9:00-10:30 AM"], ["Rajbhog", "11:30 AM-12:00 PM"],
      ["Utthapan", "4:10-4:55 PM"], ["Shayanbhog", "5:25-6:00 PM"], ["Sakhdibhog", "7:00-7:30 PM"]
    ],
    vip: { en: "No VIP darshan found. Bhog seva can be booked at the temple office.", gu: "VIP દર્શન મળ્યા નથી. ભોગ સેવા મંદિર કાર્યાલયમાં બુક થાય." },
    best: { en: "Mangla (6:45 AM) or Utthapan (4:10 PM). Full moon (Purnima) is the most crowded.", gu: "મંગળા (સવારે 6:45) અથવા ઉત્થાપન (સાંજે 4:10). પૂનમે સૌથી વધુ ભીડ." },
    wait: { en: "Usually 15-45 min on a normal day.", gu: "સામાન્ય દિવસે 15-45 મિનિટ." },
    waitVerify: true,
    scams: [{ en: "Paid 'pandas' at Gomti ghat. Fine to decline.", gu: "ગોમતી ઘાટ પર પૈસા માંગતા પંડા. ના પાડી શકાય." }],
    tips: [{ en: "Dakor's gota (bhajiya) is famous. Try it near the temple.", gu: "ડાકોરના ગોટા પ્રખ્યાત છે. મંદિર પાસે ચાખો." }],
    hotels: [],
    src: ["https://blog.yatradham.org/dakor-temple-timings/"]
  }
];

// Route legs for the car plan. km and hours are estimates; the app also asks a live router.
window.LEGS = [
  { from: "home", to: "salasar", km: 1030, hrs: 17.5,
    via: [[22.3072, 73.1812], [23.0225, 72.5714], [23.5990, 72.9660], [23.6930, 73.3870], [24.5854, 73.7125], [24.8887, 74.6269], [25.3463, 74.6364], [26.5900, 74.8540], [27.1500, 74.8580]],
    viaNames: { en: "Vadodara, Ahmedabad (SP Ring Road), Himmatnagar, Shamlaji, Udaipur, Chittorgarh, Bhilwara, Kishangarh, Kuchaman", gu: "વડોદરા, અમદાવાદ (SP રિંગ રોડ), હિંમતનગર, શામળાજી, ઉદયપુર, ચિત્તોડગઢ, ભીલવાડા, કિશનગઢ, કુચામન" } },
  { from: "salasar", to: "khatu", km: 100, hrs: 2, via: [] },
  { from: "khatu", to: "sanwariya", km: 410, hrs: 7.5, via: [[26.5900, 74.8540], [25.3463, 74.6364], [24.8887, 74.6269]],
    viaNames: { en: "Kishangarh, Bhilwara, Chittorgarh", gu: "કિશનગઢ, ભીલવાડા, ચિત્તોડગઢ" } },
  { from: "sanwariya", to: "shreenathji", km: 110, hrs: 2.5, via: [], viaNames: { en: "Mavli", gu: "માવલી" } },
  { from: "shreenathji", to: "dakor", km: 330, hrs: 6.5, via: [[24.5854, 73.7125], [23.6930, 73.3870], [23.4630, 73.2990]],
    viaNames: { en: "Udaipur bypass, Shamlaji, Modasa", gu: "ઉદયપુર બાયપાસ, શામળાજી, મોડાસા" } },
  { from: "dakor", to: "home", km: 210, hrs: 4, via: [[22.3072, 73.1812]], viaNames: { en: "Vadodara, NH48", gu: "વડોદરા, NH48" } }
];

// Hilly or tricky stretches to show on the map (lines along the road, lengths approximate).
window.CAUTIONS = [
  { kind: "hill", km: 95, speed: "40-60", line: [[23.84, 73.38], [23.98, 73.59], [24.07, 73.69], [24.25, 73.72], [24.43, 73.72], [24.55, 73.73]],
    name: { en: "Aravalli ghat: Ratanpur border → Udaipur", gu: "અરવલ્લી ઘાટ: રતનપુર બોર્ડર → ઉદયપુર" },
    t: { en: "Long climbs, curves and flyovers, heavy trucks. Mileage drops. Stay in the left lanes at night. You pass it on 14 Jan (going) and 17 Jan (coming back).", gu: "લાંબા ચઢાણ, વળાંક, ફ્લાયઓવર, ભારે ટ્રક. રાત્રે ડાબી લેનમાં. 14 અને 17 જાન્યુ.એ પસાર થશો." } },
  { kind: "hill", km: 45, speed: "40-50", line: [[24.58, 73.73], [24.68, 73.73], [24.77, 73.74], [24.86, 73.78], [24.93, 73.82]],
    name: { en: "Hilly road: Udaipur → Nathdwara", gu: "પહાડી રસ્તો: ઉદયપુર → નાથદ્વારા" },
    t: { en: "Winding Aravalli road with cattle and two-wheelers. Drive slowly after dark.", gu: "વળાંકવાળો અરવલ્લી રસ્તો, ઢોર અને ટુ-વ્હીલર. અંધારામાં ધીમે." } },
  { kind: "warn", km: 45, speed: "60-80", line: [[23.60, 72.97], [23.64, 73.15], [23.69, 73.39]],
    name: { en: "Himmatnagar → Shamlaji works", gu: "હિંમતનગર → શામળાજી કામ" },
    t: { en: "Some flyover work and side lanes. Groups ask for money at tolls and speed breakers; keep windows closed and drive on calmly.", gu: "ફ્લાયઓવરનું કામ. ટોલ પર પૈસા માંગતા જૂથ; બારી બંધ રાખો." } },
  { kind: "fog", km: 250, speed: "30-50 in fog", line: [[26.59, 74.86], [27.15, 74.86], [27.73, 74.71], [27.36, 75.40]],
    name: { en: "Fog belt: Kishangarh → Salasar → Khatu", gu: "ધુમ્મસ પટ્ટો: કિશનગઢ → સાલાસર → ખાટુ" },
    t: { en: "Mid-January: dense fog is common from late night to about 9 AM. Fog lamps on, slow down, no overtaking.", gu: "જાન્યુઆરીમાં મોડી રાતથી સવારે 9 સુધી ગાઢ ધુમ્મસ. ફોગ લેમ્પ, ધીમી ઝડપ, ઓવરટેક નહીં." } }
];

// Planned stops: fuel, food, rest. type: fuel | food | rest | sight
window.STOPS = [
  { id: "s-honest-prantij", type: "food", lat: 23.4380, lng: 72.8570, day: 0,
    name: { en: "Honest Restaurant, near Prantij (NH48)", gu: "ઓનેસ્ટ રેસ્ટોરન્ટ, પ્રાંતિજ પાસે (NH48)" },
    note: { en: "Clean family chain, veg. Suggested by DeshGujarat for this highway.", gu: "સ્વચ્છ ફેમિલી રેસ્ટોરન્ટ, શાકાહારી." }, verify: true },
  { id: "s-casablanca", type: "food", lat: 23.5990, lng: 72.9660, day: 0,
    name: { en: "Casablanca (Pride Elite), Himmatnagar", gu: "કાસાબ્લાંકા (પ્રાઇડ એલિટ), હિંમતનગર" },
    note: { en: "Hotel restaurant on the highway, vegetarian.", gu: "હાઇવે પર હોટેલ રેસ્ટોરન્ટ, શાકાહારી." }, verify: true },
  { id: "s-fuel-shamlaji", type: "fuel", lat: 23.6930, lng: 73.3870, day: 0,
    name: { en: "Fill FULL tank before Shamlaji (last Gujarat price)", gu: "શામળાજી પહેલાં ટાંકી ફુલ કરો (ગુજરાતનો ભાવ)" },
    note: { en: "Petrol is about ₹11-12 per litre cheaper in Gujarat than Rajasthan.", gu: "ગુજરાતમાં પેટ્રોલ રાજસ્થાન કરતાં ₹11-12 સસ્તું." } },
  { id: "s-honest-shamlaji", type: "food", lat: 23.6800, lng: 73.3700, day: 0,
    name: { en: "Honest Restaurant, before Shamlaji", gu: "ઓનેસ્ટ રેસ્ટોરન્ટ, શામળાજી પહેલાં" },
    note: { en: "Tea, gota, batata vada with kadhi.", gu: "ચા, ગોટા, બટાટા વડા અને કઢી." }, verify: true },
  { id: "s-chittor-bf", type: "food", lat: 24.8887, lng: 74.6269, day: 1,
    name: { en: "Breakfast at Chittorgarh", gu: "ચિત્તોડગઢમાં નાસ્તો" },
    note: { en: "Options: Chokhi Dhani Garden Family Restaurant, Rajbhog Thal. Confirm open hours.", gu: "વિકલ્પ: ચોખી ઢાણી ગાર્ડન ફેમિલી રેસ્ટોરન્ટ, રાજભોગ થાળ." }, verify: true },
  { id: "s-kishangarh", type: "food", lat: 26.5900, lng: 74.8540, day: 1,
    name: { en: "Lunch at Kishangarh", gu: "કિશનગઢમાં બપોરનું ભોજન" },
    note: { en: "Pure veg: Manoj Restaurant (Jaipur Rd), Jain Restaurant (Hotel Kumkum Palace).", gu: "શુદ્ધ શાકાહારી: મનોજ રેસ્ટોરન્ટ, જૈન રેસ્ટોરન્ટ." }, verify: true },
  { id: "s-fuel-dakor", type: "fuel", lat: 22.75441, lng: 73.14903, wiki: "Dakor", day: 5,
    name: { en: "Refill in Gujarat on the way back", gu: "પાછા ફરતાં ગુજરાતમાં ફરી ભરાવો" },
    note: { en: "Rajasthan fuel only as needed; top up after Shamlaji.", gu: "રાજસ્થાનમાં જરૂર પૂરતું જ; શામળાજી પછી ભરાવો." } }
];

// Day-by-day plan. Each item: time, text, optional place id, optional type.
window.DAYS = [
  { date: "2027-01-13", title: { en: "Get ready (night of 13 Jan)", gu: "તૈયારી (13 જાન્યુ. રાત)" },
    items: [
      { t: "21:00", en: "Load car, check tyres, FASTag balance (keep ₹4,000+), documents. Sleep early.", gu: "ગાડી તૈયાર, ટાયર, ફાસ્ટેગ બેલેન્સ (₹4,000+), દસ્તાવેજ. વહેલા સૂઈ જાઓ." }
    ] },
  { date: "2027-01-14", title: { en: "Surat → Salasar (Makar Sankranti)", gu: "સુરત → સાલાસર (મકરસંક્રાંતિ)" },
    items: [
      { t: "01:30", en: "Leave home, Adajan. Driver 1 takes the first shift.", gu: "ઘરથી પ્રસ્થાન, અડાજણ. પહેલી શિફ્ટ ડ્રાઇવર 1.", place: "home" },
      { t: "04:30", en: "Break 1: tea near Ahmedabad (SP Ring Road)", gu: "વિરામ 1: અમદાવાદ પાસે ચા (SP રિંગ રોડ)", type: "rest" },
      { t: "07:00", en: "Break 2: breakfast at Honest, before Shamlaji + FULL TANK in Gujarat. Swap drivers.", gu: "વિરામ 2: શામળાજી પહેલાં ઓનેસ્ટમાં નાસ્તો + ગુજરાતમાં ટાંકી ફુલ. ડ્રાઇવર બદલો.", type: "fuel" },
      { t: "07:30", en: "Aravalli hills to Udaipur. Go slow, trucks.", gu: "અરવલ્લી પહાડ, ઉદયપુર સુધી. ધીમે, ટ્રક.", type: "warn" },
      { t: "11:00", en: "Break 3: early lunch at Chittorgarh (pure veg)", gu: "વિરામ 3: ચિત્તોડગઢમાં ભોજન (શુદ્ધ શાકાહારી)", type: "food" },
      { t: "15:00", en: "Break 4: tea and snacks at Kishangarh. Swap drivers.", gu: "વિરામ 4: કિશનગઢમાં ચા-નાસ્તો. ડ્રાઇવર બદલો.", type: "food" },
      { t: "18:30", en: "Break 5: dinner near Kuchaman / Ladnun", gu: "વિરામ 5: કુચામન / લાડનૂ પાસે ભોજન", type: "food" },
      { t: "21:45", en: "Reach Salasar. Check in and sleep (Mangla is 5:30 AM).", gu: "સાલાસર પહોંચો. ચેક-ઇન, આરામ (મંગળા સવારે 5:30).", place: "salasar" }
    ] },
  { date: "2027-01-15", title: { en: "Salasar → Khatu Shyam → Sanwariya Seth", gu: "સાલાસર → ખાટુ શ્યામ → સાંવરિયા શેઠ" },
    items: [
      { t: "05:30", en: "Mangla aarti, Salasar Balaji. Wear warm clothes.", gu: "મંગળા આરતી, સાલાસર. ગરમ કપડાં.", place: "salasar", type: "darshan" },
      { t: "07:30", en: "Check out, leave for Khatu (100 km). Watch for fog.", gu: "ચેક-આઉટ, ખાટુ તરફ (100 કિમી). ધુમ્મસ ધ્યાન.", type: "warn" },
      { t: "09:30", en: "Khatu Shyam darshan + Shyam Kund", gu: "ખાટુ શ્યામ દર્શન + શ્યામ કુંડ", place: "khatu", type: "darshan" },
      { t: "11:30", en: "Early lunch in Khatu, then leave (410 km)", gu: "ખાટુમાં વહેલું ભોજન, પછી પ્રસ્થાન (410 કિમી)", type: "food" },
      { t: "16:30", en: "Tea break near Bhilwara. Swap drivers.", gu: "ભીલવાડા પાસે ચા. ડ્રાઇવર બદલો.", type: "rest" },
      { t: "19:30", en: "Reach Sanwariya Seth. Night darshan, check in.", gu: "સાંવરિયા શેઠ પહોંચો. રાત્રિ દર્શન, ચેક-ઇન.", place: "sanwariya", type: "darshan" }
    ] },
  { date: "2027-01-16", title: { en: "Sanwariya Seth → Shreenathji (evening darshans)", gu: "સાંવરિયા શેઠ → શ્રીનાથજી (સાંજના દર્શન)" },
    items: [
      { t: "06:30", en: "Morning darshan, Sanwariya Seth", gu: "સવારના દર્શન, સાંવરિયા શેઠ", place: "sanwariya", type: "darshan" },
      { t: "09:00", en: "Breakfast, leave for Nathdwara (110 km via Mavli)", gu: "નાસ્તો, નાથદ્વારા તરફ (110 કિમી, માવલી થઈ)", type: "food" },
      { t: "11:30", en: "Check in at Nathdwara. Lunch, rest.", gu: "નાથદ્વારામાં ચેક-ઇન. ભોજન, આરામ.", place: "shreenathji" },
      { t: "15:30", en: "Queue for Utthapan (3:45). No phones inside.", gu: "ઉત્થાપન (3:45) માટે લાઇન. ફોન અંદર નહીં.", place: "shreenathji", type: "darshan" },
      { t: "17:10", en: "Bhog darshan", gu: "ભોગ દર્શન", place: "shreenathji", type: "darshan" },
      { t: "19:30", en: "Shayan darshan, then dinner and early sleep", gu: "શયન દર્શન, પછી ભોજન અને વહેલા સૂવું", place: "shreenathji", type: "darshan" }
    ] },
  { date: "2027-01-17", title: { en: "Shreenathji morning → Dakor", gu: "શ્રીનાથજી સવાર → ડાકોર" },
    items: [
      { t: "05:15", en: "Queue for Mangla (5:45). Elders in the middle of the group.", gu: "મંગળા (5:45) માટે લાઇન. વડીલો વચ્ચે.", place: "shreenathji", type: "darshan" },
      { t: "07:30", en: "Shringar darshan", gu: "શ્રૃંગાર દર્શન", place: "shreenathji", type: "darshan" },
      { t: "08:15", en: "Breakfast, buy prasad (thor) at temple counter", gu: "નાસ્તો, મંદિરના કાઉન્ટરથી પ્રસાદ (ઠોર)", type: "food" },
      { t: "09:15", en: "Gwal darshan (short, calmer)", gu: "ગ્વાલ દર્શન (ટૂંકા, શાંત)", place: "shreenathji", type: "darshan" },
      { t: "11:15", en: "Rajbhog darshan, then lunch", gu: "રાજભોગ દર્શન, પછી ભોજન", place: "shreenathji", type: "darshan" },
      { t: "12:30", en: "Leave for Dakor (330 km). Lunch packed or near Udaipur. Fill petrol after Shamlaji (Gujarat).", type: "fuel", gu: "ડાકોર તરફ (330 કિમી). ભોજન સાથે અથવા ઉદયપુર પાસે. શામળાજી પછી (ગુજરાત) પેટ્રોલ." },
      { t: "19:00", en: "Reach Dakor, Sakhdibhog darshan (7:00-7:30) if on time, stay the night", gu: "ડાકોર પહોંચો, સખડીભોગ દર્શન, રાત્રિ રોકાણ", place: "dakor", type: "darshan" }
    ] },
  { date: "2027-01-18", title: { en: "Dakor → Home", gu: "ડાકોર → ઘર" },
    items: [
      { t: "06:45", en: "Mangla darshan, Dakor. Try Dakor gota.", gu: "મંગળા દર્શન, ડાકોર. ડાકોરના ગોટા.", place: "dakor", type: "darshan" },
      { t: "09:30", en: "Leave for Surat (210 km)", gu: "સુરત તરફ પ્રસ્થાન (210 કિમી)" },
      { t: "13:30", en: "Home. Jai Shree Krishna!", gu: "ઘરે. જય શ્રી કૃષ્ણ!", place: "home" },
    ] }
];

window.PACKING = [
  { en: "Driving licences, RC, insurance, PUC (both drivers)", gu: "લાઇસન્સ, RC, વીમો, PUC (બંને ડ્રાઇવર)" },
  { en: "FASTag recharged (₹4,000+), UPI and some cash", gu: "ફાસ્ટેગ રિચાર્જ (₹4,000+), UPI અને રોકડ" },
  { en: "Aadhaar for every person (hotels ask)", gu: "દરેકનું આધાર (હોટેલમાં જરૂર)" },
  { en: "Warm jackets, shawls, caps, socks (near 0°C nights)", gu: "ગરમ જેકેટ, શાલ, ટોપી, મોજાં (રાત્રે 0°C)" },
  { en: "Puja items, chunri/nishan for Khatu if mannat", gu: "પૂજા સામગ્રી, માનતા હોય તો ખાટુ માટે નિશાન" },
  { en: "Snacks and water for night drive, thermos for tea", gu: "રાત્રિ મુસાફરી માટે નાસ્તો, પાણી, ચા માટે થર્મોસ" },
  { en: "Medicines, first aid, phone chargers, power bank", gu: "દવાઓ, ફર્સ્ટ એઇડ, ચાર્જર, પાવર બેંક" },
  { en: "Spare tyre, jack, tow rope, torch, fog cloth", gu: "સ્પેર ટાયર, જેક, રસ્સી, ટોર્ચ" },
  { en: "Small bag for shoes; no leather belts or wallets at Shreenathji", gu: "જૂતા માટે થેલી; શ્રીનાથજીમાં ચામડાની વસ્તુ નહીં" }
];

// Hotel options for Sagar to pick from. Pins are approximate (placed near the temple);
// the Google Maps button searches the exact hotel. Prices are listing prices on 19 Dec 2026.
window.HOTELS = [
  { id: "h-sal-1", night: "2027-01-14", temple: "salasar", n: 1, name: "Hotel Parmeshwari", lat: 27.7262, lng: 74.7236,
    dist: "Steps from temple", price: "₹3,500 (2 guests) · from ₹4,000", phone: "8955277511", parking: "Free", family: "Ask for 4-bed / 2 rooms", rating: "High (trip.com FAQ)", src: "https://mykhatutrip.com/hotel/hotel-parmeshwari-book-in-salasar" },
  { id: "h-sal-2", night: "2027-01-14", temple: "salasar", n: 2, name: "Hotel Sunshine", lat: 27.7255, lng: 74.725,
    dist: "Opposite temple", price: "Not listed", phone: "9929279999", parking: "Not listed", family: "Not listed", rating: "6.8/10 (19)", src: "https://nz.trip.com/hotels/salasar-hotel-detail-22804874/hotel-sunshine" },
  { id: "h-sal-3", night: "2027-01-14", temple: "salasar", n: 3, name: "Agastya Vilas Resort", lat: 27.7275, lng: 74.7262,
    dist: "5 min walk", price: "Not listed", phone: "9355155163", parking: "Free", family: "Not listed", rating: "6.0/10 (2)", src: "https://ph.trip.com/hotels/salasar-hotel-detail-129268076/agastya-vilas-resort" },
  { id: "h-san-1", night: "2027-01-15", temple: "sanwariya", n: 1, name: "Hotel Sawariya Sarkar", lat: 24.7200, lng: 74.3815,
    dist: "300-450 m", price: "AC 4-bed ₹2,200 + ₹440 tax", phone: "9725808882 (booking site)", parking: "Yes", family: "4-bed room", rating: "-", src: "https://spottygo.com/hotel-sanwariya-sarkar-mandfiya-sawariya-sethji.html" },
  { id: "h-san-2", night: "2027-01-15", temple: "sanwariya", n: 2, name: "Hotel Utsav Palace", lat: 24.7160, lng: 74.3830,
    dist: "350 m", price: "From ₹1,500 + tax", phone: "", parking: "Yes", family: "Yes", rating: "-", src: "https://yatradham.org/yatradham-destinations/rajasthan/bhadsora.html" },
  { id: "h-san-3", night: "2027-01-15", temple: "sanwariya", n: 3, name: "Hotel Dwarkadhish", lat: 24.7240, lng: 74.3760,
    dist: "1.5 km", price: "From ₹1,500 + tax", phone: "", parking: "Yes", family: "AC 4-bed", rating: "-", src: "https://yatradham.org/yatradham-destinations/rajasthan/bhadsora.html" },
  { id: "h-nat-1", night: "2027-01-16", temple: "shreenathji", n: 1, name: "Hotel Dwarika by Vrinda", lat: 24.929, lng: 73.817,
    dist: "2 min walk", price: "About ₹3,900", phone: "9119229337", parking: "Yes", family: "Family room", rating: "10/10 (40)", src: "https://nz.trip.com/hotels/nathdwara-hotel-detail-57346984/hotel-dwarika-by-vrinda" },
  { id: "h-nat-2", night: "2027-01-16", temple: "shreenathji", n: 2, name: "Radisson Hotel Nathdwara", lat: 24.9195, lng: 73.829,
    dist: "1.6 km", price: "About ₹4,600", phone: "02953235000", parking: "Free", family: "Family room (3) or 2 rooms", rating: "9.2/10", src: "https://www.radissonhotels.com/en-us/hotels/radisson-nathdwara" },
  { id: "h-nat-3", night: "2027-01-16", temple: "shreenathji", n: 3, name: "Shree Vallabh Vilas Lords Plaza (pure veg)", lat: 24.927, lng: 73.8182,
    dist: "About 300 m", price: "About ₹7,000 (over budget)", phone: "8527831777", parking: "Free valet", family: "Suites only", rating: "8.8/10 (60)", src: "https://ph.trip.com/hotels/nathdwara-hotel-detail-49807431/shree-vallabh-vilas-lords-plaza-nathdwara-pure-veg" },
  { id: "h-dak-1", night: "2027-01-17", temple: "dakor", n: 1, name: "Hotel Adarsh Palace", lat: 22.7548, lng: 73.1495,
    dist: "1 min from temple", price: "From ₹1,940", phone: "", parking: "Free", family: "Not listed", rating: "4.4/5 (old reviews)", src: "https://www.tripadvisor.com/Hotel_Review-g1978160-d12381201-Reviews-Hotel_Adarsh_Palace-Dakor_Kheda_District_Gujarat.html" },
  { id: "h-dak-2", night: "2027-01-17", temple: "dakor", n: 2, name: "Hotel Raj Palace", lat: 22.751, lng: 73.153,
    dist: "About 1 km", price: "Not listed", phone: "8238022333", parking: "Not listed", family: "Not listed", rating: "No reviews", src: "https://id.trip.com/hotels/dakor-hotel-detail-22783841/hotel-raj-palace" }
];

// Speed limits for cars (MoRTH 2018 notification; state or local signs can be lower).
window.SPEED = [
  { en: "Expressway (Vadodara–Ahmedabad)", gu: "એક્સપ્રેસવે (વડોદરા–અમદાવાદ)", kmh: "100" },
  { en: "4-lane+ national highway (NH48)", gu: "4-લેન+ નેશનલ હાઇવે (NH48)", kmh: "100" },
  { en: "Other highways and state roads", gu: "અન્ય હાઇવે અને સ્ટેટ રોડ", kmh: "70-80" },
  { en: "Towns, ghats, near temples", gu: "શહેર, ઘાટ, મંદિર પાસે", kmh: "40-50" }
];

// Real pins from OpenStreetMap where found; "approx: true" = placed by area, the Google Maps button finds the exact spot.
window.STOPS.push(
  { id: "s-chokhi", type: "food", lat: 24.88851, lng: 74.62624, day: 1,
    name: { en: "Chokhi Dhani Garden Family Restaurant, Chittorgarh", gu: "ચોખી ઢાણી ગાર્ડન ફેમિલી રેસ્ટોરન્ટ, ચિત્તોડગઢ" },
    note: { en: "Family garden restaurant (real OSM pin). Good lunch stop.", gu: "ફેમિલી ગાર્ડન રેસ્ટોરન્ટ. બપોરના ભોજન માટે સારું." }, verify: true },
  { id: "s-ashish", type: "food", lat: 23.73646, lng: 73.42029, day: 1,
    name: { en: "Hotel Ashish restaurant, after Shamlaji", gu: "હોટેલ આશિષ રેસ્ટોરન્ટ, શામળાજી પછી" },
    note: { en: "Highway restaurant (real OSM pin). Check veg menu.", gu: "હાઇવે રેસ્ટોરન્ટ. શાકાહારી મેનુ ચકાસો." }, verify: true },
  { id: "s-hp-shamlaji", type: "fuel", lat: 23.68293, lng: 73.36700, day: 1,
    name: { en: "Petrol pump, Shamlaji (last Gujarat fill)", gu: "પેટ્રોલ પંપ, શામળાજી (છેલ્લું ગુજરાત ભરણું)" },
    note: { en: "Real OSM pin. Fill full tank here: ~₹11/litre cheaper than Rajasthan.", gu: "અહીં ટાંકી ફુલ કરો: રાજસ્થાન કરતાં ~₹11/લિ સસ્તું." } },
  { id: "s-hp-ratanpur", type: "fuel", lat: 23.76030, lng: 73.44283, day: 1,
    name: { en: "Hindustan Petroleum, near Ratanpur border", gu: "હિન્દુસ્તાન પેટ્રોલિયમ, રતનપુર બોર્ડર પાસે" },
    note: { en: "Real OSM pin. Backup fuel stop before the Aravalli ghat.", gu: "અરવલ્લી ઘાટ પહેલાં બેકઅપ પેટ્રોલ." } },
  { id: "s-fuel-kishangarh", type: "fuel", lat: 26.57997, lng: 74.82064, day: 1,
    name: { en: "Petrol pump, Kishangarh", gu: "પેટ્રોલ પંપ, કિશનગઢ" },
    note: { en: "Real OSM pin. Top up only what you need in Rajasthan.", gu: "રાજસ્થાનમાં જરૂર પૂરતું જ." } },
  { id: "s-park-nathdwara", type: "parking", lat: 24.90016, lng: 73.81831, day: 3,
    name: { en: "Parking, Nathdwara", gu: "પાર્કિંગ, નાથદ્વારા" },
    note: { en: "Real OSM pin. Most hotels near the temple also have parking.", gu: "મોટા ભાગની હોટેલમાં પણ પાર્કિંગ છે." } }
);
// fix earlier approximate pins
window.STOPS.forEach(s => {
  if (s.id === "s-honest-prantij") { s.lat = 23.4372; s.lng = 72.8518; s.approx = true; }
  if (s.id === "s-fuel-shamlaji") { s.lat = 23.6829; s.lng = 73.3670; }
  if (s.id === "s-honest-shamlaji") { s.lat = 23.6700; s.lng = 73.3550; s.approx = true; }
  if (s.id === "s-chittor-bf") { s.lat = 24.8885; s.lng = 74.6262; }
  if (s.id === "s-kishangarh") { s.lat = 26.5886; s.lng = 74.8611; s.approx = true; }
  if (s.id === "s-casablanca") { s.lat = 23.5990; s.lng = 72.9660; s.approx = true; }
});

// Photo spots (numbers match the list sent to Sagar) and extra temples on the way.
window.PHOTO = [
  { n: 1, id: "p-marble", lat: 26.5530, lng: 74.8570, approx: true, wiki: null, day: "2027-01-14",
    name: { en: "Kishangarh Marble Dumping Yard", gu: "કિશનગઢ માર્બલ ડમ્પિંગ યાર્ડ" }, adds: "1 h", light: { en: "Noon or golden hour", gu: "બપોરે અથવા સોનેરી સમયે" },
    note: { en: "White marble 'snow' hills right by the highway. The best-known photo spot on this route. Entry fee may apply.", gu: "હાઇવે પાસે સફેદ માર્બલના 'બરફ' જેવા ટેકરા. પ્રવેશ ફી હોઈ શકે." } },
  { n: 2, id: "p-laxmangarh", lat: 27.82365, lng: 75.02508, wiki: "Laxmangarh_Fort", day: "2027-01-15",
    name: { en: "Lakshmangarh Fort & painted havelis", gu: "લક્ષ્મણગઢ કિલ્લો અને ચિત્રિત હવેલીઓ" }, adds: "1.5 h", light: { en: "Morning", gu: "સવારે" },
    note: { en: "Colourful Shekhawati frescoes and rooftop views, 30 min from Salasar.", gu: "રંગીન શેખાવટી ચિત્રો અને છત પરથી દૃશ્ય, સાલાસરથી 30 મિનિટ." } },
  { n: 3, id: "p-pushkar", lat: 26.48763, lng: 74.55405, wiki: "Pushkar_Lake", day: "2027-01-15",
    name: { en: "Pushkar Lake & ghats", gu: "પુષ્કર તળાવ અને ઘાટ" }, adds: "2.5 h", light: { en: "Late afternoon / sunset", gu: "સાંજે / સૂર્યાસ્ત" },
    note: { en: "Ghats, white temples and the Brahma temple. Watch for 'puja' touts at the ghats asking for money.", gu: "ઘાટ, સફેદ મંદિરો અને બ્રહ્મા મંદિર. ઘાટ પર પૈસા માંગતા 'પૂજા' દલાલોથી સાવધાન." } },
  { n: 4, id: "p-chittor", lat: 24.88171, lng: 74.64669, wiki: "Chittorgarh_Fort", day: "2027-01-16",
    name: { en: "Chittorgarh Fort", gu: "ચિત્તોડગઢ કિલ્લો" }, adds: "3 h", light: { en: "9-11 AM", gu: "સવારે 9-11" },
    note: { en: "Vijay Stambh, Padmini palace, huge ramparts. 40 km from Sanwariya Seth.", gu: "વિજય સ્તંભ, પદ્મિની મહેલ, વિશાળ કોટ. સાંવરિયા શેઠથી 40 કિમી." } },
  { n: 5, id: "p-rajsamand", lat: 25.07748, lng: 73.88626, wiki: "Rajsamand_Lake", day: "2027-01-16",
    name: { en: "Rajsamand Lake (Nauchowki ghats)", gu: "રાજસમંદ તળાવ (નૌચોકી ઘાટ)" }, adds: "1.5 h", light: { en: "Before sunset", gu: "સૂર્યાસ્ત પહેલાં" },
    note: { en: "White marble pavilions on the lake. Pair with Kankroli Dwarkadhish temple.", gu: "તળાવ પર સફેદ માર્બલના મંડપ. કાંકરોલી દ્વારકાધીશ સાથે." } },
  { n: 6, id: "p-belief", lat: 24.9248, lng: 73.8128, approx: true, wiki: "Statue_of_Belief", day: "2027-01-16",
    name: { en: "Statue of Belief (369 ft Shiva)", gu: "વિશ્વાસ સ્વરૂપમ (369 ફૂટ શિવ)" }, adds: "1 h", light: { en: "Sunset / lit at night", gu: "સૂર્યાસ્ત / રાત્રે રોશની" },
    note: { en: "In Nathdwara, beside Ganesh Tekri. Lift to the viewing gallery (ticket).", gu: "નાથદ્વારામાં ગણેશ ટેકરી પાસે. જોવા માટે લિફ્ટ (ટિકિટ)." } },
  { n: 7, id: "p-haldighati", lat: 24.8905, lng: 73.6970, approx: true, wiki: "Haldighati", day: "2027-01-16",
    name: { en: "Haldighati (Chetak memorial)", gu: "હલ્દીઘાટી (ચેતક સ્મારક)" }, adds: "2 h", light: { en: "Afternoon", gu: "બપોરે" },
    note: { en: "Battle site of Maharana Pratap, museum and yellow-earth pass.", gu: "મહારાણા પ્રતાપનું યુદ્ધસ્થળ, સંગ્રહાલય." } },
  { n: 8, id: "p-udaipur", lat: 24.60206, lng: 73.67206, wiki: "Fateh_Sagar_Lake", day: "2027-01-17",
    name: { en: "Udaipur: Fateh Sagar & Sajjangarh", gu: "ઉદયપુર: ફતેહ સાગર અને સજ્જનગઢ" }, adds: "2.5-3 h", light: { en: "Late afternoon / sunset at Sajjangarh", gu: "સાંજે / સજ્જનગઢ પર સૂર્યાસ્ત" },
    note: { en: "Lakeside promenade, boat ride, then the Monsoon Palace hilltop for sunset (24.5932, 73.6395).", gu: "તળાવ કિનારો, બોટ, પછી સૂર્યાસ્ત માટે મોનસૂન પેલેસ." } }
];
window.EXTRA_TEMPLES = [
  { id: "x-ranisati", lat: 28.1250, lng: 75.3990, approx: true, wiki: "Rani_Sati_Temple", adds: "3.5 h", name: { en: "Rani Sati Dadi, Jhunjhunu", gu: "રાણી સતી દાદી, ઝુંઝુનૂ" } },
  { id: "x-jeenmata", lat: 27.52478, lng: 74.91250, wiki: "Jeen_Mata", adds: "2 h", name: { en: "Jeen Mata, near Khatu", gu: "જીણ માતા, ખાટુ પાસે" } },
  { id: "x-ganesh", lat: 24.92410, lng: 73.81057, wiki: null, adds: "45 min", name: { en: "Ganesh Tekri, Nathdwara", gu: "ગણેશ ટેકરી, નાથદ્વારા" } },
  { id: "x-kankroli", lat: 25.0620, lng: 73.8880, approx: true, wiki: null, adds: "1.5 h", name: { en: "Dwarkadhish, Kankroli (Pushtimarg)", gu: "દ્વારકાધીશ, કાંકરોલી (પુષ્ટિમાર્ગ)" } },
  { id: "x-eklingji", lat: 24.74693, lng: 73.72330, wiki: "Eklingji", adds: "1.5 h", name: { en: "Eklingji", gu: "એકલિંગજી" } },
  { id: "x-charbhuja", lat: 25.25389, lng: 73.69450, wiki: null, adds: "3 h", name: { en: "Charbhuja", gu: "ચારભુજા" } },
  { id: "x-shamlaji", lat: 23.68786, lng: 73.38614, wiki: "Shamlaji", adds: "45 min", name: { en: "Shamlaji temple (on the highway)", gu: "શામળાજી મંદિર (હાઇવે પર)" } },
  { id: "x-unity", lat: 21.83798, lng: 73.71916, wiki: "Statue_of_Unity", adds: "4-5 h", name: { en: "Statue of Unity", gu: "સ્ટેચ્યુ ઓફ યુનિટી" } }
];

// Scam guide that applies everywhere (researched 19 Dec 2026).
window.SCAMS = {
  rules: [
    { en: "No temple on this trip officially sells garbh griha entry. Anyone selling it is a tout; the money has no receipt.", gu: "આ યાત્રાનું કોઈ મંદિર ગર્ભગૃહ પ્રવેશ સત્તાવાર રીતે વેચતું નથી. વેચનાર દલાલ છે; રસીદ નથી." },
    { en: "Settle the amount before. Pay cash only after the darshan happens. Never pay in advance by UPI or a link.", gu: "રકમ પહેલાં નક્કી કરો. દર્શન પછી જ રોકડ. UPI/લિંકથી અગાઉથી ક્યારેય નહીં." },
    { en: "Fake 'VIP darshan ₹100-500' websites are common (Khatu has none). A real fraud case started with such a ₹100 link.", gu: "નકલી 'VIP દર્શન ₹100-500' વેબસાઇટ સામાન્ય (ખાટુમાં નથી). સાચો છેતરપિંડી કેસ ₹100 લિંકથી શરૂ થયો." },
    { en: "Pay only at counters that give a printed receipt.", gu: "માત્ર છાપેલી રસીદ આપતા કાઉન્ટર પર ચુકવણી." }
  ],
  flags: [
    { en: "They approach you at the gate or in the queue", gu: "ગેટ કે લાઇનમાં સામેથી આવે" },
    { en: "'Guaranteed' garbh griha entry", gu: "'ગેરંટી' ગર્ભગૃહ પ્રવેશ" },
    { en: "Price goes up once you are inside the line", gu: "લાઇનમાં ગયા પછી ભાવ વધે" },
    { en: "Payment link on WhatsApp/Telegram, or advance UPI", gu: "WhatsApp/Telegram પર ચુકવણી લિંક, અથવા અગાઉથી UPI" },
    { en: "No name you can check with the temple office", gu: "મંદિર કાર્યાલયમાં ચકાસી શકાય એવું નામ નહીં" }
  ],
  prices: [
    { en: "Shreenathji 'another gate' darshan by pujaris: ₹300-500 (2012), ₹500-1,500 (2016), no guarantee", gu: "શ્રીનાથજી 'બીજા દ્વાર' દર્શન: ₹300-500 (2012), ₹500-1,500 (2016), ગેરંટી નહીં" },
    { en: "Shreenathji official: aarti darshan ~₹350, 'VIP' ₹300-500/person, special entry ₹1,100 for 5 (nathdwaratemple.org, confirm)", gu: "શ્રીનાથજી સત્તાવાર: આરતી દર્શન ~₹350, 'VIP' ₹300-500, 5 માટે ખાસ પ્રવેશ ₹1,100 (ચકાસો)" },
    { en: "Khatu: no paid pass at all; protocol darshan only for officials", gu: "ખાટુ: કોઈ પેઇડ પાસ નહીં; માત્ર અધિકારીઓ માટે પ્રોટોકોલ" },
    { en: "Salasar, Sanwariya Seth, Dakor: no reports found; darshan is free", gu: "સાલાસર, સાંવરિયા શેઠ, ડાકોર: અહેવાલ નથી; દર્શન મફત" }
  ],
  road: [
    { en: "Groups asking for money at tolls, rail crossings and speed breakers (Himmatnagar-Shamlaji): windows up, drive on calmly.", gu: "ટોલ, રેલ ક્રોસિંગ અને સ્પીડ બ્રેકર પર પૈસા માંગતા જૂથ (હિંમતનગર-શામળાજી): બારી બંધ, શાંતિથી આગળ." },
    { en: "Prasad shops offering 'free parking' if you buy their overpriced prasad.", gu: "મોંઘો પ્રસાદ ખરીદો તો 'મફત પાર્કિંગ' કહેતી દુકાનો." },
    { en: "Fake hotel/dharamshala booking sites: book on known apps or call the hotel number listed here.", gu: "નકલી હોટેલ/ધર્મશાળા બુકિંગ સાઇટ: જાણીતી એપ અથવા અહીંનો હોટેલ નંબર." },
    { en: "Without FASTag you pay double toll. Keep ₹4,000+ balance.", gu: "ફાસ્ટેગ વગર બમણો ટોલ. ₹4,000+ બેલેન્સ રાખો." }
  ]
};

// Road hazards on the route (approximate pins). kind: accident | traffic | cattle | works.
// "src" = a news or official report; "general: true" = common road knowledge, no specific report.
window.HAZARDS = [
  { kind: "traffic", lat: 21.618, lng: 73.012, approx: true, leg: "dakor-home",
    name: { en: "Amlekhadi bridge, Ankleshwar (NH48)", gu: "આમલાખાડી પુલ, અંકલેશ્વર (NH48)" },
    t: { en: "Narrow bridge and bad road; about 5 km queues on the Vadodara → Surat side (Jul 2025). Matters on the way home, 18 Jan.", gu: "સાંકડો પુલ, ખરાબ રસ્તો; વડોદરા → સુરત બાજુ આશરે 5 કિમી લાઇન (જુલાઈ 2025). 18 જાન્યુ. પાછા ફરતાં." },
    src: "https://deshgujarat.com/2025/07/23/bottlenecks-on-ahmedabad-mumbai-national-highway-continue-to-create-traffic-jams/" },
  { kind: "traffic", lat: 22.245, lng: 73.196, approx: true, leg: "both",
    name: { en: "Jambuva bridge & Varnama–Tarsali, Vadodara", gu: "જાંબુવા પુલ અને વરણામા–તરસાલી, વડોદરા" },
    t: { en: "Potholes caused 1 km+ jams and 2-hour waits (Jun-Jul 2025). At 3 AM it should be clear; on 18 Jan midday allow 30-60 min extra.", gu: "ખાડાને કારણે 1 કિમી+ જામ, 2 કલાક રાહ (2025). રાત્રે 3 વાગ્યે ખાલી; 18 જાન્યુ. બપોરે 30-60 મિનિટ વધારે." },
    src: "https://deshgujarat.com/2025/06/26/massive-traffic-jam-on-ahmedabad-mumbai-highway-near-jambuva-bridge/" },
  { kind: "accident", line: [[22.33, 73.17], [22.69, 72.86], [22.97, 72.62]], km: 93, leg: "home-salasar",
    name: { en: "Vadodara–Ahmedabad Expressway: night crashes into parked trucks", gu: "વડોદરા–અમદાવાદ એક્સપ્રેસવે: રાત્રે ઊભા ટ્રકમાં અથડામણ" },
    t: { en: "10 people died near Nadiad when a car hit a stationary tanker/trailer. You drive this at 2-4 AM: stay in the right lane only to overtake, watch for parked trucks with no lights, driver swap if sleepy. NHAI lists 6 high-fatality zones on parallel NH48.", gu: "નડિયાદ પાસે ઊભા ટેન્કરમાં કાર અથડાતાં 10નાં મોત. તમે 2-4 AM અહીં હશો: લાઇટ વગરના ઊભા ટ્રક પર ધ્યાન, ઊંઘ આવે તો ડ્રાઇવર બદલો." },
    src: "https://newsonair.gov.in/gujarat-at-least-10-killed-in-road-accident-near-nadiad-after-car-rams-into-stationary-tanker" },
  { kind: "accident", line: [[23.60, 72.97], [23.64, 73.15], [23.69, 73.39]], km: 45, leg: "both",
    name: { en: "Himmatnagar–Shamlaji (Ahmedabad–Udaipur highway)", gu: "હિંમતનગર–શામળાજી (અમદાવાદ–ઉદયપુર હાઇવે)" },
    t: { en: "Fatal bus-car crash in Sabarkantha (6 died). Villagers have blocked this road before, causing 5 km jams (May 2024). Heavy truck traffic day and night.", gu: "સાબરકાંઠામાં બસ-કાર અકસ્માત (6 મોત). ગ્રામજનોએ રસ્તો રોકતાં 5 કિમી જામ (મે 2024). દિવસ-રાત ભારે ટ્રક." },
    src: "https://deshgujarat.com/2024/05/24/5-km-long-traffic-jam-as-villagers-on-rampage-block-himmatnagar-shamlaji-national-highway/" },
  { kind: "accident", lat: 23.985, lng: 73.585, approx: true, leg: "both",
    name: { en: "Kherwara danger zones (Khandi Obri, Banjaria, bus stand, Badla)", gu: "ખેરવાડા જોખમી સ્થળો (ખાંડી ઓબરી, બંજારિયા, બસ સ્ટેન્ડ, બડલા)" },
    t: { en: "Listed by Udaipur district as danger zones. Slow down through Kherwara town and at Rishabhdev's first turn.", gu: "ઉદયપુર જિલ્લાએ જોખમી જાહેર કર્યાં. ખેરવાડા અને ઋષભદેવના પહેલા વળાંકે ધીમે." },
    src: "https://udaipurtimes.com/administration/53-danger-zones-in-udaipur-district-speed-breakers-and/c74416-w2859-cid111653-s10702.htm" },
  { kind: "accident", lat: 24.072, lng: 73.690, approx: true, leg: "both",
    name: { en: "Rishabhdev: first turn", gu: "ઋષભદેવ: પહેલો વળાંક" },
    t: { en: "District danger zone on the ghat section. Keep 40-50 km/h.", gu: "ઘાટ વિભાગમાં જોખમી સ્થળ. 40-50 કિમી/ક." },
    src: "https://udaipurtimes.com/administration/53-danger-zones-in-udaipur-district-speed-breakers-and/c74416-w2859-cid111653-s10702.htm" },
  { kind: "accident", lat: 24.535, lng: 73.700, approx: true, leg: "both",
    name: { en: "Balicha junction, Udaipur bypass", gu: "બાલીચા જંક્શન, ઉદયપુર બાયપાસ" },
    t: { en: "U-turning vehicles from roadside dhabas and a blind sharp turn from Pratap Nagar side. Crashes are frequent; go slow.", gu: "ઢાબાથી U-ટર્ન લેતાં વાહનો અને આંધળો વળાંક. ધીમે ચલાવો." },
    src: "https://udaipurtimes.com/around-town/accident-prone-debari-and-balicha/cid15941663.htm" },
  { kind: "accident", lat: 24.600, lng: 73.795, approx: true, leg: "both",
    name: { en: "Debari crossroads (Udaipur–Chittorgarh)", gu: "દેબારી ચોકડી (ઉદયપુર–ચિત્તોડગઢ)" },
    t: { en: "Risky merge with the Pindwara highway and fast downhill traffic. A tanker crash happened here.", gu: "પિંડવાડા હાઇવે સાથે જોખમી જોડાણ, ઢાળ પર ઝડપી વાહનો." },
    src: "https://udaipurtimes.com/around-town/accident-prone-debari-and-balicha/cid15941663.htm" },
  { kind: "accident", lat: 24.625, lng: 73.885, approx: true, leg: "both",
    name: { en: "Dabok zones (Ghanoli, Bhutpura, Daroli)", gu: "ડબોક વિસ્તાર (ઘાનોલી, ભૂતપુરા, દરોલી)" },
    t: { en: "District danger zones near Udaipur airport on the Chittorgarh road.", gu: "ઉદયપુર એરપોર્ટ પાસે ચિત્તોડ રોડ પર જોખમી સ્થળો." },
    src: "https://udaipurtimes.com/administration/53-danger-zones-in-udaipur-district-speed-breakers-and/c74416-w2859-cid111653-s10702.htm" },
  { kind: "accident", line: [[24.62, 73.88], [24.66, 74.13], [24.71, 74.38], [24.88, 74.62]], km: 93, leg: "both",
    name: { en: "Udaipur–Chittorgarh 4-lane: illegal median cuts", gu: "ઉદયપુર–ચિત્તોડગઢ: ગેરકાયદે ડિવાઇડર કટ" },
    t: { en: "About 50 illegal cuts (Mangalwad, Bhadsoda, near hotels and pumps) let vehicles cross suddenly; some were closed. Container crash killed 2. Expect wrong-side bikes and tractors.", gu: "આશરે 50 ગેરકાયદે કટ (મંગલવાડ, ભાદસોડા). અચાનક ક્રોસ કરતાં વાહનો, ઊંધી દિશામાં બાઇક-ટ્રેક્ટર." },
    src: "https://udaipurtimes.com/news/unauthorized-cuts-on-udaipur-chittor-highway/cid15954775.htm" },
  { kind: "accident", lat: 24.690, lng: 73.735, approx: true, leg: "both",
    name: { en: "Sukher: first turn of Chirwa tunnel (Udaipur–Nathdwara)", gu: "સુખેર: ચિરવા ટનલનો પહેલો વળાંક" },
    t: { en: "District danger zone. A truck fell into a gorge on the Udaipur highway in Jan 2026. Slow down before the tunnel.", gu: "જોખમી સ્થળ. ટનલ પહેલાં ધીમે." },
    src: "https://udaipurtimes.com/administration/53-danger-zones-in-udaipur-district-speed-breakers-and/c74416-w2859-cid111653-s10702.htm" },
  { kind: "traffic", lat: 26.585, lng: 74.86, approx: true, general: true, leg: "both",
    name: { en: "Kishangarh junction: heavy trucks", gu: "કિશનગઢ જંક્શન: ભારે ટ્રક" },
    t: { en: "Marble trucks and the Jaipur–Ajmer junction make this busy at all hours. Overtake only on clear straights.", gu: "માર્બલ ટ્રક અને જયપુર–અજમેર જંક્શન. સ્પષ્ટ સીધા રસ્તે જ ઓવરટેક." } },
  { kind: "cattle", line: [[27.72, 74.72], [27.60, 75.00], [27.36, 75.40]], km: 100, general: true, leg: "salasar-khatu",
    name: { en: "Salasar → Khatu: cattle, tractors, fog", gu: "સાલાસર → ખાટુ: ઢોર, ટ્રેક્ટર, ધુમ્મસ" },
    t: { en: "Two-lane village road. Stray cattle and slow tractors, often in morning fog. 50-60 km/h.", gu: "બે-લેન ગામડાનો રસ્તો. ઢોર અને ટ્રેક્ટર, સવારે ધુમ્મસ. 50-60 કિમી/ક." } },
  { kind: "traffic", lat: 27.362, lng: 75.398, approx: true, general: true, leg: "salasar-khatu",
    name: { en: "Khatu town: pilgrim crowds and parking jams", gu: "ખાટુ ગામ: ભીડ અને પાર્કિંગ જામ" },
    t: { en: "Weekends and Ekadashi bring huge crowds. Park in the official lots outside town and walk.", gu: "શનિ-રવિ અને એકાદશીએ ભારે ભીડ. બહારના પાર્કિંગમાં ગાડી મૂકો." } },
  { kind: "cattle", line: [[24.72, 74.38], [24.80, 74.05], [24.93, 73.82]], km: 110, general: true, leg: "sanwariya-shreenathji",
    name: { en: "Sanwariya → Mavli → Nathdwara: cattle and village crossings", gu: "સાંવરિયા → માવલી → નાથદ્વારા: ઢોર અને ગામ" },
    t: { en: "State road through villages. Cattle, school buses and speed breakers. Daylight drive is planned.", gu: "ગામડામાંથી રસ્તો. ઢોર, સ્કૂલ બસ, બમ્પ. દિવસે મુસાફરી." } },
  { kind: "traffic", lat: 24.929, lng: 73.818, approx: true, general: true, leg: "sanwariya-shreenathji",
    name: { en: "Nathdwara old town: narrow lanes", gu: "નાથદ્વારા જૂનું ગામ: સાંકડી ગલીઓ" },
    t: { en: "Cars can't reach the temple. Park at the hotel or the parking lot and walk.", gu: "ગાડી મંદિર સુધી ન જાય. હોટેલ/પાર્કિંગમાં મૂકી ચાલો." } },
  { kind: "traffic", lat: 22.753, lng: 73.150, approx: true, general: true, leg: "shreenathji-dakor",
    name: { en: "Dakor town: narrow lanes near temple", gu: "ડાકોર: મંદિર પાસે સાંકડી ગલીઓ" },
    t: { en: "Park near Gomti lake and walk. Purnima days are very crowded.", gu: "ગોમતી તળાવ પાસે પાર્ક કરી ચાલો. પૂનમે ભારે ભીડ." } }
];

// Must-do at each place: rituals, prasad, food, what to buy, local tips.
window.MUSTDO = {
  salasar: [
    { en: "🔔 Attend Mangla aarti (5:30 AM) — the most peaceful darshan of the day" },
    { en: "🥥 Tie a coconut with red cloth and mauli on the old Khejdi tree for a wish (mannat)" },
    { en: "🔥 See Mohandas ji's dhuni, said to have burned since the temple's founding" },
    { en: "🛕 Anjani Mata temple, about 2 km (mother of Hanuman ji)" },
    { en: "🍯 Offer churma / savamani prasad with a receipt from the temple counter" },
    { en: "🛍️ Buy: Balaji photos, sindoor, red chunri, laddu prasad from the temple lane" }
  ],
  khatu: [
    { en: "🚩 Carry a nishan (flag) the last ~1 km and offer it — the Khatu tradition" },
    { en: "💧 Dip or touch water at Shyam Kund, where the head of Barbarik was found" },
    { en: "🌹 Offer a gulab (rose) garland and itra (perfume)" },
    { en: "🌳 Walk through Shyam Bagichi (temple garden) after darshan" },
    { en: "📿 Say 'Haare ka Sahara, Baba Shyam hamara' with the crowd" },
    { en: "🛍️ Buy: Shyam baba photos, nishan, mor-pankh (peacock feather), churma prasad" }
  ],
  sanwariya: [
    { en: "💰 Put an offering in the bhandar; many business families make Seth ji a 'partner'" },
    { en: "🙏 Night darshan on arrival and again early morning" },
    { en: "🕉️ See the black-stone Krishna idol and the huge new temple complex" },
    { en: "🍛 Eat at the temple bhojanshala if open (simple, cheap, pure veg)" },
    { en: "🏰 Optional: Chittorgarh Fort is 40 km (photo spot 4)" }
  ],
  shreenathji: [
    { en: "🌅 Mangla darshan (very early, very crowded) and calmer Shringar / Gwal" },
    { en: "🍮 Buy thor, mathdi and other prasad only from the temple's own counter" },
    { en: "🐘 Ganesh Tekri hill and the 369 ft Statue of Belief (lift to the gallery)" },
    { en: "🎨 Buy a pichwai painting or meenakari work in the bazaar (bargain politely)" },
    { en: "🥛 Try rabdi and kachori in the market near the temple" },
    { en: "🚗 Kankroli Dwarkadhish (17 km) and Rajsamand lake ghats if time allows" },
    { en: "📵 No phones, cameras or leather inside: leave them in the hotel" }
  ],
  dakor: [
    { en: "🧈 Offer makhan-mishri bhog to Ranchhodraiji" },
    { en: "🌊 Walk around Gomti lake and its ghats" },
    { en: "🍘 Eat Dakor's famous gota (fried snack) near the temple" },
    { en: "🛕 Small Laxmiji temple near the main temple (verify on site)" },
    { en: "🛍️ Buy: gota flour packs, prasad, Krishna idols and photo frames" }
  ],
  home: []
};

// "Where to do what" and VIP / booking facts per temple. Sourced where a link is given; others are general.
window.GUIDE = {
  salasar: {
    where: [
      { en: "🚗 Park in the paid public lots on the approach road; avoid shops offering 'free parking'." },
      { en: "👟 Leave shoes at the free shoe stand by the main gate (or in the car)." },
      { en: "🥥 Coconut, mauli and prasad: shops on the temple lane. Savamani / churma bhog: temple counter, ask for a receipt." },
      { en: "🌳 Khejdi tree (coconut tying) and Mohandas ji's dhuni are inside the complex." }
    ],
    vip: [{ k: "Paid / VIP darshan", v: "None found — free" }],
    phones: [], booking: []
  },
  khatu: {
    where: [
      { en: "🚗 Big days: light vehicles were sent to the '52 Bigha' parking via Shahpura (NH-52); the Reengus road can be closed to cars. Normal days: parking lots near Toran Dwar.", src: "https://develop.patrika.com/en/special-news/good-news-khatu-shyams-birthday-approaches-darshan-and-other-rules-changed-in-khatu-20050692" },
      { en: "🎒 Only prasad may be carried inside. Leave bags in the car or hotel.", src: "https://www.indiatvnews.com/lifestyle/travel/khatu-shyam-ji-how-to-reach-temple-best-routes-nearest-railway-station-travel-tips-and-guide-2025-08-22-1004653" },
      { en: "🚩 Buy the nishan near Toran Dwar and walk the last ~1 km with it." },
      { en: "💧 Shyam Kund is a short walk from the temple." }
    ],
    vip: [{ k: "Paid VIP pass", v: "None — scam if sold" }, { k: "Protocol darshan", v: "Officials only, written recommendation" }, { k: "Free slot booking", v: "shrishyamdarshan.in (check if needed)" }],
    phones: [["Temple committee", "01576231182"]],
    booking: [["Live darshan & info", "https://www.khatu.in/en"]]
  },
  sanwariya: {
    where: [
      { en: "🚗 Large parking at the temple complex." },
      { en: "👟 Shoe stand and drinking water on site." },
      { en: "💰 Bhandar (donation box) inside; prasad counter near the exit." }
    ],
    vip: [{ k: "Paid / VIP darshan", v: "None found — free" }],
    phones: [], booking: []
  },
  shreenathji: {
    where: [
      { en: "🚗 Cars can't reach the temple. Park at your hotel or the Nathdwara parking lot and walk." },
      { en: "📵 Phones, cameras and leather are not allowed: leave them at the hotel (simplest) or the paid deposit counters near the entry." },
      { en: "👵 Age 60+: a dedicated senior-citizen line with seating and assistance was started in Oct 2025, for Mangla and Rajbhog too.", src: "https://www.tirthayatra.org/srinathji-temple-introduces-simplified-darshan-facility-for-senior-citizens/" },
      { en: "🚶 Men and women queue separately; agree a meeting point outside before you split." },
      { en: "🍮 Prasad (thor, mathdi): the temple's own prasad counter only, with a receipt." },
      { en: "🏢 Bhog / manorath booking: temple board office opposite Risala Chowk." }
    ],
    vip: [{ k: "Regular darshan", v: "Free" }, { k: "Aarti darshan (online)", v: "~₹350" }, { k: "'VIP' per person", v: "₹300-500 (confirm)" }, { k: "Special entry, 5 people", v: "₹1,100 (confirm)" }, { k: "Mangal bhog", v: "~₹2,080" }, { k: "Shayan bhog", v: "~₹1,680" }],
    phones: [["Temple board", "02953233484"], ["Temple board (2)", "02953232482"]],
    booking: [["Official site: Darshan / Bhog booking", "https://www.nathdwaratemple.org"]]
  },
  dakor: {
    where: [
      { en: "🚗 Park near Gomti lake and walk the narrow lanes to the temple." },
      { en: "👟 Shoe stands at the temple entrance." },
      { en: "🧈 Makhan-mishri and bhog seva: temple office." }
    ],
    vip: [{ k: "VIP close darshan (Aug 2023)", v: "₹500 / person" }, { k: "Men in ladies' queue (Aug 2023)", v: "₹250" }, { k: "Status", v: "Protested in 2023 — confirm if still running" }],
    vipSrc: "https://deshgujarat.com/2023/08/26/hindu-organizations-and-sarpanches-protest-against-vip-darshan-fee-at-dakor-mandir/",
    phones: [],
    booking: [["Live darshan (Govt. Utsav portal)", "https://utsav.gov.in/view-darshan/shri-ranchhodraiji-live-darshan-2"]]
  }
};

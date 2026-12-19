import SwiftUI

enum Theme {
    static let saffron = Color(red: 0.910, green: 0.396, blue: 0.039)   // #E8650A
    static let gold = Color(red: 0.788, green: 0.592, blue: 0.110)      // #C9971C
    static let cream = Color(red: 1.0, green: 0.973, blue: 0.933)       // #FFF8EE
    static let ink = Color(red: 0.122, green: 0.102, blue: 0.090)       // #1F1A17
    static let muted = Color(red: 0.42, green: 0.37, blue: 0.33)
    static let green = Color(red: 0.180, green: 0.490, blue: 0.196)     // #2E7D32
    static let card = Color.white
}

/// English + Gujarati strings, following the web app's language toggle.
enum L {
    static var lang: String { FamilyFinder.shared.identity.lang == "gu" ? "gu" : "en" }

    static func t(_ key: String) -> String {
        let table = lang == "gu" ? gu : en
        return table[key] ?? en[key] ?? key
    }

    static let en: [String: String] = [
        "findFamily": "Find family",
        "exact": "Exact",
        "nearby": "Nearby",
        "far": "Far",
        "notFound": "Not sharing yet",
        "minAgo": "min ago",
        "justNow": "just now",
        "hAgo": "h ago",
        "ring": "Ring their phone",
        "rang": "Ringing…",
        "maps": "Open in Google Maps",
        "sweep": "Hold the phone upright and slowly move it left and right",
        "sweepMore": "Keep moving the phone slowly",
        "light": "Too dark for the camera. Find more light",
        "flat": "Hold the phone flat, like a compass",
        "openToo": "Ask them to open the app too. Exact arrow works within about 10 m.",
        "noOne": "No family found yet",
        "noOneBody": "Ask each person to open Darshan Yatra. Phones within about 50 m find each other even with no signal. Further away, they show when they share their location.",
        "settings": "Settings",
        "share": "Share my location with family",
        "shareAuto": "On by itself on trip days (13 to 18 Jan), also when the app is closed. Switch it on now to test before the trip.",
        "needAlways": "To share when the app is closed, set Location to Always.",
        "sharingOn": "Sharing your location",
        "sharingOff": "Not sharing your location",
        "noSync": "This phone has not joined the family yet (open the family invite link), so only phones near you can be found.",
        "yourName": "Your name",
        "familyWord": "Family word",
        "familyWordBody": "Every phone must use the same word. Used only until family sync is set up.",
        "thisPhone": "This phone",
        "uwbDirect": "Exact distance and direction (UWB)",
        "uwbCamera": "Exact distance; direction with camera help",
        "uwbDistance": "Exact distance only",
        "uwbNone": "No UWB chip: GPS and Bluetooth only",
        "close": "Close",
        "done": "Done",
        "ok": "OK",
        "lookingForYou": "is looking for you",
        "pingBody": "Tap Find them to see where they are.",
        "findThem": "Find them",
        "above": "They are above you (higher floor or steps)",
        "below": "They are below you (lower floor or steps)",
        "veryClose": "Very close",
        "battery": "Battery",
        "gpsAcc": "GPS ±",
        "bluetooth": "Bluetooth",
        "cloud": "Internet",
        "uwb": "UWB",
        "locationOff": "Location is off for this app. Turn it on in Settings → Darshan Yatra → Location → Always.",
        "openSettings": "Open Settings",
        "back": "Back",
        "updated": "Updated",
        "setName": "Set your name so family sees who you are.",
    ]

    static let gu: [String: String] = [
        "findFamily": "પરિવાર શોધો",
        "exact": "ચોક્કસ",
        "nearby": "નજીક",
        "far": "દૂર",
        "notFound": "હજી શેર નથી કરતા",
        "minAgo": "મિનિટ પહેલાં",
        "justNow": "હમણાં જ",
        "hAgo": "કલાક પહેલાં",
        "ring": "તેમનો ફોન વગાડો",
        "rang": "વાગી રહ્યો છે…",
        "maps": "Google Maps માં ખોલો",
        "sweep": "ફોન સીધો પકડો અને ધીમે ધીમે ડાબે-જમણે ફેરવો",
        "sweepMore": "ફોન ધીમે ધીમે ફેરવતા રહો",
        "light": "કેમેરા માટે અંધારું છે. થોડા પ્રકાશમાં જાઓ",
        "flat": "ફોન હોકાયંત્રની જેમ સપાટ પકડો",
        "openToo": "તેમને પણ એપ ખોલવા કહો. ચોક્કસ તીર લગભગ 10 મીટરની અંદર ચાલે છે.",
        "noOne": "હજુ કોઈ મળ્યું નથી",
        "noOneBody": "દરેકને Darshan Yatra ખોલવા કહો. લગભગ 50 મીટરની અંદરના ફોન નેટવર્ક વગર પણ એકબીજાને શોધે છે. દૂરના ફોન સ્થાન શેર કરે ત્યારે દેખાશે.",
        "settings": "સેટિંગ્સ",
        "share": "પરિવાર સાથે મારું સ્થાન શેર કરો",
        "shareAuto": "યાત્રાના દિવસોમાં (13 થી 18 જાન્યુ) આપમેળે ચાલુ, એપ બંધ હોય ત્યારે પણ. યાત્રા પહેલાં ચકાસવા હમણાં ચાલુ કરો.",
        "needAlways": "એપ બંધ હોય ત્યારે શેર કરવા, Location ને Always પર રાખો.",
        "sharingOn": "તમારું સ્થાન શેર થઈ રહ્યું છે",
        "sharingOff": "તમારું સ્થાન શેર નથી થતું",
        "noSync": "આ ફોન હજી પરિવારમાં જોડાયો નથી (પરિવારની આમંત્રણ લિંક ખોલો), તેથી ફક્ત નજીકના ફોન જ મળશે.",
        "yourName": "તમારું નામ",
        "familyWord": "પરિવાર શબ્દ",
        "familyWordBody": "દરેક ફોનમાં એક જ શબ્દ હોવો જોઈએ. પરિવાર સિંક સેટ થાય ત્યાં સુધી જ વપરાય છે.",
        "thisPhone": "આ ફોન",
        "uwbDirect": "ચોક્કસ અંતર અને દિશા (UWB)",
        "uwbCamera": "ચોક્કસ અંતર; દિશા કેમેરાની મદદથી",
        "uwbDistance": "ફક્ત ચોક્કસ અંતર",
        "uwbNone": "UWB ચિપ નથી: ફક્ત GPS અને Bluetooth",
        "close": "બંધ કરો",
        "done": "થઈ ગયું",
        "ok": "ઠીક",
        "lookingForYou": "તમને શોધી રહ્યા છે",
        "pingBody": "તેઓ ક્યાં છે તે જોવા 'તેમને શોધો' દબાવો.",
        "findThem": "તેમને શોધો",
        "above": "તેઓ તમારાથી ઉપર છે (ઉપરનો માળ કે પગથિયાં)",
        "below": "તેઓ તમારાથી નીચે છે (નીચેનો માળ કે પગથિયાં)",
        "veryClose": "ખૂબ નજીક",
        "battery": "બેટરી",
        "gpsAcc": "GPS ±",
        "bluetooth": "Bluetooth",
        "cloud": "ઇન્ટરનેટ",
        "uwb": "UWB",
        "locationOff": "આ એપ માટે લોકેશન બંધ છે. Settings → Darshan Yatra → Location → Always ચાલુ કરો.",
        "openSettings": "Settings ખોલો",
        "back": "પાછા",
        "updated": "અપડેટ",
        "setName": "તમારું નામ લખો જેથી પરિવાર તમને ઓળખે.",
    ]
}

# Darshan Yatra 2027 — iPhone app

One app: the Darshan Yatra web app (live from GitHub Pages, saved for offline use) plus a native
**Find family** screen (👪 button next to SOS).

## Install (about 2 minutes per phone)

**Once on the Mac**
1. Install **Xcode** from the Mac App Store and open it once.
2. Open **Terminal**, paste this line, press Enter:
   ```
   git clone https://github.com/mehta-sagar/Darshan-Yatra-2027.git ~/Darshan-Yatra-2027 && open ~/Darshan-Yatra-2027/ios
   ```

**For each iPhone**
1. Plug the iPhone into the Mac with a cable, unlock it, tap **Trust**.
2. In the Finder window that opened, double-click **Install on iPhone**.
   (If macOS says it can't be opened: right-click it → Open → Open.)
3. Follow what it prints. It checks everything, builds, installs and opens the app.
   When one phone is done, plug in the next and press Enter.

The script stops and tells you exactly what to tap the first time only:
- **Sign in to Xcode** with your Apple ID (Xcode → Settings → Accounts → +).
- **Developer Mode** on each iPhone: Settings → Privacy & Security → Developer Mode → On → Restart.
- **Trust the developer** on each iPhone: Settings → General → VPN & Device Management → your Apple ID → Trust.

**Free Apple ID:** the app stops opening after 7 days. Plug the phone in and double-click
**Install on iPhone** again (nothing is lost: journal, expenses and settings stay).
Plan a re-install on **12 or 13 Jan**, just before leaving, so it lasts the whole trip.

## How Find family works

| Distance | How | What you see |
|---|---|---|
| Up to ~10 m, in sight | UWB (Nearby Interaction) | Exact distance (cm level) and a live arrow |
| Up to ~50 m | Bluetooth / peer Wi-Fi, no internet needed | "Nearby", GPS arrow and distance, Ring their phone |
| Anywhere | GPS shared over the internet (the family sync, encrypted) | Distance, compass arrow, Google Maps walking route |

- **iPhone 12 Pro Max:** arrow straight from the UWB chip.
- **iPhone 14 / 14 Pro Max:** Apple does not give UWB direction on these models, so the app uses
  Apple's camera assist. Hold the phone upright and sweep it slowly left and right; the arrow appears
  after a second or two. Distance works right away.
- **Works with the phone locked:** after two phones have met once with the app open (they pair over
  Bluetooth by themselves), the exact finder keeps running in the background. A small "Family finder on"
  card shows on the Lock Screen / Dynamic Island with the nearest person's distance (Apple requires this
  card for background UWB, iOS 18.4+). Swiping the app away fully closes it and stops this.
- **Ring their phone** plays a sound on theirs (while their app is open).
- Location sharing over the internet turns on by itself on trip days (13–18 Jan), also when the app is
  closed, unless that person switched it off. To test before the trip, open Find family → ⚙︎ →
  **Share my location**. The phone must have joined the family (invite link). Allow location **Always**
  when iOS asks.

## For developers

- `DarshanYatra.xcodeproj` (Xcode 16+, iOS 16.2+; background UWB needs iOS 18.4+), no third-party code.
- Targets: `DarshanYatra` (app) and `FinderWidget` (Live Activity extension). `DarshanYatra/Shared` is in both.
  Bundle id comes from the `APP_BUNDLE_ID` build setting (extension = `$(APP_BUNDLE_ID).finder`).
- `Sources/Web` — WKWebView shell, JS bridge (`window.YatraNative`), native `navigator.geolocation`.
- `Sources/Find` — `PeerLink` (MultipeerConnectivity), `UWBLink` (Nearby Interaction),
  `LocationService` (CoreLocation), `RelayClient` (background positions into the web app's encrypted
  ntfy.sh sync, `locs` collection, same AES-GCM format as `SyncStore`), SwiftUI screens.
- Bridge contract with the web app: the page may add its own `#findBtn` that calls
  `window.YatraNative.findFamily()`; until then the app inserts one beside `#sosBtn`.
  Native reads `localStorage` keys `famKey`, `familyCode`, `me`, `device`, `lang`, `shareLoc`, `relay`,
  and family positions from the `locs` store in IndexedDB.

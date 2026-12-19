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
| Anywhere | GPS shared over the internet (family sync) | Distance, compass arrow, Google Maps walking route |

- **iPhone 12 Pro Max:** arrow straight from the UWB chip.
- **iPhone 14 / 14 Pro Max:** Apple does not give UWB direction on these models, so the app uses
  Apple's camera assist. Hold the phone upright and sweep it slowly left and right; the arrow appears
  after a second or two. Distance works right away.
- Both people need the app open for the exact arrow. **Ring their phone** plays a sound on theirs.
- Location sharing over the internet turns on by itself on trip days (13–18 Jan), also when the app is
  closed. To test before, open Find family → ⚙︎ → **Test sharing now**. Needs family sync set up in the
  web app (More → Family sync). Allow location **Always** when iOS asks.

## For developers

- `DarshanYatra.xcodeproj` (Xcode 16+, iOS 16+), no third-party code.
- `Sources/Web` — WKWebView shell, JS bridge (`window.YatraNative`), native `navigator.geolocation`.
- `Sources/Find` — `PeerLink` (MultipeerConnectivity), `UWBLink` (Nearby Interaction),
  `LocationService` (CoreLocation), `FirestoreREST` (writes `families/{code}/locations/{device}`),
  SwiftUI screens.
- Bridge contract with the web app: the page may add its own `#findBtn` that calls
  `window.YatraNative.findFamily()`; until then the app inserts one beside `#sosBtn`.
  Native reads `localStorage` keys `fbConfig`, `familyCode`, `me`, `device`, `lang`.

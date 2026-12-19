import SwiftUI
import CoreLocation
import AudioToolbox

/// Who this phone is, read from the web app's localStorage (family invite link, name, language).
struct Identity: Equatable {
    var device = ""
    var me = ""
    var famKey = ""         // family secret from the invite link (#fam=…)
    var familyCode = ""     // older Firebase-style code, used only as a Bluetooth family tag
    var shareLoc = ""       // "1" on, "0" off, "" not chosen (on by default on trip days)
    var relay = ""
    var lang = "en"
    var hasCloud: Bool { !famKey.isEmpty }
}

/// One family member as this phone sees them, merged from UWB, Bluetooth and the internet.
struct Member: Identifiable, Equatable {
    var id: String { device }
    var device: String
    var name: String
    var connected = false                 // Bluetooth / peer Wi-Fi link up
    var uwb: UWBReading?
    var gps: CLLocationCoordinate2D?
    var gpsAcc: Double = 0
    var gpsAt: Date?
    var gpsSource: Source = .cloud
    var battery: Double?

    enum Source { case peer, cloud }
    enum Tier: Int { case exact = 0, nearby = 1, far = 2, unknown = 3 }

    var uwbFresh: Bool { (uwb?.at.timeIntervalSinceNow ?? -99) > -3 && uwb?.distance != nil }

    var tier: Tier {
        if uwbFresh { return .exact }
        if connected { return .nearby }
        if gps != nil { return .far }
        return .unknown
    }

    static func == (a: Member, b: Member) -> Bool {
        a.device == b.device && a.name == b.name && a.connected == b.connected && a.uwb?.at == b.uwb?.at
            && a.gpsAt == b.gpsAt && a.battery == b.battery
    }
}

struct IncomingPing: Identifiable { let id = UUID(); let device: String; let name: String }

final class FamilyFinder: ObservableObject, PeerLinkDelegate, UWBLinkDelegate {
    static let shared = FamilyFinder()

    @Published var showFinder = false
    @Published var focus: String?
    @Published private(set) var members: [String: Member] = [:]
    @Published private(set) var identity = Identity()
    @Published private(set) var myLocation: CLLocation?
    @Published private(set) var heading: Double?          // degrees from true north
    @Published private(set) var hint: ConvergenceHint = .none
    @Published private(set) var lastUpload: Date?
    @Published var incomingPing: IncomingPing?
    @Published var familyWord: String { didSet { UserDefaults.standard.set(familyWord, forKey: "familyWord"); restartPeers() } }
    @Published var localName: String { didSet { UserDefaults.standard.set(localName, forKey: "localName"); restartPeers() } }

    let capability = UWBCapability.current

    private var peers: PeerLink?
    private var links: [String: UWBLink] = [:]
    private var relay: RelayClient?
    private var cloudTimer: Timer?
    /// Runs JavaScript in the web app and returns its string result (set by WebViewController).
    var webEval: ((String, @escaping (String?) -> Void) -> Void)?
    private var headingToken: UUID?
    private var lastUploadSpot: CLLocation?
    private var uploading = false
    private var active = true

    /// Trip window, India time: 13 Jan 2027 00:00 to 19 Jan 2027 00:00.
    static let tripStart: Date = {
        var c = DateComponents(); c.year = 2027; c.month = 1; c.day = 13
        c.timeZone = TimeZone(identifier: "Asia/Kolkata")
        return Calendar(identifier: .gregorian).date(from: c)!
    }()
    static let tripEnd = tripStart.addingTimeInterval(6 * 86_400)

    var onTripDays: Bool { (Self.tripStart...Self.tripEnd).contains(Date()) }
    /// Explicit "off" in the web app wins; otherwise on during trip days, or when switched on.
    var sharing: Bool {
        guard identity.hasCloud, identity.shareLoc != "0" else { return false }
        return onTripDays || identity.shareLoc == "1"
    }
    var displayName: String { identity.me.isEmpty ? localName : identity.me }

    private init() {
        let d = UserDefaults.standard
        familyWord = d.string(forKey: "familyWord") ?? ""
        localName = d.string(forKey: "localName") ?? ""
        UIDevice.current.isBatteryMonitoringEnabled = true
        let saved = d.dictionary(forKey: "identity")
        DispatchQueue.main.async {
            if let saved { self.updateIdentity(from: saved) }
            self.updateSharing()
        }
    }

    // MARK: Identity from the web page

    func updateIdentity(from body: [String: Any]) {
        var id = identity
        func s(_ k: String) -> String { (body[k] as? String) ?? "" }
        if !s("device").isEmpty { id.device = s("device") }
        id.me = s("me")
        id.famKey = s("famKey")
        id.familyCode = s("familyCode")
        id.shareLoc = s("shareLoc")
        id.relay = s("relay")
        id.lang = s("lang").isEmpty ? "en" : s("lang")
        UserDefaults.standard.set(body.filter { $0.value is String }, forKey: "identity")
        guard id != identity else { return }
        let peersChanged = id.device != identity.device || id.me != identity.me || id.famKey != identity.famKey || id.familyCode != identity.familyCode
        let cloudChanged = id.famKey != identity.famKey || id.relay != identity.relay
        identity = id
        if cloudChanged || (relay == nil && id.hasCloud) { relay = id.hasCloud ? RelayClient(secret: id.famKey, relay: id.relay) : nil }
        if peersChanged { restartPeers() }
        updateSharing()
    }

    private var familyKey: String {
        if !identity.famKey.isEmpty { return identity.famKey }
        return identity.familyCode.isEmpty ? familyWord : identity.familyCode
    }

    // MARK: App lifecycle

    func scenePhaseChanged(_ p: ScenePhase) {
        switch p {
        case .active:
            active = true
            if !links.isEmpty || onTripDays { pushLiveActivity() } else { FinderLiveActivity.shared.end() }
            LocationService.shared.appBecameActive()
            if let p = peers { p.start() } else { restartPeers() }
            updateSharing()
            if showFinder { startFinderServices() }
        case .inactive:
            // Going to the background: the Live Activity must start now, while still allowed.
            if active { startLiveActivityIfUseful() }
        case .background:
            active = false
            startLiveActivityIfUseful()
            peers?.stop()                 // Bluetooth / Wi-Fi discovery only runs while the app is open
            for k in members.keys { members[k]?.connected = false }
            if !FinderLiveActivity.shared.isRunning {
                // No Live Activity (switched off by the person): iOS pauses UWB anyway.
                links.values.forEach { $0.stop() }
                links = [:]
                for k in members.keys { members[k]?.uwb = nil }
            }
            stopFinderServices()
            LocationService.shared.appWentBackground()
            updateSharing()
        default: break
        }
    }

    func open(focus device: String?) {
        Haptics.light()
        focus = device
        showFinder = true
        startFinderServices()
    }

    func close() {
        showFinder = false
        focus = nil
        stopFinderServices()
    }

    func setFocus(_ device: String?) {
        focus = device
        hint = .none
        links.forEach { $0.value.setCameraAssist($0.key == device) }
        LocationService.shared.setPrecise(device != nil)
    }

    private func startFinderServices() {
        LocationService.shared.ensureForegroundUpdates(precise: focus != nil)
        if headingToken == nil {
            headingToken = LocationService.shared.addHeadingListener { [weak self] h in
                let v = h.trueHeading >= 0 ? h.trueHeading : h.magneticHeading
                self?.heading = v
            }
        }
        setFocus(focus)
        refreshCloud()
        cloudTimer?.invalidate()
        cloudTimer = Timer.scheduledTimer(withTimeInterval: 10, repeats: true) { [weak self] _ in self?.refreshCloud() }
    }

    private func stopFinderServices() {
        cloudTimer?.invalidate(); cloudTimer = nil
        if let t = headingToken { LocationService.shared.removeHeadingListener(t); headingToken = nil }
        links.values.forEach { $0.setCameraAssist(false) }
        LocationService.shared.setPrecise(false)
    }

    // MARK: Peers (Bluetooth / Wi-Fi, no internet)

    private func restartPeers() {
        peers?.stop()
        peers = nil
        links.values.forEach { $0.stop() }
        links = [:]
        guard !identity.device.isEmpty, active else { return }
        let p = PeerLink(device: identity.device, name: displayName.isEmpty ? UIDevice.current.name : displayName, familyKey: familyKey)
        p.delegate = self
        peers = p
        p.start()
    }

    func peerConnected(device: String, name: String) {
        var m = members[device] ?? Member(device: device, name: name)
        m.connected = true
        if !name.isEmpty { m.name = name }
        members[device] = m
        // Start UWB with this phone.
        let link = links[device] ?? UWBLink(device: device)
        link.delegate = self
        links[device] = link
        if let token = link.makeToken() {
            peers?.send(PeerMessage(kind: .token, device: identity.device, name: displayName, token: token), to: device)
        }
        sendMyGPS(to: device)
    }

    func peerDisconnected(device: String) {
        // Keep the UWB session: it carries on without Bluetooth (and in the background with the Live Activity).
        members[device]?.connected = false
    }

    func peerReceived(_ msg: PeerMessage) {
        var m = members[msg.device] ?? Member(device: msg.device, name: msg.name)
        if !msg.name.isEmpty { m.name = msg.name }
        m.connected = true
        switch msg.kind {
        case .hello: break
        case .token:
            if let t = msg.token {
                let link = links[msg.device] ?? UWBLink(device: msg.device)
                link.delegate = self
                if links[msg.device] == nil {
                    links[msg.device] = link
                    if let mine = link.makeToken() {
                        peers?.send(PeerMessage(kind: .token, device: identity.device, name: displayName, token: mine), to: msg.device)
                    }
                }
                link.received(peerToken: t)
                link.setCameraAssist(focus == msg.device)
            }
        case .gps:
            if let lat = msg.lat, let lng = msg.lng {
                m.gps = CLLocationCoordinate2D(latitude: lat, longitude: lng)
                m.gpsAcc = msg.acc ?? 20
                m.gpsAt = Date()
                m.gpsSource = .peer
            }
            if let b = msg.battery { m.battery = b }
        case .ping:
            AudioServicesPlayAlertSound(SystemSoundID(1005))
            AudioServicesPlayAlertSound(kSystemSoundID_Vibrate)
            Haptics.warning()
            incomingPing = IncomingPing(device: msg.device, name: msg.name)
            peers?.send(PeerMessage(kind: .pingAck, device: identity.device, name: displayName), to: msg.device)
        case .pingAck:
            Haptics.success()
        }
        members[msg.device] = m
    }

    func ring(_ device: String) {
        Haptics.light()
        peers?.send(PeerMessage(kind: .ping, device: identity.device, name: displayName), to: device)
    }

    private func sendMyGPS(to device: String? = nil) {
        guard let l = myLocation, -l.timestamp.timeIntervalSinceNow < 120 else { return }
        peers?.send(PeerMessage(kind: .gps, device: identity.device, name: displayName,
                                lat: l.coordinate.latitude, lng: l.coordinate.longitude, acc: l.horizontalAccuracy,
                                battery: batteryLevel), to: device)
    }

    private var batteryLevel: Double? {
        let b = UIDevice.current.batteryLevel
        return b < 0 ? nil : Double(b)
    }

    // MARK: UWB

    func uwb(_ link: UWBLink, reading: UWBReading) {
        guard var m = members[link.device] else { return }
        var r = reading
        // Keep the last direction for a moment so the arrow doesn't flicker when a reading lacks it.
        if r.azimuth == nil, let old = m.uwb, old.azimuth != nil, -old.at.timeIntervalSinceNow < 1.5 { r.azimuth = old.azimuth }
        m.uwb = r
        members[link.device] = m
        pushLiveActivity()
    }

    func uwb(_ link: UWBLink, hint: ConvergenceHint) {
        if link.device == focus, self.hint != hint { self.hint = hint }
    }

    func uwbNeedsTokenResend(_ link: UWBLink, token: Data) {
        peers?.send(PeerMessage(kind: .token, device: identity.device, name: displayName, token: token), to: link.device)
    }

    func uwbLost(_ link: UWBLink) {
        // The other phone ended its session (app closed). A new one starts when they meet again.
        members[link.device]?.uwb = nil
        links.removeValue(forKey: link.device)?.stop()
        pushLiveActivity()
    }

    // MARK: Lock Screen Live Activity

    private var liveState: FinderAttributes.ContentState {
        let near = members.values.filter { $0.uwbFresh }.min { ($0.uwb?.distance ?? 999) < ($1.uwb?.distance ?? 999) }
        return FinderAttributes.ContentState(
            nearest: near?.name ?? "",
            distance: near?.uwb?.distance.map(Double.init) ?? -1,
            exact: near != nil,
            count: links.count,
            gujarati: identity.lang == "gu")
    }

    /// Worth showing when family phones are linked by UWB, or on trip days.
    private func startLiveActivityIfUseful() {
        guard !links.isEmpty || onTripDays else { return }
        FinderLiveActivity.shared.start(liveState)
    }

    private func pushLiveActivity() { FinderLiveActivity.shared.update(liveState) }

    // MARK: Location + internet sharing

    func myLocationChanged(_ l: CLLocation) {
        myLocation = l
        if active { sendMyGPS() }
        uploadIfNeeded(l)
    }

    func locationAuthChanged() { objectWillChange.send() }

    private func updateSharing() {
        LocationService.shared.setBackgroundSharing(sharing)
        if sharing, let l = LocationService.shared.last { uploadIfNeeded(l, force: true) }
    }

    /// Background only (the open web app shares by itself). The relay allows ~250 messages a day per
    /// phone, shared with the web app, so: at most every 8 min when moving 150 m+, a 30 min heartbeat,
    /// and 90 a day.
    private func uploadIfNeeded(_ l: CLLocation, force: Bool = false) {
        guard sharing, !active, let relay, !uploading, l.horizontalAccuracy <= 200 else { return }
        let d = UserDefaults.standard
        let today = Calendar.current.startOfDay(for: Date()).timeIntervalSince1970
        if d.double(forKey: "relayDay") != today { d.set(today, forKey: "relayDay"); d.set(0, forKey: "relayCount") }
        guard d.integer(forKey: "relayCount") < 90 else { return }
        if !force, let last = lastUpload {
            let gap = -last.timeIntervalSinceNow
            let moved = lastUploadSpot.map { $0.distance(from: l) } ?? .infinity
            if !(gap >= 8 * 60 && moved >= 150) && gap < 30 * 60 { return }
        }
        uploading = true
        let id = identity, name = displayName, battery = batteryLevel
        let bg = UIApplication.shared.beginBackgroundTask(withName: "share-location", expirationHandler: nil)
        Task {
            let ok = await relay.postLocation(device: id.device, name: name, lat: l.coordinate.latitude, lng: l.coordinate.longitude,
                                              acc: l.horizontalAccuracy, battery: battery, mode: "background")
            await MainActor.run {
                if ok {
                    self.lastUpload = Date(); self.lastUploadSpot = l
                    d.set(d.integer(forKey: "relayCount") + 1, forKey: "relayCount")
                }
                self.uploading = false
                UIApplication.shared.endBackgroundTask(bg)
            }
        }
    }

    /// Family positions come from the web app's synced "locs" rows (IndexedDB), refreshed while open.
    func refreshCloud() {
        guard let webEval else { return }
        let me = identity.device
        webEval(Self.readLocsJS) { [weak self] json in
            guard let self, let json, let data = json.data(using: .utf8),
                  let obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else { return }
            // Everyone who joined the family with a name (rows starting "n-" are typed-in payers, no phone).
            for r in obj["members"] as? [[String: Any]] ?? [] {
                guard let dev = r["id"] as? String, dev != me, !dev.hasPrefix("n-"),
                      let name = r["name"] as? String, !name.isEmpty else { continue }
                if self.members[dev] == nil { self.members[dev] = Member(device: dev, name: name) }
                else if !(self.members[dev]!.connected) && self.members[dev]!.name != name { self.members[dev]!.name = name }
            }
            for r in obj["locs"] as? [[String: Any]] ?? [] {
                guard let dev = r["id"] as? String, dev != me,
                      let lat = (r["lat"] as? NSNumber)?.doubleValue, let lng = (r["lng"] as? NSNumber)?.doubleValue else { continue }
                let name = r["name"] as? String ?? ""
                let at = Date(timeIntervalSince1970: ((r["at"] as? NSNumber)?.doubleValue ?? 0) / 1000)
                guard -at.timeIntervalSinceNow < 12 * 3600 else { continue }
                var m = self.members[dev] ?? Member(device: dev, name: name)
                if !name.isEmpty && !m.connected { m.name = name }
                // A live Bluetooth fix beats an older internet one.
                let peerFresh = m.gpsSource == .peer && (m.gpsAt?.timeIntervalSinceNow ?? -999) > -60
                if !peerFresh && at > (m.gpsAt ?? .distantPast) {
                    m.gps = CLLocationCoordinate2D(latitude: lat, longitude: lng)
                    m.gpsAcc = (r["acc"] as? NSNumber)?.doubleValue ?? 30
                    m.gpsAt = at
                    m.gpsSource = .cloud
                }
                if let b = (r["battery"] as? NSNumber)?.doubleValue { m.battery = b }
                if self.members[dev] != m { self.members[dev] = m }
            }
        }
    }

    /// Returns {"locs": [...], "members": [...]} from the web app's IndexedDB (read-only).
    private static let readLocsJS = """
    const db = await new Promise((res, rej) => { const r = indexedDB.open("yatra-local"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = name => new Promise((res, rej) => {
      if (!db.objectStoreNames.contains(name)) return res([]);
      const q = db.transaction(name).objectStore(name).getAll(); q.onsuccess = () => res(q.result.filter(r => !r._del)); q.onerror = () => rej(q.error);
    });
    try { return JSON.stringify({ locs: await all("locs"), members: await all("members") }); } finally { db.close(); }
    """

    /// Turns sharing on/off in the web app too, so there is one switch for both.
    func setSharing(_ on: Bool) {
        Haptics.tick()
        webEval?("localStorage.setItem('shareLoc', '\(on ? "1" : "0")'); if (window.yatraSetShare) window.yatraSetShare(\(on)); return '';") { _ in }
        identity.shareLoc = on ? "1" : "0"
        updateSharing()
    }

    // MARK: Geometry for the screens

    /// Distance in metres and arrow angle in degrees (0 = straight ahead) to a member.
    func pointer(to m: Member) -> (distance: Double?, angle: Double?, exact: Bool) {
        if m.uwbFresh, let u = m.uwb {
            return (u.distance.map(Double.init), u.azimuth.map { Double($0) * 180 / .pi }, true)
        }
        guard let g = m.gps, let me = myLocation else { return (nil, nil, false) }
        let there = CLLocation(latitude: g.latitude, longitude: g.longitude)
        let d = me.distance(from: there)
        guard let h = heading else { return (d, nil, false) }
        return (d, Self.bearing(from: me.coordinate, to: g) - h, false)
    }

    static func bearing(from a: CLLocationCoordinate2D, to b: CLLocationCoordinate2D) -> Double {
        let φ1 = a.latitude * .pi / 180, φ2 = b.latitude * .pi / 180
        let Δλ = (b.longitude - a.longitude) * .pi / 180
        let y = sin(Δλ) * cos(φ2)
        let x = cos(φ1) * sin(φ2) - sin(φ1) * cos(φ2) * cos(Δλ)
        return (atan2(y, x) * 180 / .pi + 360).truncatingRemainder(dividingBy: 360)
    }

    var sortedMembers: [Member] {
        members.values.filter { $0.device != identity.device }.sorted {
            if $0.tier != $1.tier { return $0.tier.rawValue < $1.tier.rawValue }
            return $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending
        }
    }
}

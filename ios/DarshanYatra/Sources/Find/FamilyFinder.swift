import SwiftUI
import CoreLocation
import AudioToolbox

/// Who this phone is, read from the web app (More → Family sync, and the name you set there).
struct Identity: Equatable {
    var device = ""
    var me = ""
    var familyCode = ""
    var apiKey = ""
    var projectId = ""
    var lang = "en"
    var hasCloud: Bool { !apiKey.isEmpty && !projectId.isEmpty && !familyCode.isEmpty }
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
    @Published var testSharing: Bool { didSet { UserDefaults.standard.set(testSharing, forKey: "testSharing"); updateSharing() } }
    @Published var familyWord: String { didSet { UserDefaults.standard.set(familyWord, forKey: "familyWord"); restartPeers() } }
    @Published var localName: String { didSet { UserDefaults.standard.set(localName, forKey: "localName"); restartPeers() } }

    let capability = UWBCapability.current

    private var peers: PeerLink?
    private var links: [String: UWBLink] = [:]
    private var cloud: FirestoreREST?
    private var cloudTimer: Timer?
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
    var sharing: Bool { identity.hasCloud && (onTripDays || testSharing) }
    var displayName: String { identity.me.isEmpty ? localName : identity.me }

    private init() {
        let d = UserDefaults.standard
        testSharing = d.bool(forKey: "testSharing")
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
        id.familyCode = s("familyCode")
        id.lang = s("lang").isEmpty ? "en" : s("lang")
        id.apiKey = ""; id.projectId = ""
        if let cfgText = body["fbConfig"] as? String, let data = cfgText.data(using: .utf8),
           let cfg = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
            id.apiKey = cfg["apiKey"] as? String ?? ""
            id.projectId = cfg["projectId"] as? String ?? ""
        }
        UserDefaults.standard.set(body.filter { $0.value is String }, forKey: "identity")
        guard id != identity else { return }
        let peersChanged = id.device != identity.device || id.me != identity.me || id.familyCode != identity.familyCode
        let cloudChanged = id.apiKey != identity.apiKey || id.projectId != identity.projectId
        identity = id
        if cloudChanged { cloud = id.hasCloud ? FirestoreREST(apiKey: id.apiKey, projectId: id.projectId) : nil }
        if peersChanged { restartPeers() }
        updateSharing()
    }

    private var familyKey: String { identity.familyCode.isEmpty ? familyWord : identity.familyCode }

    // MARK: App lifecycle

    func scenePhaseChanged(_ p: ScenePhase) {
        switch p {
        case .active:
            active = true
            LocationService.shared.appBecameActive()
            if let p = peers { p.start() } else { restartPeers() }
            updateSharing()
            if showFinder { startFinderServices() }
        case .background:
            active = false
            peers?.stop()                 // Bluetooth finding only runs while the app is open
            links.values.forEach { $0.stop() }
            links = [:]
            for k in members.keys { members[k]?.connected = false; members[k]?.uwb = nil }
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
        members[device]?.connected = false
        members[device]?.uwb = nil
        links.removeValue(forKey: device)?.stop()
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
    }

    func uwb(_ link: UWBLink, hint: ConvergenceHint) {
        if link.device == focus, self.hint != hint { self.hint = hint }
    }

    func uwbNeedsTokenResend(_ link: UWBLink, token: Data) {
        peers?.send(PeerMessage(kind: .token, device: identity.device, name: displayName, token: token), to: link.device)
    }

    func uwbLost(_ link: UWBLink) { members[link.device]?.uwb = nil }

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

    private func uploadIfNeeded(_ l: CLLocation, force: Bool = false) {
        guard sharing, let cloud, !uploading, l.horizontalAccuracy <= 200 else { return }
        let minGap: TimeInterval = showFinder ? 8 : (active ? 30 : 60)
        if !force, let last = lastUpload, -last.timeIntervalSinceNow < minGap,
           let spot = lastUploadSpot, spot.distance(from: l) < 50 { return }
        if !force, let last = lastUpload, -last.timeIntervalSinceNow < minGap / 2 { return }
        uploading = true
        let id = identity, name = displayName, battery = batteryLevel
        let mode = active ? "open" : "background"
        let bg = UIApplication.shared.beginBackgroundTask(withName: "share-location", expirationHandler: nil)
        Task {
            do {
                try await cloud.putLocation(family: id.familyCode, device: id.device, name: name,
                                            lat: l.coordinate.latitude, lng: l.coordinate.longitude,
                                            acc: l.horizontalAccuracy, battery: battery, mode: mode)
                await MainActor.run { self.lastUpload = Date(); self.lastUploadSpot = l }
            } catch {
                print("location upload failed", error)
            }
            await MainActor.run {
                self.uploading = false
                UIApplication.shared.endBackgroundTask(bg)
            }
        }
    }

    func refreshCloud() {
        guard let cloud, identity.hasCloud else { return }
        let fam = identity.familyCode, me = identity.device
        Task {
            guard let list = try? await cloud.listLocations(family: fam) else { return }
            await MainActor.run {
                for c in list where c.device != me {
                    var m = self.members[c.device] ?? Member(device: c.device, name: c.name)
                    if !c.name.isEmpty { m.name = c.name }
                    // A live Bluetooth fix beats an older internet one.
                    let peerFresh = m.gpsSource == .peer && (m.gpsAt?.timeIntervalSinceNow ?? -999) > -60
                    if !peerFresh || c.at > (m.gpsAt ?? .distantPast) {
                        m.gps = CLLocationCoordinate2D(latitude: c.lat, longitude: c.lng)
                        m.gpsAcc = c.acc
                        m.gpsAt = c.at
                        m.gpsSource = .cloud
                    }
                    if let b = c.battery { m.battery = b }
                    self.members[c.device] = m
                }
            }
        }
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

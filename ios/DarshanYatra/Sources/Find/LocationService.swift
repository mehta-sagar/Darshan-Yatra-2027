import CoreLocation
import UIKit

/// One CLLocationManager for the whole app: the web map, the finder and background family sharing.
final class LocationService: NSObject, CLLocationManagerDelegate {
    static let shared = LocationService()

    private let manager = CLLocationManager()
    private(set) var last: CLLocation?
    private(set) var heading: CLHeading?
    private var listeners: [UUID: (CLLocation) -> Void] = [:]
    private var headingListeners: [UUID: (CLHeading) -> Void] = [:]
    private var oneShots: [(CLLocation?, Int) -> Void] = []
    private var foregroundWanted = false
    private var backgroundWanted = false
    private var precise = false

    var denied: Bool { [.denied, .restricted].contains(manager.authorizationStatus) }
    var hasAlways: Bool { manager.authorizationStatus == .authorizedAlways }
    var status: CLAuthorizationStatus { manager.authorizationStatus }

    override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBest
        manager.distanceFilter = 5
        manager.activityType = .otherNavigation
        manager.headingFilter = 2
    }

    // MARK: Public API

    func addListener(_ cb: @escaping (CLLocation) -> Void) -> UUID {
        let id = UUID(); listeners[id] = cb; return id
    }
    func removeListener(_ id: UUID) { listeners[id] = nil; reconfigure() }

    func addHeadingListener(_ cb: @escaping (CLHeading) -> Void) -> UUID {
        let id = UUID(); headingListeners[id] = cb
        if CLLocationManager.headingAvailable() { manager.startUpdatingHeading() }
        return id
    }
    func removeHeadingListener(_ id: UUID) {
        headingListeners[id] = nil
        if headingListeners.isEmpty { manager.stopUpdatingHeading() }
    }

    func oneShot(timeout: TimeInterval, _ cb: @escaping (CLLocation?, Int) -> Void) {
        if denied { return cb(nil, 1) }
        oneShots.append(cb)
        ensureForegroundUpdates()
        DispatchQueue.main.asyncAfter(deadline: .now() + max(3, timeout)) { [weak self] in
            guard let self, !self.oneShots.isEmpty else { return }
            let pending = self.oneShots; self.oneShots = []
            pending.forEach { $0(self.last, self.last == nil ? 3 : 0) }
        }
    }

    /// While the app is open: precise updates for the map and finder.
    func ensureForegroundUpdates(precise p: Bool = false) {
        foregroundWanted = true
        if p { precise = true }
        askPermissionIfNeeded()
        reconfigure()
    }

    func setPrecise(_ on: Bool) { precise = on; reconfigure() }

    /// Trip days: keep updating in the background so family can see us.
    func setBackgroundSharing(_ on: Bool) {
        guard backgroundWanted != on else { return }
        backgroundWanted = on
        if on {
            askPermissionIfNeeded(always: true)
            manager.startMonitoringSignificantLocationChanges()   // relaunches the app after a restart
        } else {
            manager.stopMonitoringSignificantLocationChanges()
        }
        reconfigure()
    }

    func appWentBackground() { foregroundWanted = false; precise = false; reconfigure() }
    func appBecameActive() { foregroundWanted = true; reconfigure() }

    // MARK: Internals

    private func askPermissionIfNeeded(always: Bool = false) {
        switch manager.authorizationStatus {
        case .notDetermined:
            manager.requestWhenInUseAuthorization()
        case .authorizedWhenInUse where always:
            manager.requestAlwaysAuthorization()
        default: break
        }
    }

    private func reconfigure() {
        let s = manager.authorizationStatus
        guard s == .authorizedAlways || s == .authorizedWhenInUse else { return }
        let running = foregroundWanted || backgroundWanted
        if !running { manager.stopUpdatingLocation(); return }
        if backgroundWanted && s == .authorizedAlways {
            manager.allowsBackgroundLocationUpdates = true
            manager.pausesLocationUpdatesAutomatically = false
            manager.showsBackgroundLocationIndicator = true
        } else {
            manager.allowsBackgroundLocationUpdates = false
        }
        if precise || foregroundWanted {
            manager.desiredAccuracy = precise ? kCLLocationAccuracyBestForNavigation : kCLLocationAccuracyBest
            manager.distanceFilter = precise ? kCLDistanceFilterNone : 5
        } else {
            // Background on trip days: good enough to find someone, light on battery.
            manager.desiredAccuracy = kCLLocationAccuracyNearestTenMeters
            manager.distanceFilter = 25
        }
        manager.startUpdatingLocation()
    }

    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) {
        if m.authorizationStatus == .authorizedWhenInUse && backgroundWanted { m.requestAlwaysAuthorization() }
        if denied { let p = oneShots; oneShots = []; p.forEach { $0(nil, 1) } }
        reconfigure()
        FamilyFinder.shared.locationAuthChanged()
    }

    func locationManager(_ m: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        guard let l = locations.last, l.horizontalAccuracy >= 0 else { return }
        last = l
        if !oneShots.isEmpty, l.horizontalAccuracy <= 100 { let p = oneShots; oneShots = []; p.forEach { $0(l, 0) } }
        listeners.values.forEach { $0(l) }
        FamilyFinder.shared.myLocationChanged(l)
    }

    func locationManager(_ m: CLLocationManager, didUpdateHeading h: CLHeading) {
        heading = h
        headingListeners.values.forEach { $0(h) }
    }

    func locationManagerShouldDisplayHeadingCalibration(_ m: CLLocationManager) -> Bool { true }

    func locationManager(_ m: CLLocationManager, didFailWithError error: Error) {
        if (error as? CLError)?.code == .denied { let p = oneShots; oneShots = []; p.forEach { $0(nil, 1) } }
    }
}

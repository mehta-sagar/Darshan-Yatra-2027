import Foundation
import NearbyInteraction
import simd

/// What this phone's UWB chip can do. iPhone 11/12/13: distance + direction.
/// iPhone 14: distance; direction needs camera assistance (ARKit), iOS 16+.
enum UWBCapability {
    case direct, cameraAssisted, distanceOnly, none

    static var current: UWBCapability {
        guard NISession.isSupported else { return .none }
        let caps = NISession.deviceCapabilities
        if !caps.supportsPreciseDistanceMeasurement { return .none }
        if caps.supportsDirectionMeasurement { return .direct }
        if #available(iOS 16.0, *), caps.supportsCameraAssistance { return .cameraAssisted }
        return .distanceOnly
    }

    var label: String {
        switch self {
        case .direct: return L.t("uwbDirect")
        case .cameraAssisted: return L.t("uwbCamera")
        case .distanceOnly: return L.t("uwbDistance")
        case .none: return L.t("uwbNone")
        }
    }
}

struct UWBReading {
    var distance: Float?
    /// Radians, 0 = straight ahead, positive = to the right.
    var azimuth: Float?
    var vertical: Vertical = .unknown
    var at = Date()

    enum Vertical { case same, above, below, unknown }
}

enum ConvergenceHint: Equatable { case none, sweep, moreMovement, light }

protocol UWBLinkDelegate: AnyObject {
    func uwb(_ link: UWBLink, reading: UWBReading)
    func uwb(_ link: UWBLink, hint: ConvergenceHint)
    func uwbNeedsTokenResend(_ link: UWBLink, token: Data)
    func uwbLost(_ link: UWBLink)
}

/// One Nearby Interaction session per family phone. Tokens travel over PeerLink.
final class UWBLink: NSObject, NISessionDelegate {
    let device: String
    weak var delegate: UWBLinkDelegate?
    private var session: NISession?
    private var peerToken: NIDiscoveryToken?
    private(set) var cameraAssist = false

    init(device: String) {
        self.device = device
        super.init()
    }

    /// Starts (or restarts) the local session and returns our token to send to the peer.
    func makeToken() -> Data? {
        guard UWBCapability.current != .none else { return nil }
        if session == nil {
            let s = NISession()
            s.delegate = self
            s.delegateQueue = .main
            session = s
        }
        guard let t = session?.discoveryToken else { return nil }
        return try? NSKeyedArchiver.archivedData(withRootObject: t, requiringSecureCoding: true)
    }

    func received(peerToken data: Data) {
        guard let t = try? NSKeyedUnarchiver.unarchivedObject(ofClass: NIDiscoveryToken.self, from: data) else { return }
        peerToken = t
        run()
    }

    /// Camera assistance is only for the person shown on the big arrow (one AR session at a time).
    func setCameraAssist(_ on: Bool) {
        let want = on && UWBCapability.current == .cameraAssisted
        guard want != cameraAssist else { return }
        cameraAssist = want
        run()
    }

    private func run() {
        guard let session, let peerToken else { return }
        let cfg = NINearbyPeerConfiguration(peerToken: peerToken)
        if #available(iOS 16.0, *), NISession.deviceCapabilities.supportsCameraAssistance {
            cfg.isCameraAssistanceEnabled = cameraAssist
        }
        session.run(cfg)
    }

    func stop() {
        session?.invalidate()
        session = nil
        peerToken = nil
    }

    // MARK: NISessionDelegate

    func session(_ session: NISession, didUpdate nearbyObjects: [NINearbyObject]) {
        guard let o = nearbyObjects.first else { return }
        var r = UWBReading(distance: o.distance)
        if let d = o.direction {
            // With camera help the direction is in camera space and can point behind us.
            r.azimuth = cameraAssist ? atan2(d.x, -d.z) : asin(max(-1, min(1, d.x)))
        }
        if #available(iOS 16.0, *) {
            if r.azimuth == nil, let h = o.horizontalAngle { r.azimuth = h }
            switch o.verticalDirectionEstimate {
            case .same: r.vertical = .same
            case .above, .aboveOrBelow where (o.direction?.y ?? 0) > 0.35: r.vertical = .above
            case .below: r.vertical = .below
            default: r.vertical = .unknown
            }
        }
        delegate?.uwb(self, reading: r)
    }

    func session(_ session: NISession, didRemove nearbyObjects: [NINearbyObject], reason: NINearbyObject.RemovalReason) {
        if reason == .timeout { run() } else { delegate?.uwbLost(self) }
    }

    func sessionWasSuspended(_ session: NISession) {}

    func sessionSuspensionEnded(_ session: NISession) { run() }

    func session(_ session: NISession, didInvalidateWith error: Error) {
        // Start over with a fresh session and send the new token to the other phone.
        self.session = nil
        let saved = peerToken
        if let token = makeToken() {
            peerToken = saved
            delegate?.uwbNeedsTokenResend(self, token: token)
            run()
        }
    }

    @available(iOS 16.0, *)
    func session(_ session: NISession, didUpdateAlgorithmConvergence convergence: NIAlgorithmConvergence, for object: NINearbyObject?) {
        switch convergence.status {
        case .converged:
            delegate?.uwb(self, hint: .none)
        case .notConverged(let reasons):
            if reasons.contains(.insufficientLighting) { delegate?.uwb(self, hint: .light) }
            else if reasons.contains(.insufficientHorizontalSweep) || reasons.contains(.insufficientVerticalSweep) { delegate?.uwb(self, hint: .sweep) }
            else { delegate?.uwb(self, hint: .moreMovement) }
        default:
            break
        }
    }
}

import Foundation
import MultipeerConnectivity
import CryptoKit

/// Message sent between family phones over Bluetooth / peer-to-peer Wi-Fi (no internet needed).
struct PeerMessage: Codable {
    enum Kind: String, Codable { case hello, token, gps, ping, pingAck }
    var kind: Kind
    var device: String
    var name: String
    var token: Data? = nil
    var lat: Double? = nil
    var lng: Double? = nil
    var acc: Double? = nil
    var battery: Double? = nil
}

protocol PeerLinkDelegate: AnyObject {
    func peerConnected(device: String, name: String)
    func peerDisconnected(device: String)
    func peerReceived(_ msg: PeerMessage)
}

/// Finds family phones nearby with MultipeerConnectivity and keeps an encrypted session to each.
/// Only phones with the same family tag connect (tag = hash of the family code).
final class PeerLink: NSObject, MCSessionDelegate, MCNearbyServiceAdvertiserDelegate, MCNearbyServiceBrowserDelegate {
    static let service = "yatra-find"

    weak var delegate: PeerLinkDelegate?
    private let device: String
    private let name: String
    private let tag: String
    private let me: MCPeerID
    private let session: MCSession
    private let advertiser: MCNearbyServiceAdvertiser
    private let browser: MCNearbyServiceBrowser
    private var found: [MCPeerID: (device: String, name: String)] = [:]
    private var connected: [MCPeerID: String] = [:]
    private var running = false

    init(device: String, name: String, familyKey: String) {
        self.device = device
        self.name = name
        self.tag = PeerLink.tag(for: familyKey)
        // Peer ids must stay stable per phone, or other phones see duplicates.
        let key = "mcPeer-\(device)"
        let peer: MCPeerID
        if let data = UserDefaults.standard.data(forKey: key),
           let saved = try? NSKeyedUnarchiver.unarchivedObject(ofClass: MCPeerID.self, from: data) {
            peer = saved
        } else {
            peer = MCPeerID(displayName: String(device.prefix(40)))
            if let data = try? NSKeyedArchiver.archivedData(withRootObject: peer, requiringSecureCoding: true) {
                UserDefaults.standard.set(data, forKey: key)
            }
        }
        let familyTag = PeerLink.tag(for: familyKey)
        me = peer
        session = MCSession(peer: peer, securityIdentity: nil, encryptionPreference: .required)
        let info = ["f": familyTag, "d": String(device.prefix(40)), "n": String(name.prefix(40))]
        advertiser = MCNearbyServiceAdvertiser(peer: peer, discoveryInfo: info, serviceType: PeerLink.service)
        browser = MCNearbyServiceBrowser(peer: peer, serviceType: PeerLink.service)
        super.init()
        session.delegate = self
        advertiser.delegate = self
        browser.delegate = self
    }

    static func tag(for key: String) -> String {
        let digest = SHA256.hash(data: Data("darshan-yatra:\(key.lowercased())".utf8))
        return digest.prefix(6).map { String(format: "%02x", $0) }.joined()
    }

    func start() {
        guard !running else { return }
        running = true
        advertiser.startAdvertisingPeer()
        browser.startBrowsingForPeers()
    }

    func stop() {
        guard running else { return }
        running = false
        advertiser.stopAdvertisingPeer()
        browser.stopBrowsingForPeers()
        session.disconnect()
        found = [:]
        let gone = connected.values
        connected = [:]
        gone.forEach { d in DispatchQueue.main.async { self.delegate?.peerDisconnected(device: d) } }
    }

    func send(_ msg: PeerMessage, to device: String? = nil) {
        let peers = connected.filter { device == nil || $0.value == device }.map { $0.key }
        guard !peers.isEmpty, let data = try? JSONEncoder().encode(msg) else { return }
        try? session.send(data, toPeers: peers, with: .reliable)
    }

    var connectedDevices: [String] { Array(connected.values) }

    // MARK: Browser

    func browser(_ browser: MCNearbyServiceBrowser, foundPeer peerID: MCPeerID, withDiscoveryInfo info: [String: String]?) {
        guard let info, info["f"] == tag, let d = info["d"], d != device else { return }
        found[peerID] = (d, info["n"] ?? "")
        invite(peerID)
    }

    func browser(_ browser: MCNearbyServiceBrowser, lostPeer peerID: MCPeerID) { found[peerID] = nil }

    func browser(_ browser: MCNearbyServiceBrowser, didNotStartBrowsingForPeers error: Error) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in
            guard let self, self.running else { return }
            browser.startBrowsingForPeers()
        }
    }

    /// Only the phone with the smaller id invites, so two phones never invite each other at once.
    private func invite(_ peer: MCPeerID) {
        guard running, connected[peer] == nil, let f = found[peer], device < f.device else { return }
        browser.invitePeer(peer, to: session, withContext: Data(tag.utf8), timeout: 15)
    }

    // MARK: Advertiser

    func advertiser(_ advertiser: MCNearbyServiceAdvertiser, didReceiveInvitationFromPeer peerID: MCPeerID, withContext context: Data?, invitationHandler: @escaping (Bool, MCSession?) -> Void) {
        let ok = context.map { String(decoding: $0, as: UTF8.self) == tag } ?? false
        invitationHandler(ok, ok ? session : nil)
    }

    func advertiser(_ advertiser: MCNearbyServiceAdvertiser, didNotStartAdvertisingPeer error: Error) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in
            guard let self, self.running else { return }
            advertiser.startAdvertisingPeer()
        }
    }

    // MARK: Session

    func session(_ session: MCSession, peer peerID: MCPeerID, didChange state: MCSessionState) {
        DispatchQueue.main.async { [self] in
            switch state {
            case .connected:
                send(PeerMessage(kind: .hello, device: device, name: name), toPeer: peerID)
            case .notConnected:
                if let d = connected.removeValue(forKey: peerID) { delegate?.peerDisconnected(device: d) }
                // Retry while the phone is still in range.
                DispatchQueue.main.asyncAfter(deadline: .now() + 2) { [weak self] in self?.invite(peerID) }
            default: break
            }
        }
    }

    private func send(_ msg: PeerMessage, toPeer peer: MCPeerID) {
        guard let data = try? JSONEncoder().encode(msg) else { return }
        try? session.send(data, toPeers: [peer], with: .reliable)
    }

    func session(_ session: MCSession, didReceive data: Data, fromPeer peerID: MCPeerID) {
        guard let msg = try? JSONDecoder().decode(PeerMessage.self, from: data) else { return }
        DispatchQueue.main.async { [self] in
            if msg.kind == .hello {
                let isNew = connected[peerID] == nil
                connected[peerID] = msg.device
                if isNew { delegate?.peerConnected(device: msg.device, name: msg.name) }
            }
            guard connected[peerID] != nil else { return }
            delegate?.peerReceived(msg)
        }
    }

    func session(_ session: MCSession, didReceive stream: InputStream, withName streamName: String, fromPeer peerID: MCPeerID) {}
    func session(_ session: MCSession, didStartReceivingResourceWithName resourceName: String, fromPeer peerID: MCPeerID, with progress: Progress) {}
    func session(_ session: MCSession, didFinishReceivingResourceWithName resourceName: String, fromPeer peerID: MCPeerID, at localURL: URL?, withError error: Error?) {}
    func session(_ session: MCSession, didReceiveCertificate certificate: [Any]?, fromPeer peerID: MCPeerID, certificateHandler: @escaping (Bool) -> Void) {
        certificateHandler(true)
    }
}

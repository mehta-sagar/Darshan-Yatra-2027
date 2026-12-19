import Foundation
import CryptoKit

/// Sends this phone's position to the family through the web app's no-setup sync:
/// an end-to-end encrypted message on the ntfy.sh relay (same format as SyncStore in js/store.js).
/// Used only while the app is in the background; when it is open, the web app shares by itself.
struct RelayClient {
    let topic: String
    let relay: URL
    private let key: SymmetricKey

    /// secret = localStorage famKey (base64url, from the family invite link).
    init?(secret: String, relay: String?) {
        guard let raw = Data(base64URL: secret), !raw.isEmpty else { return nil }
        key = SymmetricKey(data: Data(SHA256.hash(data: raw)))
        let topicHash = SHA256.hash(data: Data("dy27-topic:".utf8) + raw)
        topic = "dy27" + topicHash.prefix(12).map { String(format: "%02x", $0) }.joined()
        let base = (relay?.isEmpty == false ? relay! : "https://ntfy.sh")
        guard let u = URL(string: base) else { return nil }
        self.relay = u
    }

    /// "y0" + base64url(iv ‖ ciphertext ‖ tag), uncompressed (the web app reads z = 0 too).
    func seal(_ msg: [String: Any]) throws -> String {
        let json = try JSONSerialization.data(withJSONObject: msg)
        let box = try AES.GCM.seal(json, using: key, nonce: AES.GCM.Nonce())
        guard let combined = box.combined else { throw CocoaError(.coderInvalidValue) }
        return "y0" + combined.base64URLString
    }

    func postLocation(device: String, name: String, lat: Double, lng: Double, acc: Double, battery: Double?, mode: String) async -> Bool {
        let now = Int64(Date().timeIntervalSince1970 * 1000)
        var row: [String: Any] = [
            "id": device, "name": name.isEmpty ? "Me" : name,
            "lat": (lat * 1e6).rounded() / 1e6, "lng": (lng * 1e6).rounded() / 1e6,
            "acc": Int(acc.rounded()), "at": now, "mode": mode,
            "_t": now, "_by": device,
        ]
        if let battery { row["battery"] = (battery * 100).rounded() / 100 }
        let msg: [String: Any] = ["k": "op", "ops": [["locs", row]], "d": device, "v": 1]
        guard let body = try? seal(msg) else { return false }
        var r = URLRequest(url: relay.appendingPathComponent(topic), timeoutInterval: 20)
        r.httpMethod = "POST"
        r.httpBody = Data(body.utf8)
        do {
            let (_, resp) = try await URLSession.shared.data(for: r)
            return ((resp as? HTTPURLResponse)?.statusCode ?? 0) / 100 == 2
        } catch {
            return false
        }
    }
}

extension Data {
    init?(base64URL s: String) {
        var b = s.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        while b.count % 4 != 0 { b += "=" }
        self.init(base64Encoded: b)
    }
    var base64URLString: String {
        base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }
}

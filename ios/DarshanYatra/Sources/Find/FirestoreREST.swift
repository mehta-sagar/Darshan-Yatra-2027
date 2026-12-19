import Foundation

/// Minimal Firestore + anonymous sign-in over REST, using the same Firebase project the web app is
/// connected to (More → Family sync). No SDK, so it also works from background location wake-ups.
struct CloudLocation {
    var device: String
    var name: String
    var lat: Double
    var lng: Double
    var acc: Double
    var at: Date
    var battery: Double?
}

final class FirestoreREST {
    let apiKey: String
    let projectId: String
    private var idToken: String?
    private var expiry = Date.distantPast
    private let defaults = UserDefaults.standard
    private var refreshKey: String { "fbRefresh-\(projectId)" }

    init(apiKey: String, projectId: String) {
        self.apiKey = apiKey
        self.projectId = projectId
    }

    enum Failure: Error { case http(Int, String), noToken }

    private func request(_ url: URL, method: String = "GET", json: Any? = nil, form: String? = nil, auth: String? = nil) async throws -> [String: Any] {
        var r = URLRequest(url: url, timeoutInterval: 20)
        r.httpMethod = method
        // The web key may be limited to the web app's address; send it so the same key works here.
        r.setValue("https://\(Site.host)/", forHTTPHeaderField: "Referer")
        r.setValue(Bundle.main.bundleIdentifier, forHTTPHeaderField: "X-Ios-Bundle-Identifier")
        if let auth { r.setValue("Bearer \(auth)", forHTTPHeaderField: "Authorization") }
        if let json {
            r.setValue("application/json", forHTTPHeaderField: "Content-Type")
            r.httpBody = try JSONSerialization.data(withJSONObject: json)
        } else if let form {
            r.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
            r.httpBody = form.data(using: .utf8)
        }
        let (data, resp) = try await URLSession.shared.data(for: r)
        let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(code) else { throw Failure.http(code, String(data: data, encoding: .utf8) ?? "") }
        return (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] ?? [:]
    }

    func token() async throws -> String {
        if let idToken, expiry > Date().addingTimeInterval(60) { return idToken }
        if let refresh = defaults.string(forKey: refreshKey) {
            do {
                let url = URL(string: "https://securetoken.googleapis.com/v1/token?key=\(apiKey)")!
                let j = try await request(url, method: "POST", form: "grant_type=refresh_token&refresh_token=\(refresh)")
                if let t = j["id_token"] as? String {
                    store(token: t, refresh: j["refresh_token"] as? String, expiresIn: j["expires_in"])
                    return t
                }
            } catch { /* fall through to a fresh sign-in */ }
        }
        let url = URL(string: "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=\(apiKey)")!
        let j = try await request(url, method: "POST", json: ["returnSecureToken": true])
        guard let t = j["idToken"] as? String else { throw Failure.noToken }
        store(token: t, refresh: j["refreshToken"] as? String, expiresIn: j["expiresIn"])
        return t
    }

    private func store(token: String, refresh: String?, expiresIn: Any?) {
        idToken = token
        let secs = Double("\(expiresIn ?? "3600")") ?? 3600
        expiry = Date().addingTimeInterval(secs)
        if let refresh { defaults.set(refresh, forKey: refreshKey) }
    }

    private func docsURL(_ parts: [String]) -> URL {
        var allowed = CharacterSet.urlPathAllowed
        allowed.remove(charactersIn: "/")
        let path = parts.map { $0.addingPercentEncoding(withAllowedCharacters: allowed) ?? $0 }.joined(separator: "/")
        return URL(string: "https://firestore.googleapis.com/v1/projects/\(projectId)/databases/(default)/documents/\(path)")!
    }

    func putLocation(family: String, device: String, name: String, lat: Double, lng: Double, acc: Double, battery: Double?, mode: String) async throws {
        var fields: [String: Any] = [
            "name": ["stringValue": name],
            "lat": ["doubleValue": lat],
            "lng": ["doubleValue": lng],
            "acc": ["doubleValue": acc],
            "at": ["integerValue": String(Int64(Date().timeIntervalSince1970 * 1000))],
            "mode": ["stringValue": mode],
            "platform": ["stringValue": "ios"],
        ]
        if let battery { fields["battery"] = ["doubleValue": battery] }
        let t = try await token()
        _ = try await request(docsURL(["families", family, "locations", device]), method: "PATCH", json: ["fields": fields], auth: t)
    }

    func listLocations(family: String) async throws -> [CloudLocation] {
        let t = try await token()
        var comps = URLComponents(url: docsURL(["families", family, "locations"]), resolvingAgainstBaseURL: false)!
        comps.queryItems = [URLQueryItem(name: "pageSize", value: "50")]
        let j = try await request(comps.url!, auth: t)
        let docs = j["documents"] as? [[String: Any]] ?? []
        return docs.compactMap { d in
            guard let name = d["name"] as? String, let f = d["fields"] as? [String: Any] else { return nil }
            func num(_ k: String) -> Double? {
                guard let v = f[k] as? [String: Any] else { return nil }
                if let x = v["doubleValue"] as? Double { return x }
                if let s = v["integerValue"] as? String { return Double(s) }
                if let x = v["integerValue"] as? Double { return x }
                return nil
            }
            guard let lat = num("lat"), let lng = num("lng") else { return nil }
            let device = String(name.split(separator: "/").last ?? "")
            let who = (f["name"] as? [String: Any])?["stringValue"] as? String ?? "?"
            let at = Date(timeIntervalSince1970: (num("at") ?? 0) / 1000)
            return CloudLocation(device: device, name: who, lat: lat, lng: lng, acc: num("acc") ?? 50, at: at, battery: num("battery"))
        }
    }
}

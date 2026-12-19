import ActivityKit
import Foundation

/// Live Activity that keeps family finding (UWB) running while the app is in the background,
/// and shows the nearest family member on the Lock Screen / Dynamic Island.
struct FinderAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var nearest: String      // name of the closest family member, "" if none in range
        var distance: Double     // metres, -1 if unknown
        var exact: Bool          // true = UWB reading
        var count: Int           // family phones linked right now
        var gujarati: Bool
    }
    var started: Date
}

enum FinderText {
    static func title(_ gu: Bool) -> String { gu ? "પરિવાર શોધક ચાલુ" : "Family finder on" }
    static func waiting(_ gu: Bool) -> String { gu ? "નજીકમાં કોઈ નથી" : "No one in range" }
    static func linked(_ n: Int, _ gu: Bool) -> String { gu ? "\(n) ફોન જોડાયેલા" : (n == 1 ? "1 phone linked" : "\(n) phones linked") }

    static func distance(_ m: Double) -> String {
        if m < 0 { return "—" }
        if m < 10 { return String(format: "%.1f m", m) }
        if m < 1000 { return "\(Int(m.rounded())) m" }
        return String(format: "%.1f km", m / 1000)
    }
}

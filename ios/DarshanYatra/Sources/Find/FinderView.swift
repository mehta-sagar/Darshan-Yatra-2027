import SwiftUI
import CoreLocation

/// The big arrow screen for one person, like Find My's precision finding.
struct FinderView: View {
    @EnvironmentObject var family: FamilyFinder
    let device: String
    @State private var now = Date()
    @State private var lastPulse = Date.distantPast
    @State private var rang = false
    private let clock = Timer.publish(every: 0.25, on: .main, in: .common).autoconnect()

    private var member: Member? { family.members[device] }

    var body: some View {
        let _ = now   // re-evaluate freshness 4× a second
        let m = member ?? Member(device: device, name: "…")
        let p = family.pointer(to: m)
        let close = p.exact ? (p.distance ?? 99) : 99
        let warmth = max(0, min(1, 1 - close / 10))    // 0 far … 1 touching

        ZStack {
            LinearGradient(colors: [Theme.saffron.mix(Theme.green, warmth), Theme.gold.mix(Theme.green, warmth * 0.8)],
                           startPoint: .top, endPoint: .bottom)
                .ignoresSafeArea()
                .animation(.easeInOut(duration: 0.6), value: warmth)

            VStack(spacing: 0) {
                header(m)
                Spacer(minLength: 12)
                pointerView(m, p)
                    .frame(height: 300)
                Spacer(minLength: 12)
                distanceText(p)
                hints(m, p)
                    .padding(.top, 12)
                Spacer(minLength: 16)
                actions(m)
            }
            .padding(.horizontal, 24)
            .padding(.bottom, 16)
        }
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(.hidden, for: .navigationBar)
        .toolbarColorScheme(.dark, for: .navigationBar)
        .onAppear { family.setFocus(device) }
        .onReceive(clock) { t in
            now = t
            // Haptic heartbeat that speeds up as you get closer (exact range only).
            guard p.exact, let d = p.distance else { return }
            let gap = max(0.25, min(2.0, d / 3))
            if t.timeIntervalSince(lastPulse) >= gap {
                lastPulse = t
                Haptics.pulse(CGFloat(1 - min(d, 10) / 10))
            }
        }
    }

    // MARK: Parts

    private func header(_ m: Member) -> some View {
        VStack(spacing: 8) {
            Avatar(name: m.name, size: 56)
            Text(m.name).font(.title2.weight(.bold)).foregroundColor(.white)
            HStack(spacing: 6) {
                Image(systemName: icon(m.tier))
                Text(sourceLine(m))
            }
            .font(.footnote.weight(.semibold))
            .foregroundColor(.white.opacity(0.9))
            .padding(.horizontal, 12).padding(.vertical, 6)
            .background(Capsule().fill(.white.opacity(0.18)))
        }
        .padding(.top, 4)
    }

    @ViewBuilder
    private func pointerView(_ m: Member, _ p: (distance: Double?, angle: Double?, exact: Bool)) -> some View {
        if let a = p.angle {
            ZStack {
                Circle().stroke(.white.opacity(0.18), lineWidth: 2).frame(width: 280, height: 280)
                Circle().fill(.white.opacity(0.08)).frame(width: 220, height: 220)
                SmoothArrow(angle: a, size: 170, color: .white)
                    .shadow(color: .black.opacity(0.25), radius: 16, y: 8)
            }
            .transition(.scale.combined(with: .opacity))
        } else {
            SearchingRings(fast: p.exact)
                .transition(.opacity)
        }
    }

    private func distanceText(_ p: (distance: Double?, angle: Double?, exact: Bool)) -> some View {
        Group {
            if let d = p.distance {
                if p.exact && d < 0.6 {
                    Text(L.t("veryClose"))
                } else {
                    Text(formatDistance(d))
                }
            } else {
                Text("—")
            }
        }
        .font(.system(size: 64, weight: .heavy, design: .rounded))
        .monospacedDigit()
        .foregroundColor(.white)
        .minimumScaleFactor(0.5)
        .lineLimit(1)
        .animation(.spring(response: 0.3, dampingFraction: 0.8), value: p.distance ?? -1)
    }

    @ViewBuilder
    private func hints(_ m: Member, _ p: (distance: Double?, angle: Double?, exact: Bool)) -> some View {
        VStack(spacing: 8) {
            if p.exact {
                if p.angle == nil || family.hint != .none {
                    hintRow("iphone.gen3.radiowaves.left.and.right", hintText)
                }
                if let v = m.uwb?.vertical, v == .above || v == .below {
                    hintRow(v == .above ? "arrow.up.to.line" : "arrow.down.to.line", L.t(v == .above ? "above" : "below"))
                }
            } else if p.angle != nil {
                hintRow("location.north.circle", L.t("flat"))
                if m.gpsAcc > 0 { hintRow("scope", "\(L.t("gpsAcc"))\(Int(m.gpsAcc)) m") }
                hintRow("dot.radiowaves.left.and.right", L.t("openToo"))
            } else if m.tier == .unknown || m.tier == .nearby {
                hintRow("dot.radiowaves.left.and.right", L.t("openToo"))
            }
        }
        .animation(.easeInOut(duration: 0.25), value: family.hint)
    }

    private var hintText: String {
        switch family.hint {
        case .light: return L.t("light")
        case .moreMovement: return L.t("sweepMore")
        default: return L.t("sweep")
        }
    }

    private func hintRow(_ symbol: String, _ text: String) -> some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: symbol).font(.body.weight(.semibold)).frame(width: 22)
            Text(text).font(.subheadline.weight(.medium)).fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 0)
        }
        .foregroundColor(.white)
        .padding(.horizontal, 14).padding(.vertical, 10)
        .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(.black.opacity(0.14)))
    }

    private func actions(_ m: Member) -> some View {
        HStack(spacing: 12) {
            if m.connected {
                Button {
                    family.ring(device)
                    rang = true
                    DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) { rang = false }
                } label: {
                    Label(L.t(rang ? "rang" : "ring"), systemImage: "bell.and.waves.left.and.right.fill")
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(GlassButton())
            }
            if let g = m.gps {
                Button {
                    Haptics.light()
                    let u = URL(string: "https://www.google.com/maps/dir/?api=1&destination=\(g.latitude),\(g.longitude)&travelmode=walking")!
                    UIApplication.shared.open(u)
                } label: {
                    Label(L.t("maps"), systemImage: "map.fill").frame(maxWidth: .infinity)
                }
                .buttonStyle(GlassButton())
            }
        }
    }

    private func icon(_ t: Member.Tier) -> String {
        switch t {
        case .exact: return "scope"
        case .nearby: return "antenna.radiowaves.left.and.right"
        case .far: return "globe.asia.australia.fill"
        case .unknown: return "magnifyingglass"
        }
    }

    private func sourceLine(_ m: Member) -> String {
        switch m.tier {
        case .exact: return "\(L.t("exact")) · \(L.t("uwb"))"
        case .nearby: return "\(L.t("nearby")) · \(L.t("bluetooth"))"
        case .far: return "\(L.t("far")) · \(m.gpsAt.map(relative) ?? "")"
        case .unknown: return L.t("notFound")
        }
    }
}

/// Soft radar rings while waiting for a direction.
private struct SearchingRings: View {
    var fast: Bool
    @State private var go = false
    var body: some View {
        ZStack {
            ForEach(0..<4) { i in
                Circle().stroke(.white.opacity(0.5), lineWidth: 2)
                    .frame(width: 90, height: 90)
                    .scaleEffect(go ? 3.1 : 0.7)
                    .opacity(go ? 0 : 0.9)
                    .animation(.easeOut(duration: fast ? 1.6 : 2.8).repeatForever(autoreverses: false).delay(Double(i) * (fast ? 0.4 : 0.7)), value: go)
            }
            Circle().fill(.white).frame(width: 22, height: 22).shadow(color: .white.opacity(0.8), radius: 12)
        }
        .onAppear { go = true }
    }
}

struct GlassButton: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline)
            .foregroundColor(Theme.ink)
            .padding(.vertical, 16)
            .background(RoundedRectangle(cornerRadius: 18, style: .continuous).fill(.white.opacity(configuration.isPressed ? 0.75 : 0.95)))
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.spring(response: 0.25, dampingFraction: 0.7), value: configuration.isPressed)
    }
}

extension Color {
    /// Blend two colours (t = 0 → self, 1 → other).
    func mix(_ other: Color, _ t: Double) -> Color {
        let a = UIColor(self), b = UIColor(other)
        var r1: CGFloat = 0, g1: CGFloat = 0, b1: CGFloat = 0, a1: CGFloat = 0
        var r2: CGFloat = 0, g2: CGFloat = 0, b2: CGFloat = 0, a2: CGFloat = 0
        a.getRed(&r1, green: &g1, blue: &b1, alpha: &a1)
        b.getRed(&r2, green: &g2, blue: &b2, alpha: &a2)
        let k = CGFloat(max(0, min(1, t)))
        return Color(red: Double(r1 + (r2 - r1) * k), green: Double(g1 + (g2 - g1) * k), blue: Double(b1 + (b2 - b1) * k))
    }
}

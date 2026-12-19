import SwiftUI
import CoreLocation

/// Native "Find family" screen, opened from the 👪 button beside SOS in the web app.
struct FindFamilyView: View {
    @EnvironmentObject var family: FamilyFinder
    @State private var path: [String] = []
    @State private var showSettings = false
    @State private var tick = Date()
    private let clock = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    var body: some View {
        NavigationStack(path: $path) {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    let _ = tick   // re-check "exact" / "last seen" every second
                    SharingPill()
                    if LocationService.shared.denied { LocationOffCard() }
                    let list = family.sortedMembers
                    if list.isEmpty {
                        EmptyFamilyCard()
                    } else {
                        ForEach(list) { m in
                            NavigationLink(value: m.device) { MemberRow(member: m) }
                                .buttonStyle(PressableStyle())
                        }
                    }
                    PhoneFooter()
                }
                .padding(.horizontal, 16)
                .padding(.top, 4)
                .padding(.bottom, 32)
                .animation(.spring(response: 0.45, dampingFraction: 0.85), value: family.sortedMembers.map(\.device))
            }
            .background(Backdrop().ignoresSafeArea())
            .navigationTitle(L.t("findFamily"))
            .toolbar {
                ToolbarItem(placement: .navigationBarLeading) {
                    Button { Haptics.light(); showSettings = true } label: { Image(systemName: "gearshape.fill") }
                        .accessibilityLabel(L.t("settings"))
                }
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button { Haptics.light(); family.close() } label: {
                        Image(systemName: "xmark.circle.fill").symbolRenderingMode(.hierarchical).font(.title2)
                    }
                    .accessibilityLabel(L.t("close"))
                }
            }
            .navigationDestination(for: String.self) { device in
                FinderView(device: device)
            }
        }
        .tint(Theme.saffron)
        .sheet(isPresented: $showSettings) { FinderSettingsView().environmentObject(family) }
        .onAppear {
            UIApplication.shared.isIdleTimerDisabled = true
            if let f = family.focus, path.isEmpty { path = [f] }
        }
        .onDisappear { UIApplication.shared.isIdleTimerDisabled = false }
        .onChange(of: path) { p in family.setFocus(p.last) }
        .onChange(of: family.focus) { f in if let f, path.last != f { path = [f] } }
        .onReceive(clock) { tick = $0 }
    }
}

// MARK: - Pieces

private struct Backdrop: View {
    var body: some View {
        LinearGradient(colors: [Theme.saffron.opacity(0.14), Theme.cream, Theme.cream], startPoint: .top, endPoint: .bottom)
    }
}

struct PressableStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.spring(response: 0.25, dampingFraction: 0.7), value: configuration.isPressed)
    }
}

private struct SharingPill: View {
    @EnvironmentObject var family: FamilyFinder
    var body: some View {
        let on = family.sharing
        HStack(spacing: 8) {
            Circle().fill(on ? Theme.green : Color.gray.opacity(0.6)).frame(width: 8, height: 8)
                .overlay(Circle().stroke((on ? Theme.green : .clear).opacity(0.35), lineWidth: 6).scaleEffect(1.6))
            Text(family.identity.hasCloud ? L.t(on ? "sharingOn" : "sharingOff") : L.t("noSync"))
                .font(.footnote.weight(.medium))
                .foregroundColor(Theme.ink.opacity(0.8))
                .fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 0)
            if let t = family.lastUpload, on {
                Text(relative(t)).font(.caption).foregroundColor(Theme.muted)
            }
        }
        .padding(.horizontal, 14).padding(.vertical, 10)
        .background(.ultraThinMaterial, in: Capsule())
    }
}

private struct LocationOffCard: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Label(L.t("locationOff"), systemImage: "location.slash.fill")
                .font(.subheadline.weight(.semibold)).foregroundColor(.red)
            Button(L.t("openSettings")) {
                if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) }
            }
            .buttonStyle(.borderedProminent)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: 20, style: .continuous).fill(Theme.card))
    }
}

private struct EmptyFamilyCard: View {
    @State private var pulse = false
    var body: some View {
        VStack(spacing: 14) {
            ZStack {
                ForEach(0..<3) { i in
                    Circle().stroke(Theme.saffron.opacity(0.35), lineWidth: 2)
                        .frame(width: 70, height: 70)
                        .scaleEffect(pulse ? 2.2 : 0.8)
                        .opacity(pulse ? 0 : 0.9)
                        .animation(.easeOut(duration: 2.4).repeatForever(autoreverses: false).delay(Double(i) * 0.8), value: pulse)
                }
                Image(systemName: "person.2.fill")
                    .font(.system(size: 30, weight: .semibold))
                    .foregroundStyle(.white)
                    .frame(width: 70, height: 70)
                    .background(Circle().fill(LinearGradient(colors: [Theme.saffron, Theme.gold], startPoint: .topLeading, endPoint: .bottomTrailing)))
            }
            .frame(height: 150)
            Text(L.t("noOne")).font(.title3.weight(.bold)).foregroundColor(Theme.ink)
            Text(L.t("noOneBody")).font(.subheadline).foregroundColor(Theme.muted).multilineTextAlignment(.center)
        }
        .padding(24)
        .frame(maxWidth: .infinity)
        .background(RoundedRectangle(cornerRadius: 24, style: .continuous).fill(Theme.card).shadow(color: .black.opacity(0.05), radius: 12, y: 4))
        .onAppear { pulse = true }
    }
}

private struct PhoneFooter: View {
    @EnvironmentObject var family: FamilyFinder
    var body: some View {
        HStack(spacing: 8) {
            Image(systemName: "iphone.radiowaves.left.and.right")
            Text("\(L.t("thisPhone")): \(family.capability.label)")
        }
        .font(.caption)
        .foregroundColor(Theme.muted)
        .frame(maxWidth: .infinity)
        .padding(.top, 8)
    }
}

struct Avatar: View {
    let name: String
    var size: CGFloat = 48
    var body: some View {
        Text(String(name.trimmingCharacters(in: .whitespaces).first ?? "?").uppercased())
            .font(.system(size: size * 0.42, weight: .bold, design: .rounded))
            .foregroundColor(.white)
            .frame(width: size, height: size)
            .background(Circle().fill(LinearGradient(colors: [Theme.saffron, Theme.gold], startPoint: .topLeading, endPoint: .bottomTrailing)))
            .overlay(Circle().stroke(.white, lineWidth: 2))
            .shadow(color: Theme.saffron.opacity(0.3), radius: 6, y: 3)
    }
}

private struct MemberRow: View {
    @EnvironmentObject var family: FamilyFinder
    let member: Member

    var body: some View {
        let p = family.pointer(to: member)
        HStack(spacing: 14) {
            Avatar(name: member.name)
            VStack(alignment: .leading, spacing: 4) {
                Text(member.name).font(.headline).foregroundColor(Theme.ink).lineLimit(1)
                HStack(spacing: 6) {
                    TierChip(tier: member.tier)
                    Text(subtitle).font(.caption).foregroundColor(Theme.muted).lineLimit(1)
                }
            }
            Spacer(minLength: 8)
            VStack(alignment: .trailing, spacing: 4) {
                if let d = p.distance {
                    Text(formatDistance(d)).font(.system(.title3, design: .rounded).weight(.bold)).monospacedDigit().foregroundColor(Theme.ink)
                }
                if let a = p.angle {
                    SmoothArrow(angle: a, size: 22, color: tierColor(member.tier))
                }
            }
            Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundColor(Theme.muted.opacity(0.6))
        }
        .padding(14)
        .background(RoundedRectangle(cornerRadius: 20, style: .continuous).fill(Theme.card).shadow(color: .black.opacity(0.05), radius: 10, y: 3))
        .contentShape(Rectangle())
    }

    private var subtitle: String {
        var bits: [String] = []
        switch member.tier {
        case .exact: bits.append(L.t("uwb"))
        case .nearby: bits.append(L.t("bluetooth"))
        case .far: if let t = member.gpsAt { bits.append(relative(t)) }
        case .unknown: break
        }
        if let b = member.battery { bits.append("🔋\(Int(b * 100))%") }
        return bits.joined(separator: " · ")
    }
}

struct TierChip: View {
    let tier: Member.Tier
    var body: some View {
        Text(tierLabel(tier))
            .font(.caption2.weight(.bold))
            .padding(.horizontal, 8).padding(.vertical, 3)
            .foregroundColor(tierColor(tier))
            .background(Capsule().fill(tierColor(tier).opacity(0.12)))
    }
}

/// Arrow that always turns the short way round, with a spring.
struct SmoothArrow: View {
    let angle: Double
    var size: CGFloat
    var color: Color
    @State private var shown: Double = 0
    @State private var ready = false

    var body: some View {
        ArrowShape()
            .fill(color)
            .frame(width: size * 0.8, height: size)
            .rotationEffect(.degrees(shown))
            .onAppear { shown = angle; ready = true }
            .onChange(of: angle) { t in
                var d = (t - shown).truncatingRemainder(dividingBy: 360)
                if d > 180 { d -= 360 } else if d < -180 { d += 360 }
                withAnimation(.interpolatingSpring(stiffness: 140, damping: 20)) { shown += d }
            }
    }
}

/// Rounded "location" arrow, pointing up.
struct ArrowShape: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        let w = r.width, h = r.height
        p.move(to: CGPoint(x: r.midX, y: r.minY))
        p.addQuadCurve(to: CGPoint(x: r.minX + w * 0.04, y: r.minY + h * 0.92), control: CGPoint(x: r.minX + w * 0.2, y: r.minY + h * 0.45))
        p.addQuadCurve(to: CGPoint(x: r.minX + w * 0.16, y: r.maxY), control: CGPoint(x: r.minX, y: r.maxY))
        p.addQuadCurve(to: CGPoint(x: r.maxX - w * 0.16, y: r.maxY), control: CGPoint(x: r.midX, y: r.minY + h * 0.68))
        p.addQuadCurve(to: CGPoint(x: r.maxX - w * 0.04, y: r.minY + h * 0.92), control: CGPoint(x: r.maxX, y: r.maxY))
        p.addQuadCurve(to: CGPoint(x: r.midX, y: r.minY), control: CGPoint(x: r.maxX - w * 0.2, y: r.minY + h * 0.45))
        p.closeSubpath()
        return p
    }
}

// MARK: - Formatting helpers

func formatDistance(_ m: Double) -> String {
    if m < 10 { return String(format: "%.1f m", m) }
    if m < 1000 { return "\(Int(m.rounded())) m" }
    return String(format: "%.1f km", m / 1000)
}

func relative(_ d: Date) -> String {
    let s = -d.timeIntervalSinceNow
    if s < 60 { return L.t("justNow") }
    if s < 3600 { return "\(Int(s / 60)) \(L.t("minAgo"))" }
    return "\(Int(s / 3600)) \(L.t("hAgo"))"
}

func tierLabel(_ t: Member.Tier) -> String {
    switch t {
    case .exact: return L.t("exact")
    case .nearby: return L.t("nearby")
    case .far: return L.t("far")
    case .unknown: return L.t("notFound")
    }
}

func tierColor(_ t: Member.Tier) -> Color {
    switch t {
    case .exact: return Theme.green
    case .nearby: return Theme.saffron
    case .far: return Theme.gold
    case .unknown: return .gray
    }
}

import ActivityKit
import SwiftUI
import WidgetKit

private let saffron = Color(red: 0.910, green: 0.396, blue: 0.039)
private let gold = Color(red: 0.788, green: 0.592, blue: 0.110)
private let green = Color(red: 0.180, green: 0.490, blue: 0.196)
private let cream = Color(red: 1.0, green: 0.973, blue: 0.933)
private let ink = Color(red: 0.122, green: 0.102, blue: 0.090)

@main
struct FinderWidgetBundle: WidgetBundle {
    var body: some Widget { FinderLiveActivity() }
}

struct FinderLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: FinderAttributes.self) { ctx in
            LockScreenView(state: ctx.state)
                .activityBackgroundTint(cream)
                .activitySystemActionForegroundColor(saffron)
                .widgetURL(URL(string: "darshanyatra://find"))
        } dynamicIsland: { ctx in
            let s = ctx.state
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Label(s.nearest.isEmpty ? FinderText.title(s.gujarati) : s.nearest, systemImage: "person.2.fill")
                        .font(.headline)
                        .foregroundColor(saffron)
                        .lineLimit(1)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(FinderText.distance(s.distance))
                        .font(.system(.title2, design: .rounded).weight(.bold))
                        .monospacedDigit()
                        .foregroundColor(s.exact ? green : .white)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text(s.count > 0 ? FinderText.linked(s.count, s.gujarati) : FinderText.waiting(s.gujarati))
                        .font(.caption)
                        .foregroundColor(.white.opacity(0.75))
                }
            } compactLeading: {
                Image(systemName: "person.2.fill").foregroundColor(saffron)
            } compactTrailing: {
                Text(s.distance < 0 ? "\(s.count)" : FinderText.distance(s.distance))
                    .font(.caption.weight(.semibold))
                    .monospacedDigit()
                    .foregroundColor(s.exact ? green : saffron)
            } minimal: {
                Image(systemName: "person.2.fill").foregroundColor(saffron)
            }
            .widgetURL(URL(string: "darshanyatra://find"))
            .keylineTint(saffron)
        }
    }
}

private struct LockScreenView: View {
    let state: FinderAttributes.ContentState

    var body: some View {
        HStack(spacing: 14) {
            Image(systemName: "person.2.fill")
                .font(.system(size: 20, weight: .semibold))
                .foregroundColor(.white)
                .frame(width: 44, height: 44)
                .background(Circle().fill(LinearGradient(colors: [saffron, gold], startPoint: .topLeading, endPoint: .bottomTrailing)))
            VStack(alignment: .leading, spacing: 2) {
                Text(FinderText.title(state.gujarati))
                    .font(.headline)
                    .foregroundColor(ink)
                Text(subtitle)
                    .font(.subheadline)
                    .foregroundColor(ink.opacity(0.65))
                    .lineLimit(1)
            }
            Spacer(minLength: 8)
            if state.distance >= 0 {
                Text(FinderText.distance(state.distance))
                    .font(.system(.title2, design: .rounded).weight(.heavy))
                    .monospacedDigit()
                    .foregroundColor(state.exact ? green : saffron)
            }
        }
        .padding(16)
    }

    private var subtitle: String {
        if !state.nearest.isEmpty { return state.nearest + " · " + FinderText.linked(state.count, state.gujarati) }
        return state.count > 0 ? FinderText.linked(state.count, state.gujarati) : FinderText.waiting(state.gujarati)
    }
}

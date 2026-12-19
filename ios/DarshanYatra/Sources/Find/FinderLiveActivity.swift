import ActivityKit
import Foundation

/// Starts the Lock Screen Live Activity as the app goes to the background. Apple lets UWB ranging
/// continue in the background while a Live Activity runs (iOS 18.4+), so a phone in a pocket still
/// answers when family looks for it.
final class FinderLiveActivity {
    static let shared = FinderLiveActivity()
    private var activity: Activity<FinderAttributes>?
    private var lastPush = Date.distantPast
    private var lastState: FinderAttributes.ContentState?

    var isRunning: Bool { activity?.activityState == .active }

    func start(_ state: FinderAttributes.ContentState) {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        if let a = activity, a.activityState == .active { update(state, force: true); return }
        // Adopt one left over from an earlier launch instead of stacking a second card.
        if let old = Activity<FinderAttributes>.activities.first(where: { $0.activityState == .active }) {
            activity = old
            update(state, force: true)
            return
        }
        do {
            activity = try Activity.request(attributes: FinderAttributes(started: Date()),
                                            content: ActivityContent(state: state, staleDate: nil),
                                            pushType: nil)
            lastState = state
            lastPush = Date()
        } catch {
            print("Live Activity not started:", error)
        }
    }

    /// Throttled: at most every 5 s unless the person in range changes.
    func update(_ state: FinderAttributes.ContentState, force: Bool = false) {
        guard let a = activity, a.activityState == .active else { return }
        if !force, let last = lastState {
            if last == state { return }
            let sameWho = last.nearest == state.nearest && last.count == state.count
            if sameWho && -lastPush.timeIntervalSinceNow < 5 { return }
        }
        lastState = state
        lastPush = Date()
        Task { await a.update(ActivityContent(state: state, staleDate: nil)) }
    }

    func end() {
        let all = Activity<FinderAttributes>.activities
        activity = nil
        lastState = nil
        Task { for a in all { await a.end(nil, dismissalPolicy: .immediate) } }
    }
}

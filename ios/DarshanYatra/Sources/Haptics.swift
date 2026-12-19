import UIKit

enum Haptics {
    private static let lightGen = UIImpactFeedbackGenerator(style: .light)
    private static let rigidGen = UIImpactFeedbackGenerator(style: .rigid)
    private static let notify = UINotificationFeedbackGenerator()
    private static let select = UISelectionFeedbackGenerator()

    static func light() { lightGen.impactOccurred() }
    static func tick() { select.selectionChanged() }
    static func success() { notify.notificationOccurred(.success) }
    static func warning() { notify.notificationOccurred(.warning) }
    /// Strength 0...1, used for the "getting closer" pulse.
    static func pulse(_ strength: CGFloat) { rigidGen.impactOccurred(intensity: max(0.2, min(1, strength))) }

    static func play(_ kind: String) {
        switch kind {
        case "success": success()
        case "warning": warning()
        case "select", "tick": tick()
        case "heavy": rigidGen.impactOccurred()
        default: light()
        }
    }
}

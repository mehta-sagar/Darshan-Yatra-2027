import SwiftUI

/// One app: the live Darshan Yatra web app, plus a native "Find family" screen
/// that the web page opens from the 👪 button beside SOS.
@main
struct DarshanYatraApp: App {
    @StateObject private var family = FamilyFinder.shared

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(family)
        }
    }
}

struct RootView: View {
    @EnvironmentObject var family: FamilyFinder
    @Environment(\.scenePhase) private var phase

    var body: some View {
        WebContainer()
            .ignoresSafeArea()
            .background(Theme.cream.ignoresSafeArea())
            .fullScreenCover(isPresented: $family.showFinder) {
                FindFamilyView().environmentObject(family)
            }
            .alert(item: $family.incomingPing) { ping in
                Alert(
                    title: Text("👪 \(ping.name) \(L.t("lookingForYou"))"),
                    message: Text(L.t("pingBody")),
                    primaryButton: .default(Text(L.t("findThem"))) { family.open(focus: ping.device) },
                    secondaryButton: .cancel(Text(L.t("ok")))
                )
            }
            .onChange(of: phase) { family.scenePhaseChanged($0) }
            .onOpenURL { url in
                if url.scheme == "darshanyatra" { family.open(focus: nil) }
            }
    }
}

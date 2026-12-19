import SwiftUI
import CoreLocation

struct FinderSettingsView: View {
    @EnvironmentObject var family: FamilyFinder
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    HStack {
                        Label(L.t("share"), systemImage: "location.fill")
                        Spacer()
                        Text(family.sharing ? "✓" : "—").foregroundColor(family.sharing ? Theme.green : Theme.muted).bold()
                    }
                    Text(L.t("shareAuto")).font(.footnote).foregroundColor(Theme.muted)
                    Toggle(isOn: $family.testSharing) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(L.t("testNow"))
                            Text(L.t("testNowBody")).font(.caption).foregroundColor(Theme.muted)
                        }
                    }
                    .disabled(!family.identity.hasCloud)
                    if !family.identity.hasCloud {
                        Text(L.t("noSync")).font(.footnote).foregroundColor(.orange)
                    }
                    if LocationService.shared.status != .authorizedAlways {
                        Button(L.t("openSettings")) {
                            if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) }
                        }
                    }
                }

                if family.identity.me.isEmpty {
                    Section(footer: Text(L.t("setName"))) {
                        TextField(L.t("yourName"), text: $family.localName)
                            .textContentType(.givenName)
                    }
                }

                if family.identity.familyCode.isEmpty {
                    Section(footer: Text(L.t("familyWordBody"))) {
                        TextField(L.t("familyWord"), text: $family.familyWord)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                    }
                }

                Section(L.t("thisPhone")) {
                    Label(family.capability.label, systemImage: family.capability == .none ? "xmark.circle" : "checkmark.seal.fill")
                    Label(authText, systemImage: "location.circle")
                }
            }
            .navigationTitle(L.t("settings"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) { Button(L.t("done")) { dismiss() } }
            }
        }
        .tint(Theme.saffron)
    }

    private var authText: String {
        switch LocationService.shared.status {
        case .authorizedAlways: return "Location: Always"
        case .authorizedWhenInUse: return "Location: While using the app"
        case .denied, .restricted: return "Location: Off"
        default: return "Location: Not asked yet"
        }
    }
}

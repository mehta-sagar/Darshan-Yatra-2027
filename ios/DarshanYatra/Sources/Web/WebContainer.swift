import SwiftUI
import WebKit
import CoreLocation

/// The live web app. It is the whole app; the native Find family screen opens over it.
enum Site {
    static let url = URL(string: "https://mehta-sagar.github.io/Darshan-Yatra-2027/")!
    static let host = "mehta-sagar.github.io"
}

struct WebContainer: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> WebViewController { WebViewController() }
    func updateUIViewController(_ vc: WebViewController, context: Context) {}
}

/// Avoids a retain cycle between WKUserContentController and the controller.
private final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ t: WKScriptMessageHandler) { target = t }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        target?.userContentController(c, didReceive: m)
    }
}

final class WebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private var web: WKWebView!
    private let offline = OfflineView()
    private var geoWatches = Set<Int>()
    private var geoToken: UUID?
    private var loadedOnce = false

    override func loadView() {
        let cfg = WKWebViewConfiguration()
        cfg.limitsNavigationsToAppBoundDomains = true   // turns on the service worker = offline cache
        cfg.allowsInlineMediaPlayback = true
        cfg.websiteDataStore = .default()
        cfg.preferences.javaScriptCanOpenWindowsAutomatically = false
        let ucc = WKUserContentController()
        ucc.addUserScript(WKUserScript(source: Bridge.js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        ucc.add(WeakHandler(self), name: "yatra")
        cfg.userContentController = ucc

        web = WKWebView(frame: .zero, configuration: cfg)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = UIColor(Theme.cream)
        web.scrollView.backgroundColor = UIColor(Theme.cream)
        web.scrollView.contentInsetAdjustmentBehavior = .never   // the page handles safe areas itself
        web.scrollView.bounces = false
        web.allowsLinkPreview = false
        if #available(iOS 16.4, *) { web.isInspectable = true }   // Safari → Develop menu, for debugging

        let root = UIView()
        root.backgroundColor = UIColor(Theme.cream)
        web.translatesAutoresizingMaskIntoConstraints = false
        offline.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(web)
        root.addSubview(offline)
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: root.leadingAnchor), web.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            web.topAnchor.constraint(equalTo: root.topAnchor), web.bottomAnchor.constraint(equalTo: root.bottomAnchor),
            offline.leadingAnchor.constraint(equalTo: root.leadingAnchor), offline.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            offline.topAnchor.constraint(equalTo: root.topAnchor), offline.bottomAnchor.constraint(equalTo: root.bottomAnchor),
        ])
        offline.isHidden = true
        offline.onRetry = { [weak self] in self?.reload() }
        view = root
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        FamilyFinder.shared.webEval = { [weak self] js, done in
            guard let web = self?.web else { return done(nil) }
            web.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { result in
                if case .success(let v) = result { done(v as? String) } else { done(nil) }
            }
        }
        reload()
        NotificationCenter.default.addObserver(self, selector: #selector(foreground), name: UIApplication.willEnterForegroundNotification, object: nil)
    }

    @objc private func foreground() {
        // Pick up a new web release when the app comes back, without losing the page if offline.
        if offline.isHidden == false { reload() }
    }

    private func reload() {
        offline.isHidden = true
        if web.url == nil { web.load(URLRequest(url: Site.url)) } else { web.reload() }
    }

    // MARK: Navigation: the app's own pages stay inside, everything else opens outside.

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        let scheme = url.scheme?.lowercased() ?? ""
        if ["about", "blob", "data", "javascript"].contains(scheme) { return decisionHandler(.allow) }
        if (scheme == "https" || scheme == "http"), url.host?.lowercased() == Site.host {
            return decisionHandler(.allow)
        }
        // Subframes from other sites (embeds) are not allowed; links open in Safari / Maps / Phone.
        if action.targetFrame?.isMainFrame == false && action.navigationType == .other { return decisionHandler(.cancel) }
        openOutside(url)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url {
            if url.host?.lowercased() == Site.host { webView.load(action.request) } else { openOutside(url) }
        }
        return nil
    }

    private func openOutside(_ url: URL) {
        Haptics.light()
        UIApplication.shared.open(url, options: [:], completionHandler: nil)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loadedOnce = true
        offline.isHidden = true
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let e = error as NSError
        if e.code == NSURLErrorCancelled { return }
        if !loadedOnce { offline.show(message: e.localizedDescription) }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    // MARK: JS dialogs (alert / confirm / prompt) as native alerts.

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: L.t("ok"), style: .default) { _ in completionHandler() })
        present(a, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: L.t("ok"), style: .default) { _ in completionHandler(true) })
        present(a, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText }
        a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: L.t("ok"), style: .default) { _ in completionHandler(a.textFields?.first?.text) })
        present(a, animated: true)
    }

    @available(iOS 15.0, *)
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(origin.host == Site.host ? .grant : .deny)
    }

    // MARK: Messages from the page

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let action = body["action"] as? String else { return }
        switch action {
        case "findFamily":
            FamilyFinder.shared.open(focus: body["device"] as? String)
        case "identity":
            FamilyFinder.shared.updateIdentity(from: body)
        case "haptic":
            Haptics.play(body["kind"] as? String ?? "light")
        case "geo":
            handleGeo(body)
        default:
            break
        }
    }

    // MARK: navigator.geolocation backed by CoreLocation

    private func handleGeo(_ body: [String: Any]) {
        guard let op = body["op"] as? String, let id = body["id"] as? Int else { return }
        let loc = LocationService.shared
        switch op {
        case "get":
            let maxAge = (body["maxAge"] as? Double ?? 0) / 1000
            if let l = loc.last, -l.timestamp.timeIntervalSinceNow <= max(maxAge, 5) { return sendGeo(id, l) }
            loc.oneShot(timeout: (body["timeout"] as? Double ?? 20000) / 1000) { [weak self] l, err in
                if let l { self?.sendGeo(id, l) } else { self?.sendGeoError(id, err) }
            }
        case "watch":
            geoWatches.insert(id)
            if let l = loc.last { sendGeo(id, l) }
            if geoToken == nil {
                geoToken = loc.addListener { [weak self] l in
                    guard let self else { return }
                    self.geoWatches.forEach { self.sendGeo($0, l) }
                }
            }
            loc.ensureForegroundUpdates()
            if loc.denied { sendGeoError(id, 1) }
        case "clear":
            geoWatches.remove(id)
            if geoWatches.isEmpty, let t = geoToken { loc.removeListener(t); geoToken = nil }
        default: break
        }
    }

    private func sendGeo(_ id: Int, _ l: CLLocation) {
        let p: [String: Any?] = [
            "lat": l.coordinate.latitude, "lng": l.coordinate.longitude, "acc": l.horizontalAccuracy,
            "alt": l.verticalAccuracy >= 0 ? l.altitude : nil, "altAcc": l.verticalAccuracy >= 0 ? l.verticalAccuracy : nil,
            "hdg": l.course >= 0 ? l.course : nil, "spd": l.speed >= 0 ? l.speed : nil,
            "at": (l.timestamp.timeIntervalSince1970 * 1000).rounded(),
        ]
        let clean = p.mapValues { $0 ?? NSNull() }
        guard let data = try? JSONSerialization.data(withJSONObject: clean), let json = String(data: data, encoding: .utf8) else { return }
        web.evaluateJavaScript("window.__yatraGeo && window.__yatraGeo(\(id), \(json))", completionHandler: nil)
    }

    private func sendGeoError(_ id: Int, _ code: Int) {
        web.evaluateJavaScript("window.__yatraGeo && window.__yatraGeo(\(id), null, \(code))", completionHandler: nil)
    }
}

/// Shown only if the very first launch has no internet (after that the offline cache takes over).
final class OfflineView: UIView {
    var onRetry: (() -> Void)?
    private let label = UILabel()

    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = UIColor(Theme.cream)
        let icon = UIImageView(image: UIImage(systemName: "wifi.slash", withConfiguration: UIImage.SymbolConfiguration(pointSize: 44, weight: .semibold)))
        icon.tintColor = UIColor(Theme.saffron)
        let title = UILabel()
        title.text = "Connect to the internet once"
        title.font = .preferredFont(forTextStyle: .title2).bold()
        title.textColor = UIColor(Theme.ink)
        label.numberOfLines = 0
        label.textAlignment = .center
        label.font = .preferredFont(forTextStyle: .body)
        label.textColor = UIColor(Theme.muted)
        var conf = UIButton.Configuration.filled()
        conf.title = "Try again"
        conf.baseBackgroundColor = UIColor(Theme.saffron)
        conf.cornerStyle = .capsule
        conf.buttonSize = .large
        let btn = UIButton(configuration: conf, primaryAction: UIAction { [weak self] _ in Haptics.light(); self?.onRetry?() })
        let stack = UIStackView(arrangedSubviews: [icon, title, label, btn])
        stack.axis = .vertical; stack.alignment = .center; stack.spacing = 14
        stack.translatesAutoresizingMaskIntoConstraints = false
        addSubview(stack)
        NSLayoutConstraint.activate([
            stack.centerYAnchor.constraint(equalTo: centerYAnchor),
            stack.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 32),
            stack.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -32),
        ])
    }
    required init?(coder: NSCoder) { fatalError() }

    func show(message: String) {
        label.text = "The app saves itself for offline use after the first open.\n\n" + message
        isHidden = false
    }
}

private extension UIFont {
    func bold() -> UIFont {
        guard let d = fontDescriptor.withSymbolicTraits(.traitBold) else { return self }
        return UIFont(descriptor: d, size: 0)
    }
}

import SwiftUI
import WebKit

struct WebView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator {
        Coordinator()
    }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.defaultWebpagePreferences.allowsContentJavaScript = true
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = false
        configuration.websiteDataStore = .default()
        configuration.userContentController.add(context.coordinator, name: "coco")

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 7 / 255, green: 12 / 255, blue: 24 / 255, alpha: 1)
        webView.scrollView.backgroundColor = webView.backgroundColor
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.keyboardDismissMode = .interactive
        webView.scrollView.showsVerticalScrollIndicator = false
        webView.navigationDelegate = context.coordinator
        context.coordinator.webView = webView
        context.coordinator.loadApp()
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        weak var webView: WKWebView?
        private let cocoService = CocoService()

        func loadApp() {
            guard let webView = webView,
                  let index = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "web") else {
                assertionFailure("Bundled web/index.html is missing")
                return
            }
            webView.loadFileURL(index, allowingReadAccessTo: index.deletingLastPathComponent())
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {}

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            loadApp()
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            loadApp()
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            loadApp()
        }

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == "coco",
                  let body = message.body as? [String: Any],
                  let id = body["id"] as? String,
                  let action = body["action"] as? String else {
                return
            }
            let payload = body["payload"] as? [String: Any] ?? [:]
            Task { [weak self] in
                guard let self = self else { return }
                var result = await self.cocoService.handle(action: action, payload: payload)
                result["id"] = id
                let jsonData = (try? JSONSerialization.data(withJSONObject: result, options: [])) ?? Data("{\"ok\":false,\"error\":\"序列化失败\"}".utf8)
                var json = String(data: jsonData, encoding: .utf8) ?? "{}"
                json = json.replacingOccurrences(of: "\u{2028}", with: "\\u2028")
                    .replacingOccurrences(of: "\u{2029}", with: "\\u2029")
                let script = "window.CocoNativeResult && window.CocoNativeResult(\(json));"
                await MainActor.run {
                    self.webView?.evaluateJavaScript(script, completionHandler: nil)
                }
            }
        }
    }
}

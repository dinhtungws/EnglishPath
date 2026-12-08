import AVFoundation
import Combine
import SwiftUI
import WebKit

/// Cầu nối WKWebView hiệu năng cao cho EnglishPath (WebGL 3D, Web Audio BGM, vuốt Back bản địa & AVSpeechSynthesizer).
final class WebViewStore: ObservableObject {
    @Published var isLoading: Bool = true
    @Published var progress: Double = 0.0
    @Published var errorMessage: String? = nil
    @Published var canGoBack: Bool = false

    weak var webView: WKWebView?

    func load(urlString: String) {
        guard let url = URL(string: urlString) else {
            errorMessage = "Địa chỉ máy chủ không hợp lệ: \(urlString)"
            return
        }
        errorMessage = nil
        webView?.load(URLRequest(url: url, cachePolicy: .useProtocolCachePolicy, timeoutInterval: 20))
    }

    func reload() {
        errorMessage = nil
        webView?.reload()
    }

    func goBack() {
        if webView?.canGoBack == true {
            webView?.goBack()
        }
    }
}

struct WebViewContainer: UIViewRepresentable {
    let urlString: String
    @ObservedObject var store: WebViewStore

    func makeCoordinator() -> Coordinator {
        Coordinator(store: store)
    }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()

        let contentController = WKUserContentController()
        contentController.add(context.coordinator, name: "iOSTTS")
        config.userContentController = contentController

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.allowsBackForwardNavigationGestures = true
        webView.scrollView.bounces = true
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.980, green: 0.965, blue: 0.933, alpha: 1.0)
        webView.scrollView.backgroundColor = webView.backgroundColor

        context.coordinator.observeProgress(of: webView)
        store.webView = webView

        if let url = URL(string: urlString) {
            webView.load(URLRequest(url: url))
        }
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {
        // Điều hướng được điều khiển tường minh qua WebViewStore.load(...)
    }

    static func dismantleUIView(_ uiView: WKWebView, coordinator: Coordinator) {
        uiView.configuration.userContentController.removeScriptMessageHandler(forName: "iOSTTS")
        coordinator.cleanup()
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        private let store: WebViewStore
        private let synthesizer = AVSpeechSynthesizer()
        private var progressObs: NSKeyValueObservation?
        private var canGoBackObs: NSKeyValueObservation?

        init(store: WebViewStore) {
            self.store = store
            super.init()
            try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.mixWithOthers])
            try? AVAudioSession.sharedInstance().setActive(true)
        }

        func observeProgress(of webView: WKWebView) {
            progressObs = webView.observe(\.estimatedProgress, options: [.new]) { [weak self] wv, _ in
                DispatchQueue.main.async {
                    self?.store.progress = wv.estimatedProgress
                }
            }
            canGoBackObs = webView.observe(\.canGoBack, options: [.new]) { [weak self] wv, _ in
                DispatchQueue.main.async {
                    self?.store.canGoBack = wv.canGoBack
                }
            }
        }

        func cleanup() {
            progressObs?.invalidate()
            canGoBackObs?.invalidate()
            synthesizer.stopSpeaking(at: .immediate)
        }

        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            DispatchQueue.main.async {
                self.store.isLoading = true
                self.store.errorMessage = nil
            }
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            DispatchQueue.main.async {
                self.store.isLoading = false
            }
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            let nsErr = error as NSError
            if nsErr.code == NSURLErrorCancelled { return }
            DispatchQueue.main.async {
                self.store.isLoading = false
                self.store.errorMessage = error.localizedDescription
            }
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            let nsErr = error as NSError
            if nsErr.code == NSURLErrorCancelled { return }
            DispatchQueue.main.async {
                self.store.isLoading = false
                self.store.errorMessage = error.localizedDescription
            }
        }

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == "iOSTTS", let body = message.body as? [String: Any] else { return }
            let action = body["action"] as? String ?? "speak"
            if action == "stop" {
                synthesizer.stopSpeaking(at: .immediate)
                return
            }
            guard let text = body["text"] as? String, !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
                return
            }
            let accent = (body["accent"] as? String) ?? "en-US"
            let rawRate = (body["rate"] as? Double) ?? 0.95

            synthesizer.stopSpeaking(at: .immediate)
            let utterance = AVSpeechUtterance(string: text)
            utterance.voice = AVSpeechSynthesisVoice(language: accent) ?? AVSpeechSynthesisVoice(language: "en-US")
            // Chuyển hệ số tốc độ web (0.5..2.0) sang dải chuẩn iOS AVSpeechUtteranceDefaultSpeechRate
            let scaled = Float(rawRate) * AVSpeechUtteranceDefaultSpeechRate
            utterance.rate = min(AVSpeechUtteranceMaximumSpeechRate, max(AVSpeechUtteranceMinimumSpeechRate, scaled))
            synthesizer.speak(utterance)
        }
    }
}

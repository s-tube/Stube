import SwiftUI
import WebKit
import AVFoundation

class STubeStore: ObservableObject {
    @Published var surfaceTheme: String = "glass"
    @Published var eventTheme: String = "auto"
    @Published var accentColor: Color = Color(red: 0, green: 1, blue: 0.4)
    @Published var ambientLight: Bool = true
    @Published var ambientOpacity: Double = 75
    @Published var fontFamily: String = "default"
    @Published var blurAmount: Double = 18
    @Published var borderRadius: Double = 14
    @Published var spacingMode: String = "default"
    @Published var customLogoText: String = ""
    @Published var neonIcons: Bool = false
    @Published var enableAnimations: Bool = true
    @Published var skipSponsor: Bool = true
    @Published var hideShorts: Bool = true
    @Published var hideTitles: Bool = false
    @Published var hideMeta: Bool = false
    @Published var bgImageUrl: String = ""

    weak var webView: WKWebView?

    init() {
        if let saved = UserDefaults.standard.data(forKey: "stube_ios_prefs"),
           let dict = try? JSONSerialization.jsonObject(with: saved) as? [String: Any] {
            surfaceTheme = dict["surfaceTheme"] as? String ?? "glass"
            eventTheme = dict["eventTheme"] as? String ?? "auto"
            ambientLight = dict["ambientLight"] as? Bool ?? true
            ambientOpacity = dict["ambientOpacity"] as? Double ?? 75
            fontFamily = dict["fontFamily"] as? String ?? "default"
            blurAmount = dict["blurAmount"] as? Double ?? 18
            borderRadius = dict["borderRadius"] as? Double ?? 14
            spacingMode = dict["spacingMode"] as? String ?? "default"
            customLogoText = dict["customLogoText"] as? String ?? ""
            neonIcons = dict["neonIcons"] as? Bool ?? false
            enableAnimations = dict["enableAnimations"] as? Bool ?? true
            skipSponsor = dict["skipSponsor"] as? Bool ?? true
            hideShorts = dict["hideShorts"] as? Bool ?? true
            hideTitles = dict["hideTitles"] as? Bool ?? false
            hideMeta = dict["hideMeta"] as? Bool ?? false
            bgImageUrl = dict["bgImageUrl"] as? String ?? ""
            if let hex = dict["customAccent"] as? String {
                accentColor = Color(hex: hex)
            }
        }
    }

    func toJsonString() -> String {
        let dict: [String: Any] = [
            "surfaceTheme": surfaceTheme,
            "eventTheme": eventTheme,
            "customAccent": accentColor.toHex(),
            "ambientLight": ambientLight,
            "ambientOpacity": Int(ambientOpacity),
            "fontFamily": fontFamily,
            "blurAmount": Int(blurAmount),
            "borderRadius": Int(borderRadius),
            "spacingMode": spacingMode,
            "customLogoText": customLogoText,
            "neonIcons": neonIcons,
            "enableAnimations": enableAnimations,
            "skipSponsor": skipSponsor,
            "hideShorts": hideShorts,
            "hideTitles": hideTitles,
            "hideMeta": hideMeta,
            "bgImageUrl": bgImageUrl
        ]
        guard let data = try? JSONSerialization.data(withJSONObject: dict),
              let str = String(data: data, encoding: .utf8) else { return "{}" }
        UserDefaults.standard.set(data, forKey: "stube_ios_prefs")
        return str
    }

    func syncToWeb() {
        let json = toJsonString()
        let escaped = json.replacingOccurrences(of: "\\", with: "\\\\").replacingOccurrences(of: "'", with: "\\'")
        webView?.evaluateJavascript("if(window.STubeBridge){window.STubeBridge.applyJson('\(escaped)');}", completionHandler: nil)
    }
}

@main
struct STubeApp: App {
    @StateObject private var store = STubeStore()
    @State private var showMenu = false
    @State private var fabOffset = CGSize.zero

    init() {
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback, options: [.mixWithOthers])
        try? AVAudioSession.sharedInstance().setActive(true)
    }

    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(red: 0.03, green: 0.04, blue: 0.06).ignoresSafeArea()
                STubeWebContainer(store: store)
                    .ignoresSafeArea(edges: .bottom)

                VStack {
                    Spacer()
                    HStack {
                        Spacer()
                        Button(action: { showMenu = true }) {
                            Text("⚡")
                                .font(.system(size: 20))
                                .frame(width: 48, height: 48)
                                .background(Color(red: 0.04, green: 0.05, blue: 0.09).opacity(0.95))
                                .clipShape(Circle())
                                .overlay(Circle().stroke(store.accentColor, lineWidth: 2))
                                .shadow(color: store.accentColor.opacity(0.8), radius: 8)
                        }
                        .offset(fabOffset)
                        .gesture(
                            DragGesture()
                                .onChanged { val in fabOffset = val.translation }
                        )
                        .padding(.trailing, 18)
                        .padding(.bottom, 82)
                    }
                }
            }
            .preferredColorScheme(.dark)
            .sheet(isPresented: $showMenu, onDismiss: { store.syncToWeb() }) {
                STubeSettingsView(store: store)
            }
        }
    }
}
struct STubeWebContainer: UIViewRepresentable {
    @ObservedObject var store: STubeStore

    func makeCoordinator() -> Coordinator { Coordinator(store: store) }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []

        if let scriptURL = Bundle.main.url(forResource: "STube.user", withExtension: "js"),
           let jsCode = try? String(contentsOf: scriptURL, encoding: .utf8) {
            let userScript = WKUserScript(source: jsCode, injectionTime: .atDocumentEnd, forMainFrameOnly: true)
            config.userContentController.addUserScript(userScript)
        }

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = context.coordinator
        webView.backgroundColor = UIColor(red: 0.03, green: 0.04, blue: 0.06, alpha: 1.0)
        webView.scrollView.backgroundColor = webView.backgroundColor
        webView.allowsBackForwardNavigationGestures = true
        store.webView = webView

        if let data = Data(base64Encoded: "aHR0cHM6Ly9tLnlvdXR1YmUuY29t"),
           let target = String(data: data, encoding: .utf8),
           let url = URL(string: target) {
            webView.load(URLRequest(url: url))
        }
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    class Coordinator: NSObject, WKNavigationDelegate {
        let store: STubeStore
        init(store: STubeStore) { self.store = store }
        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            store.syncToWeb()
        }
    }
}

struct STubeSettingsView: View {
    @ObservedObject var store: STubeStore
    @Environment(\.dismiss) var dismiss

    var body: some View {
        NavigationView {
            Form {
                Section(header: Text("Темы и цвета")) {
                    Picker("Поверхность", selection: $store.surfaceTheme) {
                        Text("Neon Glass").tag("glass")
                        Text("AMOLED Black").tag("amoled")
                        Text("Glassmorphism Pro").tag("glassmorphism")
                        Text("Classic YT (2015)").tag("classic")
                        Text("Стандарт YT").tag("off")
                    }
                    ColorPicker("Цвет неона", selection: $store.accentColor)
                    Picker("Сезон / Эффекты", selection: $store.eventTheme) {
                        Text("Авто").tag("auto")
                        Text("🎄 Новый год").tag("newyear")
                        Text("🎃 Хэллоуин").tag("halloween")
                        Text("🍁 Осень").tag("autumn")
                        Text("☀️ Лето").tag("summer")
                        Text("Без эффектов").tag("neon")
                    }
                    TextField("Фон по ссылке (URL картинки/GIF)", text: $store.bgImageUrl)
                }

                Section(header: Text("Ambient Light и стиль")) {
                    Toggle("Ambient Light (Ambilight)", isOn: $store.ambientLight)
                    VStack(alignment: .leading) {
                        Text("Яркость Ambilight: \(Int(store.ambientOpacity))%")
                        Slider(value: $store.ambientOpacity, in: 20...100, step: 5)
                    }
                    Picker("Шрифт", selection: $store.fontFamily) {
                        Text("Стандарт YT").tag("default")
                        Text("JetBrains / Код").tag("mono")
                        Text("Округлый").tag("rounded")
                        Text("Газетный").tag("serif")
                        Text("Мемный").tag("comic")
                    }
                    VStack(alignment: .leading) {
                        Text("Blur стекла: \(Int(store.blurAmount))px")
                        Slider(value: $store.blurAmount, in: 0...35, step: 1)
                    }
                    VStack(alignment: .leading) {
                        Text("Скругление: \(Int(store.borderRadius))px")
                        Slider(value: $store.borderRadius, in: 0...28, step: 1)
                    }
                    Picker("Отступы ленты", selection: $store.spacingMode) {
                        Text("Стандарт").tag("default")
                        Text("Плотные").tag("tight")
                        Text("Просторные").tag("wide")
                    }
                }

                Section(header: Text("Функции и элементы")) {
                    TextField("Текст логотипа (напр. STube)", text: $store.customLogoText)
                    Toggle("Неоновые иконки", isOn: $store.neonIcons)
                    Toggle("STube Animations", isOn: $store.enableAnimations)
                    Toggle("SponsorBlock (пропуск интеграций)", isOn: $store.skipSponsor)
                    Toggle("Скрыть Shorts", isOn: $store.hideShorts)
                    Toggle("Убрать названия видео", isOn: $store.hideTitles)
                    Toggle("Убрать каналы и даты", isOn: $store.hideMeta)
                }
            }
            .navigationTitle("⚡ STube Studio")
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Применить") {
                        store.syncToWeb()
                        dismiss()
                    }
                }
            }
        }
    }
}

extension Color {
    init(hex: String) {
        let clean = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var value: UInt64 = 0
        Scanner(string: clean).scanHexInt64(&value)
        let r = Double((value >> 16) & 0xFF) / 255.0
        let g = Double((value >> 8) & 0xFF) / 255.0
        let b = Double(value & 0xFF) / 255.0
        self.init(red: r, green: g, blue: b)
    }

    func toHex() -> String {
        let uiColor = UIColor(self)
        var r: CGFloat = 0
        var g: CGFloat = 0
        var b: CGFloat = 0
        var a: CGFloat = 0
        uiColor.getRed(&r, green: &g, blue: &b, alpha: &a)
        return String(format: "#%02X%02X%02X", Int(r * 255), Int(g * 255), Int(b * 255))
    }
}

import SwiftUI

struct ContentView: View {
    private static let defaultLanUrl = "http://192.168.1.13:3000"
    private static let defaultSimUrl = "http://127.0.0.1:3000"

    @AppStorage("englishpath_server_url") private var serverUrl: String = {
        #if targetEnvironment(simulator)
        return "http://127.0.0.1:3000"
        #else
        return "http://192.168.1.13:3000"
        #endif
    }()

    @StateObject private var store = WebViewStore()
    @State private var showSettings = false
    @State private var draftUrl = ""

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            Color(red: 0.980, green: 0.965, blue: 0.933)
                .ignoresSafeArea()

            VStack(spacing: 0) {
                if store.isLoading && store.progress < 1.0 {
                    ProgressView(value: store.progress)
                        .tint(Color(red: 0.851, green: 0.467, blue: 0.024))
                        .frame(height: 3)
                }

                WebViewContainer(urlString: serverUrl, store: store)
            }

            if let errorMsg = store.errorMessage {
                VStack(spacing: 16) {
                    Text("🐻")
                        .font(.system(size: 56))
                    Text("Chưa kết nối được máy chủ EnglishPath")
                        .font(.headline)
                        .multilineTextAlignment(.center)
                        .foregroundColor(.black)
                    Text("Địa chỉ hiện tại: \(serverUrl)\nChi tiết: \(errorMsg)")
                        .font(.footnote)
                        .multilineTextAlignment(.center)
                        .foregroundColor(.secondary)
                        .padding(.horizontal)

                    Button("🔄 Thử kết nối lại") {
                        store.load(urlString: serverUrl)
                    }
                    .font(.subheadline.bold())
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(Color(red: 0.961, green: 0.620, blue: 0.043))
                    .foregroundColor(.black)
                    .cornerRadius(12)
                    .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.black, lineWidth: 2))

                    Button("🌐 Đổi địa chỉ máy chủ (Cloudflare / Wi-Fi)") {
                        draftUrl = serverUrl
                        showSettings = true
                    }
                    .font(.subheadline.bold())
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
                    .background(Color.white)
                    .foregroundColor(.black)
                    .cornerRadius(12)
                    .overlay(RoundedRectangle(cornerRadius: 12).stroke(Color.black, lineWidth: 2))
                }
                .padding(28)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color(red: 0.980, green: 0.965, blue: 0.933).ignoresSafeArea())
            }

            // Nút nhỏ đổi máy chủ ở góc trái dưới (tránh Chatbot Gấu Pathy ở góc phải dưới)
            Button {
                draftUrl = serverUrl
                showSettings = true
            } label: {
                Text("⚙")
                    .font(.system(size: 16, weight: .bold))
                    .foregroundColor(.black)
                    .frame(width: 36, height: 36)
                    .background(Color(red: 0.996, green: 0.953, blue: 0.780))
                    .clipShape(Circle())
                    .overlay(Circle().stroke(Color.black, lineWidth: 2))
                    .opacity(0.76)
            }
            .padding(.leading, 14)
            .padding(.bottom, 18)
        }
        .sheet(isPresented: $showSettings) {
            NavigationView {
                Form {
                    Section(header: Text("Địa chỉ máy chủ EnglishPath")) {
                        TextField("https://...trycloudflare.com", text: $draftUrl)
                            .keyboardType(.URL)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled(true)
                    }
                    Section(header: Text("Chọn nhanh")) {
                        Button("📱 Wi-Fi cùng mạng (\(Self.defaultLanUrl))") {
                            draftUrl = Self.defaultLanUrl
                        }
                        Button("🖥️ iOS Simulator (\(Self.defaultSimUrl))") {
                            draftUrl = Self.defaultSimUrl
                        }
                    }
                    Section {
                        Button("Kết nối ngay") {
                            var clean = draftUrl.trimmingCharacters(in: .whitespacesAndNewlines)
                            if !clean.hasPrefix("http://") && !clean.hasPrefix("https://") {
                                clean = "https://" + clean
                            }
                            serverUrl = clean
                            showSettings = false
                            store.load(urlString: clean)
                        }
                        .font(.headline)
                        Button("Tải lại trang hiện tại") {
                            showSettings = false
                            store.reload()
                        }
                    }
                }
                .navigationTitle("Cài đặt máy chủ")
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Đóng") { showSettings = false }
                    }
                }
            }
        }
    }
}

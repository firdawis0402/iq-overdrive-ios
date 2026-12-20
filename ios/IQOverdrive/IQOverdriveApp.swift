import SwiftUI

@main
struct IQOverdriveApp: App {
    var body: some Scene {
        WindowGroup {
            WebView()
                .background(Color(red: 7 / 255, green: 12 / 255, blue: 24 / 255))
                .ignoresSafeArea()
                .preferredColorScheme(.dark)
        }
    }
}

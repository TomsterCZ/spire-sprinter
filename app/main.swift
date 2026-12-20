// Native Mac window around the game. No browser chrome, no server.
import Cocoa
import WebKit

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    var window: NSWindow!
    var web: WKWebView!

    func applicationDidFinishLaunching(_ note: Notification) {
        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(self, name: "app")

        let screen = NSScreen.main?.visibleFrame.height ?? 900
        let height = min(screen - 40, 960)
        let size = NSRect(x: 0, y: 0, width: height * 0.9, height: height)
        web = WKWebView(frame: size, configuration: config)
        web.navigationDelegate = self
        web.underPageBackgroundColor = .black

        window = NSWindow(contentRect: size, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Spire Sprinter"
        window.titlebarAppearsTransparent = true
        window.appearance = NSAppearance(named: .darkAqua)
        window.backgroundColor = .black
        window.collectionBehavior = [.fullScreenPrimary]
        window.contentMinSize = NSSize(width: 420, height: 560)
        window.contentView = web
        window.center()

        let page = Bundle.main.resourceURL!.appendingPathComponent("web/index.html")
        web.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(web)
        NSApp.activate(ignoringOtherApps: true)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.body as? String == "fullscreen" { window.toggleFullScreen(nil) }
        if message.body as? String == "close" { window.performClose(nil) }
    }

    // `--boss` opens straight into a practice fight, paused until you are ready.
    func startBossPractice(_ view: WKWebView) {
        guard CommandLine.arguments.contains("--boss") else { return }
        view.evaluateJavaScript("for (const code of ['KeyB', 'KeyP']) { dispatchEvent(new KeyboardEvent('keydown', { code })); dispatchEvent(new KeyboardEvent('keyup', { code })); }")
    }

    // Developer check: SPIRE_SNAPSHOT=/path.png plays a few seconds, saves the view and quits.
    func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) {
        startBossPractice(view)
        guard let path = ProcessInfo.processInfo.environment["SPIRE_SNAPSHOT"] else { return }
        let script = """
        const errors = [];
        addEventListener('error', e => errors.push(e.message));
        const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
        const wait = ms => new Promise(r => setTimeout(r, ms));
        await wait(500);
        key('keydown', 'Space'); key('keyup', 'Space'); await wait(100);
        key('keydown', 'ArrowRight'); await wait(600); key('keydown', 'Space'); await wait(1100);
        key('keyup', 'ArrowRight'); key('keydown', 'ArrowLeft'); await wait(900);
        key('keyup', 'ArrowLeft'); key('keyup', 'Space'); await wait(250);
        return errors.join('; ') || 'no errors';
        """
        view.callAsyncJavaScript(script, arguments: [:], in: nil, in: .page) { result in
            print("page:", result)
            view.takeSnapshot(with: nil) { image, _ in
                if let tiff = image?.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff) {
                    try? rep.representation(using: .png, properties: [:])?.write(to: URL(fileURLWithPath: path))
                }
                NSApp.terminate(nil)
            }
        }
    }

    // Pause the game when you switch to another app.
    func applicationDidResignActive(_ note: Notification) {
        web.evaluateJavaScript("dispatchEvent(new Event('blur'))")
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)

let menu = NSMenu()
let appItem = NSMenuItem()
menu.addItem(appItem)
let appMenu = NSMenu()
appMenu.addItem(withTitle: "Hide Spire Sprinter", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
appMenu.addItem(withTitle: "Quit Spire Sprinter", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
appItem.submenu = appMenu
let viewItem = NSMenuItem()
menu.addItem(viewItem)
let viewMenu = NSMenu(title: "View")
let full = viewMenu.addItem(withTitle: "Toggle Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
full.keyEquivalentModifierMask = [.command, .control]
viewMenu.addItem(withTitle: "Close", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
viewItem.submenu = viewMenu
app.mainMenu = menu
app.run()

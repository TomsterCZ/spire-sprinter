// Draws the app icon: a moonlit tower with the hero's red-and-gold leap.
import Cocoa
let out = CommandLine.arguments[1]
let size = 1024
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
func color(_ hex: Int, _ a: CGFloat = 1) -> NSColor {
    NSColor(deviceRed: CGFloat(hex >> 16 & 255) / 255, green: CGFloat(hex >> 8 & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: a)
}
func box(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ r: CGFloat, _ c: NSColor) {
    c.setFill(); NSBezierPath(roundedRect: NSRect(x: x, y: y, width: w, height: h), xRadius: r, yRadius: r).fill()
}
func circle(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat, _ c: NSColor) {
    c.setFill(); NSBezierPath(ovalIn: NSRect(x: x - r, y: y - r, width: r * 2, height: r * 2)).fill()
}
let tile = NSBezierPath(roundedRect: NSRect(x: 100, y: 100, width: 824, height: 824), xRadius: 185, yRadius: 185)
tile.addClip()
NSGradient(starting: color(0x6a2f6e), ending: color(0x0b0a24))!.draw(in: tile, angle: 90)
circle(730, 730, 105, color(0xfdf3d0))
for side in [100, 804] as [CGFloat] {
    for i in 0..<9 { box(side, 100 + CGFloat(i) * 94, 120, 84, 14, color(0x6c5a8a)) }
}
for (x, y, w) in [(250, 215, 330), (470, 400, 300), (240, 585, 260)] as [(CGFloat, CGFloat, CGFloat)] {
    box(x, y, w, 52, 14, color(0x8d7aa8)); box(x, y + 38, w, 18, 9, color(0xf0cd86))
}
let cape = NSBezierPath()
cape.move(to: NSPoint(x: 505, y: 640))
cape.curve(to: NSPoint(x: 260, y: 500), controlPoint1: NSPoint(x: 420, y: 660), controlPoint2: NSPoint(x: 350, y: 530))
cape.curve(to: NSPoint(x: 520, y: 560), controlPoint1: NSPoint(x: 370, y: 500), controlPoint2: NSPoint(x: 440, y: 520))
color(0xe8413c).setFill(); cape.fill()
box(470, 520, 120, 140, 50, color(0x2f9f92))
circle(545, 700, 82, color(0x4fd0bd))
circle(568, 690, 52, color(0xffd9b0))
box(552, 690, 14, 24, 6, color(0x1b1020)); box(590, 690, 14, 24, 6, color(0x1b1020))
for (r, a) in [(130, 0.12), (95, 0.2), (65, 0.3)] as [(CGFloat, CGFloat)] { circle(660, 560, r, color(0xffcf5a, a)) }
box(632, 525, 56, 70, 16, color(0xffe58a)); box(626, 590, 68, 16, 6, color(0x5a4320)); box(626, 515, 68, 16, 6, color(0x5a4320))
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out))

import Foundation

/// Palette of the day, ported line for line from app/web/daily-palette.js so the widget shows
/// exactly the palette the app opens. Check changes against the vectors in app/scripts/daily-palette.test.mjs.
struct DailyPalette {
    static let schemes = ["Analogous", "Monochrome", "Complementary", "Triadic", "Split", "Tetradic"]

    let colors: [String]
    let scheme: String

    /// month is 1-12
    init(year: Int, month: Int, day: Int) {
        var rng = Mulberry32(seed: UInt32(truncatingIfNeeded: year * 10000 + month * 100 + day))
        let h = rng.next() * 360, s = rng.range(55, 85)
        let scheme = Int((rng.next() * 6).rounded(.down)), n = 5
        let top = rng.range(86, 95), bot = rng.range(16, 30)
        var out: [String] = []
        for i in 0..<n {
            let t = Double(i) / Double(n - 1)
            let off: Double
            switch scheme {
            case 0: off = (t - 0.5) * 70
            case 1: off = 0
            case 2: off = i % 2 == 1 ? 180 : 0
            case 3: off = [0, 120, 240][i % 3]
            case 4: off = [0, 150, 210][i % 3]
            default: off = [0, 90, 180, 270][i % 4]
            }
            out.append(Self.mk(h + off + rng.range(-6, 6), s + rng.range(-10, 10), top + (bot - top) * t + rng.range(-3, 3)))
        }
        colors = out
        self.scheme = Self.schemes[scheme]
    }

    static func on(_ date: Date, calendar: Calendar = .current) -> DailyPalette {
        let c = calendar.dateComponents([.year, .month, .day], from: date)
        return DailyPalette(year: c.year!, month: c.month!, day: c.day!)
    }

    /// pigmo://palette/RRGGBB-RRGGBB-..., opened by the app on the main palette page
    var url: URL {
        URL(string: "pigmo://palette/" + colors.map { String($0.dropFirst()) }.joined(separator: "-"))!
    }

    /// text color that reads best on a swatch, the same rule as SW.onColor on the site
    static func onColor(_ c: String) -> String {
        let l = relLum(c), ink = relLum("#1E1D2B")
        let white = 1.05 / (l + 0.05), dark = (max(l, ink) + 0.05) / (min(l, ink) + 0.05)
        return white >= dark ? "#FFFFFF" : "#1E1D2B"
    }

    // MARK: color math, matching the site's pigmo.js

    private static func clamp(_ v: Double, _ a: Double, _ b: Double) -> Double { max(a, min(b, v)) }

    private static func hex(_ r: Double, _ g: Double, _ b: Double) -> String {
        "#" + [r, g, b].map { v -> String in
            // JS Math.round rounds halves up
            let x = String(Int(clamp((v + 0.5).rounded(.down), 0, 255)), radix: 16, uppercase: true)
            return x.count < 2 ? "0" + x : x
        }.joined()
    }

    private static func hsl(_ h: Double, _ s: Double, _ l: Double) -> String {
        let s = s / 100, l = l / 100, a = s * min(l, 1 - l)
        func f(_ n: Double) -> Double {
            let k = (n + h / 30).truncatingRemainder(dividingBy: 12)
            return 255 * (l - a * max(-1, min(k - 3, 9 - k, 1)))
        }
        return hex(f(0), f(8), f(4))
    }

    private static func mk(_ h: Double, _ s: Double, _ l: Double) -> String {
        hsl((h.truncatingRemainder(dividingBy: 360) + 360).truncatingRemainder(dividingBy: 360), clamp(s, 0, 100), clamp(l, 4, 96))
    }

    static func rgb(_ h: String) -> [Double] {
        let v = UInt32(h.dropFirst(), radix: 16) ?? 0
        return [Double(v >> 16 & 255), Double(v >> 8 & 255), Double(v & 255)]
    }

    private static func relLum(_ h: String) -> Double {
        let c = rgb(h).map { v -> Double in
            let x = v / 255
            return x <= 0.04045 ? x / 12.92 : pow((x + 0.055) / 1.055, 2.4)
        }
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    }
}

/// mulberry32 with wrapping 32-bit math, matching Math.imul and >>> in JS
private struct Mulberry32 {
    var a: UInt32
    init(seed: UInt32) { a = seed }

    mutating func next() -> Double {
        a = a &+ 0x6D2B79F5
        var t = (a ^ (a >> 15)) &* (1 | a)
        t = (t &+ ((t ^ (t >> 7)) &* (61 | t))) ^ t
        return Double(t ^ (t >> 14)) / 4294967296
    }

    mutating func range(_ lo: Double, _ hi: Double) -> Double { lo + next() * (hi - lo) }
}

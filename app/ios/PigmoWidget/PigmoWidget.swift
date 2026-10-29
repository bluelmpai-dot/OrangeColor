import SwiftUI
import WidgetKit

@main
struct PigmoWidgetBundle: WidgetBundle {
    var body: some Widget {
        PaletteOfTheDay()
    }
}

struct PaletteOfTheDay: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "PaletteOfTheDay", provider: DailyProvider()) { entry in
            PaletteView(entry: entry)
        }
        .configurationDisplayName("Palette of the day")
        .description("A fresh color palette every day. Tap to open it in Pigmo.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
        .contentMarginsDisabled()
    }
}

struct DailyEntry: TimelineEntry {
    let date: Date
    let palette: DailyPalette
}

/// The palette depends only on the date, so the timeline is simply today plus the next two midnights.
struct DailyProvider: TimelineProvider {
    func placeholder(in context: Context) -> DailyEntry { entry(for: Date()) }

    func getSnapshot(in context: Context, completion: @escaping (DailyEntry) -> Void) {
        completion(entry(for: Date()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<DailyEntry>) -> Void) {
        let cal = Calendar.current, now = Date()
        var entries = [entry(for: now)]
        var day = cal.startOfDay(for: now)
        for _ in 0..<2 {
            day = cal.date(byAdding: .day, value: 1, to: day)!
            entries.append(entry(for: day))
        }
        completion(Timeline(entries: entries, policy: .atEnd))
    }

    private func entry(for date: Date) -> DailyEntry { DailyEntry(date: date, palette: .on(date)) }
}

struct PaletteView: View {
    let entry: DailyEntry
    @Environment(\.widgetFamily) private var family

    var body: some View {
        content
            .widgetURL(entry.palette.url)
            .containerBackground(Color(uiColor: .systemBackground), for: .widget)
    }

    @ViewBuilder private var content: some View {
        switch family {
        case .systemSmall:
            // full-bleed bands, light to dark, with the date on the first one
            VStack(spacing: 0) {
                ForEach(Array(entry.palette.colors.enumerated()), id: \.offset) { i, c in
                    Color(hex: c).overlay(alignment: .leading) {
                        if i == 0 {
                            Text(entry.date, format: .dateTime.weekday(.wide))
                                .font(.system(size: 13, weight: .bold, design: .rounded))
                                .foregroundStyle(Color(hex: DailyPalette.onColor(c)))
                                .padding(.leading, 14)
                        }
                    }
                }
            }
        case .systemLarge:
            VStack(alignment: .leading, spacing: 12) {
                header
                VStack(spacing: 6) {
                    ForEach(Array(entry.palette.colors.enumerated()), id: \.offset) { _, c in
                        RoundedRectangle(cornerRadius: 12, style: .continuous)
                            .fill(Color(hex: c))
                            .overlay(alignment: .leading) { hexLabel(c).padding(.leading, 14) }
                    }
                }
            }
            .padding(16)
        default:
            VStack(alignment: .leading, spacing: 10) {
                header
                HStack(spacing: 0) {
                    ForEach(Array(entry.palette.colors.enumerated()), id: \.offset) { _, c in
                        Color(hex: c).overlay(alignment: .bottom) { hexLabel(c).padding(.bottom, 8) }
                    }
                }
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }
            .padding(14)
        }
    }

    private var header: some View {
        HStack(alignment: .firstTextBaseline) {
            Text("Palette of the day").font(.system(size: 15, weight: .bold, design: .rounded))
            Spacer()
            Text(entry.palette.scheme).font(.system(size: 12, weight: .medium)).foregroundStyle(.secondary)
        }
    }

    private func hexLabel(_ c: String) -> some View {
        Text(c.dropFirst())
            .font(.system(size: 10, weight: .semibold, design: .monospaced))
            .foregroundStyle(Color(hex: DailyPalette.onColor(c)))
            .minimumScaleFactor(0.7)
            .lineLimit(1)
    }
}

extension Color {
    init(hex: String) {
        let c = DailyPalette.rgb(hex)
        self.init(.sRGB, red: c[0] / 255, green: c[1] / 255, blue: c[2] / 255)
    }
}

#Preview(as: .systemSmall) { PaletteOfTheDay() } timeline: { DailyEntry(date: .now, palette: .on(.now)) }
#Preview(as: .systemMedium) { PaletteOfTheDay() } timeline: { DailyEntry(date: .now, palette: .on(.now)) }
#Preview(as: .systemLarge) { PaletteOfTheDay() } timeline: { DailyEntry(date: .now, palette: .on(.now)) }

package app.pigmo.palettes.widget;

/**
 * Palette of the day, ported line for line from app/web/daily-palette.js so the widget shows
 * exactly the palette the app opens. Plain Java on purpose: app/scripts/daily-palette.test.mjs
 * runs it with `java DailyPalette.java y m d` and checks it against the JS output.
 */
public final class DailyPalette {
    public static final String[] SCHEMES = {"Analogous", "Monochrome", "Complementary", "Triadic", "Split", "Tetradic"};

    public final String[] colors;
    public final String scheme;

    private DailyPalette(String[] colors, String scheme) {
        this.colors = colors;
        this.scheme = scheme;
    }

    /** month is 1-12 */
    public static DailyPalette of(int year, int month, int day) {
        Rng rng = new Rng(year * 10000 + month * 100 + day);
        double h = rng.next() * 360, s = rng.range(55, 85);
        int scheme = (int) Math.floor(rng.next() * 6), n = 5;
        double top = rng.range(86, 95), bot = rng.range(16, 30);
        String[] out = new String[n];
        for (int i = 0; i < n; i++) {
            double t = (double) i / (n - 1), off;
            if (scheme == 0) off = (t - .5) * 70;
            else if (scheme == 1) off = 0;
            else if (scheme == 2) off = i % 2 == 1 ? 180 : 0;
            else if (scheme == 3) off = new double[]{0, 120, 240}[i % 3];
            else if (scheme == 4) off = new double[]{0, 150, 210}[i % 3];
            else off = new double[]{0, 90, 180, 270}[i % 4];
            out[i] = mk(h + off + rng.range(-6, 6), s + rng.range(-10, 10), top + (bot - top) * t + rng.range(-3, 3));
        }
        return new DailyPalette(out, SCHEMES[scheme]);
    }

    public static DailyPalette today() {
        java.util.Calendar c = java.util.Calendar.getInstance();
        return of(c.get(java.util.Calendar.YEAR), c.get(java.util.Calendar.MONTH) + 1, c.get(java.util.Calendar.DAY_OF_MONTH));
    }

    /** "RRGGBB-RRGGBB-..." as used in pigmo://palette/ links and the site's URL hash */
    public String slug() {
        StringBuilder b = new StringBuilder();
        for (String c : colors) b.append(b.length() > 0 ? "-" : "").append(c.substring(1));
        return b.toString();
    }

    /** text color that reads best on c, the same rule as SW.onColor on the site */
    public static String onColor(String c) {
        double l = relLum(c);
        double white = 1.05 / (l + .05), ink = (Math.max(l, relLum("#1E1D2B")) + .05) / (Math.min(l, relLum("#1E1D2B")) + .05);
        return white >= ink ? "#FFFFFF" : "#1E1D2B";
    }

    // mulberry32, using int overflow exactly like Math.imul / |0 in JS
    private static final class Rng {
        private int a;
        Rng(int seed) { a = seed; }
        double next() {
            a += 0x6D2B79F5;
            int t = (a ^ (a >>> 15)) * (1 | a);
            t = (t + (t ^ (t >>> 7)) * (61 | t)) ^ t;
            return ((t ^ (t >>> 14)) & 0xFFFFFFFFL) / 4294967296.0;
        }
        double range(double lo, double hi) { return lo + next() * (hi - lo); }
    }

    private static double clamp(double v, double a, double b) { return Math.max(a, Math.min(b, v)); }

    private static String hex(double r, double g, double b) {
        return String.format("#%02X%02X%02X", channel(r), channel(g), channel(b));
    }

    private static int channel(double v) { return (int) clamp(Math.round(v), 0, 255); }

    private static String hsl(double h, double s, double l) {
        s /= 100;
        l /= 100;
        double a = s * Math.min(l, 1 - l);
        return hex(f(0, h, l, a), f(8, h, l, a), f(4, h, l, a));
    }

    private static double f(double n, double h, double l, double a) {
        double k = (n + h / 30) % 12;
        return 255 * (l - a * Math.max(-1, Math.min(Math.min(k - 3, 9 - k), 1)));
    }

    private static String mk(double h, double s, double l) {
        return hsl(((h % 360) + 360) % 360, clamp(s, 0, 100), clamp(l, 4, 96));
    }

    private static double relLum(String h) {
        double[] c = new double[3];
        for (int i = 0; i < 3; i++) {
            double v = Integer.parseInt(h.substring(1 + i * 2, 3 + i * 2), 16) / 255.0;
            c[i] = v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
        }
        return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
    }

    public static void main(String[] args) {
        DailyPalette p = of(Integer.parseInt(args[0]), Integer.parseInt(args[1]), Integer.parseInt(args[2]));
        System.out.println(p.scheme + " " + String.join(" ", p.colors));
    }
}

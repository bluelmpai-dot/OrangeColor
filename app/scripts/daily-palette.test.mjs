// Pins Palette of the Day output. The iOS and Android widgets must produce these exact colors too,
// so the widget and the palette it opens in the app always match.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const {daily} = createRequire(import.meta.url)('../web/daily-palette.js');

export const VECTORS = [
  [2026, 1, 1, 'Split', ['#F0FAE4', '#989CEB', '#D855CB', '#5FB226', '#0C0D70']],
  [2026, 10, 29, 'Monochrome', ['#FAD8FA', '#EE90E8', '#E145D7', '#B6179A', '#661858']],
  [2026, 12, 31, 'Analogous', ['#ECF9DF', '#AAF191', '#2AE63A', '#1BA85D', '#0E6150']],
  [2027, 2, 28, 'Split', ['#CFC3F3', '#DCC697', '#7FD155', '#432AA3', '#654E18']],
  [2030, 6, 15, 'Triadic', ['#D5EAF2', '#ED9DDC', '#C9E054', '#247FA3', '#701860']],
];

test('reference palettes are stable', () => {
  for (const [y, m, d, scheme, colors] of VECTORS) assert.deepEqual(daily(y, m, d), {colors, scheme}, `${y}-${m}-${d}`);
});

test('every day of a year gives 5 valid colors, and days differ', () => {
  const seen = new Set();
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 864e5) {
    const date = new Date(t), p = daily(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
    assert.equal(p.colors.length, 5);
    for (const c of p.colors) assert.match(c, /^#[0-9A-F]{6}$/);
    seen.add(p.colors.join());
  }
  assert.equal(seen.size, 365);
});

// The Android port is plain Java, so it can be checked here whenever a JDK is around.
test('Android port matches', {skip: !hasJava() && 'no java'}, () => {
  const src = fileURLToPath(new URL('../android/app/src/main/java/app/pigmo/palettes/widget/DailyPalette.java', import.meta.url));
  for (const [y, m, d, scheme, colors] of VECTORS) {
    const out = execFileSync('java', [src, String(y), String(m), String(d)], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
    assert.equal(out, `${scheme} ${colors.join(' ')}`, `${y}-${m}-${d}`);
  }
});

function hasJava() {
  try { execFileSync('java', ['-version'], {stdio: 'ignore'}); return true; } catch { return false; }
}

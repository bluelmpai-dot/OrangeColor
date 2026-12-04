// Renders the app icon and splash images from the site's logo into resources/,
// which `npx @capacitor/assets generate` then turns into every iOS and Android size.
const {chromium} = require('playwright');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');

const svg = readFileSync(join(__dirname, '../../assets/logo/pigmo-mark.svg'), 'utf8');
const out = join(__dirname, '../resources');
const jobs = [
  // [file, size, background, mark size as a share of the canvas]
  ['icon-only.png', 1024, '#F5F5F7', .74],
  ['icon-foreground.png', 1024, 'transparent', .66], // shown inset and cropped by Android's adaptive icon mask
  ['icon-background.png', 1024, '#F5F5F7', 0],
  ['splash.png', 2732, '#F5F5F7', .16],
  ['splash-dark.png', 2732, '#000000', .16],
];

(async () => {
  const browser = await chromium.launch();
  for (const [file, size, bg, share] of jobs) {
    const page = await browser.newPage({viewport: {width: size, height: size}});
    await page.setContent(`<html><body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;background:${bg}">
      <div style="width:${size * share}px;height:${size * share}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body></html>`);
    await page.screenshot({path: join(out, file), omitBackground: bg === 'transparent'});
    await page.close();
  }
  await browser.close();
})();

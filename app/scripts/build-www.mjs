// Copies the website into www/ for Capacitor and adds the app-only files.
// The site itself stays the single source of truth: edit the pages in the repo root, then run `npm run sync`.
import {cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(app, '..');
const www = join(app, 'www');

rmSync(www, {recursive: true, force: true});
mkdirSync(www);
cpSync(join(site, 'assets'), join(www, 'assets'), {recursive: true, filter: src => !src.endsWith('.DS_Store')});
for (const f of ['native.js', 'native.css', 'daily-palette.js']) cpSync(join(app, 'web', f), join(www, 'assets', f));

// search-console verification pages are for the website only
const pages = readdirSync(site).filter(f => f.endsWith('.html') && !f.startsWith('google'));
for (const page of pages) {
  let html = readFileSync(join(site, page), 'utf8');
  if (!html.includes('</head>') || !html.includes('</body>')) throw new Error(`${page}: missing </head> or </body>`);
  html = html
    .replace('</head>', '<link rel="stylesheet" href="assets/native.css">\n</head>')
    .replace('</body>', '<script src="assets/native.js"></script>\n</body>');
  writeFileSync(join(www, page), html);
}
console.log(`www/: ${pages.length} pages (${pages.join(', ')})`);

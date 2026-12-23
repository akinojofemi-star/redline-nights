// Builds the browser version into web/: the same lobby and game the desktop app serves, with the lobby as index.html.
// LAN hosting needs the desktop app; everything else (solo, online room codes) works in any modern browser.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
require('./prepare');
const root = path.join(__dirname, '..'), app = path.join(root, 'app'), web = path.join(root, 'web');
fs.rmSync(web, { recursive: true, force: true });
fs.cpSync(app, web, { recursive: true, filter: src => path.basename(src) !== 'duo.html' });
fs.copyFileSync(path.join(app, 'shell.html'), path.join(web, 'index.html'));
fs.writeFileSync(path.join(web, '.nojekyll'), '');
// the service worker (tools/sw.js), with the list of every file and its hash: it keeps the game playable with no internet
const FILES = {};
(function walk(dir) { for (const f of fs.readdirSync(dir).sort()) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) walk(p); else if (f[0] !== '.') { const b = fs.readFileSync(p); FILES[path.relative(web, p).split(path.sep).join('/')] = [crypto.createHash('sha256').update(b).digest('hex').slice(0, 16), b.length]; } } })(web);
delete FILES['shell.html'];   // (the same page as index.html)
const CORE = Object.keys(FILES).filter(p => /^(index|game)\.html$|^lib\/|^fonts\/.*ttf$|^manifest|^icon\.png$/.test(p));
fs.writeFileSync(path.join(web, 'sw.js'), fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8').replace('/*FILES*/{}', () => JSON.stringify(FILES)).replace('/*CORE*/[]', () => JSON.stringify(CORE)));
console.log('web/ ready: ' + Object.keys(FILES).length + ' files, ' + Math.round(Object.values(FILES).reduce((a, f) => a + f[1], 0) / 1e6) + ' MB; stored at once: ' + CORE.length);

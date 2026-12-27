// Exercise the hosted game under a subdirectory, then relaunch it with the network off.
// Pass the directory containing a Playwright installation, as for check-game.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(resolve(process.argv[2] || '.', 'package.json'));
const { chromium } = require('playwright');
const base = '/ktarian-game/';
const files = new Map([
  ['index.html', 'text/html'],
  ['sw.js', 'text/javascript'],
  ['apple-touch-icon.png', 'image/png'],
  ['pwa/manifest.webmanifest', 'application/manifest+json'],
  ['pwa/icon-192.png', 'image/png'],
  ['pwa/icon-512.png', 'image/png'],
  ['pwa/maskable-512.png', 'image/png']
]);
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const file = path === base ? 'index.html' : path.slice(base.length);
  if (!path.startsWith(base) || !files.has(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': files.get(file), 'Cache-Control': 'no-store' });
  res.end(readFileSync(new URL('../' + file, import.meta.url)));
});

await new Promise(done => server.listen(0, '127.0.0.1', done));
const home = 'http://127.0.0.1:' + server.address().port + base;
let context;
try {
  // Chromium disables installation in incognito contexts. Use a fresh, temporary profile.
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium', args: ['--enable-unsafe-swiftshader'], viewport: { width: 920, height: 640 }
  });
  context.setDefaultTimeout(90000);
  const errors = [];
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Page.enable');
  await page.goto(home);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  const manifest = await cdp.send('Page.getAppManifest');
  assert.equal(manifest.url, home + 'pwa/manifest.webmanifest');
  assert.deepEqual(manifest.errors, []);
  const app = JSON.parse(manifest.data);
  const launch = new URL(app.start_url, manifest.url).href;
  assert.equal(launch, home + 'index.html');
  assert.equal(new URL(app.scope, manifest.url).href, home);
  assert.equal(app.display, 'standalone');
  const check = await cdp.send('Page.getInstallabilityErrors');
  assert.deepEqual(check.installabilityErrors, []);
  console.log('Passed manifest, app scope and Chromium installability checks.');

  // Browser UI decides when to offer installation. Simulate the one-use event
  // to check the title button without installing anything on the host.
  await page.evaluate(() => {
    window.prompts = 0;
    const event = new Event('beforeinstallprompt', { cancelable: true });
    event.prompt = async () => { window.prompts++; };
    window.dispatchEvent(event);
    if (!event.defaultPrevented) throw Error('Install prompt was not deferred');
  });
  await page.click('#installGame');
  assert.equal(await page.evaluate(() => window.prompts), 1);
  assert.equal(await page.isHidden('#installGame'), true);
  await page.close();

  server.close();
  await context.setOffline(true);
  const offline = await context.newPage();
  for (const url of [launch, home]) {
    const response = await offline.goto(url);
    assert.ok(response.ok() && response.fromServiceWorker(), 'Offline game at ' + url);
    await offline.waitForSelector('#startButton');
    assert.equal(await offline.title(), 'Ktarian Game');
  }
  const icons = await offline.evaluate(async () => {
    const manifest = await fetch(document.querySelector('link[rel="manifest"]').href);
    const {icons} = await manifest.json();
    return Promise.all(icons.map(async icon => {
      const img = new Image();
      img.src = new URL(icon.src, manifest.url);
      await img.decode();
      return [img.naturalWidth, img.naturalHeight, icon.purpose || 'any'];
    }));
  });
  assert.deepEqual(icons, [[192,192,'any'],[512,512,'any'],[512,512,'maskable']]);
  assert.deepEqual(errors, []);
  console.log('Passed install button, cold offline launch, directory URL and icon checks.');
} finally {
  await context?.close();
  if (server.listening) server.close();
}

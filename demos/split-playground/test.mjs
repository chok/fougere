import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
const server = createServer(async (req, res) => {
  try {
    let body = await readFile('out' + (req.url === '/' ? '/index.html' : req.url));
    if (req.url === '/')
      body =
        '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body>' +
        body +
        '</body></html>';
    res
      .writeHead(200, {
        'content-type': req.url.endsWith('.js') ? 'text/javascript' : 'text/html',
      })
      .end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(5182);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const result = () => page.locator('#result').innerText();
const settle = async () => {
  await page.waitForFunction(
    () =>
      !document.getElementById('call').disabled &&
      !/Démarrage|Appel en cours/.test(document.getElementById('result').innerText),
  );
};
await page.goto('http://127.0.0.1:5182/');
await settle();
const step = async (label) => {
  await page.click('#call');
  await settle();
  console.log(
    `— ${label}:`,
    (await result()).replace(/\n+/g, ' | '),
    '| log rows:',
    await page.locator('#log tr').count(),
  );
};
await step('all in app');
await page.click('[data-split="pricing"]');
await settle();
await step('pricing split');
await page.screenshot({ path: 'shot-split.png', fullPage: false });
await page.click('[data-process="pricing"]');
await step('pricing stopped, silent');
await page.screenshot({ path: 'shot-dead.png', fullPage: false });
await page.check('input[value="refuse"]');
await step('pricing stopped, refuses');
console.log('log:', (await page.locator('#log').innerText()).replace(/\n/g, ' / '));
await page.click('[data-process="pricing"]');
await page.waitForTimeout(300);
await step('pricing restarted');
await page.click('[data-split="catalog"]');
await settle();
await step('both split');
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(200);
await page.screenshot({ path: 'shot-phone.png', fullPage: true });
const overflow = await page.evaluate(
  () => document.documentElement.scrollWidth > window.innerWidth,
);
console.log('phone horizontal overflow:', overflow, '| errors:', errors);
await browser.close();
server.close();

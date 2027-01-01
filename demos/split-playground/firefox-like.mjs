import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { chromium } from '@playwright/test';
const banner =
  "Object.defineProperty(Request.prototype,'body',{get(){return undefined}});\n";
const worker = banner + (await readFile('out/process.worker.js', 'utf8'));
const server = createServer(async (req, res) => {
  try {
    if (req.url === '/') {
      res
        .writeHead(200, { 'content-type': 'text/html' })
        .end(
          '<!doctype html><meta charset=utf-8><body>' +
            (await readFile('index.html', 'utf8')),
        );

      return;
    }
    const body =
      req.url === '/process.worker.js' ? worker : await readFile('out' + req.url);
    res.writeHead(200, { 'content-type': 'text/javascript' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(5191);
const browser = await chromium.launch();
const page = await browser.newPage();
const settle = () =>
  page.waitForFunction(
    () =>
      !document.getElementById('call').disabled &&
      !/Booting|Calling/.test(document.getElementById('result').innerText),
  );
await page.goto('http://127.0.0.1:5191/');
await settle();
await page.click('#call');
await settle();
console.log('all in app :', (await page.locator('#result').innerText()).split('\n')[0]);
await page.click('[data-split="pricing"]');
await settle();
await page.click('[data-split="catalog"]');
await settle();
await page.click('#call');
await settle();
console.log(
  'both split :',
  (await page.locator('#result').innerText()).replace(/\n+/g, ' | '),
);
await browser.close();
server.close();

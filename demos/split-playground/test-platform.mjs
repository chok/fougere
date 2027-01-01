import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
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
    const body = await readFile('out' + req.url);
    res.writeHead(200, { 'content-type': 'text/javascript' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(5192);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const settle = () =>
  page.waitForFunction(
    () =>
      !document.getElementById('call').disabled &&
      !/Démarrage|Appel en cours/.test(document.getElementById('result').innerText),
  );
const step = async (label) => {
  await page.click('#call');
  await settle();
  console.log(
    `— ${label}:`,
    (await page.locator('#result').innerText()).replace(/\n+/g, ' | '),
  );
  console.log(
    '    ',
    (await page.locator('#log').innerText()).replace(/\t/g, ' ').replace(/\n/g, ' / '),
  );
};
await page.goto('http://127.0.0.1:5192/');
await settle();
await page.click('[data-split="pricing"]');
await settle();
await step('séparé, sans règle (découverte)');
await page.click('#lose');
await step('message perdu, sans règle');
await page.click('[data-platform]');
await settle();
await step('règle activée (découverte)');
await page.click('#lose');
await step('message perdu, avec règle');
await page.screenshot({ path: 'shot-platform.png' });
await page.click('[data-process="pricing"]');
await step('pricing arrêté muet, avec règle');
console.log('errors:', errors);
await browser.close();
server.close();

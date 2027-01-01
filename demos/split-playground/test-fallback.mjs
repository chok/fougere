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
}).listen(5195);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 1100 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const settle = () =>
  page.waitForFunction(
    () =>
      !document.getElementById('call').disabled &&
      !/Démarrage|Appel en cours/.test(document.getElementById('result').innerText),
  );
const note = async () => (await page.locator('#prefs-note').innerText()).slice(0, 110);
const step = async (label) => {
  await page.click('#call');
  await settle();
  console.log(
    `— ${label} :`,
    (await page.locator('#result').innerText()).split('\n')[0],
    '| trajets :',
    (await page.locator('#log').innerText())
      .split('\n')
      .map((l) => l.split('\t').slice(1, 3).join(' '))
      .join(' ; '),
  );
};
await page.goto('http://127.0.0.1:5195/');
await settle();
await page.selectOption('#currency', 'CHF');
await page.waitForTimeout(400);
await step('canal client, CHF choisi dans l’onglet');
await page.click('#client-transport');
await settle();
await page.waitForTimeout(300);
console.log(
  '  bascule :',
  await note(),
  '| devise :',
  await page.locator('#currency').inputValue(),
);
await step('sans canal, préférences sur le serveur');
await page.selectOption('#currency', 'USD');
await page.waitForTimeout(400);
await step('USD choisi, rangé sur le serveur');
await page.screenshot({ path: 'shot-fallback.png' });
await page.click('#client-transport');
await settle();
await page.waitForTimeout(300);
console.log(
  '  retour :',
  await note(),
  '| devise :',
  await page.locator('#currency').inputValue(),
);
await step('canal rétabli');
console.log('erreurs :', errors);
await browser.close();
server.close();

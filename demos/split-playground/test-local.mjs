import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
const server = createServer(async (req, res) => {
  try {
    if (req.url === '/') { res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><meta charset=utf-8><body>' + await readFile('index.html', 'utf8')); return; }
    const body = await readFile('out' + req.url); res.writeHead(200, { 'content-type': 'text/javascript' }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(5193);
const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 1280, height: 1100 } });
const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const settle = () => page.waitForFunction(() => !document.getElementById('call').disabled && !/Démarrage|Appel en cours/.test(document.getElementById('result').innerText));
const prefs = async () => [await page.locator('#prefs-boot').innerText(), await page.locator('#prefs-note').innerText(), await page.locator('#currency').inputValue()].join(' | ');
await page.goto('http://127.0.0.1:5193/'); await settle();
console.log('1er chargement :', await prefs());
await page.selectOption('#currency', 'USD'); await page.waitForTimeout(300);
console.log('après choix USD :', await prefs());
await page.click('#call'); await settle(); console.log('checkout :', (await page.locator('#result').innerText()).split('\n')[0]);
const times = await page.evaluate(async () => {
  const t = []; for (let i = 0; i < 3; i++) { const s = performance.now(); document.getElementById('currency').value = i % 2 ? 'EUR' : 'USD'; document.getElementById('currency').dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 50)); t.push(performance.now() - s); } return t;
});
await page.selectOption('#currency', 'GBP'); await page.waitForTimeout(300);
await page.reload(); await settle();
console.log('après rechargement :', await prefs());
await page.click('#call'); await settle(); console.log('checkout :', (await page.locator('#result').innerText()).split('\n')[0]);
console.log('localStorage :', await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith('fougere:'))))));
await page.screenshot({ path: 'shot-local.png' });
console.log('erreurs :', errors);
await browser.close(); server.close();

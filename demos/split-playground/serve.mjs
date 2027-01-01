import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const here = new URL('.', import.meta.url).pathname;
createServer(async (req, res) => {
  try {
    if (req.url === '/' || req.url === '/index.html') {
      const page = await readFile(here + 'index.html', 'utf8');
      res
        .writeHead(200, { 'content-type': 'text/html' })
        .end(
          `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${page}</body></html>`,
        );

      return;
    }
    const script = await readFile(here + 'out' + req.url);
    res.writeHead(200, { 'content-type': 'text/javascript' }).end(script);
  } catch {
    res.writeHead(404).end();
  }
}).listen(5190, () => console.log('http://127.0.0.1:5190/'));

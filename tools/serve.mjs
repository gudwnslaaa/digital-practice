// 디지털 연습장 확인용 작은 웹 서버: node tools/serve.mjs → http://localhost:5190
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 5190;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.csv': 'text/csv; charset=utf-8', '.mp3': 'audio/mpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

// 개발용: tools/collect-lines.js 가 만든 녹음 문장 목록을 audio/lines.csv 로 저장한다.
// 이 컴퓨터(127.0.0.1)에서 온 요청만, 이 파일 하나만 쓸 수 있다.
const SAVE_PATH = '/__save/audio/lines.csv';
async function save(req, res) {
  const ip = req.socket.remoteAddress || '';
  if (!/^(127.0.0.1|::1|::ffff:127.0.0.1)$/.test(ip)) { res.writeHead(403).end(); return; }
  const chunks = [];
  for await (const c of req) { chunks.push(c); if (chunks.reduce((n, x) => n + x.length, 0) > 2e6) { res.writeHead(413).end(); return; } }
  await mkdir(join(root, 'audio'), { recursive: true });
  await writeFile(join(root, 'audio', 'lines.csv'), Buffer.concat(chunks));
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }).end('저장했어요');
}

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (req.method === 'POST') { if (path === SAVE_PATH) await save(req, res); else res.writeHead(405).end(); return; }
  const file = normalize(join(root, path === '/' ? 'index.html' : path));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('없는 파일');
  }
}).listen(port, '127.0.0.1', () => console.log('디지털 연습장: http://localhost:' + port));

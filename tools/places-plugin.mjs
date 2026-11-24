import fs from 'node:fs';
import path from 'node:path';

const readBody = (req) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });

const send = (res, code, body) => {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
};

export default function placesPlugin() {
  const root = process.cwd();
  const dataFile = path.join(root, 'src', 'data', 'places.json');
  const uploadDir = path.join(root, 'public', 'places');

  return {
    name: 'dot-safari-places',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost');

        if (url.pathname === '/__places' && req.method === 'GET') {
          try {
            const text = fs.existsSync(dataFile) ? fs.readFileSync(dataFile, 'utf8') : '[]';
            return send(res, 200, JSON.parse(text));
          } catch (e) {
            return send(res, 500, { error: String(e) });
          }
        }

        if (url.pathname === '/__places' && req.method === 'POST') {
          try {
            const data = JSON.parse((await readBody(req)).toString('utf8'));
            if (!Array.isArray(data)) return send(res, 400, { error: 'Expected an array' });
            fs.mkdirSync(path.dirname(dataFile), { recursive: true });
            fs.writeFileSync(dataFile, JSON.stringify(data, null, 2) + '\n');
            return send(res, 200, { ok: true, count: data.length, file: 'src/data/places.json' });
          } catch (e) {
            return send(res, 500, { error: String(e) });
          }
        }

        if (url.pathname === '/__upload' && req.method === 'POST') {
          try {
            const raw = url.searchParams.get('name') || 'image';
            const clean = raw.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-80);
            const name = `${Date.now().toString(36)}-${clean}`;
            fs.mkdirSync(uploadDir, { recursive: true });
            fs.writeFileSync(path.join(uploadDir, name), await readBody(req));
            return send(res, 200, { ok: true, path: `/places/${name}` });
          } catch (e) {
            return send(res, 500, { error: String(e) });
          }
        }

        next();
      });
    },
  };
}

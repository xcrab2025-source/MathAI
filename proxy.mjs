import http from 'http';
import net from 'net';

const API_PORT = 3001;
const METRO_PORT = 8080;

function proxyHttp(req, res, targetPort) {
  const opts = {
    hostname: '127.0.0.1',
    port: targetPort,
    path: req.url,
    method: req.method,
    headers: { ...req.headers, host: `localhost:${targetPort}` },
  };
  const pr = http.request(opts, (upstream) => {
    res.writeHead(upstream.statusCode, upstream.headers);
    upstream.pipe(res, { end: true });
  });
  pr.on('error', (e) => {
    console.error(`proxy→${targetPort} error:`, e.message);
    if (!res.headersSent) { res.writeHead(502); res.end('Bad Gateway'); }
  });
  req.pipe(pr, { end: true });
}

const server = http.createServer((req, res) => {
  const isApi = req.url?.startsWith('/api');
  proxyHttp(req, res, isApi ? API_PORT : METRO_PORT);
});

server.on('upgrade', (req, socket, head) => {
  const up = net.createConnection({ port: METRO_PORT, host: '127.0.0.1' });
  up.on('connect', () => {
    const hdrs = Object.entries(req.headers).map(([k,v]) => `${k}: ${v}`).join('\r\n');
    up.write(`${req.method} ${req.url} HTTP/1.1\r\n${hdrs}\r\n\r\n`);
    if (head?.length) up.write(head);
    up.pipe(socket);
    socket.pipe(up);
  });
  up.on('error', () => socket.destroy());
  socket.on('error', () => up.destroy());
});

server.listen(5000, '0.0.0.0', () => {
  console.log('Reverse proxy listening on :5000');
  console.log('  /api/* ──▶ :' + API_PORT + ' (API server)');
  console.log('  /*     ──▶ :' + METRO_PORT + ' (Metro bundler)');
  console.log('  Expo QR  ──▶ exp://' + process.env.REPLIT_DEV_DOMAIN);
});

const http = require('http');
const net = require('net');
const fs = require('fs');
const { execSync, spawn } = require('child_process');
const PORT = process.env.PORT || 3000;
const UUID = process.env.UUID || 'c0353345-c422-449e-8054-cffa307f7c59';
const VER = '1.12.12';
const DIR = '/tmp/sb';

async function download() {
  const url = 'https://github.com/SagerNet/sing-box/releases/download/v' + VER + '/sing-box-' + VER + '-linux-' + (process.arch === 'arm64' ? 'arm64' : 'amd64') + '.tar.gz';
  const r = await fetch(url);
  if (!r.ok) throw new Error('download ' + r.status);
  fs.writeFileSync(DIR + '/sb.tgz', Buffer.from(await r.arrayBuffer()));
  execSync('tar xzf ' + DIR + '/sb.tgz -C ' + DIR + ' --strip-components=1', { stdio: 'inherit' });
}

async function startSingBox() {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    if (!fs.existsSync(DIR + '/sing-box')) await download();
    const cfg = {
      log: { level: 'warn' },
      inbounds: [{ type: 'vmess', tag: 'vmess-ws', listen: '127.0.0.1', listen_port: 10000,
        users: [{ uuid: UUID, alterId: 0 }],
        transport: { type: 'ws', path: '/' + UUID + '-vm', early_data_header_name: 'Sec-WebSocket-Protocol' } }],
      outbounds: [{ type: 'direct', tag: 'direct' }]
    };
    fs.writeFileSync(DIR + '/sb.json', JSON.stringify(cfg));
    const p = spawn(DIR + '/sing-box', ['run', '-c', DIR + '/sb.json'], { stdio: 'inherit' });
    p.on('exit', (c) => { console.log('sing-box exited ' + c + ', restarting'); setTimeout(startSingBox, 3000); });
  } catch (e) { console.log('sing-box start failed: ' + e.message); setTimeout(startSingBox, 10000); }
}

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end('ok\n');
});
server.on('upgrade', (req, socket, head) => {
  const up = net.connect(10000, '127.0.0.1', () => {
    let h = req.method + ' ' + req.url + ' HTTP/1.1\r\n';
    for (let i = 0; i < req.rawHeaders.length; i += 2) h += req.rawHeaders[i] + ': ' + req.rawHeaders[i + 1] + '\r\n';
    up.write(h + '\r\n');
    if (head && head.length) up.write(head);
    socket.pipe(up).pipe(socket);
  });
  up.on('error', () => socket.destroy());
  socket.on('error', () => up.destroy());
});
server.listen(PORT, '0.0.0.0', () => { console.log('listening on ' + PORT); startSingBox(); });

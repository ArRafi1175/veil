import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, mkdirSync } from 'node:fs';
import { networkInterfaces, totalmem } from 'node:os';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';

const windows = process.platform === 'win32';
const python = windows ? '.venv/Scripts/python.exe' : '.venv/bin/python';
const npm = (...args) => run(process.execPath, [process.env.npm_execpath, ...args]);
const revision = '77fe66a8e6d50223a929081ec0851d9a49153903';
const checkpoint = '.research/DiffVax/checkpoints/diffvax_trained.pth';
const checksum = 'b52500bf07a23aaf3d499adfaebe3e894c5d4fe2b4607fd6aa7fa64665bc43c0';
const [command, ...options] = process.argv.slice(2);
const portIndex = options.indexOf('--port');
const port = portIndex === -1 ? 4173 : Number(options[portIndex + 1]);
const phone = options.includes('--phone');
const tlsIndex = options.indexOf('--https');
const tls = tlsIndex === -1 ? [] : options.slice(tlsIndex + 1, tlsIndex + 3);
const url = (address) => (tls.length ? 'https://' : 'http://') + address + ':' + port;
const addresses = Object.entries(networkInterfaces()).flatMap(([name, entries]) =>
  (entries ?? []).filter(item => item.family === 'IPv4' && !item.internal).map(item => ({ name, address: item.address }))
);

function run(program, args) {
  const result = spawnSync(program, args, { stdio: 'inherit' });
  if (result.status !== 0) throw new Error(result.error?.message || program + ' exited with code ' + result.status);
}

function verifyModel() {
  return existsSync(checkpoint) && createHash('sha256').update(readFileSync(checkpoint)).digest('hex') === checksum;
}

async function portFree(host) {
  return await new Promise(resolve => {
    const server = createServer();
    server.once('error', () => resolve(false));
    server.listen(port, host, () => server.close(() => resolve(true)));
  });
}

async function host() {
  if (!existsSync(python)) throw new Error('Run npm run setup first.');
  if (!await portFree(phone ? '0.0.0.0' : '127.0.0.1')) throw new Error('Port is unavailable. Try --port 4174.');
  if (command === 'dev' || !existsSync('dist/index.html')) npm('run', 'build');
  const args = ['-m', 'uvicorn', 'veil.server:app', '--host', phone ? '0.0.0.0' : '127.0.0.1',
    '--port', String(port), '--no-access-log', '--limit-concurrency', '16', '--timeout-keep-alive', '5'];
  if (tls.length) args.push('--ssl-certfile', tls[0], '--ssl-keyfile', tls[1]);
  const hosts = ['localhost', '127.0.0.1', ...(phone ? addresses.map(item => item.address) : [])];
  const server = spawn(python, args, { stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, VEIL_ALLOWED_HOSTS: hosts.join(',') } });
  const done = new Promise(resolve => server.once('exit', resolve));
  const stop = () => server.kill();
  server.on('error', error => console.error(error.message));
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    let health;
    for (let attempt = 0; attempt < 120 && server.exitCode === null; attempt++) {
      try {
        const response = await fetch(url('127.0.0.1') + '/api/health', { signal: AbortSignal.timeout(1000) });
        if (response.ok) { health = await response.json(); break; }
      } catch {}
      await delay(250);
    }
    if (!health) throw new Error('Host health check failed. For HTTPS use a trusted certificate covering 127.0.0.1 and your LAN address.');
    console.log('VEIL\nYour image. Your consent. Your control.\n');
    console.log('Application: Running');
    console.log('Protection engine: ' + (health.ready ? 'DiffVax ready' : 'unavailable'));
    if (health.ready) console.log('Compute device: ' + health.device + '\nModel revision: ' + health.revision);
    console.log('Local URL: ' + url('127.0.0.1'));
    if (phone) {
      for (const address of addresses) {
        console.log('Phone URL (' + address.name + '): ' + url(address.address));
        run(python, ['-m', 'tools.qr', url(address.address)]);
      }
      console.log(addresses.length ? 'Connect your phone to the same network.' : 'No LAN IPv4 address detected.');
    }
    console.log('Press Ctrl+C to stop.');
    const code = await done;
    if (code && code !== 3221225786) process.exitCode = code;
  } finally {
    stop();
  }
}

try {
  const [nodeMajor, nodeMinor] = process.versions.node.split('.').map(Number);
  if (nodeMajor < 22 || (nodeMajor === 22 && nodeMinor < 12)) throw new Error('Install Node.js 22.12 or newer.');
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Choose a port from 1024 to 65535.');
  if (options.includes('--share')) throw new Error('Public tunnel hosting is unavailable. Use --phone on a trusted local network.');
  if (tlsIndex !== -1 && (tls.length !== 2 || !tls.every(path => existsSync(path)))) {
    throw new Error('Pass --https followed by your trusted certificate and private key paths.');
  }
  if (command === 'setup') {
    if (!existsSync(python)) run(windows ? 'py' : 'python3', [...(windows ? ['-3.13'] : []), '-m', 'venv', '.venv']);
    const version = spawnSync(python, ['-c', 'import sys; print(sys.version_info[:2])'], { encoding: 'utf8' });
    if (version.stdout?.trim() !== '(3, 13)') throw new Error('Install Python 3.13 and create a fresh .venv.');
    console.log('Installing Python dependencies and obtaining the upstream 36.8 MB DiffVax checkpoint.');
    run(python, ['-m', 'pip', 'install', '-r', 'requirements.txt']);
    if (!existsSync('.research/DiffVax/.git')) {
      mkdirSync('.research', { recursive: true });
      run('git', ['clone', '--no-checkout', 'https://github.com/ozdentarikcan/DiffVax.git', '.research/DiffVax']);
    }
    run('git', ['-C', '.research/DiffVax', 'checkout', '--detach', revision]);
    if (!verifyModel()) throw new Error('The downloaded checkpoint failed checksum verification.');
    npm('ci');
    npm('run', 'build');
  } else if (command === 'doctor') {
    console.log('Node: ' + process.version);
    console.log('RAM: ' + (totalmem() / 2 ** 30).toFixed(1) + ' GiB');
    console.log('Build: ' + (existsSync('dist/index.html') ? 'present' : 'run npm run build'));
    console.log('Checkpoint: ' + (verifyModel() ? 'SHA-256 verified' : 'run npm run setup'));
    console.log('LAN: ' + (addresses.map(item => item.address).join(', ') || 'no IPv4 interface'));
    let responding = false;
    try {
      const response = await fetch(url('127.0.0.1') + '/api/health', { signal: AbortSignal.timeout(1000) });
      responding = true;
      console.log('Server health: ' + (response.ok ? 'responding' : response.status));
    } catch { console.log('Server health: offline'); }
    console.log('Port ' + port + ': ' + (responding || !await portFree('127.0.0.1') ? 'in use' : 'available'));
    if (existsSync(python)) {
      run(python, ['--version']);
      run(python, ['-m', 'pip', 'check']);
      run(python, ['-c', 'import torch; print("PyTorch", torch.__version__, "CUDA available", torch.cuda.is_available())']);
    } else console.log('Python environment missing. Run npm run setup.');
  } else if (command === 'test') {
    run(python, ['-m', 'pytest', '-q']);
    npm('run', 'lint');
  } else if (['host', 'dev'].includes(command)) {
    await host();
  } else throw new Error('Use setup, host, dev, test or doctor.');
} catch (error) {
  console.error('VEIL: ' + error.message);
  process.exitCode = 1;
}

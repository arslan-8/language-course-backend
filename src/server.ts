import app from './app';
import { env } from './config/env';
import os from 'node:os';
import { startBackupCron } from './db/backup/cron'; // ← add

const PORT = Number(env.PORT ?? 4000);
const HOST = String(env.HOST ?? '0.0.0.0');

app.listen(PORT, HOST, () => {
  logAddresses(PORT, HOST);
  startBackupCron(); // ← start cron after server starts
});

function logAddresses(port: number, host: string) {
  const localUrls = [
    `http://localhost:${port}`,
    host === '127.0.0.1' ? `http://${host}:${port}` : null,
  ].filter(Boolean) as string[];

  const nets = os.networkInterfaces();
  const set = new Set<string>();

  for (const name of Object.keys(nets)) {
    for (const ni of nets[name] || []) {
      const famStr = String(ni.family);
      const fam = (famStr === '4' || famStr === 'IPv4') ? 'IPv4'
               : (famStr === '6' || famStr === 'IPv6') ? 'IPv6'
               : null;
      if (!fam || ni.internal) continue;
      if (fam === 'IPv4') set.add(`http://${ni.address}:${port}`);
      if (fam === 'IPv6') set.add(`http://[${ni.address}]:${port}`);
    }
  }

  const lanUrls = Array.from(set);

  // Prefer private IPv4 for the "Try" hint
  const privateV4 = lanUrls.find(u =>
    /^http:\/\/(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(u)
  ) || lanUrls.find(u => u.startsWith('http://'));

  console.log([
    '',
    'API listening:',
    `  Local:   ${localUrls.join('  |  ')}`,
    `  Network: ${lanUrls.length ? lanUrls.join('  |  ') : '(no LAN address detected)'}`,
    privateV4 ? `  Try:    ${privateV4}/api/health` : '',
    ''
  ].join('\n'));
}
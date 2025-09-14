import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import cron from 'node-cron';

const DB_URL = process.env.DATABASE_URL || '';
const BACKUP_ENABLED = (process.env.BACKUP_ENABLED ?? 'true').toLowerCase() !== 'false';
const BACKUP_DIR = process.env.BACKUP_DIR || path.resolve(process.cwd(), 'backups');

// Frequency: either explicit cron, or every N minutes (1–60)
const BACKUP_CRON = (process.env.BACKUP_CRON || '').trim() || null;
const EVERY_MIN = (() => {
  const n = Number(process.env.BACKUP_EVERY_MINUTES ?? 15);
  if (Number.isFinite(n) && n >= 1 && n <= 60) return Math.floor(n);
  return 15;
})();

// Retention: keep roughly X hours of backups → convert to file count
const BACKUP_RETENTION_HOURS = (() => {
  const n = Number(process.env.BACKUP_RETENTION_HOURS ?? 24);
  return Number.isFinite(n) && n > 0 ? n : 24;
})();
const BACKUP_RETENTION = Math.max(1, Math.ceil((BACKUP_RETENTION_HOURS * 60) / EVERY_MIN));

type ParsedUrl = {
  protocol: string; user: string; pass: string; host: string; port: string; db: string;
};

function parseDbUrl(url: string): ParsedUrl {
  const u = new URL(url);
  const protocol = u.protocol.replace(':','');
  const user = decodeURIComponent(u.username);
  const pass = decodeURIComponent(u.password);
  const host = u.hostname;
  const port = u.port || (protocol.startsWith('postgres') ? '5432' : '3306');
  const db = u.pathname.replace(/^\//,'');
  return { protocol, user, pass, host, port, db };
}

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

function stamp() {
  const d = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function rotate(dir: string, keep: number) {
  const files = (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
    .filter(f => f.endsWith('.sql') || f.endsWith('.sql.gz'))
    .map(f => ({ f, t: fs.statSync(path.join(dir, f)).mtime.getTime() }))
    .sort((a,b)=>b.t-a.t);
  for (let i=keep; i<files.length; i++) {
    try { fs.unlinkSync(path.join(dir, files[i].f)); } catch {}
  }
}

export async function performBackup(): Promise<void> {
  if (!DB_URL) {
    console.warn('[backup] DATABASE_URL not set, skipping.');
    return;
  }
  const { protocol, user, pass, host, port, db } = parseDbUrl(DB_URL);
  ensureDir(BACKUP_DIR);
  const file = path.join(BACKUP_DIR, `backup_${stamp()}.sql`);

  if (protocol.startsWith('postgres')) {
    await new Promise<void>((resolve, reject) => {
      const args = ['-h', host, '-p', port, '-U', user, '-d', db, '-F', 'p']; // plain SQL
      const child = spawn('pg_dump', args, {
        env: { ...process.env, PGPASSWORD: pass },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const out = fs.createWriteStream(file);
      child.stdout.pipe(out);
      child.stderr.on('data', (buf) => process.stderr.write(`[pg_dump] ${buf}`));
      child.on('error', reject);
      child.on('close', (code) => code === 0 ? resolve() : reject(new Error(`pg_dump exited ${code}`)));
    });
  } else if (protocol.startsWith('mysql')) {
    await new Promise<void>((resolve, reject) => {
      const args = ['-h', host, '-P', port, '-u', user, db];
      const child = spawn('mysqldump', args, {
        env: { ...process.env, MYSQL_PWD: pass },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const out = fs.createWriteStream(file);
      child.stdout.pipe(out);
      child.stderr.on('data', (buf) => process.stderr.write(`[mysqldump] ${buf}`));
      child.on('error', reject);
      child.on('close', (code) => code === 0 ? resolve() : reject(new Error(`mysqldump exited ${code}`)));
    });
  } else {
    console.warn(`[backup] Unsupported protocol "${protocol}". Skipping.`);
    return;
  }

  rotate(BACKUP_DIR, BACKUP_RETENTION);
  console.log(`[backup] Wrote ${file}`);
}

export function startBackupCron() {
  if (!BACKUP_ENABLED) {
    console.log('[backup] Disabled (BACKUP_ENABLED=false).');
    return;
  }

  const expr = BACKUP_CRON || `*/${EVERY_MIN} * * * *`;
  if (!cron.validate(expr)) {
    console.warn(`[backup] Invalid CRON expression "${expr}". Backup cron not scheduled.`);
    return;
  }

  console.log(
    `[backup] Scheduled (${expr}) → ${BACKUP_DIR} | every ${EVERY_MIN} min | retention ≈ ${BACKUP_RETENTION_HOURS}h (~${BACKUP_RETENTION} files)`
  );

  cron.schedule(expr, () => {
    performBackup().catch(err => console.error('[backup] error:', err.message));
  });
}
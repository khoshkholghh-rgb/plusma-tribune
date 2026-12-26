import fs from 'node:fs';
import path from 'node:path';
import { initDatabase } from './db.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

export function runBackup(db, backupDir = path.join(ROOT_DIR, 'data', 'backups'), keep = 14) {
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dest = path.join(backupDir, `tribune-${stamp}.db`);
  const escaped = dest.replace(/'/g, "''");
  db.exec(`VACUUM INTO '${escaped}'`);

  const files = fs.readdirSync(backupDir)
    .filter((f) => f.startsWith('tribune-') && f.endsWith('.db'))
    .sort()
    .reverse();

  for (const old of files.slice(keep)) {
    fs.unlinkSync(path.join(backupDir, old));
  }

  return { file: path.basename(dest), path: dest, size: fs.statSync(dest).size, retained: Math.min(files.length, keep) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const db = initDatabase();
  const res = runBackup(db);
  console.log(JSON.stringify({ ok: true, backup: res }));
  db.close();
}

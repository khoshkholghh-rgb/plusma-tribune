import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { initDatabase } from './db.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

export function runBackup(db, backupDir = path.join(ROOT_DIR, 'data', 'backups'), keep = 14) {
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dest = path.join(backupDir, `tribune-${stamp}.db`);
  const escaped = dest.replace(/'/g, "''");
  db.exec(`VACUUM INTO '${escaped}'`);

  const uploadsDir = path.join(ROOT_DIR, 'web', 'uploads');
  let uploadsArchive = null;
  if (fs.existsSync(uploadsDir) && fs.readdirSync(uploadsDir).length > 0) {
    const upDest = path.join(backupDir, `uploads-${stamp}.tar.gz`);
    execFileSync('tar', ['-czf', upDest, '-C', path.join(ROOT_DIR, 'web'), 'uploads']);
    uploadsArchive = path.basename(upDest);
  }

  for (const prefix of ['tribune-', 'uploads-']) {
    const ext = prefix === 'tribune-' ? '.db' : '.tar.gz';
    const files = fs.readdirSync(backupDir)
      .filter((f) => f.startsWith(prefix) && f.endsWith(ext))
      .sort()
      .reverse();
    for (const old of files.slice(keep)) {
      fs.unlinkSync(path.join(backupDir, old));
    }
  }

  const dbFiles = fs.readdirSync(backupDir).filter((f) => f.startsWith('tribune-') && f.endsWith('.db'));
  return {
    file: path.basename(dest),
    path: dest,
    size: fs.statSync(dest).size,
    uploadsArchive,
    retained: Math.min(dbFiles.length, keep)
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const db = initDatabase();
  const res = runBackup(db);
  console.log(JSON.stringify({ ok: true, backup: res }));
  db.close();
}

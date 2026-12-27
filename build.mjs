import { mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
for (const file of ['index.html','styles.css','game.js','manifest.webmanifest','icon.svg']) {
  if (!existsSync(file)) continue;
  copyFileSync(file, `dist/${file}`);
}
const check = spawnSync(process.execPath, ['--check', 'dist/game.js'], { stdio: 'inherit' });
if (check.status !== 0) throw new Error('Built game JavaScript failed syntax validation.');

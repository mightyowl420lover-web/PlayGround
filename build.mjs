import { mkdirSync, copyFileSync, cpSync, existsSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
for (const file of ['index.html','styles.css','game.js','manifest.webmanifest','icon.svg']) {
  if (existsSync(file)) copyFileSync(file, `dist/${file}`);
}

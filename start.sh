#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
BUILD_DIR="$PROJECT_DIR/dist"
export PROJECT_DIR BUILD_DIR PORT

run() {
  /usr/bin/time -p "$@"
}

if [[ ! "$PORT" =~ ^[0-9]+$ ]] || (( PORT < 1 || PORT > 65535 )); then
  echo "PORT must be an integer from 1 to 65535 (received: $PORT)." >&2
  exit 1
fi

run mkdir -p "$BUILD_DIR"

# Install and build an existing package-based app when one is present.
if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    run npm ci --no-audit --no-fund
  else
    run npm install --no-audit --no-fund
  fi
  run npm run build --if-present
fi

# The repository may be an intentionally bare scaffold. Keep a valid static
# deployment artifact so the preview can explain that no app source was found.
if [[ ! -f "$BUILD_DIR/index.html" ]]; then
  run node --input-type=module <<'NODE'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const output = process.env.BUILD_DIR
mkdirSync(output, { recursive: true })
writeFileSync(join(output, 'index.html'), `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#11151a">
  <title>PlayGround · Preview</title>
  <style>
    :root { color-scheme: dark; font-family: Inter, ui-sans-serif, system-ui, sans-serif; background: #11151a; color: #f3f0e8; }
    * { box-sizing: border-box; }
    body { min-height: 100vh; margin: 0; display: grid; place-items: center; padding: 24px; background: radial-gradient(ellipse at 50% 0%, #263039 0, #11151a 65%); }
    main { width: min(100%, 680px); border: 1px solid #3a444d; border-radius: 20px; padding: clamp(28px, 7vw, 56px); background: #171d23; box-shadow: 0 24px 80px #0008; }
    .eyebrow { color: #b2c7b6; font-size: 12px; font-weight: 700; letter-spacing: .18em; text-transform: uppercase; }
    h1 { margin: 16px 0 12px; font-size: clamp(36px, 8vw, 60px); letter-spacing: -.055em; line-height: 1; }
    p { color: #b9c0c4; font-size: 16px; line-height: 1.7; }
    .status { margin-top: 28px; border-top: 1px solid #354047; padding-top: 20px; color: #d4ded6; font-size: 14px; }
    .dot { display: inline-block; width: 8px; height: 8px; margin-right: 9px; border-radius: 50%; background: #90d3a0; box-shadow: 0 0 14px #90d388; }
  </style>
</head>
<body>
  <main>
    <div class="eyebrow">PlayGround · Static preview</div>
    <h1>Preview is online.</h1>
    <p>The project currently has no app source or build configuration. Add the application files to this project and the startup script will install dependencies, build them, and serve the generated static output from <code>dist/</code>.</p>
    <div class="status"><span class="dot" aria-hidden="true"></span>Web server ready</div>
  </main>
</body>
</html>
`)
NODE
fi

# Publish deployment metadata only to the worker's metadata directory.
if [[ -z "${OPENCODE_WEB_DIR:-}" ]]; then
  echo 'OPENCODE_WEB_DIR is required for deployment metadata.' >&2
  exit 1
fi
run mkdir -p "$OPENCODE_WEB_DIR"
run node --input-type=module <<'NODE'
import { writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
const project = resolve(process.env.PROJECT_DIR)
const directory = resolve(process.env.BUILD_DIR)
if (!directory.startsWith(project + '/')) throw new Error('Built static directory must be inside PROJECT_DIR.')
writeFileSync(join(process.env.OPENCODE_WEB_DIR, 'deployment-output.json'), JSON.stringify({ project, directory }))
NODE

# Serve the built directory in the foreground; the controller owns this process.
run node --input-type=module <<'NODE'
import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
const root = resolve(process.env.BUILD_DIR)
const port = Number(process.env.PORT || 3000)
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' }
const server = createServer((req, res) => {
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) } catch { res.writeHead(400).end('Bad request'); return }
  let target = resolve(root, '.' + pathname)
  if (target !== root && !target.startsWith(root + '/')) { res.writeHead(403).end('Forbidden'); return }
  try {
    if (statSync(target).isDirectory()) target = join(target, 'index.html')
    const info = statSync(target)
    if (!info.isFile()) throw new Error('not a file')
    res.writeHead(200, { 'Content-Type': types[extname(target)] || 'application/octet-stream', 'Content-Length': info.size, 'Cache-Control': 'no-cache' })
    createReadStream(target).pipe(res)
  } catch { res.writeHead(404).end('Not found') }
})
server.listen(port, '0.0.0.0', () => console.log(`Serving ${root} on port ${port}`))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)))
NODE

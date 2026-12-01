#!/usr/bin/env node
/* Minimal dependency-free static server for the Deepwoken build. */
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { extname, join, resolve, dirname } from 'node:path'

const root = resolve(dirname(new URL(import.meta.url).pathname), '..')
const port = Number(process.env.PORT || 3000)
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
}

const payload = { project: root, directory: root }
if (process.env.OPENCODE_WEB_DIR) {
  mkdirSync(process.env.OPENCODE_WEB_DIR, { recursive: true })
  writeFileSync(join(process.env.OPENCODE_WEB_DIR, 'deployment-output.json'), JSON.stringify(payload))
}
writeFileSync(join(root, 'deployment-output.json'), JSON.stringify(payload, null, 2) + '\n')

const server = createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    let file = resolve(root, '.' + pathname)
    if (file !== root && !file.startsWith(root + '/')) { res.writeHead(404); res.end('Not found'); return }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file)) { res.writeHead(404); res.end('Not found'); return }
    res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.end(readFileSync(file))
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
})

server.listen(port, '0.0.0.0', () => {
  console.log(`Deepwoken served from ${root}`)
  console.log(`Listening on http://0.0.0.0:${port}`)
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)))
}

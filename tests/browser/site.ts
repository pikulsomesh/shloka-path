import { execFileSync } from 'node:child_process'
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, extname, join } from 'node:path'

const types: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
}

/** Serves a copy of the build that a test can change, the way new releases do. */
export async function serveCopy() {
  const root = mkdtempSync(join(tmpdir(), 'shloka-'))
  cpSync('dist', root, { recursive: true })
  const requests: string[] = []
  const server = createServer((request, response) => {
    const path = new URL(request.url!, 'http://localhost').pathname.replace('/shloka-path/', '') || 'index.html'
    requests.push(path)
    try {
      const body = readFileSync(join(root, path))
      response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' })
      response.end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((done) => server.listen(0, done))
  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}/shloka-path/`,
    requests,
    read: (path: string) => readFileSync(join(root, path), 'utf8'),
    write(path: string, body: string | Buffer) {
      mkdirSync(dirname(join(root, path)), { recursive: true })
      writeFileSync(join(root, path), body)
    },
    copy: (from: string, to: string) => copyFileSync(join(root, from), join(root, to)),
    /** The files in a folder, as paths from the top of the site. */
    list: (folder: string) => readdirSync(join(root, folder)).map((file) => `${folder}/${file}`),
    remove: (path: string) => rmSync(join(root, path)),
    release: () => execFileSync('node', ['tools/build-sw.mjs', root]),
    close() {
      server.closeAllConnections()
      server.close()
      rmSync(root, { recursive: true, force: true })
    },
  }
}

/** A second of a quiet tone, as a WAV file. */
export function tone(seconds = 1, pitch = 220): Buffer {
  const rate = 8000
  const samples = seconds * rate
  const wav = Buffer.alloc(44 + samples * 2)
  wav.write('RIFF', 0)
  wav.writeUInt32LE(36 + samples * 2, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(rate, 24)
  wav.writeUInt32LE(rate * 2, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(samples * 2, 40)
  for (let i = 0; i < samples; i++) wav.writeInt16LE(Math.round(3000 * Math.sin((2 * Math.PI * pitch * i) / rate)), 44 + i * 2)
  return wav
}

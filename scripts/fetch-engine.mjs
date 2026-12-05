#!/usr/bin/env node
/**
 * Downloads the Stockfish 19 lite single-threaded WebAssembly build.
 * Single-threaded means no SharedArrayBuffer / COOP+COEP headers required.
 */
import { createWriteStream, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const VERSION = 'v19.0.1'
const FILES = ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']
const BASE = `https://github.com/nmrugg/stockfish.js/releases/download/${VERSION}`
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dest = join(root, 'public', 'engine')

mkdirSync(dest, { recursive: true })

for (const file of FILES) {
  const target = join(dest, file)
  if (existsSync(target)) {
    console.log(`✓ already present: ${file}`)
    continue
  }
  console.log(`↓ ${BASE}/${file}`)
  const response = await fetch(`${BASE}/${file}`, { redirect: 'follow' })
  if (!response.ok || !response.body) {
    throw new Error(`Download failed for ${file}: HTTP ${response.status}`)
  }
  await pipeline(Readable.fromWeb(response.body), createWriteStream(target))
  console.log(`✓ ${file}`)
}

console.log('\nEngine files are in public/engine/. Serve .wasm as application/wasm.')

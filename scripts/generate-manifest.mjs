#!/usr/bin/env node

import { readdirSync, statSync, readFileSync, writeFileSync } from 'fs'
import { join, extname } from 'path'
import { createHash } from 'crypto'
import os from 'os'
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'
import { fileURLToPath } from 'url'

const ROMS_DIR = new URL('../roms', import.meta.url).pathname
const SCRIPT_PATH = fileURLToPath(import.meta.url)
const CONCURRENCY = Math.min(os.cpus().length, 12)
const PARALLEL_THRESHOLD = 100

function hashFile(filePath) {
  return createHash('md5').update(readFileSync(filePath)).digest('hex').slice(0, 12)
}

if (!isMainThread) {
  const results = workerData.items.map(({ dirPath, nesFile }) => ({
    nesFile,
    dirPath,
    id: hashFile(join(dirPath, nesFile)),
  }))
  parentPort.postMessage(results)
} else {
  const entries = []

  for (const dir of readdirSync(ROMS_DIR).sort((a, b) => a.localeCompare(b, 'zh-CN'))) {
    const dirPath = join(ROMS_DIR, dir)
    if (!statSync(dirPath).isDirectory()) continue

    const files = readdirSync(dirPath)
    const nesFile = files.find((f) => extname(f).toLowerCase() === '.nes')
    if (!nesFile) continue

    entries.push({ dir, dirPath, nesFile, files })
  }

  const hashMap = new Map()

  if (entries.length >= PARALLEL_THRESHOLD) {
    const chunkSize = Math.ceil(entries.length / CONCURRENCY)
    const chunks = Array.from({ length: CONCURRENCY }, (_, i) =>
      entries.slice(i * chunkSize, (i + 1) * chunkSize).map(({ dirPath, nesFile }) => ({ dirPath, nesFile }))
    ).filter((c) => c.length > 0)

    const hashResults = await Promise.all(
      chunks.map(
        (items) =>
          new Promise((resolve, reject) => {
            const worker = new Worker(SCRIPT_PATH, { workerData: { items } })
            worker.on('message', resolve)
            worker.on('error', reject)
          })
      )
    )

    for (const batch of hashResults) {
      for (const { dirPath, id } of batch) {
        hashMap.set(dirPath, id)
      }
    }
  } else {
    for (const { dirPath, nesFile } of entries) {
      hashMap.set(dirPath, hashFile(join(dirPath, nesFile)))
    }
  }

  const games = []
  const duplicates = new Map()

  for (const { dir, dirPath, nesFile, files } of entries) {
    const id = hashMap.get(dirPath)
    const nesPath = join(dirPath, nesFile)

    if (duplicates.has(id) || games.some((g) => g.id === id)) {
      if (!duplicates.has(id)) duplicates.set(id, [games.find((g) => g.id === id).name])
      duplicates.get(id).push(dir)
      continue
    }

    const hasCover = files.some((f) => f === 'cover.jpg')

    games.push({
      id,
      name: dir,
      cover: hasCover ? `roms/${dir}/cover.jpg` : '',
      size: statSync(nesPath).size,
      rom: `roms/${dir}/${nesFile}`,
    })
  }

  const manifest = { total: games.length, timestamp: Date.now(), games }

  writeFileSync(join(ROMS_DIR, '..', 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')

  const elapsed = ((performance.now()) / 1000).toFixed(2)
  const redundant = entries.length - games.length
  console.log(`✓ manifest.json  ${games.length} games | ${duplicates.size} duplicates | ${elapsed}s`)

  if (duplicates.size > 0) {
    const lines = []
    for (const [id, names] of duplicates) {
      lines.push(` [${id}]`)
      const [kept, ...removed] = names
      lines.push(` ├ ${kept}       ← kept`)
      for (let i = 0; i < removed.length; i++) {
        const prefix = i === removed.length - 1 ? '└' : '├'
        lines.push(` ${prefix} ${removed[i]}`)
      }
      lines.push('')
    }
    lines.pop()

    const title = `Duplicates (${duplicates.size} groups, ${redundant} redundant ROMs)`

    console.log(`\n╔══ ${title} ══`)
    console.log('║')
    for (const line of lines) {
      console.log(`║${line}`)
    }
    console.log('║')
    console.log('╚══')
  }
}

#!/usr/bin/env node

import { readdirSync, statSync, writeFileSync } from 'fs'
import { join, extname, dirname } from 'path'
import { fileURLToPath } from 'url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ROMS_DIR = join(ROOT, 'roms')

const games = []

for (const dir of readdirSync(ROMS_DIR).sort((a, b) => a.localeCompare(b, 'zh-CN'))) {
  const dirPath = join(ROMS_DIR, dir)
  if (!statSync(dirPath).isDirectory()) continue

  const files = readdirSync(dirPath)
  const nesFile = files.find((f) => extname(f).toLowerCase() === '.nes')
  if (!nesFile) continue

  const nesPath = join(dirPath, nesFile)

  const romRelativePath = `roms/${dir}/${nesFile}`
  const coverRelativePath = `roms/${dir}/cover.jpg`

  games.push({
    id: String(games.length + 1),
    name: dir,
    cover: coverRelativePath,
    size: statSync(nesPath).size,
    rom: romRelativePath,
  })
}

const manifest = {
  total: games.length,
  timestamp: Date.now(),
  games,
}

writeFileSync(join(ROOT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log(`Generated manifest.json with ${games.length} games`)

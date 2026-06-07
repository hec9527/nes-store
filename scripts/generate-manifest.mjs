#!/usr/bin/env node

import { readdirSync, statSync, writeFileSync } from 'fs'
import { join, extname } from 'path'

const ROMS_DIR = new URL('../roms', import.meta.url).pathname

const games = []

for (const dir of readdirSync(ROMS_DIR).sort((a, b) => a.localeCompare(b, 'zh-CN'))) {
  const dirPath = join(ROMS_DIR, dir)
  if (!statSync(dirPath).isDirectory()) continue

  const files = readdirSync(dirPath)
  const nesFile = files.find((f) => extname(f).toLowerCase() === '.nes')
  if (!nesFile) continue

  const nesPath = join(dirPath, nesFile)
  const hasCover = files.some((f) => f === 'cover.jpg')

  games.push({
    id: dir,
    name: dir,
    rom: `roms/${dir}/${nesFile}`,
    size: statSync(nesPath).size,
    ...(hasCover ? { cover: `roms/${dir}/cover.jpg` } : {}),
  })
}

const manifest = { games, total: games.length, updatedAt: new Date().toISOString() }

writeFileSync(join(ROMS_DIR, '..', 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log(`Generated manifest.json with ${games.length} games`)

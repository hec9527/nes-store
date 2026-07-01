#!/usr/bin/env node

import { readdirSync, statSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'fs'
import { join, extname, dirname } from 'path'
import { fileURLToPath } from 'url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ROMS_DIR = join(ROOT, 'roms')
const COVERS_DIR = join(ROOT, 'covers')

if (!existsSync(COVERS_DIR)) {
  mkdirSync(COVERS_DIR, { recursive: true })
}

const games = []

for (const dir of readdirSync(ROMS_DIR).sort((a, b) => a.localeCompare(b, 'zh-CN'))) {
  const dirPath = join(ROMS_DIR, dir)
  if (!statSync(dirPath).isDirectory()) continue

  const files = readdirSync(dirPath)
  const nesFile = files.find((f) => extname(f).toLowerCase() === '.nes')
  if (!nesFile) continue

  const nesPath = join(dirPath, nesFile)

  // 使用中文相对路径，保持可直接解析
  const romRelativePath = `roms/${dir}/${nesFile}`
  const coverRelativePath = `covers/${dir}.jpg`

  // 若源目录存在封面，则拷贝到 covers/<中文名>.jpg
  const srcCover = join(dirPath, 'cover.jpg')
  if (existsSync(srcCover)) {
    const dstCover = join(COVERS_DIR, `${dir}.jpg`)
    try {
      copyFileSync(srcCover, dstCover)
    } catch {
      // 忽略拷贝失败，仍输出协议要求的相对路径
    }
  }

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

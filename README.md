# NES Store

NES ROM 游戏仓库，为 [nes-web](https://github.com/hec9527/nes-web) 提供游戏资源。

## 目录结构

```
roms/
├── 超级马里奥/
│   ├── 超级马里奥.nes
│   └── cover.jpg
├── 魂斗罗/
│   ├── 魂斗罗.nes
│   └── cover.jpg
└── ...
manifest.json              ← 自动生成的游戏索引
```

## 添加游戏

1. 在 `roms/` 下创建以游戏名命名的目录
2. 放入 `.nes` ROM 文件和 `cover.jpg` 封面图
3. 运行 `npm run manifest` 重新生成索引

## 生成 manifest

```bash
npm run manifest
```

## 订阅使用

请使用一下订阅链接

```zsh
https://cdn.jsdelivr.net/gh/hec9527/nes-store@master/manifest.json
```

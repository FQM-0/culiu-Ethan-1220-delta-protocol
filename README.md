# DELTA PROTOCOL · 战术搜打撤射击游戏

> 仓库地址：https://github.com/FQM-0/culiu-Ethan-1220-delta-protocol

## 项目简介

一款运行在浏览器里的第一人称「搜打撤」（Extraction Shooter）游戏。玩家作为 HAZARD OPS 分部的特勤干员进入 09 号封锁区，搜刮物资、与敌方干员交火，达成目标后带着战利品撤离；撤离所得进入仓库并结算资金，用于下一次行动。

与常见的「无限子弹打靶」式网页 FPS 不同，本项目使用**真实 glTF 模型与 PBR 贴图**：关卡 `level.glb`（7.8 MB）、AK-47 视图模型（13.5 MB）、带动画的士兵模型、以及集装箱、路障、油桶、弹药箱等场景道具，渲染管线基于 Three.js ES Module。

## 主要功能

- **搜打撤循环**：进入封锁区 → 搜刮 → 撤离结算 → 仓库与资金 → 再次进入（HUD 显示 STASH BALANCE / EXTRACTS / RAIDS / BEST）
- **真实资产管线**：`GLTFLoader` 按顺序加载关卡、枪械、士兵与道具，带加载进度界面（LOADING CONTAINER YARD / AK-47 VIEWMODEL / HELIX OPERATORS…）
- **枪械系统**：AK-47 视图模型与服务手枪，弹匣、换弹、开镜、后坐力与命中反馈
- **战术 HUD**：TACMAP 小地图（Canvas 实时绘制）、血量与低血量警告、受击方向闪屏、准星与命中标记
- **敌方干员**：带骨骼动画的 `Soldier.glb` + `SkeletonUtils` 克隆，具备巡逻与交火行为
- **场景氛围**：柏油路面与集装箱 PBR 贴图、体积雾/暗角/胶片颗粒等后处理叠加层

## 技术栈

| 层 | 技术 |
|---|---|
| 后端 | Python 3.13 + Flask 3.1（只做静态托管与 `/healthz`，`static_url_path=""` 让 `assets/`、`vendor/` 相对路径直接生效） |
| 渲染 | Three.js（ES Module，`vendor/three.module.js` 1.2 MB） |
| 模型/贴图 | glTF / GLB + KTX 纹理，Blender 导出资产（33 个模型文件） |
| 前端逻辑 | 原生 ES Module（`script.js` 172 KB 单文件，无构建步骤） |
| 线上运行 | gunicorn（`gunicorn app:app`） |

## 项目架构

```
sjz/
├── app.py                    Flask 入口：/ 与 /healthz
├── requirements.txt          flask / werkzeug / gunicorn（版本已锁定）
├── check.py                  deploy-kit-v1 部署自检（12 项）
├── static/
│   ├── index.html            单页骨架：加载页、HUD、战术地图、结算界面
│   ├── style.css             全站样式（45 KB）
│   ├── script.js             游戏主逻辑（172 KB）：资源加载、武器、敌人、HUD
│   ├── assets/
│   │   ├── models/           level.glb、ak47.glb、Soldier.glb、集装箱/路障/油桶/弹药箱等
│   │   ├── textures/         柏油、集装箱等 PBR 贴图
│   │   └── fonts/
│   └── vendor/
│       ├── three.module.js   Three.js 主体
│       ├── loaders/          GLTFLoader
│       ├── utils/            SkeletonUtils（骨骼克隆）
│       └── environments/     RoomEnvironment
└── data/                     运行时目录（自动创建，已被 .gitignore 忽略）
```

## 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `DATA_DIR` | 项目根目录下的 `data/` | 运行时目录；本项目不落库，保留该目录以统一部署约定 |

## 本地运行 / 部署

```bash
pip install -r requirements.txt

# 本地调试
flask --app app run --port 5000 --host 0.0.0.0

# 线上
gunicorn app:app
```

## 自检

```bash
python check.py
```

预期输出「全部 12 项通过，可以提交到 GitHub 了」。首次打开需要加载约 25 MB 的模型与贴图，加载完成前会显示加载进度。

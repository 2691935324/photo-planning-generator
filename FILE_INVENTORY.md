# 摄影前期策划方案生成器 — 项目文件清单

> 技术栈：Next.js 14 (App Router) + TypeScript + Tailwind CSS + IndexedDB
> 更新日期：2026-06-08

---

## 根目录 — 配置文件 (12 个)

| 文件 | 用途 |
|---|---|
| `package.json` | 项目包配置，依赖 Next.js / React / framer-motion / html2canvas / lucide-react / tailwind-merge |
| `package-lock.json` | npm 依赖锁定 |
| `tsconfig.json` | TypeScript 编译配置，`@/*` 路径别名 |
| `next.config.js` | Next.js 配置，禁用图片优化 (images.unoptimized) |
| `tailwind.config.js` | Tailwind CSS 配置，primary 色板 (Sky 蓝色系) |
| `postcss.config.js` | PostCSS 配置 (tailwindcss + autoprefixer) |
| `next-env.d.ts` | Next.js TypeScript 环境声明 (自动生成) |
| `tsconfig.tsbuildinfo` | TypeScript 增量编译缓存 |
| `.env.local` | 环境变量：DeepSeek / 和风天气 / 火山方舟 / 高德地图 API Key |
| `.gitignore` | Git 忽略规则 |
| `.DS_Store` | macOS 系统文件 |

---

## 根目录 — 文档文件 (12 个)

| 文件 | 用途 |
|---|---|
| `README.md` | 项目说明文档 |
| `CHANGELOG.md` | 版本变更日志 (v1.0 - v1.4) |
| `用户使用指南.md` | 用户使用指南 (原始 Markdown) |
| `FILE_INVENTORY.md` | 本文件 — 项目文件清单 |
| `dev.log` | 开发日志 |
| `DESIGN_SYSTEM.md` | 设计系统文档 |
| `DESIGN-UNIFICATION-COMPLETE.md` | 设计统一完成记录 |
| `FIGMA_WORKFLOW_GUIDE.md` | Figma 工作流指南 |
| `FONT_SETUP.md` | 字体配置说明 |
| `LIGHT_THEME_APPLIED.md` | 浅色主题应用记录 |
| `REDESIGN-SUMMARY.md` | UI 重设计总结 |
| `RESPONSIVE-FROGLASS-REPORT.md` | 响应式适配报告 |
| `UI-REDESIGN-PLAN.md` | UI 重设计计划 |
| `YELLOW_UPDATED.md` | 黄色主题更新记录 |

---

## `.claude/` — Claude AI 编辑器配置 (2 个)

| 文件 | 用途 |
|---|---|
| `.claude/settings.json` | Claude AI 编辑器全局设置 |
| `.claude/settings.local.json` | Claude AI 编辑器本地设置 |

---

## `app/` — Next.js App Router (核心)

### 页面路由 (5 个)

| 文件 | 用途 | 行数 |
|---|---|---|
| `app/layout.tsx` | 根布局，HTML 结构、元数据、高德地图脚本加载 | ~50 |
| `app/page.tsx` | 首页 — 计划卡片列表、拖拽排序、搜索、导入导出 | ~600 |
| `app/create/page.tsx` | 创建页 — 表单、AI 生图、地图选点、路线规划、草稿保存 | ~1100 |
| `app/plan/[id]/page.tsx` | 详情页 — 天气查询、例图展示、导出图片 | ~500 |
| `app/plan/[id]/edit/page.tsx` | 编辑页 — 复用创建逻辑、预填充已有数据 | ~100 |

### 样式与字体 (2 个)

| 文件 | 用途 |
|---|---|
| `app/globals.css` | 全局样式 — Tailwind 指令、中文字体、Design Tokens、按钮/卡片/标签/导航栏样式 |
| `app/fonts.ts` | 字体配置 — OPPO 鸿蒙体加载说明 |

### `app/components/` — 应用级组件 (1 个)

| 文件 | 用途 |
|---|---|
| `app/components/SmartBackground.tsx` | 智能背景 — 根据窗口尺寸动态调整背景样式 |

### `app/api/` — API 路由 / 服务端接口 (5 个)

| 文件 | 用途 | 对接服务 |
|---|---|---|
| `app/api/ai-fill/route.ts` | AI 智能填充 — 根据主题/地点/日期自动生成风格/灵感/器材建议 | DeepSeek API |
| `app/api/weather/route.ts` | 天气查询 — 根据城市查询天气 (内置城市 ID 映射) | 和风天气 API |
| `app/api/route-plan/route.ts` | 路线规划 — 驾车/步行/公交路线及步骤 | 高德地图 API |
| `app/api/amap-search/route.ts` | POI 搜索 — 代理高德 POI 关键词搜索 | 高德地图 REST API |
| `app/api/generate-image/route.ts` | AI 图片生成 — 根据文本描述生成参考图片 | 火山方舟 Seedream 5.0 |

---

## `components/` — 可复用组件 (10 个)

### 业务组件 (2 个)

| 文件 | 用途 |
|---|---|
| `components/AmapPicker.tsx` | 高德地图地点选择器 — 弹窗交互、搜索选点、地图点击选点 |
| `components/RoutePlanner.tsx` | 路线规划 — 驾车/步行/公交模式、路线步骤/距离/时间展示 |

### `components/ui/` — UI 基础组件 (8 个)

| 文件 | 用途 |
|---|---|
| `components/ui/shimmer-button.tsx` | 微光闪烁按钮 — shimmer 动画效果 |
| `components/ui/gradient-text.tsx` | 渐变文字 — 文字渐变色效果 |
| `components/ui/arknights-card.tsx` | 明日方舟风格卡片 — default / hero / featured 变体 |
| `components/ui/arknights-button.tsx` | 明日方舟风格按钮 — primary / secondary / outline 变体 |
| `components/ui/arknights-button.figma.tsx` | ArknightsButton 的 Figma Code Connect 映射 |
| `components/ui/arknights-card.figma.tsx` | ArknightsCard 的 Figma Code Connect 映射 |
| `components/ui/border-beam.tsx` | 边框光束动画 — 边框流光效果 |
| `components/ui/glass-card.tsx` | 毛玻璃卡片 — low / medium / high 模糊强度 |

---

## `lib/` — 工具库与业务逻辑 (10 个)

| 文件 | 用途 |
|---|---|
| `lib/db.ts` | IndexedDB 封装 — PhotoPlanDB 类，增删改查、排序持久化 |
| `lib/dataPort.ts` | 数据导入导出 — JSON 文件下载/上传、去重校验 |
| `lib/draftStore.ts` | 草稿自动保存 — localStorage、2s debounce、3MB 上限 |
| `lib/format.ts` | 日期格式化 — ISO 日期 → YYYY/MM/DD 统一处理 |
| `lib/utils.ts` | 通用工具 — cn() 合并 clsx + tailwind-merge |
| `lib/design-system.ts` | Design Tokens — 配色(黄色主色)、圆角、阴影、间距常量 |
| `lib/shared-styles.tsx` | 共享样式组件 — 终末地风格 (白底/黑字/细灰线/黄色方块)、YellowBullet、LabelText、BlackButton、Divider 等 |
| `lib/amap.ts` | 高德地图 SDK 加载器 — 动态加载 JS API v1.4.15 |
| `lib/exportImage.ts` | 图片导出 (完整版) — html2canvas 导出为 JPG，横版/竖版 |
| `lib/exportImageCore.ts` | 图片导出 (精简版) — 仅核心 DOM → JPG，无方案数据依赖 |

---

## `types/` — TypeScript 类型定义 (1 个)

| 文件 | 用途 |
|---|---|
| `types/index.ts` | 核心类型 — PhotoPlan、PhotoPlanCard、ItineraryItem、RouteInfo 等 |

---

## `public/` — 静态资源 (5 个)

| 文件 | 用途 |
|---|---|
| `public/background.png` | PNG 格式背景图 |
| `public/background.svg` | SVG 格式背景图 (全局使用) |
| `public/guide.html` | 用户使用指南 (终末地风格美化版) |
| `public/fonts/OPPO-Hongmengti-Regular.ttf` | OPPO 鸿蒙体字体文件 |
| `public/fonts/README.md` | 字体使用说明 |

---

## 目录总览

```
摄影前期策划生成网站/
├── .claude/                          # Claude AI 编辑器配置
├── app/                              # Next.js App Router (核心)
│   ├── layout.tsx                    #   根布局
│   ├── globals.css                   #   全局样式
│   ├── fonts.ts                      #   字体配置
│   ├── page.tsx                      #   首页 — 计划卡片列表
│   ├── components/
│   │   └── SmartBackground.tsx       #   智能背景
│   ├── create/
│   │   └── page.tsx                  #   创建页 — 表单 + AI 生图
│   ├── plan/[id]/
│   │   ├── page.tsx                  #   详情页 — 天气 + 导出
│   │   └── edit/page.tsx             #   编辑页
│   └── api/                          #   服务端 API
│       ├── ai-fill/route.ts          #   DeepSeek AI 填充
│       ├── weather/route.ts          #   和风天气查询
│       ├── route-plan/route.ts       #   高德路线规划
│       ├── amap-search/route.ts      #   高德 POI 搜索
│       └── generate-image/route.ts   #   Seedream AI 生图
├── components/                       # 可复用组件
│   ├── AmapPicker.tsx                #   地图选点器
│   ├── RoutePlanner.tsx              #   路线规划组件
│   └── ui/                           #   UI 基础组件
│       ├── shimmer-button.tsx
│       ├── gradient-text.tsx
│       ├── arknights-card.tsx
│       ├── arknights-button.tsx
│       ├── border-beam.tsx
│       └── glass-card.tsx
├── lib/                              # 工具库
│   ├── db.ts                         #   IndexedDB
│   ├── dataPort.ts                   #   导入导出
│   ├── draftStore.ts                 #   草稿保存
│   ├── format.ts                     #   日期格式化
│   ├── utils.ts                      #   通用工具
│   ├── design-system.ts              #   Design Tokens
│   ├── shared-styles.tsx             #   共享样式
│   ├── amap.ts                       #   地图加载器
│   ├── exportImage.ts                #   图片导出
│   └── exportImageCore.ts            #   图片导出核心
├── types/
│   └── index.ts                      # TypeScript 类型定义
├── public/                           # 静态资源
│   ├── background.svg
│   ├── background.png
│   ├── guide.html
│   └── fonts/
└── 配置文件 (11个) + 文档 (14个)
```

---

## 统计

| 类别 | 数量 |
|---|---|
| 页面路由 | 5 |
| API 路由 | 5 |
| 业务组件 | 2 |
| UI 基础组件 | 8 |
| 工具库 | 10 |
| 类型定义 | 1 |
| 静态资源 | 5 |
| 配置文件 | 12 |
| 文档文件 | 14 |
| **总计** | **62** |

# 更新历程

## v1.0 — 基础框架搭建

- **Next.js 14 App Router** 项目初始化，TypeScript + Tailwind CSS
- **IndexedDB 数据库**：`PhotographyPlannerDB` v2，Object Store `plans`，索引 `shootDate` / `sortOrder`
- **首页**（`/`）：计划卡片网格展示，卡片封面比例 3:4，日期格式 YYYY/MM/DD
- **创建页**（`/create`）：完整拍摄策划表单——主题、风格、地点、灵感、器材、道具、动作参考、拍摄日期
- **例图上传**：多图拖拽上传 + Canvas 压缩（max-width 1200px, JPEG Q85），支持拖拽排序
- **JSON 导出/导入**：备份所有计划为 JSON 文件，导入时按 id 去重
- **草稿自动保存**：localStorage 2s 防抖，3MB 上限自动降级（舍弃图片保留文本），页面关闭前即时保存
- **详情页**（`/plan/[id]`）：展示全部策划信息
- **编辑页**（`/plan/[id]/edit`）：编辑已有计划

## v1.1 — 搜索与排序

- **搜索筛选**：首页实时过滤，支持标题/风格/地点关键字
- **拖拽排序**：计划列表拖拽重排，`sortOrder` 持久化到 IndexedDB
- **例图排序**：详情页例图可拖拽重排，自动同步封面索引
- **草稿恢复双重弹窗修复**：useRef 替代 useState 解决闭包陷阱

## v1.2 — 导出与天气

- **竖版/横版导出**：html2canvas 导出为高清图片（portrait 1000px / landscape 1400px），支持竖横切换
- **和风天气集成**：当前天气 + 拍摄日天气 + 7 天预报（温度/湿度/风力/能见度/日出日落）
- **本地城市-LocationID 映射**：50+ 城市备选方案，解决和风天气 Geo API 停用（404）问题

## v1.3 — 地图与路线

- **高德地图选点**：`AmapPicker` 弹窗组件，关键字搜索 + 地图点击选点（逆地理编码），JS API v1.4.15
- **行程路径规划**：`RoutePlanner` 组件，支持三种交通模式
  - 🚌 **公交/地铁**：线路号 + 进站口 + 方向 + 经停站数 + 出站口，时间轴可视化布局
  - 🚗 **驾车**：逐段导航步骤
  - 🚶 **步行**：距离和预计时间
- **路线地图渲染**：高德地图 Polyline（蓝/绿/红色区分模式），起终点 Marker，交互式地图控件

## v1.4 — AI 图片生成

- **替换 AI 智能填充**：原 DeepSeek 自动填表功能替换为 AI 图片生成模块
- **Seedream 5.0 接入**：火山方舟 API（OpenAI 兼容格式），中文原生支持
  - 端点：`https://ark.cn-beijing.volces.com/api/v3/images/generations`
  - 模型：`doubao-seedream-5-0-260128`
  - 返回 `b64_json` 直接渲染，2K 分辨率
- **AI 生成例图板块**：提示词输入 → 1-4 张数量选择 → 紫色生成按钮 → 结果网格
- **结果操作**：
  - 悬停遮罩：紫色「+」添加到例图 + 白色「↓」下载单张
  - 右上角「全部下载」一键保存所有生成图片
- **板块位置**：位于表单最底部（提交按钮上方）

---

## 技术栈总览

| 类别 | 技术 |
|------|------|
| 框架 | Next.js 14 (App Router) + React 18 + TypeScript |
| 样式 | Tailwind CSS 3.4 + 内联样式 + 自定义 Design System |
| 存储 | IndexedDB (PhotographyPlannerDB v2) + localStorage 草稿 |
| 图片导出 | html2canvas 1.4.1 |
| 图标 | lucide-react |
| 动画 | framer-motion |
| 天气 | 和风天气 (QWeather) API |
| 地图 | 高德地图 JS API v1.4.15 + REST API |
| AI 生图 | 火山方舟 Seedream 5.0 (豆包) |
| AI 填表 | DeepSeek Chat API (已废弃，保留路由备查) |

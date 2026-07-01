# 摄影前期策划方案生成器

一个现代化的摄影前期策划工具，帮助摄影师轻松规划和管理拍摄方案。

## 功能特点

- 📋 **完整的策划表单**：支持拍摄主题、风格、地点、灵感、器材、时间、道具、动作参考等信息
- 🖼️ **例图上传**：支持多张参考图片上传
- 📸 **导出为图片**：一键导出拍摄策划方案为高质量JPG图片
- 💾 **本地存储**：使用IndexedDB本地存储，无需服务器，保护隐私
- 🎴 **卡片式展示**：首页以卡片形式展示所有拍摄计划
- 📅 **时间排序**：自动按拍摄时间排序计划
- ✏️ **编辑管理**：支持编辑和删除已有计划

## 技术栈

- **框架**: Next.js 14 (React 18)
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **图标**: Lucide React
- **图片导出**: html2canvas
- **日期处理**: date-fns
- **数据存储**: IndexedDB

## 快速开始

### 1. 安装依赖

```bash
npm install
# 或
yarn install
# 或
pnpm install
```

### 2. 启动开发服务器

```bash
npm run dev
# 或
yarn dev
# 或
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000) 查看应用。

### 3. 构建生产版本

```bash
npm run build
npm start
# 或
yarn build
yarn start
# 或
pnpm build
pnpm start
```

### 4. 导出静态网站

项目已配置为静态导出，可以构建为纯静态网站：

```bash
npm run build
```

构建后的文件将在 `out` 目录中，可以直接部署到任何静态托管服务。

## 使用说明

### 创建拍摄计划

1. 点击首页的「创建新计划」按钮
2. 填写拍摄信息：
   - 拍摄主题（必填）
   - 风格
   - 地点
   - 拍摄时间（必填）
   - 灵感描述
   - 器材清单
   - 道具清单
   - 动作参考
3. 上传参考例图（可选）
4. 点击「创建拍摄计划」

### 导出策划方案

1. 进入某个拍摄计划的详情页
2. 点击「导出图片」按钮
3. 图片将以JPG格式下载，文件名格式为：`主题_时间.jpg`

### 编辑和管理

- 在详情页点击「编辑」修改计划
- 在详情页或首页点击「删除」删除计划

## 浏览器兼容性

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

需要支持 IndexedDB 和现代 ES6+ 特性。

## 项目结构

```
摄影前期策划生成网站/
├── app/                      # Next.js 应用目录
│   ├── create/              # 创建计划页面
│   ├── globals.css          # 全局样式
│   ├── layout.tsx           # 根布局
│   ├── page.tsx             # 首页
│   └── plan/
│       └── [id]/            # 计划详情页
│           ├── edit/        # 编辑页面
│           ├── page.tsx     # 详情页面
├── components/              # 共享组件
├── lib/                     # 工具函数
│   ├── db.ts               # IndexedDB 操作
│   └── exportImage.ts      # 图片导出功能
├── types/                   # TypeScript 类型定义
│   └── index.ts
└── public/                  # 静态资源
```

## 开发说明

### 添加新功能

1. 主要页面在 `app/` 目录下
2. 类型定义在 `types/index.ts`
3. 数据库操作在 `lib/db.ts`
4. 图片处理在 `lib/exportImage.ts`

### 样式定制

修改 `tailwind.config.js` 来自定义主题颜色和样式。

## 许可证

MIT License

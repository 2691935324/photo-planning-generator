# 云端部署指南

本项目基于 **Next.js 14**，推荐部署到 **Vercel**（最简单，原生支持 Next.js）或 **Railway**（国内访问更快）。

---

## 方案一：Vercel 部署（推荐）

### 前提条件
- GitHub / GitLab 账号（用于托管代码）
- Vercel 账号（免费）：https://vercel.com

### 步骤

#### 1. 推送代码到 GitHub

```bash
# 在项目目录下
git add .
git commit -m "init: 摄影策划生成网站"

# 在 GitHub 上新建仓库（建议设为 Private），然后：
git remote add origin https://github.com/你的用户名/photo-planner.git
git push -u origin main
```

#### 2. 在 Vercel 导入项目

1. 登录 https://vercel.com/new
2. 选择 "Import Git Repository"，授权并选择你的仓库
3. Framework 自动识别为 **Next.js**，无需修改
4. 点击 **"Environment Variables"** 展开，添加以下变量：

| 变量名 | 值 |
|--------|-----|
| `DEEPSEEK_API_KEY` | 你的 DeepSeek Key |
| `QWEATHER_API_KEY` | 你的和风天气 Key |
| `VOLCENGINE_API_KEY` | 你的火山方舟 Key |
| `AMAP_API_KEY` | 你的高德服务端 Key |
| `NEXT_PUBLIC_AMAP_KEY` | 你的高德 JS API Key |
| `NEXT_PUBLIC_AMAP_SECURITY_CODE` | 你的高德安全码 |

5. 点击 **Deploy**，等待约 2 分钟即可访问

#### 3. 自定义域名（可选）
- Vercel 会分配 `xxx.vercel.app` 免费域名
- 如需自定义域名，在 Project Settings → Domains 绑定

---

## 方案二：Railway 部署

Railway 在国内访问速度比 Vercel 更快。

### 步骤

1. 注册 https://railway.app
2. 点击 "New Project" → "Deploy from GitHub repo"
3. 选择你的仓库
4. 在 Variables 面板添加所有环境变量（同上）
5. Railway 会自动构建并部署

---

## 重要注意事项

### ⚠️ 高德地图安全域名配置

高德地图 JS API 需要在控制台设置允许访问的域名，否则地图选点会报错：

1. 登录 https://lbs.amap.com/dev/key/app
2. 找到你的 Web 端（JS API）应用
3. 在「安全域名」中添加你的 Vercel 域名，例如：
   - `https://xxx.vercel.app`
   - `https://你的自定义域名.com`

### ⚠️ 数据存储说明

**当前版本的计划数据存储在用户浏览器的 IndexedDB 中**，这意味着：
- ✅ 本地浏览器可以正常使用
- ❌ 换设备 / 换浏览器后数据不互通
- ❌ 无法真正实现"多设备同步"

**如需多设备同步，需要接入云数据库（后续升级方向）：**
- 推荐方案：Supabase（免费 PostgreSQL）+ 用户登录
- 或：Firebase Firestore

### ⚠️ API 密钥安全

- `.env.local` 已在 `.gitignore` 中排除，不会上传到 GitHub
- 仅 `NEXT_PUBLIC_` 前缀的变量会暴露到浏览器端（高德 Key）
- 其他 API Key 均为服务端调用，不会泄露

---

## 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev
# 访问 http://localhost:3000

# 构建生产版本
npm run build

# 启动生产服务器
npm start
```

---

## 项目结构速览

```
app/
  page.tsx              # 首页（计划列表）
  create/page.tsx       # 创建计划
  plan/[id]/page.tsx    # 计划详情
  plan/[id]/edit/page.tsx # 编辑计划
  api/
    weather/route.ts    # 和风天气代理
    geocode/route.ts    # 高德地理编码
    route-plan/route.ts # 高德路线规划
    generate-image/route.ts # Seedream AI 生图
lib/
  db.ts                 # IndexedDB 操作
  exportImage.ts        # 导出图片
  shared-styles.tsx     # 设计系统 Token
components/
  AmapPicker.tsx        # 高德地图选点
  RoutePlanner.tsx      # 路线规划组件
```

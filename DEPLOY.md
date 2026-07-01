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

## 方案三：腾讯云轻量应用服务器

适合有国内服务器的用户，完全自主可控。

### 前提条件
- 腾讯云轻量应用服务器（建议 2核2G 以上，镜像选 Ubuntu 22.04 或 CentOS 7.9）
- 已开放端口：22 (SSH)、80 (HTTP)、443 (HTTPS)、3000（临时测试）
- 绑定了域名（可选但推荐）

### 步骤

#### 1. SSH 登录服务器

```bash
# 在本地终端执行（替换为你的服务器 IP）
ssh root@你的服务器IP
```

#### 2. 安装 Node.js

```bash
# 安装 nvm（Node 版本管理）
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
source ~/.bashrc

# 安装 Node.js 22（与项目开发环境一致）
nvm install 22
nvm use 22
node -v   # 确认版本
```

#### 3. 安装必要工具

```bash
# git
apt update && apt install -y git    # Ubuntu
# 或
yum install -y git                  # CentOS

# nginx
apt install -y nginx                # Ubuntu

# pm2（进程守护，自动重启）
npm install -g pm2
```

#### 4. 克隆项目

```bash
cd /home
git clone https://github.com/2691935324/photo-planning-generator.git
cd photo-planning-generator
```

#### 5. 配置环境变量

```bash
# 创建 .env.local 文件（从模板复制）
cp .env.example .env.local
vim .env.local
```

填入真实的 API Key（参考 `.env.example` 中的说明）。

#### 6. 构建并启动

```bash
npm install
npm run build
pm2 start npm --name "photo-planner" -- start
pm2 save              # 保存进程列表
pm2 startup           # 设置开机自启（按提示执行输出的命令）
```

此时访问 `http://你的服务器IP:3000` 应该能看到网站。

#### 7. 配置 Nginx 反向代理

```bash
vim /etc/nginx/sites-available/photo-planner
```

写入以下内容（**替换 `your-domain.com`**）：

```nginx
server {
    listen 80;
    server_name your-domain.com;   # 你的域名，没有域名换成服务器 IP

    # 上传文件大小限制
    client_max_body_size 20M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# 启用站点
ln -s /etc/nginx/sites-available/photo-planner /etc/nginx/sites-enabled/
nginx -t              # 检查配置
systemctl reload nginx
```

#### 8. 配置 HTTPS（有域名时）

```bash
# 安装 certbot
apt install -y certbot python3-certbot-nginx

# 自动获取并配置 SSL
certbot --nginx -d your-domain.com

# 证书会自动续期，手动测试：
certbot renew --dry-run
```

#### 9. 防火墙配置

在腾讯云控制台 → 轻量应用服务器 → 防火墙中开放：

| 端口 | 协议 | 用途 |
|------|------|------|
| 22   | TCP  | SSH  |
| 80   | TCP  | HTTP |
| 443  | TCP  | HTTPS |

**关闭 3000 端口**（生产环境不直接暴露 Node 端口）。

---

### 日常维护

```bash
# 更新代码
cd /home/photo-planning-generator
git pull origin main
npm install          # 依赖有变化时执行
npm run build
pm2 restart photo-planner

# 查看日志
pm2 logs photo-planner

# 查看状态
pm2 status
```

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

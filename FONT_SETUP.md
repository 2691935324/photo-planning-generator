# OPPO鸿蒙体配置指南

## 📝 字体信息

从Figma变量中提取的字体信息：
- **字体名称**: OPPO鸿蒙体 (inpin hongmengti_Noncommercial)
- **字重**: 400 (Normal)
- **字号**: 12px
- **行高**: 14.4px (1.2倍)

## 🎯 字体配置方案

### 方案1: 使用Web字体API（推荐）⭐

如果字体服务商提供了Web API，在 `app/layout.tsx` 中添加：

```typescript
import { Oppo_Hongmengti } from '@next/font/google'

const oppo = Oppo_Hongmengti({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
})
```

### 方案2: 本地字体文件

1. **下载字体文件**
   - 获取 OPPO鸿蒙体的 woff2 或 woff 格式文件
   - 文件命名：`OPPO-Hongmengti-Regular.woff2`

2. **放置到项目中**
   ```bash
   mkdir -p public/fonts
   # 将字体文件复制到 public/fonts/ 目录
   ```

3. **创建字体声明**
   在 `app/globals.css` 中添加：

```css
@font-face {
  font-family: 'OPPO鸿蒙体';
  src: url('/fonts/OPPO-Hongmengti-Regular.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'inpin hongmengti_Noncommercial';
  src: url('/fonts/OPPO-Hongmengti-Regular.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
```

### 方案3: 使用系统替代字体

暂时使用相似的开源字体：

```css
/* 在 globals.css 中 */
body {
  font-family: 'Noto Sans SC', 'Source Han Sans CN', system-ui, -apple-system, sans-serif;
}
```

## 🔧 当前配置

项目已配置为：
```css
font-family: 'OPPO鸿蒙体', 'inpin hongmengti_Noncommercial', system-ui, -apple-system, sans-serif;
```

如果字体无法加载，会自动回退到系统字体。

## 📋 应用Figma字体变量

### 字体大小规范
```css
/* 标准文本 */
font-size: 12px;
line-height: 14.4px;
letter-spacing: 0;

/* 大标题 */
font-size: 18px;
line-height: 1.2;
font-weight: 600;

/* 正文 */
font-size: 14px;
line-height: 1.5;

/* 小字 */
font-size: 12px;
line-height: 1.4;
```

### 颜色应用
```css
/* 主要文字 */
color: var(--text-primary); /* #1A1A0A */

/* 次要文字 */
color: var(--text-secondary); /* #4A4F58 */

/* 辅助文字 */
color: var(--text-tertiary); /* #8C929B */
```

## 🎨 字体使用示例

```tsx
// 标准文本
<p style={{ fontSize: '12px', lineHeight: '14.4px' }}>
  这是一个标准文本示例
</p>

// 大标题
<h1 style={{ fontSize: '18px', fontWeight: '600' }}>
  大标题示例
</h1>

// 强调文本
<span style={{ color: '#EDEA46', fontWeight: '600' }}>
  荧光黄强调
</span>
```

## ⚠️ 注意事项

1. **字体许可**
   - 确认字体使用许可
   - Noncommercial版本仅限非商业用途
   - 商业用途需要购买商业许可

2. **字体文件大小**
   - Web字体文件通常较大
   - 建议使用 woff2 格式（最小）
   - 使用 font-display: swap 优化加载

3. **跨浏览器兼容**
   - 提供多种字体格式（woff2, woff）
   - 测试主流浏览器显示效果

## 🚀 立即应用

如果已有字体文件，请：
1. 将文件放到 `public/fonts/` 目录
2. 告诉我字体文件名
3. 我会帮您配置加载

如果使用在线字体服务，请：
1. 提供字体服务URL
2. 我会帮您集成

---

**当前状态**: ✅ 已配置字体变量，等待字体文件
**下一步**: 提供字体文件或选择替代方案
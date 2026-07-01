# 摄影策划网站 - 设计系统文档

## 🎨 设计Token系统

### 颜色系统 (Color Palette)

#### 主题颜色
```css
--background: #FAFAFA      /* 页面背景 */
--surface1: #FFFFFF        /* 主要表面 */
--surface2: #F5F5F5        /* 次要表面 */
--surface3: #E8E8E8        /* 第三表面 */
--border: #E5E5E5          /* 边框颜色 */
--border-visible: #D4D4D8  /* 可见边框 */
```

#### 文本颜色
```css
--text1: #1A1A1A          /* 主要文本 */
--text2: #4A4F58          /* 次要文本 */
--text3: #71717A          /* 辅助文本 */
--text4: #A1A1AA          /* 占位符文本 */
```

#### 强调色
```css
--accent: #FDF455         /* 主强调色 (黄色) */
--accent-subtle: #FEF9E3  /* 柔和强调色 */
```

#### 语义颜色
```css
--success: #22C55E        /* 成功 */
--success-bg: #F0FDF4     /* 成功背景 */
--warning: #F59E0B        /* 警告 */
--warning-bg: #FEF3C7     /* 警告背景 */
--error: #EF4444          /* 错误 */
--error-bg: #FEF2F2       /* 错误背景 */
```

### 间距系统 (Spacing Scale)

```css
--space-2xs: 2px          /* 极小间距 */
--space-xs: 4px           /* 超小间距 */
--space-sm: 8px           /* 小间距 */
--space-md: 16px          /* 中等间距 */
--space-lg: 24px          /* 大间距 */
--space-xl: 32px          /* 超大间距 */
--space-2xl: 48px         /* 2倍大间距 */
--space-3xl: 64px         /* 3倍大间距 */
--space-4xl: 96px         /* 4倍大间距 */
```

### 圆角系统 (Border Radius)

```css
--radius-element: 8px      /* 元素圆角 */
--radius-control: 12px     /* 控件圆角 */
--radius-component: 16px   /* 组件圆角 */
--radius-container: 24px   /* 容器圆角 */
--radius-pill: 999px       /* 胶囊圆角 */
```

### 阴影系统 (Box Shadows)

```css
--shadow-1: 0 1px 3px rgba(0, 0, 0, 0.06)     /* 轻微阴影 */
--shadow-2: 0 4px 12px rgba(0, 0, 0, 0.08)    /* 中等阴影 */
--shadow-3: 0 8px 24px rgba(0, 0, 0, 0.10)    /* 深度阴影 */
--shadow-glow: 0 4px 20px rgba(245, 158, 11, 0.15) /* 发光效果 */
```

### 动画系统 (Motion)

#### 缓动函数
```css
--ease-fast: ease-out     /* 快速动画 */
--ease-medium: ease-out   /* 中等动画 */
--ease-slow: ease-out     /* 慢速动画 */
```

#### 持续时间
```css
--duration-fast: 200ms    /* 快速 */
--duration-normal: 300ms  /* 正常 */
--duration-slow: 400ms    /* 慢速 */
```

## 🧩 组件库

### 按钮组件 (Buttons)

#### 主要按钮 (Primary Button)
```tsx
<ArknightsButton variant="primary" size="md">
  按钮文字
</ArknightsButton>
```

**样式规范：**
- 背景：`--accent` (#FDF455)
- 文字：`#1A1A1A`
- 内边距：`12px 24px`
- 圆角：`--radius-control` (12px)
- 悬停：背景变深，向上移动1px
- 阴影：`--shadow-1` → `--shadow-2`

#### 次要按钮 (Secondary Button)
```tsx
<ArknightsButton variant="secondary" size="md">
  次要按钮
</ArknightsButton>
```

**样式规范：**
- 背景：`--surface1` (#FFFFFF)
- 文字：`--text1` (#1A1A1A)
- 边框：`1px solid --border`
- 悬停：背景变为`--surface2`

#### 尺寸变体
```tsx
<ArknightsButton size="sm">  /* 小按钮 */
<ArknightsButton size="md">  /* 中按钮 (默认) */
<ArknightsButton size="lg">  /* 大按钮 */
```

### 卡片组件 (Cards)

#### Arknights卡片
```tsx
<ArknightsCard variant="default" interactive={true}>
  {/* 卡片内容 */}
</ArknightsCard>
```

**样式规范：**
- 背景：`rgba(255, 255, 255, 0.7)` (毛玻璃效果)
- 毛玻璃：`backdrop-filter: blur(20px)`
- 圆角：`--radius-component` (16px)
- 阴影：`--shadow-2`
- 悬停：向上移动，阴影加深

#### 毛玻璃卡片 (Glass Card)
```tsx
<GlassCard intensity="medium">
  {/* 内容 */}
</GlassCard>
```

### 标签组件 (Tags)

```tsx
<span className="tag">标签文字</span>
```

**样式规范：**
- 背景：`--accent-subtle`
- 文字：`--accent`
- 内边距：`4px 12px`
- 圆角：`--radius-pill` (胶囊)

## 📐 布局系统

### 网格间距
```css
/* 卡片网格 */
gap: var(--space-lg)  /* 24px */

/* 页面内边距 */
padding: var(--space-xl) /* 32px */
```

### 响应式断点
```css
/* 移动设备 */
@media (max-width: 768px) { }

/* 平板设备 */
@media (min-width: 768px) { }

/* 桌面设备 */
@media (min-width: 1024px) { }
```

## 🎭 特殊效果

### 毛玻璃效果
```css
.glass {
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: var(--shadow-2);
}
```

### 悬停提升效果
```css
.hover-lift:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-3);
}
```

## 🎯 使用指南

### 1. 颜色使用
```tsx
// ✅ 正确 - 使用设计token
<div style={{ color: 'var(--text1)', background: 'var(--surface1)' }}>

// ❌ 错误 - 硬编码颜色
<div style={{ color: '#1A1A1A', background: '#FFFFFF' }}>
```

### 2. 间距使用
```tsx
// ✅ 正确
<div style={{ padding: 'var(--space-md)', gap: 'var(--space-lg)' }}>

// ❌ 错误
<div style={{ padding: '16px', gap: '24px' }}>
```

### 3. 组件使用
```tsx
// ✅ 正确 - 使用设计系统组件
<ArknightsButton variant="primary" size="md">
  点击我
</ArknightsButton>

// ❌ 错误 - 重新创建样式
<button className="px-6 py-3 bg-yellow-400 rounded-lg">
  点击我
</button>
```

## 🔄 Figma映射

### 在Figma中创建对应的变量：

1. **颜色变量**
   - 创建变量集合：`Photo Planner Colors`
   - 添加上述所有颜色变量

2. **间距变量**
   - 创建变量集合：`Photo Planner Spacing`
   - 添加所有间距变量

3. **组件创建**
   - 按钮：创建3个尺寸 × 3个变体 = 9个组件
   - 卡片：创建3个变体 (default/hero/featured)
   - 标签：创建基础标签组件

### Code Connect映射示例：

```typescript
// components/ui/arknights-button.figma.tsx
import { ArknightsButton } from './arknights-button';
import figma from '@figma/code-connect';

figma.connect(ArknightsButton, {
  figmaNodeUrl: 'https://figma.com/design/aa0FqVqQyd2RFHsDXmluBm?node-id=BUTTON_NODE_ID',
  example: (props) => (
    <ArknightsButton
      variant={props.variant}
      size={props.size}
      disabled={props.disabled}
    >
      {props.children}
    </ArknightsButton>
  ),
});
```

## 📝 维护指南

### 更新设计Token：
1. 在`app/globals.css`中更新CSS变量
2. 同步更新Figma中的对应变量
3. 通知团队成员更新

### 添加新组件：
1. 遵循现有命名规范
2. 使用设计token而不是硬编码值
3. 创建对应的Figma组件
4. 添加Code Connect映射
5. 在此文档中记录

## 🚀 未来改进

- [ ] 添加暗色主题支持
- [ ] 创建完整的组件故事书
- [ ] 建立自动化测试
- [ ] 添加更多动画效果
- [ ] 优化移动端体验

---

**最后更新：** 2026-05-12
**版本：** 1.0.0
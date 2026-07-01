# 🎨 Figma 设计系统实战指南

## 📋 快速开始

### 第一步：在Figma中设置设计系统

#### 1. 创建变量集合

在Figma中：
1. 右键点击画布 → "Local variables" (或者快捷键 `Cmd+Opt+Shift+V`)
2. 点击 "+" 创建新的变量集合
3. 命名为 "Photo Planner Design Tokens"

#### 2. 添加颜色变量

创建以下变量：

**主要颜色**
```
Name: background        Value: #FAFAFA
Name: surface1          Value: #FFFFFF
Name: surface2          Value: #F5F5F5
Name: surface3          Value: #E8E8E8
Name: border            Value: #E5E5E5
Name: border-visible    Value: #D4D4D8
```

**文本颜色**
```
Name: text1            Value: #1A1A1A
Name: text2            Value: #4A4F58
Name: text3            Value: #71717A
Name: text4            Value: #A1A1AA
```

**强调色**
```
Name: accent           Value: #FDF455
Name: accent-subtle    Value: #FEF9E3
```

**语义颜色**
```
Name: success          Value: #22C55E
Name: success-bg       Value: #F0FDF4
Name: warning          Value: #F59E0B
Name: warning-bg       Value: #FEF3C7
Name: error            Value: #EF4444
Name: error-bg         Value: #FEF2F2
```

#### 3. 添加间距变量

```
Name: space-2xs    Value: 2
Name: space-xs     Value: 4
Name: space-sm     Value: 8
Name: space-md     Value: 16
Name: space-lg     Value: 24
Name: space-xl     Value: 32
Name: space-2xl    Value: 48
Name: space-3xl    Value: 64
Name: space-4xl    Value: 96
```

#### 4. 添加圆角变量

```
Name: radius-element     Value: 8
Name: radius-control     Value: 12
Name: radius-component   Value: 16
Name: radius-container   Value: 24
Name: radius-pill        Value: 999
```

### 第二步：创建组件库

#### 1. 创建按钮组件

**结构：**
1. 创建一个组件框架
2. 添加属性（Properties）：
   - `variant`: primary | secondary | outline
   - `size`: sm | md | lg
   - `disabled`: true | false
   - `label`: text

**样式设置：**
- Primary按钮：
  - 填充：`accent` 变量
  - 文字：`#1A1A1A`
  - 圆角：`radius-control` 变量
  - 高度：44px (md), 38px (sm), 50px (lg)

#### 2. 创建卡片组件

**结构：**
1. 创建卡片框架
2. 添加属性：
   - `variant`: default | hero | featured
   - `interactive`: true | false

**样式设置：**
- Default卡片：
  - 填充：`rgba(255, 255, 255, 0.7)`
  - 效果：背景模糊 20px
  - 圆角：`radius-component` 变量
  - 阴影：0 4px 12px rgba(0, 0, 0, 0.08)

### 第三步：应用变量到现有设计

#### 如何将硬编码值转换为变量：

1. **选择要修改的图层**
2. **在属性面板中：**
   - 颜色：点击颜色方块 → 选择变量图标 → 选择对应变量
   - 间距：点击数字 → 选择变量图标 → 选择对应变量
   - 圆角：同样方式选择变量

3. **批量替换：**
   - 选择多个相同类型的元素
   - 使用 "Edit variables" 功能
   - 批量应用变量

## 🔄 从Figma到代码的工作流程

### 场景1：修改颜色

**Figma操作：**
1. 修改变量值（例如 `accent` 从 #FDF455 改为 #3B82F6）
2. 所有使用该变量的组件自动更新

**应用到代码：**
告诉我："把主色调改为蓝色"，我会：
```css
/* 在 app/globals.css 中 */
--accent: #3B82F6;  /* 从黄色改为蓝色 */
```

### 场景2：调整间距

**Figma操作：**
1. 修改 `space-lg` 变量从 24 改为 32
2. 所有使用该间距的地方自动更新

**应用到代码：**
告诉我："增加卡片间距到32px"，我会：
```css
/* 在 app/globals.css 中 */
--space-lg: 32px;  /* 从 24px 改为 32px */
```

### 场景3：创建新组件变体

**Figma操作：**
1. 复制现有组件
2. 修改样式
3. 添加新的变体属性

**应用到代码：**
告诉我组件的新变体，我会：
```tsx
// 添加新的变体到组件
<ArknightsButton variant="gradient" size="md">
  新变体按钮
</ArknightsButton>
```

## 💡 实战示例

### 示例1：调整主色调

**步骤：**

1. **在Figma中：**
   ```
   1. 打开变量面板
   2. 找到 `accent` 变量
   3. 修改颜色值（例如改为深蓝色 #1E40AF）
   4. 查看所有使用该颜色的组件更新
   ```

2. **告诉我：**
   ```
   "把主色调改为深蓝色 #1E40AF"
   ```

3. **我会更新代码：**
   ```css
   /* app/globals.css */
   --accent: #1E40AF;
   --accent-subtle: #DBEAFE;
   ```

4. **更新相关样式：**
   ```tsx
   // 更新按钮悬停效果
   .btn-primary:hover {
     background: #1E3A8A;  // 深蓝色变暗
   }
   ```

### 示例2：统一按钮尺寸

**步骤：**

1. **在Figma中：**
   ```
   1. 测试不同的按钮尺寸
   2. 确定最合适的尺寸
   3. 更新按钮组件的尺寸变量
   ```

2. **告诉我：**
   ```
   "把所有按钮改为中等尺寸，padding改为16px"
   ```

3. **我会更新代码：**
   ```tsx
   // components/ui/arknights-button.tsx
   const sizeStyles = {
     sm: 'text-sm px-4 py-2',
     md: 'text-base px-6 py-3',  // 改为 padding: 16px
     lg: 'text-lg px-8 py-4'
   };
   ```

### 示例3：调整卡片圆角

**步骤：**

1. **在Figma中：**
   ```
   1. 尝试不同的圆角值
   2. 选择最佳的视觉效果
   3. 更新 radius-component 变量
   ```

2. **告诉我：**
   ```
   "把卡片圆角从16px改为20px"
   ```

3. **我会更新代码：**
   ```css
   /* app/globals.css */
   --radius-component: 20px;
   ```

## 🚀 高级技巧

### 技巧1：使用Figma的自动布局

1. **创建自动布局框架**
   - 右键 → "Add auto layout"
   - 设置间距使用变量
   - 设置内边距使用变量

2. **好处：**
   - 响应式调整
   - 与代码中的flex布局对应
   - 易于维护

### 技巧2：创建组件变体

1. **组合多个属性**
   - variant + size + state
   - 创建所有可能的组合
   - 命名规范：`variant/size/state`

2. **示例：**
   ```
   Button/Primary/MD/Default
   Button/Primary/MD/Hover
   Button/Primary/MD/Disabled
   ```

### 技巧3：使用原型功能

1. **创建交互流程**
   - 连接不同页面
   - 添加转场动画
   - 测试用户体验

2. **验证设计**
   - 在Figma中测试流程
   - 确认后再实现到代码

## 📝 检查清单

### 设计系统建立完成标志：

- [ ] 所有颜色变量已创建
- [ ] 所有间距变量已创建
- [ ] 所有圆角变量已创建
- [ ] 基础组件已创建（按钮、卡片、输入框等）
- [ ] 组件使用变量而不是硬编码值
- [ ] 现有页面已应用新的组件和变量
- [ ] 创建了组件变体
- [ ] 建立了命名规范

### 准备开发就绪：

- [ ] 设计文档完整
- [ ] 开发人员理解设计系统
- [ ] 建立了更新流程
- [ ] 设置了版本控制
- [ ] 创建了测试计划

## 🎯 现在就开始！

### 推荐的起始顺序：

1. **第一阶段：变量建立** ⏱️ 30分钟
   - 创建所有颜色变量
   - 创建间距变量
   - 创建圆角变量

2. **第二阶段：组件创建** ⏱️ 1小时
   - 创建按钮组件
   - 创建卡片组件
   - 创建其他基础组件

3. **第三阶段：应用变量** ⏱️ 1小时
   - 将现有设计的硬编码值替换为变量
   - 调整和优化

4. **第四阶段：测试和调整** ⏱️ 30分钟
   - 测试所有变体
   - 调整细节
   - 准备开发交接

### 获取帮助：

如果您在设置过程中遇到任何问题，或想要调整设计：
1. 告诉我您想修改什么
2. 我会帮您：
   - 理解当前设计
   - 制定修改方案
   - 更新代码
   - 确保功能正常

---

**记住：** 建立设计系统是一个迭代过程。从简单开始，逐步完善！

**Figma文件链接：** https://www.figma.com/design/aa0FqVqQyd2RFHsDXmluBm

**立即开始您的Figma设计之旅！** 🚀
# RC Design (`rc-design`)

跨框架、跨组件库的**统一设计令牌（Design Tokens）**体系。

核心目标：**不绑定任何前端框架或 UI 组件库**。无论是 Vue、React、Angular、Svelte 还是原生 HTML/jQuery，也无论项目内部混用了 Element Plus、Tailwind CSS、Ant Design 还是 Vant，所有库需要设置颜色、圆角、字号、控件高度、阴影、层级时，统一从 `rc-design` 中接入，从根源消除多库混用的视觉割裂感。

---

## 一、交付文件职责

| 文件 | 适用端 | 说明 |
|---|---|---|
| `dist/common.css` | **双端必引** | 基础色板、语义色彩（含亮/暗主题）、字体与流式字号、间距、圆角、阴影、层级、动效 |
| `dist/pc.css` | **PC 端（≥ 1024px）** | 覆盖为键鼠精细控件尺度（默认高 `36px` / 字号 `14px`）、PC 骨架尺寸令牌、零优先级柔和细滚动条 |
| `dist/mobile.css` | **移动/平板端（< 1024px）** | 覆盖为手指触控防误触尺度（默认高 `42px` / 控件字号 `16px` 防 iOS 缩放）、安全区令牌、触控高亮消除 |
| `dist/base.css` | 双端可选 | `:where()` 零优先级基础环境（`box-sizing`、默认页面底色、字体与文字颜色），不覆盖任何库自带 Reset |
| `dist/tokens.js` / `.d.ts` | JS / TS 配置 | 导出 `rcVars`（`var(--rc-*)` 引用树）与 `rcTokens`（解析后真实色值/数值树），带完整 TS 提示 |
| `dist/tokens.json` | 跨语言 / 工具 | 纯 JSON 格式令牌全集 |
| `preview/index.html` | 浏览器直接打开 | 可视化令牌速查页（支持亮/暗、PC/移动端实时切换预览，点击即可复制变量名） |

*(所有 `.css` 均同时提供 `.min.css` 压缩版本。)*

---

## 二、快速引入项目

### 1. 现代工程项目（Vue / React / Angular / Svelte / Vite / Webpack）

可在主项目通过本地路径安装（例如 `"rc-design": "file:../rc-design"` 或 Workspace / 私有 npm 源），在入口文件最顶部引入：

```js
// 【PC 端项目入口 main.ts / main.tsx】
import 'rc-design/common.css';
import 'rc-design/pc.css';
import 'rc-design/base.css'; // 可选
```

```js
// 【手机 / 平板端项目入口 main.ts / main.tsx】
import 'rc-design/common.css';
import 'rc-design/mobile.css';
import 'rc-design/base.css'; // 可选
```

### 2. 原生 HTML / jQuery / 传统多页项目

直接复制 `dist/` 下对应 `.min.css` 文件，通过 `<link>` 引入：

```html
<!-- 移动端记得加上 viewport-fit=cover 以激活全面屏安全区变量 -->
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />

<link rel="stylesheet" href="./styles/common.min.css" />
<link rel="stylesheet" href="./styles/pc.min.css" /> <!-- 移动端换为 mobile.min.css -->
<link rel="stylesheet" href="./styles/base.min.css" />
```

---

## 三、亮色 / 暗色模式切换

默认**自动跟随操作系统**（`prefers-color-scheme: dark`），也支持随时手动强制指定（优先级高于系统）：

```js
// 强制暗色
document.documentElement.setAttribute('data-theme', 'dark');

// 强制亮色
document.documentElement.setAttribute('data-theme', 'light');

// 恢复跟随系统
document.documentElement.removeAttribute('data-theme');
```

> 也支持在页面某一个局部容器上单独写 `<div data-theme="dark">...</div>` 实现局部深色区块。

---

## 四、「怎么拿」—— 语义令牌速查表

> 原则：**外部组件库和业务样式只从「语义层」拿变量**，不直接拿 `--rc-brand-500` 等基础色阶，这样暗色模式和双端切换会自动生效。

| 组件库需要设置什么 | 从 `rc-design` 拿哪个 CSS 变量 | JS 映射 (`rcVars.*`) |
|---|---|---|
| **品牌主色 / 悬停 / 按下** | `--rc-color-primary` / `-hover` / `-active` | `rcVars.color.primary.DEFAULT` / `.hover` / `.active` |
| **主色浅底 / 浅底悬停 / 浅描边** | `--rc-color-primary-bg` / `-bg-hover` / `-border` | `rcVars.color.primary.bg` / `['bg-hover']` / `.border` |
| **实心主色上的文字色** | `--rc-color-primary-fg` | `rcVars.color.primary.fg` |
| **成功 / 警告 / 危险 / 信息色** | `--rc-color-{success\|warning\|danger\|info}`（均含上述 7 个后缀） | `rcVars.color.{success\|warning\|danger\|info}.*` |
| **主文字 / 次要 / 占位 / 禁用** | `--rc-text-primary` / `secondary` / `tertiary` / `disabled` | `rcVars.text.*` |
| **页面底 / 卡片底 / 浮层底 / 弱灰底** | `--rc-bg-page` / `container` / `elevated` / `muted` | `rcVars.bg.*` |
| **弹窗遮罩 / 高对比气泡底** | `--rc-bg-mask` / `--rc-bg-spotlight` | `rcVars.bg.mask` / `rcVars.bg.spotlight` |
| **常规边框 / 弱分割线 / 强调 / 聚焦** | `--rc-border-default` / `light` / `strong` / `focus` | `rcVars.border.*` |
| **点击聚焦柔和外发光** | `--rc-focus-ring` / `--rc-focus-ring-danger` | `rcVars.ring.DEFAULT` / `rcVars.ring.danger` |
| **默认字体 / 等宽字体** | `--rc-font-family` / `--rc-font-mono` | `rcVars.font.family` / `rcVars.font.mono` |
| **正文默认字号 / 控件字号** | `--rc-font-size-body` / `--rc-font-size-control` | `rcVars.fontSize.body` / `rcVars.fontSize.control` |
| **字号阶梯（含流式标题）** | `--rc-font-size-{xs\|sm\|md\|lg\|xl\|2xl\|3xl\|4xl}` | `rcVars.fontSize.*` |
| **按钮/输入框高度（自动按端适配）** | `--rc-size-control-{xs\|sm\|md\|lg}` | `rcVars.size.control.*` |
| **控件水平内边距** | `--rc-space-control-x` | `rcVars.space['control-x']` |
| **4px 基准间距 / 页面与卡片流式间距** | `--rc-space-{0..16}` / `--rc-space-{page-x\|card\|section}` | `rcVars.space.*` |
| **圆角（小 8 / 中 12 / 大 16 / 弹窗 20）** | `--rc-radius-{xs\|sm\|md\|lg\|xl\|2xl\|full}` | `rcVars.radius.*` |
| **轻阴影 / 主色弥散阴影** | `--rc-shadow-{xs\|sm\|md\|lg\|xl\|primary}` | `rcVars.shadow.*` |
| **全局弹层层级（防遮挡打架）** | `--rc-z-{sticky\|dropdown\|popover\|drawer\|modal\|toast\|tooltip}` | `rcVars.zIndex.*` |
| **动效时长与曲线** | `--rc-duration-{fast\|normal\|slow}` / `--rc-ease-{out\|in-out\|spring}` | `rcVars.duration.*` / `rcVars.ease.*` |

---

## 五、各组件库 / 样式系统取用示范

下面演示当项目中**同时存在 Tailwind CSS 和 Element Plus（或 Vant / Ant Design）**时，如何让它们都从 `rc-design` 取值，做到外观完全统一：

### 示范 1：Tailwind CSS 从 `rc-design` 取值

#### Tailwind v3 (`tailwind.config.js` / `.ts`)
直接把 `rcVars` 赋给 `theme.extend`，这样写 `bg-primary`、`rounded-sm`、`shadow-sm`、`h-control-md` 时底层全是 `--rc-*` CSS 变量，亮暗色与双端尺度自动同步：

```js
import { rcVars } from 'rc-design/tokens';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx,svelte,html}'],
  theme: {
    extend: {
      colors: {
        ...rcVars.palette,
        primary: rcVars.color.primary,
        success: rcVars.color.success,
        warning: rcVars.color.warning,
        danger: rcVars.color.danger,
        info: rcVars.color.info,
        bg: rcVars.bg,
        content: rcVars.text,
        line: rcVars.border,
      },
      fontFamily: rcVars.font,
      fontSize: rcVars.fontSize,
      lineHeight: rcVars.lineHeight,
      fontWeight: rcVars.fontWeight,
      spacing: rcVars.space,
      height: {
        'control-xs': rcVars.size.control.xs,
        'control-sm': rcVars.size.control.sm,
        'control-md': rcVars.size.control.md,
        'control-lg': rcVars.size.control.lg,
      },
      borderRadius: rcVars.radius,
      boxShadow: rcVars.shadow,
      zIndex: rcVars.zIndex,
      transitionDuration: rcVars.duration,
      transitionTimingFunction: rcVars.ease,
    },
  },
};
```

#### Tailwind v4（纯 CSS `@theme`）
```css
@import "tailwindcss";
@import "rc-design/common.css";
@import "rc-design/pc.css";

@theme inline {
  --color-primary: var(--rc-color-primary);
  --color-primary-hover: var(--rc-color-primary-hover);
  --color-primary-bg: var(--rc-color-primary-bg);
  --color-danger: var(--rc-color-danger);
  --color-surface: var(--rc-bg-container);
  --color-page: var(--rc-bg-page);
  --radius-sm: var(--rc-radius-sm);
  --radius-md: var(--rc-radius-md);
  --radius-lg: var(--rc-radius-lg);
  --shadow-sm: var(--rc-shadow-sm);
  --shadow-md: var(--rc-shadow-md);
  --font-sans: var(--rc-font-sans);
}
```

---

### 示范 2：Element Plus（PC 端）从 `rc-design` 取值

新建几行桥接 CSS（在 `element-plus/dist/index.css` 之后引入），Element Plus 的按钮、输入框、弹窗、阴影、圆角就与上面的 Tailwind 完全一致了：

```css
:root,
html[data-theme="dark"] {
  /* 品牌色与状态色 */
  --el-color-primary: var(--rc-color-primary);
  --el-color-primary-light-3: var(--rc-color-primary-hover);
  --el-color-primary-light-7: var(--rc-color-primary-border);
  --el-color-primary-light-8: var(--rc-color-primary-bg-hover);
  --el-color-primary-light-9: var(--rc-color-primary-bg);
  --el-color-primary-dark-2: var(--rc-color-primary-active);

  --el-color-success: var(--rc-color-success);
  --el-color-warning: var(--rc-color-warning);
  --el-color-danger: var(--rc-color-danger);
  --el-color-error: var(--rc-color-danger);
  --el-color-info: var(--rc-color-info);

  /* 文字、背景、边框 */
  --el-text-color-primary: var(--rc-text-primary);
  --el-text-color-regular: var(--rc-text-secondary);
  --el-text-color-placeholder: var(--rc-text-tertiary);
  --el-text-color-disabled: var(--rc-text-disabled);

  --el-bg-color: var(--rc-bg-container);
  --el-bg-color-page: var(--rc-bg-page);
  --el-bg-color-overlay: var(--rc-bg-elevated);
  --el-fill-color-light: var(--rc-bg-muted);

  --el-border-color: var(--rc-border-default);
  --el-border-color-lighter: var(--rc-border-light);
  --el-border-color-hover: var(--rc-border-strong);

  /* 字体、圆角、阴影、控件高度对齐 */
  --el-font-family: var(--rc-font-family);
  --el-font-size-base: var(--rc-font-size-control);
  --el-border-radius-base: var(--rc-radius-sm);
  --el-border-radius-small: var(--rc-radius-xs);
  --el-border-radius-round: var(--rc-radius-full);
  --el-box-shadow-light: var(--rc-shadow-sm);
  --el-box-shadow: var(--rc-shadow-md);
  --el-box-shadow-dark: var(--rc-shadow-lg);

  --el-component-size-small: var(--rc-size-control-sm);
  --el-component-size: var(--rc-size-control-md);
  --el-component-size-large: var(--rc-size-control-lg);
}
```

---

### 示范 3：Vant（移动端）从 `rc-design` 取值

```css
:root:root {
  --van-primary-color: var(--rc-color-primary);
  --van-success-color: var(--rc-color-success);
  --van-warning-color: var(--rc-color-warning);
  --van-danger-color: var(--rc-color-danger);

  --van-text-color: var(--rc-text-primary);
  --van-text-color-2: var(--rc-text-secondary);
  --van-text-color-3: var(--rc-text-tertiary);
  --van-background: var(--rc-bg-page);
  --van-background-2: var(--rc-bg-container);
  --van-border-color: var(--rc-border-light);

  --van-base-font: var(--rc-font-family);
  --van-radius-sm: var(--rc-radius-xs);
  --van-radius-md: var(--rc-radius-sm);
  --van-radius-lg: var(--rc-radius-lg);
  --van-button-default-height: var(--rc-size-control-md);
  --van-button-large-height: var(--rc-size-control-lg);
  --van-nav-bar-height: var(--rc-mobile-navbar-height);
  --van-tabbar-height: var(--rc-mobile-tabbar-height);
}
```

---

### 示范 4：必须传真实色值的 JS 库（Ant Design / Naive UI / ECharts）

对于不支持 `var(--...)` 字符串、必须传十六进制真实色值的 JS 配置，从 `rcTokens` 取值：

```ts
import { rcTokens } from 'rc-design/tokens';

// 例如 Ant Design ConfigProvider 或 ECharts 配色：
const t = rcTokens.pc.light; // 暗色切换时取 rcTokens.pc.dark

const antdTheme = {
  token: {
    colorPrimary: t.color.primary.DEFAULT, // '#6458d6'
    colorSuccess: t.color.success.DEFAULT,
    colorWarning: t.color.warning.DEFAULT,
    colorError: t.color.danger.DEFAULT,
    colorTextBase: t.text.primary,
    colorBgContainer: t.bg.container,
    colorBgLayout: t.bg.page,
    colorBorder: t.border.DEFAULT,
    borderRadius: 8,
    borderRadiusLG: 16,
    controlHeight: 36,
    fontFamily: t.font.sans,
  },
};
```

---

## 六、修改与重新构建

1. 修改 `src/tokens/` 下对应的 `.scss` 模块源码；
2. 执行构建命令，会自动同步更新所有 `.css`、`.min.css`、`tokens.js`、`tokens.d.ts` 与 `tokens.json`：

```bash
npm run build
```

如果某一个具体子项目只想临时更换品牌色而不想改全局库，只需在该项目自己的样式里覆盖基础色阶或语义变量即可：

```css
:root {
  --rc-color-primary: #ff6b6b;
}
```

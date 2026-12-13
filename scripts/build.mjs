import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const distDir = path.join(rootDir, 'dist');

fs.mkdirSync(distDir, { recursive: true });

// ============================================================================
// 1. 编译 SCSS -> CSS (未压缩版 + .min.css 压缩版)
// ============================================================================
const entries = ['common', 'pc', 'mobile', 'base'];
const compiledCss = {};

for (const name of entries) {
  const inputPath = path.join(srcDir, `${name}.scss`);

  const expanded = sass.compile(inputPath, {
    style: 'expanded',
    charset: false,
  });
  const compressed = sass.compile(inputPath, {
    style: 'compressed',
    charset: false,
  });

  fs.writeFileSync(path.join(distDir, `${name}.css`), expanded.css + '\n', 'utf8');
  fs.writeFileSync(path.join(distDir, `${name}.min.css`), compressed.css + '\n', 'utf8');
  compiledCss[name] = expanded.css;
  console.log(`[CSS] Built dist/${name}.css & dist/${name}.min.css`);
}

// ============================================================================
// 2. 从编译后的 CSS 同源提取变量，杜绝 CSS 与 JS/JSON 数据不一致
// ============================================================================
function extractBlockVars(css, selectorHeader) {
  const escaped = selectorHeader.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(?:^|\\n)${escaped}\\s*\\{([\\s\\S]*?)\\n\\}`, 'm');
  const match = css.match(regex);
  if (!match) return {};
  const body = match[1];
  const vars = {};
  const declRegex = /(--rc-[a-z0-9-]+)\s*:\s*([^;]+);/g;
  let m;
  while ((m = declRegex.exec(body)) !== null) {
    vars[m[1]] = m[2].replace(/\s+/g, ' ').trim();
  }
  return vars;
}

function resolveVars(targetMap, lookupMaps) {
  const merged = Object.assign({}, ...lookupMaps, targetMap);
  const resolveValue = (val, depth = 0) => {
    if (typeof val !== 'string' || depth > 8) return val;
    return val.replace(/var\((--rc-[a-z0-9-]+)\)/g, (_, varName) => {
      return merged[varName] !== undefined ? resolveValue(merged[varName], depth + 1) : `var(${varName})`;
    });
  };
  const out = {};
  for (const [k, v] of Object.entries(targetMap)) {
    out[k] = resolveValue(v);
  }
  return out;
}

const commonRootRaw = extractBlockVars(compiledCss.common, ':root');
const commonDarkRaw = {
  ...extractBlockVars(compiledCss.common, '[data-theme=dark]'),
  ...extractBlockVars(compiledCss.common, '[data-theme="dark"]'),
};
const commonLightOnlyRaw = {
  ...extractBlockVars(compiledCss.common, '[data-theme=light]'),
  ...extractBlockVars(compiledCss.common, '[data-theme="light"]'),
};
const pcRootRaw = extractBlockVars(compiledCss.pc, ':root');
const pcDarkRaw = {
  ...extractBlockVars(compiledCss.pc, '[data-theme=dark]'),
  ...extractBlockVars(compiledCss.pc, '[data-theme="dark"]'),
};
const mobileRootRaw = extractBlockVars(compiledCss.mobile, ':root');

const commonResolved = resolveVars(commonRootRaw, []);
const lightResolved = resolveVars(commonLightOnlyRaw, [commonResolved]);
const darkResolved = resolveVars(commonDarkRaw, [commonResolved]);
const pcResolved = resolveVars(pcRootRaw, [commonResolved]);
const pcDarkResolved = resolveVars(pcDarkRaw, [commonResolved, pcResolved]);
const mobileResolved = resolveVars(mobileRootRaw, [commonResolved]);

// ============================================================================
// 3. 构建结构化 CSS 变量引用映射 rcVars (供 Tailwind / UnoCSS / 行内样式直接取用)
// ============================================================================
const v = (name) => `var(--rc-${name})`;

const makeScale = (prefix) => ({
  50: v(`${prefix}-50`),
  100: v(`${prefix}-100`),
  200: v(`${prefix}-200`),
  300: v(`${prefix}-300`),
  400: v(`${prefix}-400`),
  500: v(`${prefix}-500`),
  600: v(`${prefix}-600`),
  700: v(`${prefix}-700`),
  800: v(`${prefix}-800`),
  900: v(`${prefix}-900`),
  950: v(`${prefix}-950`),
});

const makeSemanticColor = (role) => ({
  DEFAULT: v(`color-${role}`),
  hover: v(`color-${role}-hover`),
  active: v(`color-${role}-active`),
  bg: v(`color-${role}-bg`),
  'bg-hover': v(`color-${role}-bg-hover`),
  border: v(`color-${role}-border`),
  fg: v(`color-${role}-fg`),
});

const rcVars = {
  palette: {
    white: v('white'),
    black: v('black'),
    brand: makeScale('brand'),
    gray: makeScale('gray'),
    green: makeScale('green'),
    amber: makeScale('amber'),
    red: makeScale('red'),
    blue: makeScale('blue'),
  },
  color: {
    primary: makeSemanticColor('primary'),
    success: makeSemanticColor('success'),
    warning: makeSemanticColor('warning'),
    danger: makeSemanticColor('danger'),
    info: makeSemanticColor('info'),
  },
  text: {
    primary: v('text-primary'),
    secondary: v('text-secondary'),
    tertiary: v('text-tertiary'),
    disabled: v('text-disabled'),
    inverse: v('text-inverse'),
  },
  bg: {
    page: v('bg-page'),
    container: v('bg-container'),
    elevated: v('bg-elevated'),
    muted: v('bg-muted'),
    spotlight: v('bg-spotlight'),
    mask: v('bg-mask'),
  },
  border: {
    DEFAULT: v('border-default'),
    default: v('border-default'),
    light: v('border-light'),
    strong: v('border-strong'),
    focus: v('border-focus'),
  },
  font: {
    family: v('font-family'),
    sans: v('font-sans'),
    mono: v('font-mono'),
    serif: v('font-serif'),
  },
  fontSize: {
    xs: v('font-size-xs'),
    sm: v('font-size-sm'),
    md: v('font-size-md'),
    lg: v('font-size-lg'),
    xl: v('font-size-xl'),
    '2xl': v('font-size-2xl'),
    '3xl': v('font-size-3xl'),
    '4xl': v('font-size-4xl'),
    body: v('font-size-body'),
    control: v('font-size-control'),
  },
  lineHeight: {
    none: v('line-height-none'),
    tight: v('line-height-tight'),
    snug: v('line-height-snug'),
    normal: v('line-height-normal'),
    relaxed: v('line-height-relaxed'),
  },
  fontWeight: {
    regular: v('font-weight-regular'),
    medium: v('font-weight-medium'),
    semibold: v('font-weight-semibold'),
    bold: v('font-weight-bold'),
  },
  space: {
    '0': v('space-0'),
    '0.5': v('space-0-5'),
    '1': v('space-1'),
    '1.5': v('space-1-5'),
    '2': v('space-2'),
    '3': v('space-3'),
    '4': v('space-4'),
    '5': v('space-5'),
    '6': v('space-6'),
    '8': v('space-8'),
    '10': v('space-10'),
    '12': v('space-12'),
    '16': v('space-16'),
    'page-x': v('space-page-x'),
    card: v('space-card'),
    section: v('space-section'),
    'control-x': v('space-control-x'),
  },
  size: {
    control: {
      xs: v('size-control-xs'),
      sm: v('size-control-sm'),
      md: v('size-control-md'),
      lg: v('size-control-lg'),
    },
    icon: {
      sm: v('size-icon-sm'),
      md: v('size-icon-md'),
      lg: v('size-icon-lg'),
      xl: v('size-icon-xl'),
    },
  },
  container: {
    sm: v('container-sm'),
    md: v('container-md'),
    lg: v('container-lg'),
    xl: v('container-xl'),
  },
  radius: {
    none: v('radius-none'),
    xs: v('radius-xs'),
    sm: v('radius-sm'),
    md: v('radius-md'),
    lg: v('radius-lg'),
    xl: v('radius-xl'),
    '2xl': v('radius-2xl'),
    full: v('radius-full'),
  },
  borderWidth: {
    DEFAULT: v('border-width'),
    default: v('border-width'),
    thick: v('border-width-thick'),
  },
  ring: {
    DEFAULT: v('focus-ring'),
    default: v('focus-ring'),
    danger: v('focus-ring-danger'),
  },
  shadow: {
    none: v('shadow-none'),
    xs: v('shadow-xs'),
    sm: v('shadow-sm'),
    md: v('shadow-md'),
    lg: v('shadow-lg'),
    xl: v('shadow-xl'),
    primary: v('shadow-primary'),
  },
  zIndex: {
    base: v('z-base'),
    raised: v('z-raised'),
    sticky: v('z-sticky'),
    dropdown: v('z-dropdown'),
    popover: v('z-popover'),
    drawer: v('z-drawer'),
    modal: v('z-modal'),
    toast: v('z-toast'),
    tooltip: v('z-tooltip'),
  },
  duration: {
    fast: v('duration-fast'),
    normal: v('duration-normal'),
    slow: v('duration-slow'),
  },
  ease: {
    out: v('ease-out'),
    'in-out': v('ease-in-out'),
    spring: v('ease-spring'),
  },
  pc: {
    screen: {
      lg: v('screen-lg'),
      xl: v('screen-xl'),
      '2xl': v('screen-2xl'),
    },
    headerHeight: v('pc-header-height'),
    sidebarWidth: v('pc-sidebar-width'),
    sidebarCollapsed: v('pc-sidebar-collapsed'),
    scrollbarSize: v('pc-scrollbar-size'),
    scrollbarThumb: v('pc-scrollbar-thumb'),
    scrollbarThumbHover: v('pc-scrollbar-thumb-hover'),
  },
  mobile: {
    screen: {
      xs: v('screen-xs'),
      sm: v('screen-sm'),
      md: v('screen-md'),
    },
    safe: {
      top: v('safe-top'),
      bottom: v('safe-bottom'),
      left: v('safe-left'),
      right: v('safe-right'),
    },
    navbarHeight: v('mobile-navbar-height'),
    tabbarHeight: v('mobile-tabbar-height'),
    touchMin: v('mobile-touch-min'),
  },
};

// 将结构树中的 var(--rc-xxx) 解析成真实值树（供 AntD ConfigProvider / ECharts / Canvas 直接取具体色值）
function resolveTree(node, valueMap) {
  if (typeof node === 'string') {
    const m = node.match(/^var\((--rc-[a-z0-9-]+)\)$/);
    if (m && valueMap[m[1]] !== undefined) {
      return valueMap[m[1]];
    }
    return node;
  }
  if (node && typeof node === 'object') {
    const res = {};
    for (const [k, val] of Object.entries(node)) {
      res[k] = resolveTree(val, valueMap);
    }
    return res;
  }
  return node;
}

const lightFullMap = { ...commonResolved, ...lightResolved };
const darkFullMap = { ...commonResolved, ...darkResolved };
const pcLightFullMap = { ...lightFullMap, ...pcResolved };
const pcDarkFullMap = { ...darkFullMap, ...pcResolved, ...pcDarkResolved };
const mobileLightFullMap = { ...lightFullMap, ...mobileResolved };
const mobileDarkFullMap = { ...darkFullMap, ...mobileResolved };

const rcTokens = {
  light: resolveTree(rcVars, lightFullMap),
  dark: resolveTree(rcVars, darkFullMap),
  pc: {
    light: resolveTree(rcVars, pcLightFullMap),
    dark: resolveTree(rcVars, pcDarkFullMap),
  },
  mobile: {
    light: resolveTree(rcVars, mobileLightFullMap),
    dark: resolveTree(rcVars, mobileDarkFullMap),
  },
  rawCssVars: {
    common: commonResolved,
    light: lightResolved,
    dark: darkResolved,
    pc: pcResolved,
    mobile: mobileResolved,
  },
};

// ============================================================================
// 4. 输出 dist/tokens.json, dist/tokens.js (ESM), dist/tokens.cjs (CJS), dist/tokens.d.ts
// ============================================================================
fs.writeFileSync(
  path.join(distDir, 'tokens.json'),
  JSON.stringify({ rcVars, rcTokens }, null, 2) + '\n',
  'utf8'
);

const esmContent = `// Auto-generated by scripts/build.mjs — Do not edit manually
export const rcVars = ${JSON.stringify(rcVars, null, 2)};

export const rcTokens = ${JSON.stringify(rcTokens, null, 2)};

export default { rcVars, rcTokens };
`;
fs.writeFileSync(path.join(distDir, 'tokens.js'), esmContent, 'utf8');

const cjsContent = `// Auto-generated by scripts/build.mjs — Do not edit manually
"use strict";
const rcVars = ${JSON.stringify(rcVars, null, 2)};
const rcTokens = ${JSON.stringify(rcTokens, null, 2)};
module.exports = { rcVars, rcTokens, default: { rcVars, rcTokens } };
`;
fs.writeFileSync(path.join(distDir, 'tokens.cjs'), cjsContent, 'utf8');

function generateDtsType(obj, indent = 2) {
  const pad = ' '.repeat(indent);
  const entries = Object.entries(obj).map(([k, val]) => {
    const key = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
    if (typeof val === 'string') {
      return `${pad}readonly ${key}: string;`;
    }
    return `${pad}readonly ${key}: {\n${generateDtsType(val, indent + 2)}\n${pad}};`;
  });
  return entries.join('\n');
}

const dtsContent = `// Auto-generated by scripts/build.mjs — Do not edit manually
export interface RcTokenTree {
${generateDtsType(rcVars, 2)}
}

export interface RcTokensCollection {
  readonly light: RcTokenTree;
  readonly dark: RcTokenTree;
  readonly pc: {
    readonly light: RcTokenTree;
    readonly dark: RcTokenTree;
  };
  readonly mobile: {
    readonly light: RcTokenTree;
    readonly dark: RcTokenTree;
  };
  readonly rawCssVars: {
    readonly common: Record<string, string>;
    readonly light: Record<string, string>;
    readonly dark: Record<string, string>;
    readonly pc: Record<string, string>;
    readonly mobile: Record<string, string>;
  };
}

/** CSS 变量引用字符串映射（如 'var(--rc-color-primary)'），适合 Tailwind / UnoCSS / CSS-in-JS，自动支持亮暗与双端切换 */
export declare const rcVars: RcTokenTree;

/** 解析后的真实数值树（如 '#6458d6'），适合 AntD ConfigProvider / ECharts / Canvas 等必须传真实色值的场景 */
export declare const rcTokens: RcTokensCollection;

declare const _default: {
  readonly rcVars: RcTokenTree;
  readonly rcTokens: RcTokensCollection;
};
export default _default;
`;
fs.writeFileSync(path.join(distDir, 'tokens.d.ts'), dtsContent, 'utf8');

console.log('[Tokens] Built dist/tokens.json, dist/tokens.js, dist/tokens.cjs, dist/tokens.d.ts');

# 印章编辑器移植：目录结构 + 分阶段衔接方案

**布局**：主页默认页 Hero 下嵌一块，内部为「顶栏 + 左列 + 中画布 + 右列」。

**方案**：组件封装在 `stamp-editor/` 内，对外只暴露一个入口 `<StampEditorClient />`；主页不新增路由。

```
editstamp/src/
├── app/[locale]/(marketing)/(home)/
│   └── page.tsx                        # Hero 下 <StampEditorClient /> 一节
│
├── stamp-editor/                       # 封装模块（入口 + 布局 + 组件 + 能力）
│   ├── StampEditorClient.tsx           # 入口：状态 + 顶/左/中/右布局，'use client'
│   ├── types.ts
│   ├── hooks/
│   │   └── use-history.ts
│   ├── lib/
│   │   ├── fonts.ts, shapes.ts, text-layouts.ts, clipart.ts, icons.ts, user-templates.ts
│   ├── templates/
│   │   ├── schema.ts
│   │   └── loader.ts                   # Next：fetch public/stamp-editor-templates/manifest.json + 各 JSON
│   └── components/
│       ├── Toolbar.tsx, LayerList.tsx, StampCanvas.tsx, ControlPanel.tsx
│       ├── TemplateGallery.tsx, TemplateSidebar.tsx, OnboardingGuide.tsx
│       ├── PanelEmptyState.tsx, BorderStylePicker.tsx
public/
└── stamp-editor-templates/
    ├── manifest.json                   # { "files": ["category/name.json", ...] }
    └── (各模板 JSON，与 manifest 一致)
```

**依赖**：docx, file-saver, html-to-image, jspdf, jszip（package.json）。

---

## 如何与框架完美衔接（分阶段、低风险）

### 阶段一：先跑通、能用（必做）

1. **依赖**：在 `package.json` 增加 docx、file-saver、html-to-image、jspdf、jszip；用 **pnpm install**（不要用 npm）。
2. **模板能加载**：模板放在 `public/stamp-editor-templates/`，`loader.ts` 用 `fetch('/stamp-editor-templates/manifest.json')` 再按 `files` 列表 fetch 各 JSON；入口里 `useEffect` 调 `loadAllTemplatesAsync()`，成功后 `setTemplatesVersion(v => v + 1)`，侧栏用 `templatesVersion` 依赖的 `loadAllTemplates()` 取缓存，这样首屏不会一直“未找到模板”。
3. **加载中状态**：侧栏在 `templatesVersion === 0` 且列表为空时显示“加载中…”，避免误报“未找到模板”。
4. **入口与页面**：只做最小适配（`'use client'`、相对路径引用 stamp-editor 内部、ControlPanel 用 `@/components/ui/button`）；**本阶段不替换其他 UI、不接 i18n**，保证编辑功能稳定可用。

### 阶段二：与框架对齐（可选）

5. **多语言**：在 `messages` 增加 `StampEditor` 命名空间，各组件里用 `useTranslations('StampEditor.xxx')` 替换硬编码文案。
6. **UI 组件**：再逐步把按钮/下拉等换成 `@/components/ui` 的 Button、DropdownMenu、Select、Separator，减少样式分裂。

### 阶段三：体验优化（可选）

7. **布局/主题**：用框架的 border、background 等 token，微调 Hero 与编辑区间距，使整页一体感更好。

**原则**：先阶段一跑通并验证“选模板、编辑、导出”全流程，再按需做二、三阶段，避免一次大改导致“直接用不了”。

---

## 已实现：核心功能（参考 fuzzy-link-maker，未改现有 UI）

- **类型与历史**：`stamp-editor/types.ts` 定义 `Layer`（circle / rect / text / straight-text）、`BorderStyle`；`hooks/use-history.ts` 提供撤销/重做与统一状态（layers、inkColor、selectedId）。
- **画布**：`StampCanvas` 接收 `layers`、`inkColor`、`selectedId`、`onLayerClick`、`onInkColorChange`；按图层顺序渲染 SVG（圆、矩形、弧线文字、直线文字）；圆/矩形的 `strokeWidth`、`lineBreak`、`borderStyle`（single/double/triple/dashed/dotted/vintage/rope/gear）与 fuzzy-link-maker 的 `getBorderStrokeProps` 一致；点击画布进行图层命中检测并回调 `onLayerClick`；选中图层显示蓝色虚线框。
- **图层列表**：`LayerList` 接收 `layers`、`selectedId`、`onSelect`；列表展示图层名称与图标，点击切换选中。
- **右侧属性**：`ControlPanel` 接收 `activeLayer`、`onUpdateLayer`；当选中为圆时显示半径、描边、断线、边框样式；当选中为矩形时显示宽度、高度、描边、断线、边框样式；滑块与边框样式按钮均写入当前图层并驱动画布重绘。
- **顶栏**：`Toolbar` 与参考框架一比一：顺序为 Circle → Rectangle → Arc Text → Straight Text → Shape → Icon → Image；每项带图标+文案；点击添加图层时传入 `(type, displayName)`，新图层名称与导航文案一致（中英文随 locale）；撤销/重做、Ctrl+Z / Ctrl+Y 已接好。

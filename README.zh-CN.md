# vsix-extension

一个用户脚本（Userscript），用于增强 [VS Code Marketplace](https://marketplace.visualstudio.com/items) 扩展页面的 **Version History** 标签页——展示 Code Engine 要求、预发布版本标记以及目标平台下载链接，并支持筛选与分页。

详细使用方法见 [USAGE.zh-CN.md](./USAGE.zh-CN.md)。

## 功能

- **Code Engine 列**：显示每个版本要求的 `engines.vscode` 版本。
- **预发布标记**：带有 `Microsoft.VisualStudio.Code.PreRelease` 属性的版本会在版本号后标记 `(pre)`。
- **下载链接**：支持按目标平台下载 `.vsix`：
  - 筛选器选中具体平台时，直接显示下载链接；
  - Platform 选择 `All` 时，通过下拉框为每个版本选择目标平台下载。
- **筛选**
  - **Platform**：按目标平台筛选版本（如 `win32-x64`、`linux-x64`、`darwin-arm64`）。
  - **Code Engine**：按 VS Code 引擎版本筛选，无引擎信息的版本归为 `Not specified`。
  - **Version Type**：`All` / `Release` / `Pre-release`。
- **分页**：每页 10 条，支持上一页 / 下一页。
- **加载状态**：拉取版本数据时显示 `Loading` 提示。
- **会话缓存**：表格数据缓存在 `sessionStorage` 中，切回 Version History 标签页时可立即渲染，无需重复请求。

## 安装

### 用户脚本（Tampermonkey / Violentmonkey）

1. 构建用户脚本（或使用已构建的 `dist/vsix-extension.user.js`）：
   ```bash
   pnpm install
   pnpm build
   ```
2. 在脚本管理器中安装 `dist/vsix-extension.user.js`。

生成的脚本声明了 `@match *://marketplace.visualstudio.com/items*`，在 `document-start` 时运行，并通过 `@require` 从 unpkg 加载 `ajax-hook`、`dayjs` 和 `es-toolkit`。

## 开发

```bash
pnpm install
pnpm dev      # 启动 Vite 开发服务器（挂载 GM API）
pnpm build    # 类型检查并构建 dist/vsix-extension.user.js
```

### 工作原理

- 通过 `ajax-hook` 钩住 `XMLHttpRequest`，拦截 `POST /_apis/public/gallery/extensionquery`。
- 改写请求默认的 `flags`，以获取版本历史与版本属性。
- 解析响应并渲染增强表格（Code Engine、预发布标记、下载链接、筛选、分页），替换原有表格。
- 当页面默认打开 Version History 标签时，通过 `MutationObserver` / 轮询初始化界面，并在缓存匹配当前扩展时恢复缓存数据。

### 技术栈

- [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/) + [vite-plugin-monkey](https://github.com/lisonge/vite-plugin-monkey)
- [ajax-hook](https://github.com/wendux/ajax-hook)
- [dayjs](https://day.js.org/)
- [es-toolkit](https://es-toolkit.dev/)

## 许可证

[MIT](./LICENSE)

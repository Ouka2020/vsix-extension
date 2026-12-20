# 使用说明

`vsix-extension` 是一个用户脚本（Userscript），用于增强 [VS Code Marketplace](https://marketplace.visualstudio.com/items) 扩展详情页中的 **Version History** 表格。

## 安装

### 1. 安装脚本管理器

任选其一：

- [Tampermonkey](https://www.tampermonkey.net/)
- [Violentmonkey](https://violentmonkey.github.io/)

### 2. 安装用户脚本

**方式 A：从 Release 安装**

1. 打开本仓库的 GitHub Releases 页面。
2. 下载对应版本的 `vsix-extension.user.js`。
3. 将文件拖入脚本管理器，或在脚本管理器中点击「安装新脚本」后粘贴内容并保存。

**方式 B：本地构建安装**

```bash
pnpm install
pnpm build
```

构建完成后，在脚本管理器中打开 `dist/vsix-extension.user.js` 并安装。

> 脚本通过 `@require` 从 unpkg 加载 `ajax-hook`、`dayjs`、`es-toolkit`，首次运行需要能够访问 unpkg。

## 使用

1. 安装脚本后，访问任意 VS Code Marketplace 扩展页面：
   ```
   https://marketplace.visualstudio.com/items?itemName=<发布者>.<扩展名>
   ```
2. 切换到 **Version History** 标签页（如果页面默认打开的就是版本历史页也会自动初始化）。
3. 脚本会拦截版本历史接口请求，并在表格中展示增强信息：
   - **Version**：版本号；预发布版本会显示为 `x.y.z(pre)`
   - **Code Engine**：该版本要求的 VS Code 引擎版本
   - **Last Updated**：本地时区下的更新时间
   - **Download**：对应版本的 `.vsix` 下载入口

### 筛选

表格上方提供三个筛选下拉框，筛选后会重置到第 1 页：

- **Platform**：按目标平台筛选版本（例如 `win32-x64`、`linux-x64`、`darwin-arm64`）。选择 `All` 显示全部版本。
- **Code Engine**：按引擎版本筛选，选项按倒序排列；没有引擎版本信息的归为 `Not specified`。
- **Version Type**：按版本类型筛选：
  - `All`：全部
  - `Release`：仅正式版
  - `Pre-release`：仅预发布版本

### 下载

- **Platform 选择 `All`**：Download 列显示为一个下拉框，选择平台后跳转到该平台对应版本包的下载地址；没有平台信息的版本直接显示 `Download` 链接。
- **Platform 选择了具体平台**：Download 列显示直接的 `Download` 链接，且只下载该平台的版本包。

### 分页

- 每页显示 10 条版本记录。
- 使用表格下方的 `Previous` / `Next` 按钮翻页，中间显示当前页码与总页数。

### 缓存

- 抓取到的版本数据会按当前扩展分别缓存到浏览器的 `sessionStorage`，因此在同一标签页内切换标签后再回来可立即渲染。
- 关闭标签页后缓存自动失效；接口返回新数据时会自动覆盖旧缓存。

## 常见问题

### 表格没有增强或一直显示原内容

- 确认扩展页面确实处于 **Version History** 标签，且使用了支持的脚本管理器。
- 脚本依赖的接口为 `POST /_apis/public/gallery/extensionquery`，如果网络请求尚未触发，请稍等或刷新页面。
- 如果脚本管理器或浏览器拦截了 unpkg 的 `@require` 资源，请检查网络或代理设置。

### 下载链接无法打开

- 下载地址指向 `marketplace.visualstudio.com` 的 `vspackage` 接口，请确认能正常访问 Marketplace 且已登录（部分情况下需要）。

### 数据看起来不是最新

- `sessionStorage` 缓存只在当前标签页有效；刷新页面会重新请求最新数据。

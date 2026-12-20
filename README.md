# vsix-extension

A userscript that enhances the **Version History** tab on [VS Code Marketplace](https://marketplace.visualstudio.com/items) extension pages — showing Code Engine requirements, pre-release markers and target platform download links, with filtering and pagination.

## Features

- **Code Engine column** — displays the `engines.vscode` requirement for each version.
- **Pre-release marker** — versions with the `Microsoft.VisualStudio.Code.PreRelease` property are tagged with `(pre)`.
- **Download links** — downloads the `.vsix` for a specific target platform:
  - When a platform is selected in the filter, a direct download link is shown.
  - When Platform is `All`, a dropdown lets you pick the target platform for each version.
- **Filters**
  - **Platform** — filter versions by target platform (e.g. `win32-x64`, `linux-x64`, `darwin-arm64`).
  - **Code Engine** — filter by VS Code engine version; versions without a value are grouped as `Not specified`.
  - **Version Type** — `All` / `Release` / `Pre-release`.
- **Pagination** — 10 versions per page, with Previous/Next navigation.
- **Loading state** — shows a `Loading` indicator while version data is being fetched.
- **Session cache** — fetched table data is cached in `sessionStorage`, so switching back to the Version History tab renders instantly without re-requesting.

## Installation

### Userscript (Tampermonkey / Violentmonkey)

1. Build the userscript (or use the prebuilt `dist/vsix-extension.user.js`):
   ```bash
   pnpm install
   pnpm build
   ```
2. Open `dist/vsix-extension.user.js` in your userscript manager and install it.

The generated script declares `@match *://marketplace.visualstudio.com/items*`, runs at `document-start`, and loads `ajax-hook`, `dayjs` and `es-toolkit` from unpkg via `@require`.

## Development

```bash
pnpm install
pnpm dev      # start Vite dev server (with GM API mounted)
pnpm build    # type-check and build dist/vsix-extension.user.js
```

### How it works

- Hooks `XMLHttpRequest` via `ajax-hook` and intercepts `POST /_apis/public/gallery/extensionquery`.
- Rewrites the default request `flags` to request version history and version properties.
- Parses the response and renders an enhanced table (Code Engine, pre-release marker, download links, filters, pagination) in place of the original one.
- When the page loads directly on the Version History tab, a `MutationObserver` / polling detector initializes the UI and restores cached data if it matches the current extension.

### Tech stack

- [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/) + [vite-plugin-monkey](https://github.com/lisonge/vite-plugin-monkey)
- [ajax-hook](https://github.com/wendux/ajax-hook)
- [dayjs](https://day.js.org/)
- [es-toolkit](https://es-toolkit.dev/)

## License

[MIT](./LICENSE)

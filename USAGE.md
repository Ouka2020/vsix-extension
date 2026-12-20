# Usage

`vsix-extension` is a userscript that enhances the **Version History** table on [VS Code Marketplace](https://marketplace.visualstudio.com/items) extension pages.

## Installation

### 1. Install a userscript manager

Choose one:

- [Tampermonkey](https://www.tampermonkey.net/)
- [Violentmonkey](https://violentmonkey.github.io/)

### 2. Install the userscript

**Option A: Install from a Release**

1. Open the GitHub Releases page of this repository.
2. Download `vsix-extension.user.js` for the desired version.
3. Drag the file into your userscript manager, or click "Create a new script" in the manager, paste the content and save.

**Option B: Build locally**

```bash
pnpm install
pnpm build
```

After building, open `dist/vsix-extension.user.js` in your userscript manager and install it.

> The script loads `ajax-hook`, `dayjs` and `es-toolkit` from unpkg via `@require`, so unpkg must be reachable on first run.

## Usage

1. After installing the script, open any VS Code Marketplace extension page:
   ```
   https://marketplace.visualstudio.com/items?itemName=<publisher>.<extension>
   ```
2. Switch to the **Version History** tab (the script also initializes automatically if the page opens on the version history view by default).
3. The script intercepts the version history request and renders enhanced information in the table:
   - **Version**: version number; pre-release versions are shown as `x.y.z(pre)`
   - **Code Engine**: the required VS Code engine version for that release
   - **Last Updated**: update time converted to your local timezone
   - **Download**: `.vsix` download entry for that version

### Filtering

Three filter dropdowns are available above the table. Changing any filter resets the table to page 1:

- **Platform**: filter versions by target platform (e.g. `win32-x64`, `linux-x64`, `darwin-arm64`). Select `All` to show every version.
- **Code Engine**: filter by engine version, sorted in descending order; versions without engine info are grouped as `Not specified`.
- **Version Type**: filter by version type:
  - `All`: every version
  - `Release`: stable releases only
  - `Pre-release`: pre-release versions only

### Downloading

- **Platform set to `All`**: the Download column is a dropdown; selecting a platform navigates to the download URL for that platform's package. Versions without platform info show a direct `Download` link.
- **A specific Platform selected**: the Download column shows direct `Download` links, and only downloads the package for the selected platform.

### Pagination

- 10 versions are shown per page.
- Use the `Previous` / `Next` buttons below the table to navigate; the current page and total pages are displayed in between.

### Caching

- Fetched version data is cached per extension in `sessionStorage`, so switching away from the tab and back in the same browser tab renders immediately.
- The cache is cleared when the tab closes, and is overwritten when new data arrives from the API.

## FAQ

### The table is not enhanced or still shows the original content

- Make sure the extension page is on the **Version History** tab and you are using a supported userscript manager.
- The script relies on `POST /_apis/public/gallery/extensionquery`; if the request has not been triggered yet, wait or refresh the page.
- If your userscript manager or browser blocks the unpkg `@require` resources, check your network or proxy settings.

### Download links do not open

- Download URLs point to the `vspackage` endpoint on `marketplace.visualstudio.com`. Make sure Marketplace is reachable and you are signed in if required.

### Data seems out of date

- The `sessionStorage` cache is only valid for the current tab; refreshing the page requests fresh data.

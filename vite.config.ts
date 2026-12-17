import { defineConfig } from "vite"
import monkey, { cdn } from "vite-plugin-monkey"

export default defineConfig({
  build: {
    minify: false,
  },
  plugins: [
    {
      name: 'remove-console',
      apply: 'build',
      renderChunk(code) {
        return code.replace(/^[ \t]*console\.[\w.]+\s*\([^\n]*\);[ \t]*\r?\n/gm, '');
      },
    },
    monkey({
      entry: "src/main.ts",
      server: {
        mountGmApi: true,
      },
      userscript: {
        'run-at': 'document-start',
        namespace: "Ouka2020",
        author: "Ouka2020",
        name: "VSIX Version History Enhancer",
        description: "Enhance VS Code Marketplace extension version history: display Code Engine, pre-release markers, and target platform download links, with platform, Code Engine, and version type filtering and pagination.",
        tag: ["vscode", "marketplace", "version-history", "extension"],
        license: "MIT",
        match: [
          "*://marketplace.visualstudio.com/items*",
        ],
      },
      build: {
        externalGlobals: [
          ['ajax-hook', cdn.unpkg('ah', 'dist/ajaxhook.min.js')],
          ['dayjs/esm', cdn.unpkg('dayjs', 'dayjs.min.js')],
          ['dayjs/esm/plugin/utc', cdn.unpkg('dayjs_plugin_utc', 'plugin/utc.js')],
          ['dayjs/esm/plugin/timezone', cdn.unpkg('dayjs_plugin_timezone', 'plugin/timezone.js')],
        ]
      }
    }),
  ],
})

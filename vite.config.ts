import { defineConfig } from "vite"
import monkey, { cdn } from "vite-plugin-monkey"
import stripConsole from 'strip-console/vite'

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        minify: false
      }
    }
  },
  plugins: [
    stripConsole({ methods: ['log', 'warn', 'error', 'info', 'debug', 'trace'] }),
    monkey({
      entry: "src/main.ts",
      server: {
        mountGmApi: true,
      },
      userscript: {
        'run-at': 'document-start',
        namespace: "Ouka2020",
        author: "Ouka2020",
        name: { '': "VSIX Version History Enhancer", "zh-CN": "VSIX版本历史增强器" },
        description: { "zh-CN": "增强VS Code市场扩展版本历史：显示Code Engine、预发布标记和目标平台下载链接，支持平台、Code Engine和版本类型筛选和分页" },
        tag: ["vscode", "marketplace", "version-history", "extension"],
        license: "MIT",
        match: [
          "*://marketplace.visualstudio.com/items*",
        ],
      },
      build: {
        fileName: "vsix-extension.user.js",
        externalGlobals: [
          ['ajax-hook', cdn.unpkg('ah', 'dist/ajaxhook.min.js')],
          ['dayjs/esm', cdn.unpkg('dayjs', 'dayjs.min.js')],
          ['dayjs/esm/plugin/utc', cdn.unpkg('dayjs_plugin_utc', 'plugin/utc.js')],
          ['dayjs/esm/plugin/timezone', cdn.unpkg('dayjs_plugin_timezone', 'plugin/timezone.js')],
          ['es-toolkit', cdn.unpkg('_', 'dist/browser.global.js')],
        ]
      }
    }),
  ],
})

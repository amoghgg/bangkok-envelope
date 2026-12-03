/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Set only by scripts/deploy.sh, from a committed and pushed commit.
// Any other build says "local build", so a working tree can never pass for a release.
const commit = process.env.VITE_COMMIT ?? 'local build'
const branch = process.env.VITE_BRANCH ?? 'working tree'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'build-stamp',
      transformIndexHtml: (html) =>
        html.replace('</head>', `  <meta name="build-commit" content="${commit}" />\n    <meta name="build-branch" content="${branch}" />\n  </head>`),
    },
  ],
  define: { __BUILD_COMMIT__: JSON.stringify(commit), __BUILD_BRANCH__: JSON.stringify(branch) },
  worker: { format: 'es' },
  // 30 s: the 72-bearing sweeps take ~1 s alone but over 5 s when the whole suite runs in parallel.
  test: { environment: 'node', testTimeout: 30_000, exclude: ['**/node_modules/**', '**/dist/**', '.claude/**'] },
})

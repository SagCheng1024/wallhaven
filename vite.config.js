import vue from '@vitejs/plugin-vue'
import path from 'path'
import os from 'os'
import commonjs from '@rollup/plugin-commonjs';

import { defineConfig } from 'vite'

const pluginsArr = function () {
  if (process.env.NODE_ENV === 'development') {
    return [vue(), commonjs()]
  } else {
    return [vue()]
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  // Use user-local temp dir to avoid intermittent lock/permission issues on project folders.
  cacheDir: path.resolve(
    process.env.LOCALAPPDATA || os.tmpdir(),
    'wallhaven-vite-cache'
  ),
  optimizeDeps: {
    disabled: true
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: {
      '/proxy': {
        target: 'http://test',
        changeOrigin: true,
        ws: true,
      },
    },
  },
  define: {
    APP_VERSION: JSON.stringify(process.env.npm_package_version),
    APP_NAME: JSON.stringify(process.env.npm_package_name),
  },
  plugins: pluginsArr(),
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '~': path.resolve(__dirname, './node_modules'),
    },
    extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue']
  },
})


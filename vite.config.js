import fs from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const swSource = fs.readFileSync(new URL('./public/sw.js', import.meta.url), 'utf8')
const cacheMatch = swSource.match(/const\s+CACHE_NAME\s*=\s*['"]([^'"]+)['"]/)
const appCacheName = cacheMatch ? cacheMatch[1] : 'drivelog-shell-dev'
const versionMatch = appCacheName.match(/(v\d+)$/i)
const appVersion = versionMatch ? versionMatch[1].toLowerCase() : appCacheName

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  define: {
    __APP_CACHE_NAME__: JSON.stringify(appCacheName),
    __APP_VERSION__: JSON.stringify(appVersion),
  },
})

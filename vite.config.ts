import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

const isGithubPages = process.env.GITHUB_PAGES === 'true'
// O GitHub Pages não tem servidor: usa a mesma API (e o mesmo banco) da Vercel.
const apiBase = isGithubPages ? 'https://week-planner-dusky.vercel.app' : ''

export default defineConfig({
  plugins: [react()],
  base: isGithubPages ? '/week-planner/' : '/',
  define: {
    // PLANNER_LOCAL=true roda só com localStorage (testes locais sem tocar no banco)
    'import.meta.env.VITE_SYNC_ENABLED': JSON.stringify(
      process.env.PLANNER_LOCAL === 'true' ? 'false' : 'true',
    ),
    'import.meta.env.VITE_API_BASE': JSON.stringify(apiBase),
  },
  server: {
    proxy: {
      '/api': {
        target: 'https://week-planner-dusky.vercel.app',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      input: resolve(__dirname, 'index.dev.html'),
    },
  },
})

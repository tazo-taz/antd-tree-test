import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the build works when served from /antd-tree-test/ on GitHub Pages
  base: './',
  plugins: [react()],
})

import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [{ find: /^three$/, replacement: fileURLToPath(new URL('./src/components/3d/three-compat.js', import.meta.url)) }],
  },
})

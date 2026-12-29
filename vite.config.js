import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { publicAlbumDev } from './scripts/lib/public-album-dev.mjs'

// https://vite.dev/config/
export default defineConfig({
  build: { manifest: true },
  plugins: [
    react(),
    tailwindcss(),
    publicAlbumDev(),
  ],
})

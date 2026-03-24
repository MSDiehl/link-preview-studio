import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { previewApiPlugin } from './server/previewApi'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    previewApiPlugin(),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative base: the site is published as a GitHub Pages *project* page under
  // /1776TheRoadToIndependence/, so absolute "/assets/..." links would point at the
  // domain root and 404. "./" works both at the sub-path and in a local preview.
  base: './',
  server: {
    port: 3000,
    open: true
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  }
})

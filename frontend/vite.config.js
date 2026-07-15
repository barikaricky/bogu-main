import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/', // Will work for both custom domain and GitHub Pages
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'esbuild',
    chunkSizeWarningLimit: 1000, // Increase to 1MB
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Vendor chunks
          if (id.includes('node_modules')) {
            if (id.includes('react')) {
              return 'vendor-react'
            }
            if (id.includes('recharts')) {
              return 'vendor-charts'
            }
            return 'vendor-common'
          }
          // Feature chunks
          if (id.includes('dashboard')) {
            return 'dashboard'
          }
        },
      },
    },
  },
  server: {
    host: '0.0.0.0', // Allow access from network
    port: 5173,
    strictPort: true,
  },
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Middleware plugin: in dev mode, serve index.dashboard.html instead of index.html
function serveCustomHtml(htmlFile) {
  return {
    name: 'serve-custom-html',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          req.url = `/${htmlFile}`;
        }
        next();
      });
    },
  };
}

// Dashboard/management-only build — outputs to dist/
// This is what Netlify deploys (see netlify.toml)
export default defineConfig({
  plugins: [react(), serveCustomHtml('index.dashboard.html')],
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      input: 'index.dashboard.html',
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5175,
    strictPort: true,
  },
})

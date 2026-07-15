import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Middleware plugin: in dev mode, serve index.website.html instead of index.html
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

// Website-only build — outputs to dist-website/
// Deploy this folder to your classic/shared hosting (cPanel, etc.)
export default defineConfig({
  plugins: [react(), serveCustomHtml('index.website.html')],
  base: '/',
  build: {
    outDir: 'dist-website',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      input: 'index.website.html',
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5174,
    strictPort: true,
  },
})

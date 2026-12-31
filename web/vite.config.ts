import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // La API solo autoriza este origen por CORS: mejor fallar que cambiar de puerto en silencio.
  server: { port: 5173, strictPort: true },
  test: { environment: 'jsdom', restoreMocks: true, unstubGlobals: true },
});

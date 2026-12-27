import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 相对 base 让同一份构建产物可部署在 GitHub Pages 子路径或本地静态服务器。
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
});


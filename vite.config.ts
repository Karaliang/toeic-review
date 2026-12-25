import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// 單元測試固定用台灣時區,時區相關的錯誤才會現形
process.env.TZ = 'Asia/Taipei';

export default defineConfig({
  // 相對路徑:放在 GitHub Pages 的子路徑或任何靜態主機都能用
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // 只註冊、不自動重新整理,避免練習到一半畫面跳掉;新版在下次開啟時生效
      injectRegister: 'script-defer',
      manifest: {
        name: '多益 600 複習',
        short_name: '多益複習',
        lang: 'zh-Hant-TW',
        description: '每天一點,快速喚回多益單字與文法',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        theme_color: '#f7f4ec',
        background_color: '#f7f4ec',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,json}'] },
    }),
  ],
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});

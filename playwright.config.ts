import { defineConfig } from '@playwright/test';

// 測試的是建置後的版本,執行前要先 npm run build。使用電腦上已安裝的 Chrome。
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 40_000,
  use: {
    channel: 'chrome',
    baseURL: 'http://localhost:4173',
    viewport: { width: 375, height: 667 },
    hasTouch: true, isMobile: true, deviceScaleFactor: 2,
    locale: 'zh-TW', timezoneId: 'Asia/Taipei',
  },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', port: 4173, reuseExistingServer: false },
});

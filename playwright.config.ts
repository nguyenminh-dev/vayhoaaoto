import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'tests/e2e',testMatch:process.env.LIVE_SHEET_TEST==='1'?'live-sheet.spec.ts':'catalog.spec.ts',use:{baseURL:'http://127.0.0.1:4321',browserName:'chromium',viewport:{width:390,height:844}},webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4321',url:'http://127.0.0.1:4321',reuseExistingServer:true}});

const {defineConfig} = require('@playwright/test');
module.exports = defineConfig({
  testDir:'./tests/browser',
  use:{headless:true, launchOptions:process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {}},
  webServer:{command:'python3 -m http.server 8765 --bind 127.0.0.1',url:'http://127.0.0.1:8765',reuseExistingServer:false}
});

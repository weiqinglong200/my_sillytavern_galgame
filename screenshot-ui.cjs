const puppeteer = require('puppeteer');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

async function runTest() {
  console.log('Starting dev server...');
  const viteProcess = spawn('npx', ['vite'], {
    stdio: 'pipe',
    shell: true,
    cwd: process.cwd()
  });

  // Wait for server to start
  await new Promise(resolve => setTimeout(resolve, 3000));

  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: "new"
  });
  const page = await browser.newPage();

  // Set viewport to a good desktop size
  await page.setViewport({ width: 1280, height: 800 });

  console.log('Navigating to app...');
  await page.goto('http://localhost:5173');
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Ensure screenshots dir exists
  const screenshotsDir = path.join(process.cwd(), 'screenshots');
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir);
  }

  // 1. Take a screenshot of the main screen with the glowing border
  console.log('Taking screenshot of main screen...');
  await page.screenshot({ path: path.join(screenshotsDir, '1_main_screen.png') });

  // 2. Open SYSTEM / Settings
  console.log('Opening SYSTEM settings...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('.menu-btn'));
    const sysBtn = buttons.find(b => b.textContent.includes('SYSTEM'));
    if(sysBtn) sysBtn.click();
  });
  await new Promise(resolve => setTimeout(resolve, 500));
  await page.screenshot({ path: path.join(screenshotsDir, '2_system_settings.png') });

  // Close Settings
  await page.evaluate(() => {
    const closeBtns = Array.from(document.querySelectorAll('.close-btn'));
    const closeBtn = closeBtns.find(b => {
      const p = b.closest('.settings-modal-content');
      return p !== null;
    });
    if(closeBtn) closeBtn.click();
  });
  await new Promise(resolve => setTimeout(resolve, 500));

  // 3. Open CHAT
  console.log('Opening CHAT...');
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('.menu-btn'));
    const chatBtn = buttons.find(b => b.textContent.includes('CHAT'));
    if(chatBtn) chatBtn.click();
  });
  await new Promise(resolve => setTimeout(resolve, 500));
  await page.screenshot({ path: path.join(screenshotsDir, '3_chat_modal.png') });

  // 4. Click New Chat
  console.log('Creating New Chat...');
  await page.evaluate(() => {
    const btn = document.querySelector('.new-chat-btn');
    if(btn) btn.click();
  });
  await new Promise(resolve => setTimeout(resolve, 500));

  // 5. Open Variable Panel inside Chat
  console.log('Opening Variable Panel...');
  await page.evaluate(() => {
    const header = document.querySelector('.variable-panel .header');
    if(header) header.click();
  });
  await new Promise(resolve => setTimeout(resolve, 500));
  await page.screenshot({ path: path.join(screenshotsDir, '4_chat_with_variables.png') });

  console.log('Done! Closing browser and server...');
  await browser.close();
  viteProcess.kill();
  process.exit(0);
}

runTest().catch(console.error);
const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const SCREENSHOT_DIR = 'G:\my_project_sillytavern\screenshots';

async function runTest() {
  if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }

  console.log('Starting dev server...');
  const devServer = spawn('npm', ['run', 'dev'], { shell: true });

  await new Promise(resolve => setTimeout(resolve, 3000));

  console.log('Launching browser...');
  const browser = await puppeteer.launch();
  const page = await browser.newPage();

  await page.setViewport({ width: 1920, height: 1080 });

  console.log('Navigating to app...');
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle0' });

  console.log('Opening Map...');
  // Force view change in Vue
  await page.evaluate(() => {
    const buttons = document.querySelectorAll('.menu-btn');
    for (const btn of buttons) {
      if (btn.textContent.includes('MAP')) {
        btn.click();
        return;
      }
    }
  });

  await new Promise(resolve => setTimeout(resolve, 1500)); // wait for map to transition in
  
  // Hover over blood forest to show tooltip
  await page.evaluate(() => {
    const nodes = document.querySelectorAll('.map-node');
    for (const node of nodes) {
      if (node.querySelector('.node-label').textContent === '母巢区') {
        const event = new MouseEvent('mouseenter', {
          view: window,
          bubbles: true,
          cancelable: true
        });
        node.dispatchEvent(event);
        return;
      }
    }
  });
  await new Promise(resolve => setTimeout(resolve, 500));

  console.log('Taking screenshot of map...');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_map_screen.png') });

  await browser.close();
  devServer.kill();
  console.log('Done!');
}

runTest().catch(console.error);

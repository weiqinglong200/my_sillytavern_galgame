import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';
import { spawn } from 'child_process';

const SCREENSHOT_DIR = 'G:\\my_project_sillytavern\\screenshots';

async function runTest() {
  if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }

  console.log('Starting dev server...');
  const devServer = spawn('npm', ['run', 'dev'], { shell: true });

  // Give it a moment to start
  await new Promise(resolve => setTimeout(resolve, 3000));

  console.log('Launching browser...');
  const browser = await puppeteer.launch();
  const page = await browser.newPage();

  await page.setViewport({ width: 1920, height: 1080 });

  console.log('Navigating to app...');
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle0' });

  console.log('Taking screenshot of main screen...');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_main_screen.png') });

  // Click on MAP
  console.log('Opening Map...');
  const mapLink = await page.$('a[href="#"]'); // Assuming first link is map, we might need to be more specific
  if (mapLink) {
     await page.evaluate(() => {
        const links = document.querySelectorAll('a');
        for (const link of links) {
            if (link.textContent?.includes('MAP')) {
                link.click();
            }
        }
     });
     await new Promise(resolve => setTimeout(resolve, 1000)); // wait for map to render
     console.log('Taking screenshot of map...');
     await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_map_screen.png') });
  }

  await browser.close();
  devServer.kill();
  console.log('Done!');
}

runTest().catch(console.error);
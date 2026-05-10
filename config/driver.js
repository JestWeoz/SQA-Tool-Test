require('dotenv').config({ path: '.env.test' });
const { Builder } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const firefox = require('selenium-webdriver/firefox');
const edge = require('selenium-webdriver/edge');

const BROWSER = process.env.BROWSER || 'chrome';
const HEADLESS = process.env.HEADLESS === 'true';

async function buildDriver() {
  let driver;

  if (BROWSER === 'chrome') {
    const options = new chrome.Options();
    if (HEADLESS) {
      options.addArguments('--headless=new');
      options.addArguments('--no-sandbox');
      options.addArguments('--disable-dev-shm-usage');
    }
    options.addArguments('--window-size=1400,900');
    options.addArguments('--disable-notifications');
    driver = await new Builder()
      .forBrowser('chrome')
      .setChromeOptions(options)
      .build();
  } else if (BROWSER === 'firefox') {
    const options = new firefox.Options();
    if (HEADLESS) options.addArguments('--headless');
    driver = await new Builder()
      .forBrowser('firefox')
      .setFirefoxOptions(options)
      .build();
  } else if (BROWSER === 'edge') {
    const options = new edge.Options();
    if (HEADLESS) options.addArguments('--headless=new');
    driver = await new Builder()
      .forBrowser('MicrosoftEdge')
      .setEdgeOptions(options)
      .build();
  }

  await driver.manage().setTimeouts({ implicit: 5000, pageLoad: 15000 });
  return driver;
}

module.exports = { buildDriver };

'use strict';
require('dotenv').config({ path: '.env.test' });

const { By, until } = require('selenium-webdriver');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const SCREENSHOTS_DIR = path.join(__dirname, '..', 'screenshots');

// Ensure screenshots dir exists
if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

/**
 * Sanitize a string to be safe as a filename
 */
function sanitizeFilename(name) {
  // Loại bỏ dấu tiếng việt
  let safeName = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  safeName = safeName.replace(/đ/g, "d").replace(/Đ/g, "D");
  
  // Loại bỏ icon, emoji, ký tự đặc biệt, chỉ giữ lại chữ, số, dấu gạch ngang, gạch dưới
  safeName = safeName.replace(/[^\w\s-]/g, '').trim();
  // Thay thế khoảng trắng bằng gạch dưới
  safeName = safeName.replace(/\s+/g, '_').replace(/_+/g, '_');
  return safeName.substring(0, 100) || 'screenshot';
}

/**
 * Take a screenshot and save to screenshots/
 * Returns the full path of saved screenshot (or null on error)
 */
async function takeScreenshot(driver, name) {
  try {
    const safe = sanitizeFilename(name);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `${safe}__${timestamp}.png`;
    const filepath = path.join(SCREENSHOTS_DIR, filename);
    const data = await driver.takeScreenshot();
    fs.writeFileSync(filepath, data, 'base64');
    return filepath;
  } catch (e) {
    console.error('  ⚠️  takeScreenshot failed:', e.message);
    return null;
  }
}

/**
 * Wait for an element to be located and visible
 */
async function waitForElement(driver, locator, timeout = 10000) {
  await driver.wait(until.elementLocated(locator), timeout);
  const el = await driver.findElement(locator);
  await driver.wait(until.elementIsVisible(el), timeout);
  return el;
}

/**
 * Click an element after waiting for it
 */
async function clickElement(driver, locator, timeout = 10000) {
  const el = await waitForElement(driver, locator, timeout);
  await driver.wait(until.elementIsEnabled(el), timeout);
  await el.click();
  return el;
}

/**
 * Clear and fill an input field
 */
async function fillInput(driver, locator, value, timeout = 10000) {
  const el = await waitForElement(driver, locator, timeout);
  await el.clear();
  await el.sendKeys(value);
  return el;
}

/**
 * Wait for the current URL to include a substring
 */
async function waitForUrl(driver, urlPart, timeout = 10000) {
  await driver.wait(async () => {
    const url = await driver.getCurrentUrl();
    return url.includes(urlPart);
  }, timeout, `URL did not include "${urlPart}" within ${timeout}ms`);
}

/**
 * Get current URL
 */
async function getCurrentUrl(driver) {
  return await driver.getCurrentUrl();
}

module.exports = {
  BASE_URL,
  SCREENSHOTS_DIR,
  takeScreenshot,
  waitForElement,
  clickElement,
  fillInput,
  waitForUrl,
  getCurrentUrl,
};

const { By, until } = require('selenium-webdriver');
const fs = require('fs');
const path = require('path');

class LoginPage {
  constructor(driver) {
    this.driver = driver;
    this.url = 'http://localhost:3000/auth/login';

    // Locators
    this.emailInput = By.css('input[type="email"]');
    this.passwordInput = By.css('input[type="password"]');
    this.loginButton = By.xpath("//button[contains(text(), 'Đăng nhập')]");

    this.registerLink = By.xpath("//a[contains(., 'Đăng ký ngay')]");
    this.forgotPasswordLink = By.xpath("//a[contains(., 'Quên mật khẩu')]");

    // Toast (update theo UI của bạn nếu cần)
    this.toast = By.css('.Toastify__toast, .toast, .ant-message');
  }

  async navigate() {
    await this.driver.get(this.url);
  }

  async fillEmail(email) {
    const el = await this.driver.findElement(this.emailInput);
    await el.clear();
    await el.sendKeys(email);
  }

  async fillPassword(password) {
    const el = await this.driver.findElement(this.passwordInput);
    await el.clear();
    await el.sendKeys(password);
  }

  async submit() {
    await this.driver.findElement(this.loginButton).click();
  }

  async login(email, password) {
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.submit();
  }

  async clickRegister() {
    await this.driver.findElement(this.registerLink).click();
  }

  async clickForgotPassword() {
    await this.driver.findElement(this.forgotPasswordLink).click();
  }

  async getCurrentUrl() {
    return await this.driver.getCurrentUrl();
  }

  // 🔥 WAIT BUTTON LOAD
  async waitForButton(timeout = 5000) {
    return await this.driver.wait(
      until.elementLocated(this.loginButton),
      timeout
    );
  }

  // 🔥 WAIT URL
  async waitForUrlContains(path, timeout = 10000) {
    await this.driver.wait(until.urlContains(path), timeout);
  }

  // 🔥 GET TOAST
  async getToastMessage(timeout = 5000) {
    try {
      const toast = await this.driver.wait(
        until.elementLocated(this.toast),
        timeout
      );
      const text = await toast.getText();
      // Treat empty string as no toast
      return text && text.trim() ? text : null;
    } catch (e) {
      return null;
    }
  }

  // 🔥 WAIT TOAST APPEARS (throw error nếu không có)
  async waitForToastAppears(timeout = 5000) {
    try {
      const startTime = Date.now();
      let toast = null;
      let toastText = '';

      // Wait for toast element to appear AND have non-empty text
      while (Date.now() - startTime < timeout) {
        try {
          toast = await this.driver.findElement(this.toast);
          toastText = await toast.getText();

          if (toastText && toastText.trim()) {
            return toastText;
          }
        } catch (e) {
          // Element not found yet, continue waiting
        }

        // Small delay before retry
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      throw new Error('Toast không xuất hiện hoặc rỗng');
    } catch (e) {
      throw new Error('Toast không xuất hiện');
    }
  }

  // 🔥 CHECK KHÔNG CÓ ERROR
  async expectNoErrorToast() {
    const toast = await this.getToastMessage(3000);
    if (toast) {
      throw new Error(`Có toast lỗi: ${toast}`);
    }
  }

  // 📸 TAKE SCREENSHOT
  async takeScreenshot(testName, status = 'pass') {
    try {
      const screenshotsDir = path.join(__dirname, '../screenshots');
      if (!fs.existsSync(screenshotsDir)) {
        fs.mkdirSync(screenshotsDir, { recursive: true });
      }

      const prefix = status === 'fail' ? 'FAIL' : 'PASS';
      const sanitizedName = testName
        .replace(/[^a-zA-Z0-9- _]/g, '_')
        .trim()
        .replace(/\s+/g, '_')
        .replace(/_+/g, '_')
        .substring(0, 80);

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `${prefix}_${sanitizedName}_${timestamp}.png`;
      const filepath = path.join(screenshotsDir, filename);

      const screenshot = await this.driver.takeScreenshot();
      fs.writeFileSync(filepath, screenshot, 'base64');

      return filepath;
    } catch (e) {
      console.error('Error taking screenshot:', e);
      return null;
    }
  }
}

module.exports = LoginPage;
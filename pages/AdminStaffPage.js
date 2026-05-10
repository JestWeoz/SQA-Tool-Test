'use strict';

const { By, Key, until } = require('selenium-webdriver');
const {
  BASE_URL,
  clickElement,
  fillInput,
  waitForElement,
  waitForUrl,
} = require('../helpers/utils');

class AdminStaffPage {
  constructor(driver) {
    this.driver = driver;
  }

  get formModalXPath() {
    return (
      "(//div[contains(@class,'MuiBox-root')]" +
      "[.//span[normalize-space()='Thêm nhân viên mới' or normalize-space()='Cập nhật nhân viên']])[last()]"
    );
  }

  get viewModalXPath() {
    return (
      "(//div[contains(@class,'MuiBox-root')]" +
      "[.//span[normalize-space()='Thông tin bác sĩ' or normalize-space()='Chi tiết nhân viên']])[last()]"
    );
  }

  get roleFilterTriggerXPath() {
    return (
      "//*[@role='combobox' and (" +
      "contains(normalize-space(.), 'Tất cả vai trò') or " +
      "contains(normalize-space(.), 'Bác sĩ') or " +
      "contains(normalize-space(.), 'Quản trị viên') or " +
      "contains(normalize-space(.), 'Nhân viên'))]"
    );
  }

  async navigate() {
    await this.driver.get(`${BASE_URL}/admin/staffs`);
    await waitForUrl(this.driver, '/admin/staffs', 12000);
    await this.waitUntilLoaded();
  }

  async waitUntilLoaded() {
    await waitForElement(
      this.driver,
      By.xpath("//h1[contains(normalize-space(.), 'Quản lý Nhân viên')]"),
      12000
    );
    await waitForElement(
      this.driver,
      By.xpath("//input[contains(@placeholder, 'Tìm kiếm theo tên, email')]"),
      12000
    );
  }

  async search(keyword) {
    const input = await waitForElement(
      this.driver,
      By.xpath("//input[contains(@placeholder, 'Tìm kiếm theo tên, email')]"),
      10000
    );

    await input.sendKeys(Key.chord(Key.CONTROL, 'a'));
    await input.sendKeys(Key.BACK_SPACE);
    if (keyword) {
      await input.sendKeys(keyword);
    }
    await this.driver.sleep(1200);
  }

  async selectRoleFilter(roleValue) {
    const labels = {
      all: 'Tất cả vai trò',
      doctor: 'Bác sĩ',
      admin: 'Quản trị viên',
      staff: 'Nhân viên',
    };

    const label = labels[roleValue];
    if (!label) {
      throw new Error(`Unsupported role filter value: ${roleValue}`);
    }

    const trigger = await waitForElement(
      this.driver,
      By.xpath(this.roleFilterTriggerXPath),
      10000
    );
    await trigger.click();

    const option = await waitForElement(
      this.driver,
      By.xpath(`//li[@role='option' and normalize-space(.)='${label}']`),
      10000
    );
    await option.click();
    await this.driver.sleep(1200);
  }

  async getRowCount() {
    const rows = await this.driver.findElements(By.css('table tbody tr'));
    return rows.length;
  }

  async getFirstRowSummary() {
    await waitForElement(this.driver, By.xpath('//table/tbody/tr[1]'), 10000);

    const name = await this.driver
      .findElement(By.xpath('//table/tbody/tr[1]/td[2]'))
      .getText();
    const email = await this.driver
      .findElement(By.xpath('//table/tbody/tr[1]/td[3]'))
      .getText();
    const phone = await this.driver
      .findElement(By.xpath('//table/tbody/tr[1]/td[4]'))
      .getText();
    const role = await this.driver
      .findElement(By.xpath('//table/tbody/tr[1]/td[5]'))
      .getText();

    return {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role: role.trim(),
    };
  }

  async getFirstRowText() {
    const row = await waitForElement(
      this.driver,
      By.xpath('//table/tbody/tr[1]'),
      10000
    );
    return (await row.getText()).trim();
  }

  async getVisibleRoleTexts() {
    const cells = await this.driver.findElements(By.xpath('//table/tbody/tr/td[5]'));
    const roles = [];
    for (const cell of cells) {
      roles.push((await cell.getText()).trim());
    }
    return roles;
  }

  async isEmptyResultVisible() {
    const nodes = await this.driver.findElements(
      By.xpath(
        "//*[contains(normalize-space(.), 'Không tìm thấy nhân viên nào') or contains(normalize-space(.), 'Dữ liệu trống') or contains(normalize-space(.), 'Không có dữ liệu')]"
      )
    );
    return nodes.length > 0;
  }

  async isRowContaining(text) {
    const rows = await this.driver.findElements(
      By.xpath(`//table//tbody//tr//*[contains(normalize-space(.), "${text}")]`)
    );
    return rows.length > 0;
  }

  async waitForRowContaining(text, timeout = 15000) {
    await waitForElement(
      this.driver,
      By.xpath(`//table//tbody//tr//*[contains(normalize-space(.), "${text}")]`),
      timeout
    );
  }

  async clickAddStaff() {
    await clickElement(
      this.driver,
      By.xpath("//button[contains(normalize-space(.), 'Thêm nhân viên')]"),
      10000
    );
  }

  async waitForFormModal() {
    await waitForElement(this.driver, By.xpath(this.formModalXPath), 12000);
    await waitForElement(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[@name='email']`),
      12000
    );
  }

  async isFormModalOpen() {
    const nodes = await this.driver.findElements(By.xpath(this.formModalXPath));
    return nodes.length > 0;
  }

  async waitForFormModalClosed(timeout = 15000) {
    await this.driver.wait(async () => {
      const nodes = await this.driver.findElements(By.xpath(this.formModalXPath));
      return nodes.length === 0;
    }, timeout, 'Form modal did not close within timeout');
  }

  async selectRole(roleId) {
    const select = await waitForElement(
      this.driver,
      By.xpath(`${this.formModalXPath}//select[@name='roleId']`),
      10000
    );
    const options = await select.findElements(By.css('option'));
    const values = [];
    for (const option of options) {
      values.push(String(await option.getAttribute('value')));
    }

    const currentValue = String(await select.getAttribute('value'));
    const targetValue = String(roleId);
    const currentIndex = values.indexOf(currentValue);
    const targetIndex = values.indexOf(targetValue);

    if (targetIndex === -1) {
      throw new Error(`Role option not found: ${roleId}`);
    }

    if (currentIndex !== targetIndex) {
      const direction =
        targetIndex > currentIndex ? Key.ARROW_DOWN : Key.ARROW_UP;

      await select.click();
      for (let i = 0; i < Math.abs(targetIndex - currentIndex); i += 1) {
        await select.sendKeys(direction);
      }
      await select.sendKeys(Key.ENTER);
    }

    await this.driver.wait(async () => {
      const nextValue = await select.getAttribute('value');
      return String(nextValue) === targetValue;
    }, 5000, `Role value was not updated to ${roleId}`);

    await this.driver.sleep(500);
  }

  async fillEmail(value) {
    await fillInput(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[@name='email']`),
      value
    );
  }

  async fillPhone(value) {
    await fillInput(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[@name='phone']`),
      value
    );
  }

  async fillUsername(value) {
    await fillInput(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[@name='username']`),
      value
    );
  }

  async fillPassword(value) {
    await fillInput(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[@name='password']`),
      value
    );
  }

  async fillFirstName(value) {
    await fillInput(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[@name='firstName']`),
      value
    );
  }

  async fillLastName(value) {
    await fillInput(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[@name='lastName']`),
      value
    );
  }

  async fillBirthday(value) {
    await fillInput(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[@name='birthday']`),
      value
    );
  }

  async fillPosition(value) {
    await fillInput(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[@name='position']`),
      value
    );
  }

  async selectDepartmentByIndex(preferredIndex = 1) {
    const select = await waitForElement(
      this.driver,
      By.xpath(
        `${this.formModalXPath}//label[contains(normalize-space(.), 'Khoa/Phòng ban')]/following::select[1]`
      ),
      10000
    );
    const options = await select.findElements(By.css('option'));
    const targetIndex = Math.min(preferredIndex, options.length - 1);
    await options[targetIndex].click();
    await this.driver.sleep(300);
  }

  async selectFirstProvince() {
    const select = await waitForElement(
      this.driver,
      By.xpath(
        `${this.formModalXPath}//label[contains(normalize-space(.), 'Tỉnh/Thành phố')]/following::select[1]`
      ),
      10000
    );

    await this.driver.wait(async () => {
      const options = await select.findElements(By.css('option'));
      if (options.length < 2) return false;
      const secondText = ((await options[1].getText()) || '').trim();
      return Boolean(secondText) && !secondText.includes('Đang tải');
    }, 15000, 'Province options did not finish loading');

    const options = await select.findElements(By.css('option'));
    for (const option of options) {
      const value = await option.getAttribute('value');
      const text = ((await option.getText()) || '').trim();
      if (
        value &&
        text &&
        !text.includes('Đang tải') &&
        !text.includes('Chọn')
      ) {
        await option.click();
        await this.driver.sleep(1200);
        return text;
      }
    }

    throw new Error('No selectable province option found');
  }

  async selectFirstWard() {
    const select = await waitForElement(
      this.driver,
      By.xpath(
        `${this.formModalXPath}//label[contains(normalize-space(.), 'Quận/Huyện')]/following::select[1]`
      ),
      10000
    );

    await this.driver.wait(async () => {
      const disabled = await select.getAttribute('disabled');
      if (disabled) return false;
      const options = await select.findElements(By.css('option'));
      if (options.length < 2) return false;
      const secondText = ((await options[1].getText()) || '').trim();
      return Boolean(secondText) && !secondText.includes('Đang tải');
    }, 15000, 'Ward options did not finish loading');

    const options = await select.findElements(By.css('option'));
    for (const option of options) {
      const value = await option.getAttribute('value');
      const text = ((await option.getText()) || '').trim();
      if (
        value &&
        text &&
        !text.includes('Đang tải') &&
        !text.includes('Chọn') &&
        !text.includes('Vui lòng')
      ) {
        await option.click();
        await this.driver.sleep(300);
        return text;
      }
    }

    throw new Error('No selectable ward option found');
  }

  async fillAddressDetail(value) {
    await fillInput(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[contains(@placeholder, '123')]`),
      value
    );
  }

  async fillSpecialization(value) {
    await fillInput(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[@name='specialization']`),
      value
    );
  }

  async fillLicenseNumber(value) {
    await fillInput(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[@name='licenseNumber']`),
      value
    );
  }

  async fillExperienceYears(value) {
    await fillInput(
      this.driver,
      By.xpath(`${this.formModalXPath}//input[@name='experienceYears']`),
      String(value)
    );
  }

  async submitForm() {
    const button = await waitForElement(
      this.driver,
      By.xpath(
        `${this.formModalXPath}//button[@type='submit' and (normalize-space(.)='Thêm' or contains(normalize-space(.), 'Thêm ') or normalize-space(.)='Cập nhật' or contains(normalize-space(.), 'Cập nhật '))]`
      ),
      10000
    );
    await this.driver.executeScript(
      'arguments[0].scrollIntoView({ block: "center" });',
      button
    );
    await this.driver.sleep(200);
    await button.click();
  }

  async getInputValidationMessage(xpath) {
    const input = await waitForElement(this.driver, By.xpath(xpath), 8000);
    return this.driver.executeScript('return arguments[0].validationMessage;', input);
  }

  async getEmailValidationMessage() {
    return this.getInputValidationMessage(
      `${this.formModalXPath}//input[@name='email']`
    );
  }

  async getSpecializationValidationMessage() {
    return this.getInputValidationMessage(
      `${this.formModalXPath}//input[@name='specialization']`
    );
  }

  async clickViewFirstRow() {
    const button = await waitForElement(
      this.driver,
      By.xpath("//table//tbody//tr[1]//button[@title='Xem chi tiết']"),
      10000
    );
    await this.driver.executeScript('arguments[0].click();', button);
  }

  async clickEditFirstRow() {
    const button = await waitForElement(
      this.driver,
      By.xpath("//table//tbody//tr[1]//button[@title='Chỉnh sửa']"),
      10000
    );
    await this.driver.executeScript('arguments[0].click();', button);
  }

  async waitForViewModal() {
    await waitForElement(this.driver, By.xpath(this.viewModalXPath), 12000);
  }

  async isViewModalOpen() {
    const nodes = await this.driver.findElements(By.xpath(this.viewModalXPath));
    return nodes.length > 0;
  }

  async getViewModalText() {
    const modal = await waitForElement(
      this.driver,
      By.xpath(this.viewModalXPath),
      10000
    );
    return (await modal.getText()).trim();
  }

  async getToastText(timeout = 8000) {
    try {
      const toast = await this.driver.wait(
        until.elementLocated(By.css('.Toastify__toast')),
        timeout
      );
      await this.driver.wait(until.elementIsVisible(toast), 3000);
      return (await toast.getText()).trim();
    } catch {
      return '';
    }
  }

  async waitForToast(timeout = 10000) {
    const startedAt = Date.now();
    while (Date.now() - startedAt < timeout) {
      const text = await this.getToastText(2000);
      if (text) {
        return text;
      }
      await this.driver.sleep(300);
    }
    throw new Error('Toast did not appear within timeout');
  }

  async waitForSuccessToast(timeout = 10000) {
    const startedAt = Date.now();
    while (Date.now() - startedAt < timeout) {
      const text = await this.getToastText(2000);
      if (text && /thành công/i.test(text)) {
        return text;
      }
      await this.driver.sleep(300);
    }
    throw new Error('Success toast did not appear within timeout');
  }
}

module.exports = AdminStaffPage;

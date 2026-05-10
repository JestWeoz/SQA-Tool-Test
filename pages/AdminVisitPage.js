const { By, Key, until } = require('selenium-webdriver');
const {
  BASE_URL,
  waitForElement,
  clickElement,
  fillInput,
  waitForUrl,
} = require('../helpers/utils');

class AdminVisitPage {
  constructor(driver) {
    this.driver = driver;
  }

  get patientModalTitleXpath() {
    return "//*[contains(normalize-space(.), 'Thêm bệnh nhân mới')]";
  }

  get patientModalRootXpath() {
    return `${this.patientModalTitleXpath}/ancestor::div[contains(@class, 'MuiBox-root')][1]`;
  }

  get visitModalRootXpath() {
    return "//*[contains(normalize-space(.), 'Tạo lượt khám')]/ancestor::div[contains(@class, 'MuiBox-root')][1]";
  }

  async navigate() {
    await this.driver.get(`${BASE_URL}/admin/visits`);
    await waitForUrl(this.driver, '/admin/visits', 12000);
    await this.waitUntilLoaded();
  }

  async waitUntilLoaded() {
    await waitForElement(
      this.driver,
      By.xpath("//button[contains(normalize-space(.), 'Tìm kiếm BN')]"),
      12000
    );
    await waitForElement(
      this.driver,
      By.xpath("//*[contains(normalize-space(.), 'Tạo lượt khám')]"),
      12000
    );
  }

  async getActiveTabLabel() {
    const tab = await waitForElement(
      this.driver,
      By.xpath("//button[@aria-current='page']"),
      8000
    );
    return (await tab.getText()).trim();
  }

  async isTabActive(label) {
    const tab = await this.driver.findElement(
      By.xpath(`//button[contains(normalize-space(.), "${label}")]`)
    );
    return (await tab.getAttribute('aria-current')) === 'page';
  }

  async clickTab(label) {
    await clickElement(
      this.driver,
      By.xpath(`//button[contains(normalize-space(.), "${label}")]`),
      10000
    );
  }

  async waitForSearchTabContent() {
    return waitForElement(
      this.driver,
      By.xpath("//input[contains(@placeholder, 'Tìm kiếm theo tên, mã BN')]"),
      10000
    );
  }

  async waitForAppointmentsTabContent() {
    return waitForElement(
      this.driver,
      By.xpath("//*[contains(normalize-space(.), 'Danh sách lịch hẹn')]"),
      10000
    );
  }

  async clickCreateVisit() {
    const button = await waitForElement(
      this.driver,
      By.xpath(
        "//div[contains(@class, 'cursor-pointer')][.//span[contains(normalize-space(.), 'Tạo lượt khám')]]"
      ),
      10000
    );
    await this.driver.executeScript('arguments[0].click();', button);
  }

  async clickAddNewPatient() {
    const button = await waitForElement(
      this.driver,
      By.xpath(
        "//div[contains(@class, 'cursor-pointer')][.//span[contains(normalize-space(.), 'Thêm BN mới')]]"
      ),
      10000
    );
    await this.driver.executeScript('arguments[0].click();', button);
  }

  async waitForVisitModal() {
    await waitForElement(
      this.driver,
      By.xpath(
        `${this.visitModalRootXpath}//label[contains(normalize-space(.), 'Bệnh nhân')]`
      ),
      12000
    );
  }

  async waitForPatientModal() {
    await waitForElement(
      this.driver,
      By.xpath(`${this.patientModalRootXpath}//input[@name='username']`),
      12000
    );
  }

  async waitForPatientFormReady() {
    const provinceSelect = await waitForElement(
      this.driver,
      By.xpath(
        `${this.patientModalRootXpath}//label[contains(normalize-space(.), 'Tỉnh/Thành phố')]/following-sibling::select[1]`
      ),
      12000
    );

    await this.driver.wait(async () => {
      const disabled = await provinceSelect.getAttribute('disabled');
      const options = await provinceSelect.findElements(By.css('option'));
      const firstOptionText =
        options.length > 0 ? (await options[0].getText()).trim() : '';
      return !disabled && !firstOptionText.toLowerCase().includes('đang tải');
    }, 12000);
  }

  async closePatientModal() {
    const closeButtons = await this.driver.findElements(
      By.xpath(`${this.patientModalRootXpath}//button[contains(normalize-space(.), 'Hủy')]`)
    );
    if (closeButtons.length > 0) {
      await closeButtons[0].click();
    }
  }

  async getToastMessage(timeout = 8000) {
    const toast = await this.driver.wait(
      until.elementLocated(By.css('.Toastify__toast, .toast, .ant-message')),
      timeout
    );
    await this.driver.wait(until.elementIsVisible(toast), timeout);
    return (await toast.getText()).trim();
  }

  async fillPatientForm(data) {
    await this.waitForPatientModal();
    await this.waitForPatientFormReady();

    if (data.username !== undefined) {
      await fillInput(
        this.driver,
        By.xpath(`${this.patientModalRootXpath}//input[@name='username']`),
        data.username
      );
    }

    if (data.password !== undefined) {
      await fillInput(
        this.driver,
        By.xpath(`${this.patientModalRootXpath}//input[@name='password']`),
        data.password
      );
    }

    if (data.email !== undefined) {
      await fillInput(
        this.driver,
        By.xpath(`${this.patientModalRootXpath}//input[@name='email']`),
        data.email
      );
    }

    if (data.phone !== undefined) {
      await fillInput(
        this.driver,
        By.xpath(`${this.patientModalRootXpath}//input[@name='phone']`),
        data.phone
      );
    }

    if (data.birthday !== undefined) {
      await fillInput(
        this.driver,
        By.xpath(`${this.patientModalRootXpath}//input[@name='birthday']`),
        data.birthday
      );
    }

    if (data.firstName !== undefined) {
      await fillInput(
        this.driver,
        By.xpath(`${this.patientModalRootXpath}//input[@name='firstName']`),
        data.firstName
      );
    }

    if (data.lastName !== undefined) {
      await fillInput(
        this.driver,
        By.xpath(`${this.patientModalRootXpath}//input[@name='lastName']`),
        data.lastName
      );
    }

    if (data.city !== undefined) {
      await this.selectNativeOptionByLabel('Tỉnh/Thành phố', data.city);
    }

    if (data.ward !== undefined) {
      await this.selectNativeOptionByLabel('Quận/Huyện, Xã/Phường', data.ward);
    }

    if (data.detail !== undefined) {
      await fillInput(
        this.driver,
        By.xpath(
          `${this.patientModalRootXpath}//label[contains(normalize-space(.), 'Địa chỉ chi tiết')]/following-sibling::div//input`
        ),
        data.detail
      );
    }
  }

  async selectNativeOptionByLabel(labelText, valueText) {
    const select = await waitForElement(
      this.driver,
      By.xpath(
        `${this.patientModalRootXpath}//label[contains(normalize-space(.), "${labelText}")]/following-sibling::select[1]`
      ),
      10000
    );

    await this.driver.wait(async () => {
      const options = await select.findElements(By.css('option'));
      return options.length > 1;
    }, 10000);

    const options = await select.findElements(By.css('option'));
    for (const option of options) {
      const text = (await option.getText()).trim();
      if (text === valueText) {
        await option.click();
        return;
      }
    }
    throw new Error(`Option "${valueText}" not found for select "${labelText}"`);
  }

  async selectFirstRealOptionByLabel(labelText) {
    const select = await waitForElement(
      this.driver,
      By.xpath(
        `${this.patientModalRootXpath}//label[contains(normalize-space(.), "${labelText}")]/following-sibling::select[1]`
      ),
      10000
    );

    await this.driver.wait(async () => {
      const options = await select.findElements(By.css('option'));
      return options.length > 1;
    }, 10000);

    const options = await select.findElements(By.css('option'));
    for (const option of options) {
      const value = await option.getAttribute('value');
      const text = (await option.getText()).trim();
      if (value && text && !text.toLowerCase().includes('đang tải')) {
        await option.click();
        return text;
      }
    }
    throw new Error(`No selectable option found for "${labelText}"`);
  }

  async submitPatientForm() {
    await clickElement(
      this.driver,
      By.xpath(
        `${this.patientModalRootXpath}//button[@type='submit' and (contains(normalize-space(.), 'Thêm') or contains(normalize-space(.), 'Cập nhật'))]`
      ),
      10000
    );
  }

  async submitVisitForm() {
    await clickElement(
      this.driver,
      By.xpath(
        `${this.visitModalRootXpath}//button[@type='submit' and contains(normalize-space(.), 'Tạo lượt khám')]`
      ),
      10000
    );
  }

  async getInputValidationMessageByLabel(labelText) {
    const input = await waitForElement(
      this.driver,
      By.xpath(
        `${this.patientModalRootXpath}//label[contains(normalize-space(.), "${labelText}")]/following-sibling::div//input`
      ),
      10000
    );
    return this.driver.executeScript('return arguments[0].validationMessage;', input);
  }

  async searchPatient(keyword) {
    const input = await this.waitForSearchTabContent();
    await input.sendKeys(Key.chord(Key.CONTROL, 'a'));
    await input.sendKeys(Key.BACK_SPACE);
    await input.sendKeys(keyword);
    await this.driver.sleep(1200);
  }

  async waitForPatientRowContaining(text) {
    await waitForElement(
      this.driver,
      By.xpath(`//table//tbody//tr//*[contains(normalize-space(.), "${text}")]`),
      12000
    );
  }

  async isEmptyTableVisible() {
    const nodes = await this.driver.findElements(
      By.xpath(
        "//*[contains(normalize-space(.), 'Dữ liệu trống') or contains(normalize-space(.), 'Không có dữ liệu')]"
      )
    );
    return nodes.length > 0;
  }

  async isPatientModalClosed() {
    const titles = await this.driver.findElements(
      By.xpath(this.patientModalTitleXpath)
    );
    return titles.length === 0;
  }

  async waitForPatientModalClosed(timeout = 12000) {
    await this.driver.wait(async () => this.isPatientModalClosed(), timeout);
  }
}

module.exports = AdminVisitPage;

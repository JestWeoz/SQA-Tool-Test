const { By } = require('selenium-webdriver');
const { waitForElement, clickElement, BASE_URL } = require('../helpers/utils');

class AdminPage {
  constructor(driver) {
    this.driver = driver;
  }

  async navigate() {
    await this.driver.get(`${BASE_URL}/admin`);
    await this.isDashboardVisible();
  }

  async isDashboardVisible() {
    try {
      await waitForElement(
        this.driver,
        By.xpath(
          "//button[.//*[contains(normalize-space(),'Quản lý nhân viên')] or .//*[contains(normalize-space(),'Hóa đơn')]]"
        ),
        8000
      );
      return true;
    } catch {
      return false;
    }
  }

  async goToStaffManagement() {
    await this.driver.get(`${BASE_URL}/admin/staffs`);
    await waitForElement(
      this.driver,
      By.xpath("//*[contains(normalize-space(),'Quản lý nhân viên')]")
    );
  }

  async clickCreateDoctor() {
    await clickElement(
      this.driver,
      By.xpath(
        '//*[contains(text(),"Thêm bác sĩ") or contains(text(),"Thêm nhân viên")]'
      )
    );
  }

  async goToAppointments() {
    await this.driver.get(`${BASE_URL}/admin/appointments`);
    await waitForElement(
      this.driver,
      By.xpath("//*[contains(normalize-space(),'lịch hẹn') or contains(normalize-space(),'Lịch hẹn')]")
    );
  }

  async getAppointmentCount() {
    try {
      const rows = await this.driver.findElements(
        By.css('table tbody tr, [class*="appointment-item"]')
      );
      return rows.length;
    } catch {
      return 0;
    }
  }

  async goToInvoices() {
    await this.driver.get(`${BASE_URL}/admin/invoices`);
    await waitForElement(
      this.driver,
      By.xpath("//*[contains(normalize-space(),'Hóa đơn') or contains(normalize-space(),'Thanh toán')]")
    );
  }

  async goToRoomDepartments() {
    await this.driver.get(`${BASE_URL}/admin/room-departments`);
    await waitForElement(
      this.driver,
      By.xpath(
        "//*[contains(normalize-space(),'Quản lý Tòa nhà, Phòng & Khoa') or contains(normalize-space(),'Tòa nhà & Phòng')]"
      ),
      12000
    );
  }

  async goToArticles() {
    await this.driver.get(`${BASE_URL}/admin/articles`);
    await waitForElement(
      this.driver,
      By.xpath("//*[contains(normalize-space(),'bài viết') or contains(normalize-space(),'Bài viết')]")
    );
  }

  async getDashboardStats() {
    try {
      const stats = await this.driver.findElements(
        By.css('[class*="stat"], [class*="card"], [class*="count"]')
      );
      return stats.length;
    } catch {
      return 0;
    }
  }

  async getCurrentUrl() {
    return await this.driver.getCurrentUrl();
  }
}

module.exports = AdminPage;

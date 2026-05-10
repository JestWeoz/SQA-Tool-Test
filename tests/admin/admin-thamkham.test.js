require('dotenv').config({ path: '.env.test' });

const { expect } = require('chai');
const { By } = require('selenium-webdriver');
const { buildDriver } = require('../../config/driver');
const LoginPage = require('../../pages/LoginPage');
const AdminVisitPage = require('../../pages/AdminVisitPage');
const ReportHelper = require('../../helpers/reportHelper');
const dbCleanup = require('../../helpers/dbCleanup');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@benhvien.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'password';

function generatePatientData() {
  const stamp = Date.now().toString().slice(-8);
  return {
    username: `patient_${stamp}`,
    password: 'Test@123456',
    email: `patient_${stamp}@example.com`,
    phone: `09${stamp}`,
    birthday: '2000-01-01',
    firstName: 'Auto',
    lastName: `Patient${stamp}`,
    detail: `So ${stamp} Duong Test`,
  };
}

describe('Admin - Tham kham', function () {
  this.timeout(90000);

  let driver;
  let loginPage;
  let visitPage;
  let testStartTime = Date.now();
  // Track email của patient được tạo trong test này để cleanup sau
  let createdPatientEmail = null;


  before(function () {
    ReportHelper.initialize();
  });

  beforeEach(async function () {
    driver = await buildDriver();
    loginPage = new LoginPage(driver);
    visitPage = new AdminVisitPage(driver);

    await loginPage.navigate();
    await loginPage.login(ADMIN_EMAIL, ADMIN_PASSWORD);
    await loginPage.waitForUrlContains('/admin');
    await visitPage.navigate();
    testStartTime = Date.now();
    createdPatientEmail = null; // reset trước mỗi test
  });

  afterEach(async function () {
    const testDuration = Date.now() - testStartTime;
    const testStatus = this.currentTest.state === 'passed' ? 'pass' : 'fail';
    const screenshot = await loginPage.takeScreenshot(
      this.currentTest.title,
      testStatus
    );

    ReportHelper.addTestResult(
      this.currentTest.title,
      testStatus,
      testDuration,
      screenshot,
      testStatus === 'fail' ? this.currentTest.err?.message : null
    );

    await driver.quit();

    // ── Rollback: xóa patient vừa tạo ra trong test này ──────────────────────
    if (createdPatientEmail) {
      await dbCleanup.deleteUserByEmail(createdPatientEmail);
      createdPatientEmail = null;
    }
  });


  after(function () {
    ReportHelper.generateReport();
  });

  it('BB-ADM-VIS-01 - Tham kham - tab mac dinh', async function () {
    const activeTab = await visitPage.getActiveTabLabel();
    const searchInput = await visitPage.waitForSearchTabContent();

    expect(activeTab).to.include('Tìm kiếm BN');
    expect(await visitPage.isTabActive('Tìm kiếm BN')).to.equal(true);
    expect(await searchInput.isDisplayed()).to.equal(true);
  });

  it('BB-ADM-VIS-02 - Tham kham - chuyen tab', async function () {
    await visitPage.clickTab('Lịch hẹn hôm nay');
    await visitPage.waitForAppointmentsTabContent();

    expect(await visitPage.isTabActive('Lịch hẹn hôm nay')).to.equal(true);
    expect(await visitPage.isTabActive('Tìm kiếm BN')).to.equal(false);

    await visitPage.clickTab('Tìm kiếm BN');
    await visitPage.waitForSearchTabContent();

    expect(await visitPage.isTabActive('Tìm kiếm BN')).to.equal(true);
    expect(await visitPage.isTabActive('Lịch hẹn hôm nay')).to.equal(false);
  });

  it('BB-ADM-VIS-03 - Tham kham - them benh nhan moi', async function () {
    const patient = generatePatientData();
    const expectedName = `${patient.firstName} ${patient.lastName}`;
    createdPatientEmail = patient.email; // track để rollback sau test

    await visitPage.clickAddNewPatient();
    await visitPage.waitForPatientModal();

    await visitPage.fillPatientForm(patient);
    await visitPage.selectFirstRealOptionByLabel('Tỉnh/Thành phố');
    await visitPage.selectFirstRealOptionByLabel('Quận/Huyện, Xã/Phường');
    await visitPage.submitPatientForm();

    await visitPage.waitForPatientModalClosed();
    await visitPage.waitForSearchTabContent();
    await visitPage.searchPatient(patient.lastName);
    await visitPage.waitForPatientRowContaining(expectedName);

    expect(await visitPage.isPatientModalClosed()).to.equal(true);
  });

  it('BB-ADM-VIS-04 - Tham kham - validate them benh nhan', async function () {
    await visitPage.clickAddNewPatient();
    await visitPage.waitForPatientModal();

    await visitPage.fillPatientForm({
      username: 'validate_user',
      password: '',
      email: '',
      firstName: 'Auto',
      lastName: 'Check',
    });

    await visitPage.submitPatientForm();

    const emailValidation =
      await visitPage.getInputValidationMessageByLabel('Email');

    expect(emailValidation).to.not.equal('');
    expect(await visitPage.isPatientModalClosed()).to.equal(false);
  });

  it('BB-ADM-VIS-05 - Tham kham - mo modal tao luot kham', async function () {
    await visitPage.clickCreateVisit();
    await visitPage.waitForVisitModal();

    const patientField = await driver.findElement(
      By.xpath("//*[contains(normalize-space(.), 'Bệnh nhân')]")
    );
    const departmentField = await driver.findElement(
      By.xpath("//*[contains(normalize-space(.), 'Chuyên khoa')]")
    );

    expect(await patientField.isDisplayed()).to.equal(true);
    expect(await departmentField.isDisplayed()).to.equal(true);
  });

  it('BB-ADM-VIS-06 - Tham kham - tim kiem benh nhan', async function () {
    const patient = generatePatientData();
    const expectedName = `${patient.firstName} ${patient.lastName}`;
    createdPatientEmail = patient.email; // track để rollback sau test

    await visitPage.clickAddNewPatient();
    await visitPage.waitForPatientModal();
    await visitPage.fillPatientForm(patient);
    await visitPage.selectFirstRealOptionByLabel('Tỉnh/Thành phố');
    await visitPage.selectFirstRealOptionByLabel('Quận/Huyện, Xã/Phường');
    await visitPage.submitPatientForm();
    await visitPage.waitForPatientModalClosed();

    await visitPage.waitForSearchTabContent();
    await visitPage.searchPatient(patient.lastName);
    await visitPage.waitForPatientRowContaining(expectedName);

    const rowText = await driver
      .findElement(
        By.xpath(
          `//table//tbody//tr[.//*[contains(normalize-space(.), "${patient.lastName}")]]`
        )
      )
      .getText();

    expect(rowText).to.include(patient.lastName);
  });

  it('BB-ADM-VIS-07 - Tham kham - tim kiem khong co ket qua', async function () {
    await visitPage.waitForSearchTabContent();
    await visitPage.searchPatient(`NOT_FOUND_${Date.now()}`);

    expect(await visitPage.isEmptyTableVisible()).to.equal(true);
  });
});

require('dotenv').config({ path: '.env.test' });

const { expect } = require('chai');
const { buildDriver } = require('../../config/driver');
const LoginPage = require('../../pages/LoginPage');
const AdminStaffPage = require('../../pages/AdminStaffPage');
const ReportHelper = require('../../helpers/reportHelper');
const dbCleanup = require('../../helpers/dbCleanup');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@benhvien.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'password';

function buildStaffData(prefix = 'staff') {
  const stamp = Date.now().toString().slice(-8);
  return {
    username: `${prefix}_${stamp}`,
    password: 'Staff@123456',
    email: `${prefix}_${stamp}@stafftest.com`,
    phone: `09${stamp}`.slice(0, 10),
    birthday: '1990-05-15',
    firstName: 'Auto',
    lastName: `Staff${stamp}`,
    position: `Vi tri ${stamp}`,
    addressDetail: `123 Duong Test ${stamp}`,
    specialization: 'Noi khoa',
    licenseNumber: `LIC-${stamp}`,
    experienceYears: 3,
  };
}

describe('Admin - Nhan vien', function () {
  this.timeout(120000);

  let driver;
  let loginPage;
  let staffPage;
  let testStartedAt;
  let createdEmails;

  before(function () {
    ReportHelper.initialize();
  });

  beforeEach(async function () {
    driver = await buildDriver();
    loginPage = new LoginPage(driver);
    staffPage = new AdminStaffPage(driver);
    createdEmails = [];

    await loginPage.navigate();
    await loginPage.login(ADMIN_EMAIL, ADMIN_PASSWORD);
    await loginPage.waitForUrlContains('/admin');
    await staffPage.navigate();

    testStartedAt = Date.now();
  });

  afterEach(async function () {
    const duration = Date.now() - testStartedAt;
    const status = this.currentTest.state === 'passed' ? 'pass' : 'fail';
    const screenshot = loginPage
      ? await loginPage.takeScreenshot(this.currentTest.title, status)
      : null;

    ReportHelper.addTestResult(
      this.currentTest.title,
      status,
      duration,
      screenshot,
      status === 'fail' ? this.currentTest.err?.message : null
    );

    if (driver) {
      await driver.quit();
    }

    for (const email of createdEmails) {
      await dbCleanup.deleteUserByEmail(email);
    }
  });

  after(function () {
    ReportHelper.generateReport();
  });

  async function openCreateForm(roleId) {
    await staffPage.clickAddStaff();
    await staffPage.waitForFormModal();
    await staffPage.selectRole(roleId);
  }

  async function fillRequiredAdminFields(staff) {
    await staffPage.fillEmail(staff.email);
    await staffPage.fillPhone(staff.phone);
    await staffPage.fillUsername(staff.username);
    await staffPage.fillPassword(staff.password);
    await staffPage.fillFirstName(staff.firstName);
    await staffPage.fillLastName(staff.lastName);
    await staffPage.fillBirthday(staff.birthday);
    await staffPage.fillPosition(staff.position);
    await staffPage.selectDepartmentByIndex(1);
    await staffPage.selectFirstProvince();
    await staffPage.selectFirstWard();
    await staffPage.fillAddressDetail(staff.addressDetail);
  }

  async function fillRequiredDoctorFields(staff) {
    await fillRequiredAdminFields(staff);
    await staffPage.fillSpecialization(staff.specialization);
    await staffPage.fillLicenseNumber(staff.licenseNumber);
    await staffPage.fillExperienceYears(staff.experienceYears);
  }

  async function readToastOrEmpty(timeout = 6000) {
    try {
      return await staffPage.waitForToast(timeout);
    } catch {
      return '';
    }
  }

  it('BB-ADM-STF-01 - Nhan vien - tim kiem', async function () {
    const rowCount = await staffPage.getRowCount();
    expect(rowCount).to.be.greaterThan(
      0,
      'Danh sach nhan vien phai co du lieu de test tim kiem'
    );

    const firstRow = await staffPage.getFirstRowSummary();
    const keyword = firstRow.email || firstRow.phone || firstRow.name;
    expect(keyword).to.not.equal('');

    await staffPage.search(keyword);
    await staffPage.waitForRowContaining(keyword, 12000);

    expect(await staffPage.isRowContaining(keyword)).to.equal(
      true,
      `Ket qua tim kiem phai chua "${keyword}"`
    );
  });

  it('BB-ADM-STF-02 - Nhan vien - loc theo vai tro', async function () {
    const cases = [
      { value: 'doctor', expectedRole: 'Bác sĩ' },
      { value: 'admin', expectedRole: 'Quản trị viên' },
      { value: 'staff', expectedRole: 'Nhân viên' },
      { value: 'all', expectedRole: null },
    ];

    for (const item of cases) {
      await staffPage.selectRoleFilter(item.value);

      const rowCount = await staffPage.getRowCount();
      const emptyVisible = await staffPage.isEmptyResultVisible();

      if (item.value === 'all') {
        expect(rowCount > 0 || emptyVisible).to.equal(
          true,
          'Bo loc all phai tra ve danh sach hoac empty state hop le'
        );
        continue;
      }

      if (rowCount === 0) {
        expect(emptyVisible).to.equal(
          true,
          `Khi loc ${item.value}, neu khong co du lieu thi phai hien empty state`
        );
        continue;
      }

      const roleTexts = await staffPage.getVisibleRoleTexts();
      expect(roleTexts.length).to.be.greaterThan(0);
      roleTexts.forEach((text) => {
        expect(text).to.include(
          item.expectedRole,
          `Moi dong khi loc ${item.value} phai co vai tro ${item.expectedRole}`
        );
      });
    }
  });

  it('BB-ADM-STF-03 - Nhan vien - them quan tri vien', async function () {
    const staff = buildStaffData('admin');
    createdEmails.push(staff.email);

    await openCreateForm(3);
    await fillRequiredAdminFields(staff);
    await staffPage.submitForm();

    const toast = await readToastOrEmpty(6000);
    if (!/thành công/i.test(toast)) {
      expect.fail(
        `He thong chua dang ky duoc quan tri vien: ${toast || 'khong nhan duoc toast thanh cong'}`
      );
    }

    await staffPage.waitForFormModalClosed(12000);
    await staffPage.search(staff.lastName);
    await staffPage.waitForRowContaining(staff.lastName, 12000);

    const rowText = await staffPage.getFirstRowText();
    expect(rowText).to.include(staff.lastName);
    expect(rowText).to.include('Quản trị viên');
  });

  it('BB-ADM-STF-04 - Nhan vien - them bac si', async function () {
    const staff = buildStaffData('doctor');
    createdEmails.push(staff.email);

    await openCreateForm(2);
    await fillRequiredDoctorFields(staff);
    await staffPage.submitForm();

    const toast = await readToastOrEmpty(6000);
    if (!/thành công/i.test(toast)) {
      expect.fail(`He thong chua dang ky duoc bac si: ${toast}`);
    }

    await staffPage.waitForFormModalClosed(12000);
    await staffPage.search(staff.lastName);
    await staffPage.waitForRowContaining(staff.lastName, 12000);

    const rowText = await staffPage.getFirstRowText();
    expect(rowText).to.include(staff.lastName);
    expect(rowText).to.include('Bác sĩ');
  });

  it('BB-ADM-STF-05 - Nhan vien - bo trong truong bat buoc', async function () {
    const staff = buildStaffData('required');

    await openCreateForm(3);
    await staffPage.fillPhone(staff.phone);
    await staffPage.fillUsername(staff.username);
    await staffPage.fillPassword(staff.password);
    await staffPage.fillFirstName(staff.firstName);
    await staffPage.fillLastName(staff.lastName);
    await staffPage.fillBirthday(staff.birthday);
    await staffPage.fillPosition(staff.position);
    await staffPage.selectFirstProvince();
    await staffPage.selectFirstWard();
    await staffPage.fillAddressDetail(staff.addressDetail);
    await staffPage.submitForm();

    expect(await staffPage.isFormModalOpen()).to.equal(
      true,
      'Form phai van mo khi email bi bo trong'
    );

    const message = await staffPage.getEmailValidationMessage();
    expect(message).to.not.equal('');
  });

  it('BB-ADM-STF-06 - Nhan vien - email sai dinh dang', async function () {
    const staff = buildStaffData('invalidmail');

    await openCreateForm(3);
    await staffPage.fillEmail('abc@');
    await staffPage.fillPhone(staff.phone);
    await staffPage.fillUsername(staff.username);
    await staffPage.fillPassword(staff.password);
    await staffPage.fillFirstName(staff.firstName);
    await staffPage.fillLastName(staff.lastName);
    await staffPage.fillBirthday(staff.birthday);
    await staffPage.fillPosition(staff.position);
    await staffPage.selectFirstProvince();
    await staffPage.selectFirstWard();
    await staffPage.fillAddressDetail(staff.addressDetail);
    await staffPage.submitForm();

    expect(await staffPage.isFormModalOpen()).to.equal(
      true,
      'Form phai van mo khi email sai dinh dang'
    );

    const message = await staffPage.getEmailValidationMessage();
    expect(message).to.not.equal('');
  });

  it('BB-ADM-STF-07 - Nhan vien - thieu truong chuyen mon bac si', async function () {
    const staff = buildStaffData('doctorrequired');

    await openCreateForm(2);
    await staffPage.fillEmail(staff.email);
    await staffPage.fillPhone(staff.phone);
    await staffPage.fillUsername(staff.username);
    await staffPage.fillPassword(staff.password);
    await staffPage.fillFirstName(staff.firstName);
    await staffPage.fillLastName(staff.lastName);
    await staffPage.fillBirthday(staff.birthday);
    await staffPage.fillPosition(staff.position);
    await staffPage.selectDepartmentByIndex(1);
    await staffPage.selectFirstProvince();
    await staffPage.selectFirstWard();
    await staffPage.fillAddressDetail(staff.addressDetail);
    await staffPage.fillLicenseNumber(staff.licenseNumber);
    await staffPage.fillExperienceYears(staff.experienceYears);
    await staffPage.submitForm();

    expect(await staffPage.isFormModalOpen()).to.equal(
      true,
      'Form phai van mo khi thieu chuyen khoa bac si'
    );

    const message = await staffPage.getSpecializationValidationMessage();
    expect(message).to.not.equal('');
  });

  it('BB-ADM-STF-08 - Nhan vien - xem chi tiet', async function () {
    const rowCount = await staffPage.getRowCount();
    expect(rowCount).to.be.greaterThan(
      0,
      'Can co it nhat 1 nhan vien de test xem chi tiet'
    );

    const firstRow = await staffPage.getFirstRowSummary();
    await staffPage.clickViewFirstRow();
    await staffPage.waitForViewModal();

    expect(await staffPage.isViewModalOpen()).to.equal(true);

    const modalText = await staffPage.getViewModalText();
    expect(modalText).to.include(firstRow.email);
    if (firstRow.phone && firstRow.phone !== '-') {
      expect(modalText).to.include(firstRow.phone);
    }
  });

  it('BB-ADM-STF-09 - Nhan vien - cap nhat thong tin', async function () {
    const staff = buildStaffData('editstaff');
    createdEmails.push(staff.email);

    await openCreateForm(3);
    await fillRequiredAdminFields(staff);
    await staffPage.submitForm();
    const createToast = await readToastOrEmpty(6000);
    if (!/thành công/i.test(createToast)) {
      expect.fail(
        `Khong tao duoc nhan vien de test cap nhat: ${createToast || 'khong nhan duoc toast thanh cong'}`
      );
    }
    await staffPage.waitForFormModalClosed(12000);

    await staffPage.search(staff.email);
    await staffPage.waitForRowContaining(staff.email, 12000);

    const newPhone = `098${Date.now().toString().slice(-7)}`;
    const newPosition = `Cap nhat ${Date.now().toString().slice(-5)}`;

    await staffPage.clickEditFirstRow();
    await staffPage.waitForFormModal();
    await staffPage.fillPhone(newPhone);
    await staffPage.fillPosition(newPosition);
    await staffPage.submitForm();

    const toast = await readToastOrEmpty(6000);
    if (!/thành công/i.test(toast)) {
      expect.fail(
        `He thong chua cap nhat duoc nhan vien: ${toast || 'khong nhan duoc toast thanh cong'}`
      );
    }
    await staffPage.waitForFormModalClosed(12000);

    await staffPage.search(staff.email);
    await staffPage.waitForRowContaining(staff.email, 12000);
    await staffPage.clickViewFirstRow();
    await staffPage.waitForViewModal();

    const modalText = await staffPage.getViewModalText();
    expect(modalText).to.include(newPhone);
    expect(modalText).to.include(newPosition);
  });
});

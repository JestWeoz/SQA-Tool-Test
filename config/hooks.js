'use strict';
require('dotenv').config({ path: '.env.test' });

const path = require('path');
const fs   = require('fs');

// ─── Đảm bảo thư mục screenshots và reports tồn tại ──────────────────────────
const screenshotsDir = path.join(__dirname, '..', 'screenshots');
const reportsDir     = path.join(__dirname, '..', 'reports');

if (!fs.existsSync(screenshotsDir)) fs.mkdirSync(screenshotsDir, { recursive: true });
if (!fs.existsSync(reportsDir))     fs.mkdirSync(reportsDir, { recursive: true });

// ─── In header khi bắt đầu chạy ─────────────────────────────────────────────
exports.mochaHooks = {
  beforeAll() {
    // Xóa screenshots cũ trước khi chạy mới
    const oldFiles = fs.readdirSync(screenshotsDir).filter(f => f.endsWith('.png'));
    oldFiles.forEach(f => fs.unlinkSync(path.join(screenshotsDir, f)));

    const ReportHelper = require('../helpers/reportHelper');
    ReportHelper.initialize();

    const line = '═'.repeat(64);
    console.log(`\n${line}`);
    console.log(`  🏥 HEALTHCARE SELENIUM TEST SUITE`);
    console.log(`  BASE_URL  : ${process.env.BASE_URL || 'http://localhost:3000'}`);
    console.log(`  BROWSER   : ${process.env.BROWSER  || 'chrome'}`);
    console.log(`  HEADLESS  : ${process.env.HEADLESS  || 'false'}`);
    console.log(`  Started   : ${new Date().toLocaleString('vi-VN')}`);
    if (oldFiles.length > 0) {
      console.log(`  🗑  Đã xóa ${oldFiles.length} screenshot(s) cũ`);
    }
    console.log(`${line}\n`);
  },

  async afterAll() {
    const ReportHelper = require('../helpers/reportHelper');
    ReportHelper.generateReport();

    // ── Rollback: xóa dữ liệu test khỏi DB ──────────────────────────────────
    const line = '═'.repeat(64);
    console.log(`\n${line}`);
    console.log(`  🔄 Rollback dữ liệu test...`);
    try {
      const dbCleanup = require('../helpers/dbCleanup');
      const count = await dbCleanup.cleanupAllTestUsers();
      if (count > 0) {
        console.log(`  ✅ Đã rollback ${count} user test khỏi database`);
      } else {
        console.log(`  ✅ Không có dữ liệu test cần rollback`);
      }
      await dbCleanup.close();
    } catch (err) {
      console.error(`  ⚠️  Rollback thất bại (DB có thể chưa khởi động): ${err.message}`);
    }

    console.log(`\n${line}`);
    console.log(`  ✔️  Test suite hoàn tất lúc ${new Date().toLocaleString('vi-VN')}`);
    console.log(`  📁 Screenshots : selenium-tests/screenshots/`);
    console.log(`  📊 Report      : selenium-tests/TEST_REPORT.md`);
    console.log(`${line}\n`);
  },
};

// ─── Bắt các lỗi Promise không được xử lý ────────────────────────────────────
process.on('unhandledRejection', (reason) => {
  console.error('\n🔴 [UNHANDLED REJECTION]', reason?.message || reason);
});


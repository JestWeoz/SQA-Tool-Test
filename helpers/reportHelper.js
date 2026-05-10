const fs = require('fs');
const path = require('path');

const RESULTS_FILE = path.join(__dirname, '../test-results.json');

class ReportHelper {
  static initialize() {
    const data = { tests: [], startTime: new Date().toISOString() };
    fs.writeFileSync(RESULTS_FILE, JSON.stringify(data, null, 2));
  }

  static addTestResult(testName, status, duration, screenshot, error = null) {
    try {
      let data = { tests: [] };
      if (fs.existsSync(RESULTS_FILE)) {
        data = JSON.parse(fs.readFileSync(RESULTS_FILE, 'utf8'));
      }

      data.tests.push({
        name: testName,
        status, // 'pass' or 'fail'
        duration,
        timestamp: new Date().toISOString(),
        screenshot: screenshot ? path.relative(path.dirname(RESULTS_FILE), screenshot).replace(/\\/g, '/') : null,
        error: error || null,
      });

      fs.writeFileSync(RESULTS_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
      console.error('Error adding test result:', e);
    }
  }

  static generateReport() {
    try {
      if (!fs.existsSync(RESULTS_FILE)) {
        console.error('Results file not found');
        return;
      }

      const data = JSON.parse(fs.readFileSync(RESULTS_FILE, 'utf8'));
      const reportPath = path.join(path.dirname(RESULTS_FILE), 'TEST_REPORT.md');

      let report = `# 📊 Test Report - Login Module\n\n`;
      report += `**Generated:** ${new Date().toLocaleString('vi-VN')}\n\n`;

      const passed = data.tests.filter(t => t.status === 'pass').length;
      const failed = data.tests.filter(t => t.status === 'fail').length;
      const total = data.tests.length;

      report += `## Summary\n`;
      report += `- ✅ **Passed:** ${passed}/${total}\n`;
      report += `- ❌ **Failed:** ${failed}/${total}\n`;
      report += `- ⏱️ **Duration:** ${data.tests.reduce((sum, t) => sum + (t.duration || 0), 0) / 1000}s\n\n`;

      report += `## Test Results\n\n`;

      data.tests.forEach((test, idx) => {
        const icon = test.status === 'pass' ? '✅' : '❌';
        report += `### ${idx + 1}. ${icon} ${test.name}\n`;
        report += `- **Status:** ${test.status.toUpperCase()}\n`;
        report += `- **Duration:** ${test.duration}ms\n`;
        report += `- **Time:** ${new Date(test.timestamp).toLocaleString('vi-VN')}\n`;

        if (test.screenshot) {
          report += `- **Screenshot:** [View](${test.screenshot})\n`;
        }

        if (test.error) {
          report += `- **Error:** ${test.error}\n`;
        }

        report += `\n`;
      });

      fs.writeFileSync(reportPath, report);
      console.log(`✅ Report generated: ${reportPath}`);
    } catch (e) {
      console.error('Error generating report:', e);
    }
  }
}

module.exports = ReportHelper;

'use strict';
/**
 * reporter.js — Central in-memory store for test results.
 * Each test pushes a result object here after execution.
 * The HTML report generator reads from this at the end.
 */

const results = [];

/**
 * @typedef {Object} TestResult
 * @property {string} suite      - Describe group (e.g. "TC_AUTH_001")
 * @property {string} title      - It() title
 * @property {'passed'|'failed'|'pending'} state
 * @property {string|null} error - Error message if failed
 * @property {string|null} screenshot - Absolute path to screenshot PNG
 * @property {number} duration   - ms
 * @property {string} startTime  - ISO timestamp
 */

/**
 * Push a test result into the store.
 * @param {TestResult} result
 */
function addResult(result) {
  results.push(result);
}

function getResults() {
  return results;
}

function getSummary() {
  const passed = results.filter(r => r.state === 'passed').length;
  const failed = results.filter(r => r.state === 'failed').length;
  const pending = results.filter(r => r.state === 'pending').length;
  return { total: results.length, passed, failed, pending };
}

module.exports = { addResult, getResults, getSummary };

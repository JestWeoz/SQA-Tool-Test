'use strict';
/**
 * dbCleanup.js
 * ─────────────────────────────────────────────────────────────────
 * Kết nối trực tiếp PostgreSQL để XÓA dữ liệu được tạo ra trong
 * quá trình Selenium test, giúp rollback DB về trạng thái ban đầu.
 *
 * Chỉ xóa các user có email khớp pattern test (an toàn):
 *   - user_*@test.com        (từ TC_REG_002 - register test)
 *   - patient_*@example.com  (từ BB-ADM-VIS-03/06 - admin tạo patient)
 *
 * Sử dụng:
 *   const db = require('./dbCleanup');
 *   await db.deleteUserByEmail('user_123@test.com');
 *   await db.deleteUsersByEmails(['a@test.com', 'b@example.com']);
 *   await db.cleanupTestUsers();   // xóa tất cả user test theo pattern
 *   await db.close();
 */

require('dotenv').config({ path: '.env.test' });
const { Pool } = require('pg');

// ─── Cấu hình kết nối DB ──────────────────────────────────────────────────────
const DB_URL = process.env.DB_URL
  || process.env.DATABASE_URL
  || `postgresql://${process.env.DB_USER || 'postgres'}:${process.env.DB_PASSWORD || 'Password123'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'}/${process.env.DB_NAME || 'healthsystem_db'}`;

let pool = null;

function getPool() {
  if (!pool) {
    pool = new Pool({ connectionString: DB_URL });
    pool.on('error', (err) => {
      console.error('  ⚠️  [DB Cleanup] Pool error:', err.message);
    });
  }
  return pool;
}

/**
 * Xóa user (và tất cả dữ liệu liên quan nhờ CASCADE) theo email.
 * Trả về true nếu xóa thành công, false nếu không tìm thấy hoặc lỗi.
 *
 * @param {string} email
 * @returns {Promise<boolean>}
 */
async function deleteUserByEmail(email) {
  if (!email) return false;
  const client = await getPool().connect();
  try {
    // Lấy userId trước
    const res = await client.query(
      `SELECT id FROM "users" WHERE email = $1 LIMIT 1`,
      [email]
    );
    if (res.rowCount === 0) {
      console.log(`  🔍 [DB Cleanup] User not found (already clean): ${email}`);
      return false;
    }
    const userId = res.rows[0].id;

    // Xóa user — các bảng liên quan sẽ tự xóa qua ON DELETE CASCADE
    await client.query(`DELETE FROM "users" WHERE id = $1`, [userId]);
    console.log(`  ✅ [DB Cleanup] Deleted user: ${email} (id: ${userId})`);
    return true;
  } catch (err) {
    console.error(`  ❌ [DB Cleanup] Error deleting user "${email}":`, err.message);
    return false;
  } finally {
    client.release();
  }
}

/**
 * Xóa nhiều user theo danh sách email.
 *
 * @param {string[]} emails
 * @returns {Promise<{deleted: string[], failed: string[]}>}
 */
async function deleteUsersByEmails(emails) {
  const result = { deleted: [], failed: [] };
  if (!emails || emails.length === 0) return result;

  for (const email of emails) {
    const ok = await deleteUserByEmail(email);
    if (ok) result.deleted.push(email);
    else result.failed.push(email);
  }
  return result;
}

/**
 * Dọn dẹp TẤT CẢ user test theo email pattern:
 *   - user_*@test.com
 *   - patient_*@example.com
 *
 * Hàm này an toàn (chỉ xóa đúng pattern test, không đụng dữ liệu thật).
 *
 * @returns {Promise<number>} số lượng user đã xóa
 */
async function cleanupAllTestUsers() {
  const client = await getPool().connect();
  try {
    const res = await client.query(
      `SELECT id, email FROM "users"
       WHERE email LIKE 'user\\_%@test.com' ESCAPE '\\'
          OR email LIKE 'patient\\_%@example.com' ESCAPE '\\'
          OR email LIKE 'staff\\_%@stafftest.com' ESCAPE '\\'`
    );

    if (res.rowCount === 0) {
      console.log('  ✅ [DB Cleanup] No stale test users found.');
      return 0;
    }

    const emails = res.rows.map(r => r.email);
    console.log(`  🧹 [DB Cleanup] Found ${res.rowCount} stale test user(s): ${emails.join(', ')}`);

    // Xóa tất cả
    const ids = res.rows.map(r => r.id);
    await client.query(
      `DELETE FROM "users" WHERE id = ANY($1::uuid[])`,
      [ids]
    );
    console.log(`  ✅ [DB Cleanup] Deleted ${res.rowCount} test user(s).`);
    return res.rowCount;
  } catch (err) {
    console.error('  ❌ [DB Cleanup] cleanupAllTestUsers failed:', err.message);
    return 0;
  } finally {
    client.release();
  }
}

/**
 * Đóng pool kết nối — gọi sau khi toàn bộ test suite kết thúc.
 */
async function close() {
  if (pool) {
    await pool.end();
    pool = null;
    console.log('  🔒 [DB Cleanup] Connection pool closed.');
  }
}

module.exports = {
  deleteUserByEmail,
  deleteUsersByEmails,
  cleanupAllTestUsers,
  close,
};

// Creates the tables. Usage: npm run db:init
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool } = require('./pool');
const config = require('../config');

const initDb = async () => {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);

  if (config.adminEmail || config.adminPassword) {
    if (!/^\S+@\S+\.\S+$/.test(config.adminEmail) || !config.adminPassword || config.adminPassword.length < 12) {
      throw new Error('Set a valid ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters');
    }

    const existing = await pool.query('SELECT id, role FROM users WHERE email = $1', [config.adminEmail]);
    if (existing.rowCount && existing.rows[0].role !== 'admin') {
      throw new Error('ADMIN_EMAIL belongs to a player account; use a different admin email');
    }
    if (!existing.rowCount) {
      const passwordHash = await bcrypt.hash(config.adminPassword, 12);
      await pool.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role)
         VALUES ('AVCA Administrator', $1, $2, $3, 'admin')`,
        [config.adminEmail, `9${Date.now().toString().slice(-9)}`, passwordHash]
      );
      console.log('[db] initial admin account created from server environment');
    }
  }
};

if (require.main === module) {
  initDb()
    .then(() => {
      console.log('[db] schema ready');
      return pool.end();
    })
    .catch((err) => {
      console.error('[db] init failed:', err.message);
      process.exit(1);
    });
}

module.exports = { initDb };

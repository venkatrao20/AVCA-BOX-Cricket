// Creates the tables. Usage: npm run db:init
const fs = require('fs');
const path = require('path');
const { pool } = require('./pool');

const initDb = async () => {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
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

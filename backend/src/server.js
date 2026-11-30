const config = require('./config');
const app = require('./app');
const { initDb } = require('./db/init');

const start = async () => {
  try {
    await initDb(); // creates tables if they don't exist
    console.log('[db] connected, schema ready');
  } catch (err) {
    console.error('[db] could not connect to PostgreSQL:', err.message);
    console.error('      Check DATABASE_URL in your .env file.');
    process.exit(1);
  }

  // 0.0.0.0 so phones on the same Wi-Fi can reach the API
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`[api] AVCA Box Cricket API running on http://localhost:${config.port}`);
  });
};

start();

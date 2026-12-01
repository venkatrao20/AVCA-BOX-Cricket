require('dotenv').config();

const num = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const config = {
  port: num(process.env.PORT, 5000),
  env: process.env.NODE_ENV || 'development',
  databaseUrl:
    process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/avca_box_cricket',
  dbSsl: process.env.DB_SSL === 'true',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  adminEmail: process.env.ADMIN_EMAIL?.trim().toLowerCase() || '',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: num(process.env.SMTP_PORT, 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    password: process.env.SMTP_PASSWORD || '',
    from: process.env.SMTP_FROM || '',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  timezone: 'Asia/Kolkata',

  // Venue details taken from the AVCA grand opening poster
  venue: {
    name: 'AVCA Box Cricket',
    academy: 'AVCA Cricket Academy',
    tagline: 'Play. Compete. Celebrate!',
    motto: 'Trust The Process',
    address: 'Electronic City Phase 1, Hulimangala, Bengaluru',
    phones: ['7892493942', '9550039882'],
    mapsQuery: 'Hulimangala, Electronic City Phase 1, Bengaluru',
  },

  pricing: {
    hourlyRate: num(process.env.HOURLY_RATE, 1200),
    openHour: num(process.env.OPEN_HOUR, 6),
    closeHour: num(process.env.CLOSE_HOUR, 24),
    firstBookingDiscountPercent: num(process.env.FIRST_BOOKING_DISCOUNT_PERCENT, 20),
    bonusThresholdMinutes: num(process.env.BONUS_THRESHOLD_MINUTES, 120),
    bonusMinutes: num(process.env.BONUS_MINUTES, 30),
    slotStepMinutes: 30,
    allowedDurations: [60, 90, 120, 150, 180, 240],
    maxAdvanceDays: 30,
  },
};

if (!config.jwtSecret) {
  if (config.env === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  config.jwtSecret = 'dev_only_insecure_secret_change_me';
  console.warn('[config] JWT_SECRET not set - using an insecure development secret');
}

module.exports = config;

const bcrypt = require('bcryptjs');
const { pool, withTransaction } = require('./pool');
const { calculatePrice } = require('../utils/pricing');
const { addDays, nowInVenue } = require('../utils/time');
const { initDb } = require('./init');

const DEMO_PASSWORD = 'Cricket@123';
const DEMO_USERS = [
  {
    key: 'arjun',
    fullName: 'Arjun Sharma',
    email: 'arjun.sharma@example.com',
    phone: '9876501001',
    playerRole: 'batsman',
  },
  {
    key: 'priya',
    fullName: 'Priya Nair',
    email: 'priya.nair@example.com',
    phone: '9876501002',
    playerRole: 'bowler',
  },
  {
    key: 'rahul',
    fullName: 'Rahul Verma',
    email: 'rahul.verma@example.com',
    phone: '9876501003',
    playerRole: 'wicket_keeper',
  },
];

const DEMO_BOOKINGS = [
  {
    code: 'DEMO000001',
    user: 'arjun',
    dayOffset: 2,
    startMinute: 18 * 60,
    paidMinutes: 120,
    groupType: 'friends',
    playersCount: 8,
    teamName: 'Boundary Blasters',
  },
  {
    code: 'DEMO000002',
    user: 'arjun',
    dayOffset: 5,
    startMinute: 10 * 60,
    paidMinutes: 60,
    groupType: 'corporate',
    playersCount: 12,
    teamName: 'Office XI',
  },
  {
    code: 'DEMO000003',
    user: 'priya',
    dayOffset: 3,
    startMinute: 20 * 60,
    paidMinutes: 90,
    groupType: 'family',
    playersCount: 6,
    teamName: null,
  },
  {
    code: 'DEMO000004',
    user: 'rahul',
    dayOffset: 4,
    startMinute: 14 * 60,
    paidMinutes: 240,
    groupType: 'corporate',
    playersCount: 16,
    teamName: 'Crease Commanders',
  },
];

const seed = async () => {
  await initDb();
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  await withTransaction(async (client) => {
    const userIds = new Map();
    for (const user of DEMO_USERS) {
      const { rows } = await client.query(
        `INSERT INTO users (full_name, email, phone, password_hash, player_role)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (email) DO NOTHING
         RETURNING id`,
        [user.fullName, user.email, user.phone, passwordHash, user.playerRole]
      );
      const existing = rows[0] || (
        await client.query('SELECT id FROM users WHERE email = $1', [user.email])
      ).rows[0];
      if (!existing) {
        throw new Error(`Could not find seeded user ${user.email}`);
      }
      userIds.set(user.key, existing.id);
    }

    const confirmedCounts = new Map(DEMO_USERS.map((user) => [user.key, 0]));
    const today = nowInVenue().date;
    for (const booking of DEMO_BOOKINGS) {
      const price = calculatePrice({
        paidMinutes: booking.paidMinutes,
        isFirstBooking: confirmedCounts.get(booking.user) === 0,
      });
      await client.query(
        `INSERT INTO bookings
          (booking_code, user_id, booking_date, start_minute, paid_minutes, bonus_minutes, end_minute,
           group_type, players_count, team_name, hourly_rate, base_amount, discount_amount, total_amount, offers_applied)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
         ON CONFLICT (booking_code) DO NOTHING`,
        [
          booking.code,
          userIds.get(booking.user),
          addDays(today, booking.dayOffset),
          booking.startMinute,
          price.paidMinutes,
          price.bonusMinutes,
          booking.startMinute + price.totalMinutes,
          booking.groupType,
          booking.playersCount,
          booking.teamName,
          price.hourlyRate,
          price.baseAmount,
          price.discountAmount,
          price.totalAmount,
          price.offers,
        ]
      );
      confirmedCounts.set(booking.user, confirmedCounts.get(booking.user) + 1);
    }
  });

  console.log('[db:seed] demo users and bookings are ready');
  console.log(`[db:seed] demo password for all accounts: ${DEMO_PASSWORD}`);
  for (const user of DEMO_USERS) {
    console.log(`  ${user.email} (${user.phone})`);
  }
};

seed()
  .catch((err) => {
    console.error('[db:seed] failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

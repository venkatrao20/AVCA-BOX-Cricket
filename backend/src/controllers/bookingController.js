const crypto = require('crypto');
const config = require('../config');
const { query, withTransaction } = require('../db/pool');
const ApiError = require('../utils/ApiError');
const { calculatePrice } = require('../utils/pricing');
const { nowInVenue, toMinutes, toHHMM, toLabel } = require('../utils/time');

const CANCEL_CUTOFF_MINUTES = 60;
const { openHour, closeHour, slotStepMinutes, bonusThresholdMinutes, bonusMinutes } = config.pricing;
const OPEN_MIN = openHour * 60;
const CLOSE_MIN = closeHour * 60;

const bonusFor = (paidMinutes) => (paidMinutes >= bonusThresholdMinutes ? bonusMinutes : 0);

const generateCode = () => `AVCA${crypto.randomBytes(4).toString('hex').slice(0, 6).toUpperCase()}`;

const toPublicBooking = (b) => {
  const now = nowInVenue();
  const isPast = b.booking_date < now.date || (b.booking_date === now.date && b.end_minute <= now.minute);
  const minutesUntilStart =
    b.booking_date === now.date ? b.start_minute - now.minute : b.booking_date > now.date ? Infinity : -Infinity;
  return {
    id: b.id,
    bookingCode: b.booking_code,
    date: b.booking_date,
    startTime: toHHMM(b.start_minute),
    endTime: toHHMM(b.end_minute),
    startLabel: toLabel(b.start_minute),
    endLabel: toLabel(b.end_minute),
    paidMinutes: b.paid_minutes,
    bonusMinutes: b.bonus_minutes,
    groupType: b.group_type,
    playersCount: b.players_count,
    teamName: b.team_name,
    hourlyRate: b.hourly_rate,
    baseAmount: b.base_amount,
    discountAmount: b.discount_amount,
    totalAmount: b.total_amount,
    offersApplied: b.offers_applied,
    status: b.status,
    paymentStatus: b.payment_status || 'verified',
    isUpcoming: b.status === 'confirmed' && !isPast,
    canCancel: b.status === 'confirmed' && minutesUntilStart >= CANCEL_CUTOFF_MINUTES,
    createdAt: b.created_at,
  };
};

/** Throws ApiError if [start, end) is outside hours, in the past, or overlaps a confirmed booking. */
const assertSlotBookable = async (db, date, start, end) => {
  if (start < OPEN_MIN || end > CLOSE_MIN) {
    throw new ApiError(422, `Bookings must be between ${toLabel(OPEN_MIN)} and ${toLabel(CLOSE_MIN % 1440)} (including free minutes)`, [
      { field: 'startTime', message: 'This slot runs past our operating hours' },
    ]);
  }
  const now = nowInVenue();
  if (date === now.date && start <= now.minute) {
    throw new ApiError(422, 'This time slot has already started', [
      { field: 'startTime', message: 'Pick a later start time' },
    ]);
  }
  const clash = await db.query(
    `SELECT start_minute, end_minute FROM bookings
     WHERE booking_date = $1 AND status = 'confirmed'
       AND start_minute < $3 AND end_minute > $2
     LIMIT 1`,
    [date, start, end]
  );
  if (clash.rowCount) {
    const c = clash.rows[0];
    throw new ApiError(409, `Box is already booked from ${toLabel(c.start_minute)} to ${toLabel(c.end_minute)}`, [
      { field: 'startTime', message: 'Slot not available' },
    ]);
  }
};

const isFirstBookingFor = async (db, userId) => {
  const { rows } = await db.query(
    "SELECT COUNT(*)::int AS n FROM bookings WHERE user_id = $1 AND status = 'confirmed'",
    [userId]
  );
  return rows[0].n === 0;
};

// GET /api/venue (public) - everything the app needs from the poster
const getVenue = async (req, res) => {
  const p = config.pricing;
  res.json({
    success: true,
    venue: config.venue,
    pricing: {
      hourlyRate: p.hourlyRate,
      openTime: toHHMM(OPEN_MIN),
      closeTime: toHHMM(CLOSE_MIN),
      openLabel: toLabel(OPEN_MIN),
      closeLabel: toLabel(CLOSE_MIN % 1440),
      allowedDurations: p.allowedDurations,
      maxAdvanceDays: p.maxAdvanceDays,
      slotStepMinutes: p.slotStepMinutes,
    },
    offers: [
      {
        id: 'first-booking',
        title: `${p.firstBookingDiscountPercent}% OFF`,
        subtitle: 'for First-Time Bookings',
        percent: p.firstBookingDiscountPercent,
      },
      {
        id: 'bonus-time',
        title: `${p.bonusMinutes} Minutes FREE!`,
        subtitle: `Book ${p.bonusThresholdMinutes / 60} Hours & Get`,
        thresholdMinutes: p.bonusThresholdMinutes,
        bonusMinutes: p.bonusMinutes,
      },
    ],
    features: [
      { icon: 'people', text: 'Enjoy exciting box cricket matches with your friends and family.' },
      { icon: 'pricetag', text: 'Special discounted booking prices for our grand opening.' },
      { icon: 'trophy', text: 'Perfect for friends, families and corporate teams.' },
    ],
  });
};

// GET /api/bookings/availability?date=YYYY-MM-DD&duration=120
const getAvailability = async (req, res) => {
  // Express 5 req.query is read-only, so convert here (already validated)
  const date = String(req.query.date).trim();
  const duration = Number(req.query.duration ?? 60);
  const totalMinutes = duration + bonusFor(duration);
  const now = nowInVenue();

  const { rows: booked } = await query(
    `SELECT start_minute, end_minute FROM bookings
     WHERE booking_date = $1 AND status = 'confirmed' ORDER BY start_minute`,
    [date]
  );

  const slots = [];
  for (let start = OPEN_MIN; start + slotStepMinutes <= CLOSE_MIN; start += slotStepMinutes) {
    const end = start + totalMinutes;
    let reason = null;
    if (date === now.date && start <= now.minute) reason = 'past';
    else if (end > CLOSE_MIN) reason = 'closing';
    else if (booked.some((b) => start < b.end_minute && end > b.start_minute)) reason = 'booked';
    slots.push({
      startTime: toHHMM(start),
      startLabel: toLabel(start),
      endTime: toHHMM(end),
      endLabel: toLabel(end % 1440),
      available: reason === null,
      reason,
    });
  }

  res.json({
    success: true,
    date,
    durationMinutes: duration,
    bonusMinutes: bonusFor(duration),
    bookedRanges: booked.map((b) => ({
      startTime: toHHMM(b.start_minute),
      endTime: toHHMM(b.end_minute),
      label: `${toLabel(b.start_minute)} - ${toLabel(b.end_minute % 1440)}`,
    })),
    slots,
  });
};

// POST /api/bookings/quote
const getQuote = async (req, res) => {
  const { date, startTime, durationMinutes } = req.body;
  const start = toMinutes(startTime);
  const price = calculatePrice({
    paidMinutes: durationMinutes,
    isFirstBooking: req.user ? await isFirstBookingFor({ query }, req.user.id) : true,
  });
  const end = start + price.totalMinutes;

  let available = true;
  let unavailableReason = null;
  try {
    await assertSlotBookable({ query }, date, start, end);
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    available = false;
    unavailableReason = err.message;
  }

  res.json({
    success: true,
    quote: {
      date,
      startTime,
      endTime: toHHMM(end),
      startLabel: toLabel(start),
      endLabel: toLabel(end % 1440),
      ...price,
      available,
      unavailableReason,
    },
  });
};

// POST /api/bookings
const createBooking = async (req, res) => {
  const { date, startTime, durationMinutes, groupType, playersCount, teamName } = req.body;
  const start = toMinutes(startTime);

  const booking = await withTransaction(async (client) => {
    // Serialise bookings for the same date (prevents double booking) and the same user
    // (prevents two simultaneous "first booking" discounts).
    await client.query('SELECT pg_advisory_xact_lock(1, hashtext($1))', [date]);
    await client.query('SELECT pg_advisory_xact_lock(2, $1)', [req.user.id]);

    const price = calculatePrice({
      paidMinutes: durationMinutes,
      isFirstBooking: await isFirstBookingFor(client, req.user.id),
    });
    const end = start + price.totalMinutes;
    await assertSlotBookable(client, date, start, end);

    const { rows } = await client.query(
      `INSERT INTO bookings
        (booking_code, user_id, booking_date, start_minute, paid_minutes, bonus_minutes, end_minute,
         group_type, players_count, team_name, hourly_rate, base_amount, discount_amount, total_amount, offers_applied,
         payment_status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'reported')
       RETURNING *`,
      [
        generateCode(), req.user.id, date, start, price.paidMinutes, price.bonusMinutes, end,
        groupType, playersCount, teamName || null, price.hourlyRate, price.baseAmount,
        price.discountAmount, price.totalAmount, price.offers,
      ]
    );
    return rows[0];
  });

  res.status(201).json({
    success: true,
    message: 'Booking confirmed! See you on the pitch.',
    booking: toPublicBooking(booking),
  });
};

// GET /api/bookings/me
const getMyBookings = async (req, res) => {
  const { rows } = await query(
    'SELECT * FROM bookings WHERE user_id = $1 ORDER BY booking_date DESC, start_minute DESC',
    [req.user.id]
  );
  const bookings = rows.map(toPublicBooking);
  res.json({
    success: true,
    upcoming: bookings.filter((b) => b.isUpcoming).reverse(),
    history: bookings.filter((b) => !b.isUpcoming),
  });
};

// PATCH /api/bookings/:id/cancel
const cancelBooking = async (req, res) => {
  const { rows } = await query('SELECT * FROM bookings WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
  const booking = rows[0];
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.status === 'cancelled') throw new ApiError(400, 'Booking is already cancelled');
  if (!toPublicBooking(booking).canCancel) {
    throw new ApiError(400, `Bookings can be cancelled up to ${CANCEL_CUTOFF_MINUTES} minutes before start time`);
  }

  const updated = await query(
    "UPDATE bookings SET status = 'cancelled', cancelled_at = NOW() WHERE id = $1 RETURNING *",
    [booking.id]
  );
  res.json({ success: true, message: 'Booking cancelled', booking: toPublicBooking(updated.rows[0]) });
};

module.exports = { getVenue, getAvailability, getQuote, createBooking, getMyBookings, cancelBooking, toPublicBooking };

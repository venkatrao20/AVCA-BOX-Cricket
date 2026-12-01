const test = require('node:test');
const assert = require('node:assert/strict');
const { validationResult } = require('express-validator');
const { createBookingRules } = require('../src/validators');
const { addDays, nowInVenue } = require('../src/utils/time');
const { optionalAuth } = require('../src/middleware/auth');

const validateBooking = async (paymentConfirmed) => {
  const req = {
    body: {
      date: addDays(nowInVenue().date, 1),
      startTime: '10:00',
      durationMinutes: 60,
      groupType: 'friends',
      playersCount: 8,
      paymentConfirmed,
    },
    query: {},
    params: {},
  };
  await Promise.all(createBookingRules.slice(0, -1).map((rule) => rule.run(req)));
  return validationResult(req).array();
};

test('booking validation requires explicit PhonePe payment confirmation', async () => {
  const errors = await validateBooking(false);
  assert.ok(errors.some((error) => error.path === 'paymentConfirmed'));
});

test('booking validation accepts a completed payment confirmation', async () => {
  const errors = await validateBooking(true);
  assert.deepEqual(errors, []);
});

test('optional authentication lets guests browse public slot information', () => {
  let continued = false;
  optionalAuth({ headers: {} }, {}, () => { continued = true; });
  assert.equal(continued, true);
});
